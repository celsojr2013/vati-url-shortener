import { createHash, randomUUID } from "node:crypto";
import { ZodError } from "zod";
import { ShortLinkValidationError } from "@/domain/short-links";
import { db } from "@/lib/db";
import { authenticateApiKey, InvalidApiKeyError, markApiKeyUsed, type ApiKeyScope } from "@/services/api-keys";
import { enforceApiAuthenticationRateLimit, enforceApiRateLimit } from "./api-rate-limit";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export type ApiContext = Awaited<ReturnType<typeof authenticateApiKey>> & { requestId: string };

type Handler = (context: ApiContext) => Promise<Response>;

function requestOriginHash(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const origin = forwarded || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(origin).digest("hex");
}

function errorResponse(error: unknown, requestId: string) {
  if (error instanceof ApiError) {
    return Response.json({ error: { code: error.code, message: error.message, requestId } }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return Response.json({
      error: { code: "INVALID_REQUEST", message: error.issues[0]?.message ?? "Payload inválido", requestId },
    }, { status: 400 });
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
    return Response.json({ error: { code: "SLUG_ALREADY_EXISTS", message: "Slug já utilizado", requestId } }, { status: 409 });
  }
  if (error instanceof SyntaxError) {
    return Response.json({ error: { code: "INVALID_JSON", message: "JSON inválido", requestId } }, { status: 400 });
  }
  const message = error instanceof Error ? error.message : "Erro interno";
  if (message === "Link não encontrado") {
    return Response.json({ error: { code: "NOT_FOUND", message, requestId } }, { status: 404 });
  }
  if (error instanceof ShortLinkValidationError) {
    return Response.json({ error: { code: "INVALID_REQUEST", message, requestId } }, { status: 400 });
  }
  console.error(`[api:${requestId}]`, error);
  return Response.json({ error: { code: "INTERNAL_ERROR", message: "Erro interno", requestId } }, { status: 500 });
}

function decorate(response: Response, requestId: string, rate?: Awaited<ReturnType<typeof enforceApiRateLimit>>) {
  response.headers.set("x-request-id", requestId);
  if (rate) {
    response.headers.set("x-ratelimit-limit", String(rate.limit));
    response.headers.set("x-ratelimit-remaining", String(rate.remaining));
    response.headers.set("x-ratelimit-reset", String(rate.resetSeconds));
  }
  return response;
}

export async function withApi(
  request: Request,
  requiredScope: ApiKeyScope,
  handler: Handler,
) {
  const requestId = randomUUID();
  let rate: Awaited<ReturnType<typeof enforceApiRateLimit>> | undefined;
  let apiKeyId: string | undefined;
  let response: Response;
  try {
    const authorization = request.headers.get("authorization");
    const match = authorization?.match(/^Bearer\s+(.+)$/i);
    if (!match) throw new ApiError(401, "UNAUTHORIZED", "Chave de API ausente ou inválida");

    rate = await enforceApiAuthenticationRateLimit(requestOriginHash(request));
    if (rate.unavailable) throw new ApiError(503, "RATE_LIMIT_UNAVAILABLE", "Serviço temporariamente indisponível");
    if (!rate.allowed) throw new ApiError(429, "RATE_LIMIT_EXCEEDED", "Limite de autenticação excedido");

    let authentication: Awaited<ReturnType<typeof authenticateApiKey>>;
    try {
      authentication = await authenticateApiKey(db, match[1]);
    } catch (error) {
      if (!(error instanceof InvalidApiKeyError)) throw error;
      throw new ApiError(401, "UNAUTHORIZED", "Chave de API ausente ou inválida");
    }
    apiKeyId = authentication.apiKeyId;

    rate = await enforceApiRateLimit(authentication.apiKeyId);
    if (rate.unavailable) throw new ApiError(503, "RATE_LIMIT_UNAVAILABLE", "Serviço temporariamente indisponível");
    if (!rate.allowed) throw new ApiError(429, "RATE_LIMIT_EXCEEDED", "Limite de requisições excedido");
    await markApiKeyUsed(db, authentication.apiKeyId);
    if (!authentication.scopes.includes(requiredScope)) {
      throw new ApiError(403, "INSUFFICIENT_SCOPE", `A chave requer o escopo ${requiredScope}`);
    }

    response = await handler({ ...authentication, requestId });
  } catch (error) {
    response = errorResponse(error, requestId);
    if (error instanceof ApiError && error.status === 429 && rate) {
      response.headers.set("retry-after", String(rate.resetSeconds));
    }
  }
  decorate(response, requestId, rate);
  if (apiKeyId) {
    try {
      await db.apiAuditLog.create({
        data: {
          requestId,
          apiKeyId,
          method: request.method,
          path: new URL(request.url).pathname,
          statusCode: response.status,
        },
      });
    } catch (error) {
      console.error(`[api:${requestId}] não foi possível registrar auditoria`, error);
    }
  }
  return response;
}

export function apiData(data: unknown, init?: ResponseInit) {
  return Response.json({ data }, init);
}
