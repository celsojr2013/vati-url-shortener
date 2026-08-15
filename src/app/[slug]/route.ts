import { db } from "@/lib/db";
import { buildClickTracking } from "@/services/click-tracking";
import { resolveShortLink } from "@/services/redirect";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const result = await resolveShortLink(
    db,
    slug,
    buildClickTracking(request, {
      hashSalt: process.env.IP_HASH_SALT,
      trustProxyGeoHeaders: process.env.TRACKING_TRUST_PROXY_GEO_HEADERS === "true",
      trustProxyIpHeaders: process.env.TRACKING_TRUST_PROXY_IP_HEADERS === "true",
    }),
  );
  if (result.status === "not-found") return new Response("Link não encontrado", { status: 404 });
  if (result.status === "gone") return new Response("Link indisponível", { status: 410 });
  return Response.redirect(result.destinationUrl, 302);
}
