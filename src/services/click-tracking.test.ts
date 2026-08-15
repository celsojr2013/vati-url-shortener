import { describe, expect, it } from "vitest";
import { buildClickTracking } from "./click-tracking";

const now = new Date("2026-08-15T12:00:00.000Z");
const hashSalt = "s".repeat(32);

function request(headers: HeadersInit = {}, query = "") {
  return new Request(`https://lk.vati.rocks/oferta${query}`, { headers });
}

describe("tracking de cliques privacy-first", () => {
  it("reduz localização, dispositivo, origem, idioma e campanha sem guardar valores brutos", () => {
    const tracking = buildClickTracking(
      request(
        {
          "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1",
          referer: "https://www.instagram.com/campanha/post?visitor=segredo",
          "accept-language": "pt-BR,pt;q=0.9,en;q=0.8",
          "x-forwarded-for": "203.0.113.42, 10.0.0.1",
          "cf-ipcountry": "br",
          "x-geo-region": "sp",
        },
        "?utm_source=instagram&utm_medium=social&utm_campaign=verao&utm_content=story-a",
      ),
      {
        now,
        hashSalt,
        trustProxyGeoHeaders: true,
        trustProxyIpHeaders: true,
      },
    );

    expect(tracking).toMatchObject({
      countryCode: "BR",
      regionCode: "SP",
      deviceType: "MOBILE",
      osFamily: "iOS",
      browserFamily: "Safari",
      referrerHost: "www.instagram.com",
      language: "pt-BR",
      utmSource: "instagram",
      utmMedium: "social",
      utmCampaign: "verao",
      utmContent: "story-a",
      isBot: false,
    });
    expect(tracking.visitorDayHash).toMatch(/^[a-f0-9]{64}$/);
    expect(tracking).not.toHaveProperty("ip");
    expect(tracking).not.toHaveProperty("userAgent");
    expect(tracking).not.toHaveProperty("referrer");
    expect(JSON.stringify(tracking)).not.toContain("203.0.113.42");
    expect(JSON.stringify(tracking)).not.toContain("visitor=segredo");
  });

  it("ignora IP e geografia de headers não confiáveis", () => {
    const tracking = buildClickTracking(
      request({
        "user-agent": "Mozilla/5.0 (X11; Linux x86_64) Firefox/128.0",
        "x-forwarded-for": "203.0.113.42",
        "cf-ipcountry": "BR",
      }),
      {
        now,
        hashSalt,
        trustProxyGeoHeaders: false,
        trustProxyIpHeaders: false,
      },
    );

    expect(tracking).toMatchObject({
      countryCode: null,
      regionCode: null,
      deviceType: "DESKTOP",
      osFamily: "Linux",
      browserFamily: "Firefox",
      visitorDayHash: null,
    });
  });

  it("não produz identificador pseudônimo com segredo curto", () => {
    const tracking = buildClickTracking(
      request({ "x-forwarded-for": "203.0.113.42" }),
      {
        now,
        hashSalt: "curto",
        trustProxyIpHeaders: true,
      },
    );

    expect(tracking.visitorDayHash).toBeNull();
  });

  it("identifica bots e rotaciona o identificador pseudônimo a cada dia", () => {
    const botRequest = request({
      "user-agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "x-forwarded-for": "203.0.113.99",
    });
    const options = {
      now,
      hashSalt,
      trustProxyGeoHeaders: false,
      trustProxyIpHeaders: true,
    };

    const first = buildClickTracking(botRequest, options);
    const sameDay = buildClickTracking(botRequest, { ...options, now: new Date("2026-08-15T23:59:00.000Z") });
    const nextDay = buildClickTracking(botRequest, { ...options, now: new Date("2026-08-16T00:01:00.000Z") });

    expect(first).toMatchObject({ deviceType: "BOT", isBot: true });
    expect(first.visitorDayHash).toBe(sameDay.visitorDayHash);
    expect(first.visitorDayHash).not.toBe(nextDay.visitorDayHash);
  });
});
