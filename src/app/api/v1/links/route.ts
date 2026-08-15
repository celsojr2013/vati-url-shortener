import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, apiData, withApi } from "@/lib/api-http";
import { listApiLinks, serializeApiLink } from "@/services/api-links";
import { createShortLink } from "@/services/short-links";

const createLinkSchema = z.object({
  destinationUrl: z.string().min(1).max(2_048),
  slug: z.string().max(64).optional(),
  title: z.string().max(200).optional(),
  expiresAt: z.string().max(64).optional(),
}).strict();

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().min(1).optional(),
});

const idempotencyKeySchema = z.string().trim().min(1).max(128).regex(
  /^[A-Za-z0-9._:-]+$/,
  "Idempotency-Key inválido",
);

function shortUrlBase() {
  return process.env.SHORT_URL_BASE ?? "http://localhost:3002";
}

function idempotencyTtlSeconds() {
  const configured = Number(process.env.API_IDEMPOTENCY_TTL_SECONDS ?? 86_400);
  return Number.isFinite(configured) ? Math.max(60, Math.floor(configured)) : 86_400;
}

function requestHash(input: unknown) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

function idempotentResponse(body: unknown, status: number, replayed = false) {
  const response = Response.json(body, { status });
  if (replayed) response.headers.set("idempotency-replayed", "true");
  return response;
}

function uniqueConstraint(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function POST(request: Request) {
  return withApi(request, "LINKS_WRITE", async ({ actor, apiKeyId }) => {
    const input = createLinkSchema.parse(await request.json());
    const rawKey = request.headers.get("idempotency-key");
    if (rawKey === null) {
      const link = await createShortLink(db, actor, input, { shortUrlBase: shortUrlBase() });
      return apiData(serializeApiLink(link, shortUrlBase()), { status: 201 });
    }

    const key = idempotencyKeySchema.parse(rawKey);
    const hash = requestHash(input);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + idempotencyTtlSeconds() * 1000);

    try {
      const result = await db.$transaction(async (transaction) => {
        await transaction.apiIdempotencyRecord.deleteMany({
          where: { expiresAt: { lte: now } },
        });
        const existing = await transaction.apiIdempotencyRecord.findUnique({
          where: { apiKeyId_key: { apiKeyId, key } },
        });
        if (existing) {
          if (existing.requestHash !== hash) {
            throw new ApiError(409, "IDEMPOTENCY_CONFLICT", "Idempotency-Key reutilizada com payload diferente");
          }
          return { body: existing.responseBody, status: existing.responseStatus, replayed: true };
        }

        const link = await createShortLink(transaction, actor, input, { shortUrlBase: shortUrlBase() });
        const body = { data: serializeApiLink(link, shortUrlBase()) };
        await transaction.apiIdempotencyRecord.create({
          data: { apiKeyId, key, requestHash: hash, responseStatus: 201, responseBody: body, expiresAt },
        });
        return { body, status: 201, replayed: false };
      });
      return idempotentResponse(result.body, result.status, result.replayed);
    } catch (error) {
      if (uniqueConstraint(error)) {
        const existing = await db.apiIdempotencyRecord.findUnique({ where: { apiKeyId_key: { apiKeyId, key } } });
        if (existing) {
          if (existing.requestHash !== hash) {
            throw new ApiError(409, "IDEMPOTENCY_CONFLICT", "Idempotency-Key reutilizada com payload diferente");
          }
          return idempotentResponse(existing.responseBody, existing.responseStatus, true);
        }
      }
      throw error;
    }
  });
}

export async function GET(request: Request) {
  return withApi(request, "LINKS_READ", async ({ actor }) => {
    const url = new URL(request.url);
    const query = listQuerySchema.parse(Object.fromEntries(url.searchParams));
    const result = await listApiLinks(db, actor, query, shortUrlBase());
    return Response.json(result);
  });
}
