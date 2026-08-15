import { afterAll, beforeEach, describe, expect, it } from "vitest";
import argon2 from "argon2";
import { db } from "@/lib/db";
import { createApiKey } from "@/services/api-keys";
import { GET, POST } from "./route";
import { DELETE, GET as GET_ONE, PATCH } from "./[id]/route";
import { PATCH as PATCH_STATUS } from "./[id]/status/route";

const baseUrl = "http://localhost:3002/api/v1/links";
let userId = "";
let token = "";

function request(method: string, body?: unknown, bearer = token) {
  return new Request(baseUrl, {
    method,
    headers: {
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("API v1 de links", () => {
  beforeEach(async () => {
    await db.apiAuditLog.deleteMany();
    await db.apiIdempotencyRecord.deleteMany();
    await db.apiKey.deleteMany();
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
    const user = await db.user.create({
      data: {
        name: "Cliente API",
        email: "client-api@vati.rocks",
        passwordHash: await argon2.hash("senha-segura-api"),
      },
    });
    userId = user.id;
    token = (await createApiKey(db, { id: user.id, role: "USER" }, {
      name: "Integração",
      scopes: ["LINKS_READ", "LINKS_WRITE"],
    })).token;
  });

  afterAll(async () => db.$disconnect());

  it("exige uma chave Bearer válida", async () => {
    const response = await GET(request("GET", undefined, ""));
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UNAUTHORIZED", message: "Chave de API ausente ou inválida" },
    });
  });

  it("cria e lista somente os links do proprietário", async () => {
    const createdResponse = await POST(request("POST", {
      destinationUrl: "https://vati.rocks/campanha",
      slug: "campanha-api",
      title: "Campanha API",
      expiresAt: "2030-12-31T23:59:59.000Z",
    }));
    expect(createdResponse.status).toBe(201);
    expect(createdResponse.headers.get("x-request-id")).toBeTruthy();
    expect(createdResponse.headers.get("x-ratelimit-limit")).toBe("100");
    const created = await createdResponse.json();
    expect(created.data).toMatchObject({
      slug: "campanha-api",
      shortUrl: "http://localhost:3002/campanha-api",
      destinationUrl: "https://vati.rocks/campanha",
      ownerId: userId,
    });
    await expect(db.apiAuditLog.findFirstOrThrow({ where: { requestId: createdResponse.headers.get("x-request-id")! } }))
      .resolves.toMatchObject({ method: "POST", path: "/api/v1/links", statusCode: 201 });

    const listResponse = await GET(request("GET"));
    expect(listResponse.status).toBe(200);
    const listed = await listResponse.json();
    expect(listed.data).toHaveLength(1);
    expect(listed.data[0].id).toBe(created.data.id);
    expect(listed.meta).toEqual({ limit: 50, nextCursor: null });
  });

  it("aplica os escopos da chave", async () => {
    const readOnly = await createApiKey(db, { id: userId, role: "USER" }, {
      name: "Somente leitura",
      scopes: ["LINKS_READ"],
    });
    const response = await POST(request("POST", { destinationUrl: "https://vati.rocks" }, readOnly.token));
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "INSUFFICIENT_SCOPE" } });
  });

  it("retorna 400 para erros de validação do domínio", async () => {
    for (const body of [
      { destinationUrl: "não-é-url" },
      { destinationUrl: "ftp://vati.rocks/arquivo" },
      { destinationUrl: "https://vati.rocks", slug: "api" },
      { destinationUrl: "http://localhost:3002/loop" },
    ]) {
      const response = await POST(request("POST", body));
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ error: { code: "INVALID_REQUEST" } });
    }
  });

  it("repete a criação de forma idempotente e rejeita payload divergente", async () => {
    const headers = {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "idempotency-key": "requisicao-campanha-2026",
    };
    const body = { destinationUrl: "https://vati.rocks/idempotente", title: "Idempotente" };

    const first = await POST(new Request(baseUrl, { method: "POST", headers, body: JSON.stringify(body) }));
    const replay = await POST(new Request(baseUrl, { method: "POST", headers, body: JSON.stringify(body) }));
    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(replay.headers.get("idempotency-replayed")).toBe("true");
    expect((await replay.json()).data.id).toBe((await first.json()).data.id);
    expect(await db.shortLink.count()).toBe(1);

    const conflict = await POST(new Request(baseUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...body, destinationUrl: "https://vati.rocks/diferente" }),
    }));
    expect(conflict.status).toBe(409);
    await expect(conflict.json()).resolves.toMatchObject({ error: { code: "IDEMPOTENCY_CONFLICT" } });
  });

  it("consulta, edita, desativa e exclui logicamente um link", async () => {
    const createdResponse = await POST(request("POST", {
      destinationUrl: "https://vati.rocks/original",
      slug: "ciclo-api",
      title: "Original",
    }));
    const created = (await createdResponse.json()).data;
    const context = { params: Promise.resolve({ id: created.id }) };

    const found = await GET_ONE(request("GET"), context);
    expect(found.status).toBe(200);
    await expect(found.json()).resolves.toMatchObject({ data: { id: created.id, slug: "ciclo-api" } });

    const patched = await PATCH(request("PATCH", { title: "Editado", destinationUrl: "https://vati.rocks/editado" }), context);
    expect(patched.status).toBe(200);
    await expect(patched.json()).resolves.toMatchObject({
      data: { id: created.id, slug: "ciclo-api", title: "Editado", destinationUrl: "https://vati.rocks/editado" },
    });

    const disabled = await PATCH_STATUS(request("PATCH", { active: false }), context);
    expect(disabled.status).toBe(200);
    await expect(disabled.json()).resolves.toMatchObject({ data: { active: false } });

    const removed = await DELETE(request("DELETE"), context);
    expect(removed.status).toBe(204);
    expect(await db.shortLink.findUniqueOrThrow({ where: { id: created.id } })).toMatchObject({ deletedAt: expect.any(Date) });

    const missing = await GET_ONE(request("GET"), context);
    expect(missing.status).toBe(404);
  });

  it("oculta links de outro usuário e exige LINKS_ADMIN para visão global", async () => {
    const other = await db.user.create({
      data: { name: "Outro", email: "other-api@vati.rocks", passwordHash: await argon2.hash("senha-outro-api") },
    });
    const otherLink = await db.shortLink.create({
      data: { ownerId: other.id, slug: "link-de-outro", destinationUrl: "https://vati.rocks/outro" },
    });
    const context = { params: Promise.resolve({ id: otherLink.id }) };

    expect((await GET_ONE(request("GET"), context)).status).toBe(404);
    expect((await PATCH(request("PATCH", { title: "Tentativa" }), context)).status).toBe(404);
    expect((await PATCH_STATUS(request("PATCH", { active: false }), context)).status).toBe(404);
    expect((await DELETE(request("DELETE"), context)).status).toBe(404);
    expect(await db.shortLink.findUniqueOrThrow({ where: { id: otherLink.id } })).toMatchObject({
      title: null,
      active: true,
      deletedAt: null,
    });

    const admin = await db.user.create({
      data: {
        name: "Admin API",
        email: "admin-api@vati.rocks",
        passwordHash: await argon2.hash("senha-admin-api"),
        role: "ADMIN",
      },
    });
    const restrictedAdmin = await createApiKey(db, { id: admin.id, role: "ADMIN" }, {
      name: "Admin restrito",
      scopes: ["LINKS_READ"],
    });
    expect((await GET_ONE(request("GET", undefined, restrictedAdmin.token), context)).status).toBe(404);

    const globalAdmin = await createApiKey(db, { id: admin.id, role: "ADMIN" }, {
      name: "Admin global",
      scopes: ["LINKS_READ", "LINKS_WRITE", "LINKS_ADMIN"],
    });
    expect((await GET_ONE(request("GET", undefined, globalAdmin.token), context)).status).toBe(200);
    expect((await PATCH(request("PATCH", { title: "Administrado" }, globalAdmin.token), context)).status).toBe(200);
  });

  it("pagina por cursor opaco", async () => {
    for (const slug of ["pagina-a", "pagina-b", "pagina-c"]) {
      await db.shortLink.create({ data: { ownerId: userId, slug, destinationUrl: `https://vati.rocks/${slug}` } });
    }
    const first = await GET(new Request(`${baseUrl}?limit=2`, {
      headers: { authorization: `Bearer ${token}` },
    }));
    const firstPage = await first.json();
    expect(firstPage.data).toHaveLength(2);
    expect(firstPage.meta.nextCursor).toBeTruthy();

    const second = await GET(new Request(`${baseUrl}?limit=2&cursor=${encodeURIComponent(firstPage.meta.nextCursor)}`, {
      headers: { authorization: `Bearer ${token}` },
    }));
    const secondPage = await second.json();
    expect(secondPage.data).toHaveLength(1);
    expect(secondPage.meta.nextCursor).toBeNull();
    expect(new Set([...firstPage.data, ...secondPage.data].map((link: { id: string }) => link.id)).size).toBe(3);
  });

  it("retorna 429 após exceder o limite distribuído", async () => {
    const previousLimit = process.env.API_RATE_LIMIT_MAX;
    process.env.API_RATE_LIMIT_MAX = "1";
    try {
      const limited = await createApiKey(db, { id: userId, role: "USER" }, {
        name: "Limitada",
        scopes: ["LINKS_READ"],
      });
      expect((await GET(request("GET", undefined, limited.token))).status).toBe(200);
      const firstUse = (await db.apiKey.findUniqueOrThrow({ where: { id: limited.key.id } })).lastUsedAt;
      expect(firstUse).toBeInstanceOf(Date);
      await new Promise((resolve) => setTimeout(resolve, 5));
      const exceeded = await GET(request("GET", undefined, limited.token));
      expect(exceeded.status).toBe(429);
      expect(exceeded.headers.get("retry-after")).toBeTruthy();
      await expect(exceeded.json()).resolves.toMatchObject({ error: { code: "RATE_LIMIT_EXCEEDED" } });
      expect((await db.apiKey.findUniqueOrThrow({ where: { id: limited.key.id } })).lastUsedAt).toEqual(firstUse);
    } finally {
      process.env.API_RATE_LIMIT_MAX = previousLimit;
    }
  });
});
