import { afterAll, beforeEach, describe, expect, it } from "vitest";
import argon2 from "argon2";
import { db } from "@/lib/db";
import { authenticateApiKey, createApiKey, revokeApiKey } from "./api-keys";

const actor = { id: "", role: "USER" as const };

describe("API keys", () => {
  beforeEach(async () => {
    await db.apiAuditLog.deleteMany();
    await db.apiIdempotencyRecord.deleteMany();
    await db.apiKey.deleteMany();
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
    const user = await db.user.create({
      data: {
        name: "Integração API",
        email: "api-key@vati.rocks",
        passwordHash: await argon2.hash("senha-segura-de-integracao"),
      },
    });
    actor.id = user.id;
  });

  afterAll(async () => db.$disconnect());

  it("mostra o token uma vez e persiste somente seu hash", async () => {
    const created = await createApiKey(db, actor, {
      name: "Aplicativo PIM",
      scopes: ["LINKS_READ", "LINKS_WRITE"],
      expiresAt: "2030-12-31T23:59:59.000Z",
    });

    expect(created.token).toMatch(/^lk_live_[A-Za-z0-9_-]{8}_[A-Za-z0-9_-]{43}$/);
    expect(created.key).toMatchObject({ name: "Aplicativo PIM", scopes: ["LINKS_READ", "LINKS_WRITE"] });

    const persisted = await db.apiKey.findUniqueOrThrow({ where: { id: created.key.id } });
    expect(persisted.tokenHash).not.toContain(created.token);
    expect(persisted.prefix).toBe(created.token.split("_")[2]);

    const authenticated = await authenticateApiKey(db, created.token);
    expect(authenticated).toMatchObject({ actor, scopes: ["LINKS_READ", "LINKS_WRITE"], apiKeyId: created.key.id });
  });

  it("rejeita chave revogada, expirada e de usuário inativo", async () => {
    const created = await createApiKey(db, actor, { name: "Revogável", scopes: ["LINKS_READ"] });
    await revokeApiKey(db, actor, created.key.id);
    await expect(authenticateApiKey(db, created.token)).rejects.toThrow("Chave de API inválida");

    const expired = await createApiKey(db, actor, {
      name: "Expirada",
      scopes: ["LINKS_READ"],
    });
    await db.apiKey.update({ where: { id: expired.key.id }, data: { expiresAt: new Date("2020-01-01") } });
    await expect(authenticateApiKey(db, expired.token)).rejects.toThrow("Chave de API inválida");

    const inactive = await createApiKey(db, actor, { name: "Usuário inativo", scopes: ["LINKS_READ"] });
    await db.user.update({ where: { id: actor.id }, data: { active: false } });
    await expect(authenticateApiKey(db, inactive.token)).rejects.toThrow("Chave de API inválida");
  });

  it("não permite escopo administrativo para usuário comum", async () => {
    await expect(createApiKey(db, actor, {
      name: "Tentativa admin",
      scopes: ["LINKS_READ", "LINKS_ADMIN"],
    })).rejects.toThrow("Escopo administrativo não permitido");
  });
});
