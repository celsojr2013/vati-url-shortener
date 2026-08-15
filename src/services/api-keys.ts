import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Actor } from "./authorization";

export const apiKeyScopes = ["LINKS_READ", "LINKS_WRITE", "LINKS_ADMIN"] as const;
export type ApiKeyScope = (typeof apiKeyScopes)[number];

const apiKeyInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  scopes: z.array(z.enum(apiKeyScopes)).min(1).max(apiKeyScopes.length),
  expiresAt: z.string().trim().optional(),
});

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function parseExpiration(value?: string) {
  if (!value) return null;
  const expiresAt = new Date(value);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
    throw new ApiKeyInputError("A expiração deve ser uma data futura");
  }
  return expiresAt;
}

export class InvalidApiKeyError extends Error {
  constructor() {
    super("Chave de API inválida");
  }
}

export class ApiKeyInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiKeyInputError";
  }
}

function invalidApiKey(): never {
  throw new InvalidApiKeyError();
}

export async function createApiKey(
  db: PrismaClient,
  actor: Actor,
  rawInput: unknown,
) {
  const input = apiKeyInputSchema.parse(rawInput);
  const scopes = [...new Set(input.scopes)];
  if (scopes.includes("LINKS_ADMIN") && actor.role !== "ADMIN") {
    throw new ApiKeyInputError("Escopo administrativo não permitido");
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const prefix = randomBytes(6).toString("base64url");
    const token = `lk_live_${prefix}_${randomBytes(32).toString("base64url")}`;
    try {
      const key = await db.apiKey.create({
        data: {
          name: input.name,
          prefix,
          tokenHash: hashToken(token),
          scopes,
          userId: actor.id,
          expiresAt: parseExpiration(input.expiresAt),
        },
        select: {
          id: true,
          name: true,
          prefix: true,
          scopes: true,
          expiresAt: true,
          revokedAt: true,
          lastUsedAt: true,
          createdAt: true,
        },
      });
      return { key, token };
    } catch (error) {
      const collision = typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
      if (!collision || attempt === 2) throw error;
    }
  }
  throw new Error("Não foi possível criar a chave de API");
}

export async function authenticateApiKey(db: PrismaClient, token: string) {
  if (!/^lk_live_[A-Za-z0-9_-]{8}_[A-Za-z0-9_-]{43}$/.test(token)) invalidApiKey();

  const key = await db.apiKey.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, role: true, active: true } } },
  });
  if (!key || key.revokedAt || (key.expiresAt && key.expiresAt <= new Date()) || !key.user.active) invalidApiKey();
  const elevated = key.user.role === "ADMIN" && key.scopes.includes("LINKS_ADMIN");
  return {
    apiKeyId: key.id,
    actor: { id: key.user.id, role: elevated ? "ADMIN" as const : "USER" as const },
    scopes: key.scopes as ApiKeyScope[],
  };
}

export async function markApiKeyUsed(db: PrismaClient, apiKeyId: string) {
  await db.apiKey.update({ where: { id: apiKeyId }, data: { lastUsedAt: new Date() } });
}

export async function listApiKeys(db: PrismaClient, actor: Actor) {
  return db.apiKey.findMany({
    where: { userId: actor.id },
    select: {
      id: true,
      name: true,
      prefix: true,
      scopes: true,
      expiresAt: true,
      revokedAt: true,
      lastUsedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function revokeApiKey(db: PrismaClient, actor: Actor, apiKeyId: string) {
  const key = await db.apiKey.findFirst({ where: { id: apiKeyId, userId: actor.id, revokedAt: null } });
  if (!key) throw new Error("Chave de API não encontrada");
  return db.apiKey.update({ where: { id: key.id }, data: { revokedAt: new Date() } });
}
