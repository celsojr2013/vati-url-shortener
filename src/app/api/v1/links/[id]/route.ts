import { z } from "zod";
import { db } from "@/lib/db";
import { apiData, withApi } from "@/lib/api-http";
import { deleteApiLink, getApiLink, serializeApiLink } from "@/services/api-links";
import { patchShortLink } from "@/services/short-links";

const paramsSchema = z.object({ id: z.string().uuid() });
const patchSchema = z.object({
  destinationUrl: z.string().min(1).max(2_048).optional(),
  slug: z.string().max(64).optional(),
  title: z.string().max(200).nullable().optional(),
  expiresAt: z.string().max(64).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, { message: "Informe ao menos um campo" });

type RouteContext = { params: Promise<{ id: string }> };

function shortUrlBase() {
  return process.env.SHORT_URL_BASE ?? "http://localhost:3002";
}

export async function GET(request: Request, context: RouteContext) {
  return withApi(request, "LINKS_READ", async ({ actor }) => {
    const { id } = paramsSchema.parse(await context.params);
    const link = await getApiLink(db, actor, id);
    return apiData(serializeApiLink(link, shortUrlBase()));
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return withApi(request, "LINKS_WRITE", async ({ actor }) => {
    const { id } = paramsSchema.parse(await context.params);
    const input = patchSchema.parse(await request.json());
    const link = await patchShortLink(db, actor, id, input, { shortUrlBase: shortUrlBase() });
    return apiData(serializeApiLink(link, shortUrlBase()));
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return withApi(request, "LINKS_WRITE", async ({ actor }) => {
    const { id } = paramsSchema.parse(await context.params);
    await deleteApiLink(db, actor, id);
    return new Response(null, { status: 204 });
  });
}
