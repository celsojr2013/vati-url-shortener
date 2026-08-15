import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export type ClickDeviceType = "UNKNOWN" | "DESKTOP" | "MOBILE" | "TABLET" | "BOT";

export type ClickTrackingData = {
  countryCode: string | null;
  regionCode: string | null;
  deviceType: ClickDeviceType;
  osFamily: string | null;
  browserFamily: string | null;
  referrerHost: string | null;
  language: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  isBot: boolean;
  visitorDayHash: string | null;
};

type TrackingOptions = {
  now?: Date;
  hashSalt?: string;
  trustProxyGeoHeaders?: boolean;
  trustProxyIpHeaders?: boolean;
};

const BOT_PATTERN = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|slackbot|twitterbot|linkedinbot|discordbot/i;

function limited(value: string | null, maxLength: number) {
  const normalized = value?.trim();
  return normalized ? normalized.slice(0, maxLength) : null;
}

function classifyUserAgent(userAgent: string | null) {
  const value = userAgent ?? "";
  const isBot = BOT_PATTERN.test(value);
  const deviceType: ClickDeviceType = isBot
    ? "BOT"
    : /ipad|tablet|kindle|silk/i.test(value)
      ? "TABLET"
      : /iphone|ipod|mobile|android/i.test(value)
        ? "MOBILE"
        : value
          ? "DESKTOP"
          : "UNKNOWN";

  const osFamily = /android/i.test(value)
    ? "Android"
    : /iphone|ipad|ipod/i.test(value)
      ? "iOS"
      : /windows/i.test(value)
        ? "Windows"
        : /macintosh|mac os x/i.test(value)
          ? "macOS"
          : /linux/i.test(value)
            ? "Linux"
            : null;

  const browserFamily = /edg\//i.test(value)
    ? "Edge"
    : /opr\//i.test(value)
      ? "Opera"
      : /firefox\//i.test(value)
        ? "Firefox"
        : /chrome\//i.test(value)
          ? "Chrome"
          : /safari\//i.test(value)
            ? "Safari"
            : isBot
              ? "Bot"
              : null;

  return { deviceType, osFamily, browserFamily, isBot };
}

function referrerHost(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? limited(url.hostname.toLowerCase(), 253) : null;
  } catch {
    return null;
  }
}

function primaryLanguage(value: string | null) {
  const language = value?.split(",", 1)[0]?.split(";", 1)[0]?.trim();
  return language && /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(language) ? language.slice(0, 16) : null;
}

function geoCode(value: string | null, type: "country" | "region") {
  const normalized = value?.trim().toUpperCase();
  if (!normalized) return null;
  const pattern = type === "country" ? /^[A-Z]{2}$/ : /^[A-Z0-9-]{1,32}$/;
  return pattern.test(normalized) ? normalized : null;
}

function proxyCountry(headers: Headers) {
  return headers.get("cf-ipcountry") ?? headers.get("x-vercel-ip-country") ?? headers.get("x-appengine-country");
}

function proxyRegion(headers: Headers) {
  return headers.get("x-geo-region") ?? headers.get("x-vercel-ip-country-region") ?? headers.get("x-appengine-region");
}

function expandIpv6(ip: string) {
  const halves = ip.toLowerCase().split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  return [...left, ...Array.from({ length: missing }, () => "0"), ...right].map((part) => part.padStart(4, "0"));
}

function networkPrefix(rawValue: string | null) {
  const rawIp = rawValue?.split(",", 1)[0]?.trim();
  if (!rawIp) return null;
  const version = isIP(rawIp);
  if (version === 4) {
    const octets = rawIp.split(".");
    return `${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
  }
  if (version === 6) {
    const expanded = expandIpv6(rawIp);
    return expanded ? `${expanded.slice(0, 3).join(":")}::/48` : null;
  }
  return null;
}

function visitorDayHash(headers: Headers, deviceType: ClickDeviceType, options: TrackingOptions) {
  if (!options.trustProxyIpHeaders || !options.hashSalt || options.hashSalt.length < 32) return null;
  const prefix = networkPrefix(headers.get("x-forwarded-for") ?? headers.get("x-real-ip"));
  if (!prefix) return null;
  const day = (options.now ?? new Date()).toISOString().slice(0, 10);
  return createHmac("sha256", options.hashSalt).update(`${day}|${prefix}|${deviceType}`).digest("hex");
}

export function buildClickTracking(request: Request, options: TrackingOptions = {}): ClickTrackingData {
  const url = new URL(request.url);
  const classified = classifyUserAgent(request.headers.get("user-agent"));
  const trustGeo = options.trustProxyGeoHeaders === true;

  return {
    countryCode: trustGeo ? geoCode(proxyCountry(request.headers), "country") : null,
    regionCode: trustGeo ? geoCode(proxyRegion(request.headers), "region") : null,
    deviceType: classified.deviceType,
    osFamily: classified.osFamily,
    browserFamily: classified.browserFamily,
    referrerHost: referrerHost(request.headers.get("referer")),
    language: primaryLanguage(request.headers.get("accept-language")),
    utmSource: limited(url.searchParams.get("utm_source"), 100),
    utmMedium: limited(url.searchParams.get("utm_medium"), 100),
    utmCampaign: limited(url.searchParams.get("utm_campaign"), 100),
    utmContent: limited(url.searchParams.get("utm_content"), 100),
    isBot: classified.isBot,
    visitorDayHash: visitorDayHash(request.headers, classified.deviceType, options),
  };
}
