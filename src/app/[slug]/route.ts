import { db } from "@/lib/db";
import { resolveShortLink } from "@/services/redirect";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const result = await resolveShortLink(db, slug);
  if (result.status === "not-found") return new Response("Link não encontrado", { status: 404 });
  if (result.status === "gone") return new Response("Link indisponível", { status: 410 });
  return Response.redirect(result.destinationUrl, 302);
}
