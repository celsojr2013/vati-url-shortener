import { z } from "zod";
import { db } from "@/lib/db";
import { apiData, withApi } from "@/lib/api-http";
import { serializeApiLink } from "@/services/api-links";
import { setShortLinkActive } from "@/services/short-links";

const paramsSchema = z.object({ id: z.string().uuid() });
const statusSchema = z.object({ active: z.boolean() }).strict();
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  return withApi(request, "LINKS_WRITE", async ({ actor }) => {
    const { id } = paramsSchema.parse(await context.params);
    const { active } = statusSchema.parse(await request.json());
    const link = await setShortLinkActive(db, actor, id, active);
    return apiData(serializeApiLink(link, process.env.SHORT_URL_BASE ?? "http://localhost:3002"));
  });
}
