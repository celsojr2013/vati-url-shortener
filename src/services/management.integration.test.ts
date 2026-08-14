import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createManagedUser, setUserActive } from "./users";
import { createShortLink, listShortLinks, setShortLinkActive, updateShortLink } from "./short-links";
import { resolveActor } from "./authorization";

const adminActor = { id: "admin", role: "ADMIN" as const };
const userActor = { id: "user", role: "USER" as const };

describe("serviços de gestão", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });

  afterAll(async () => db.$disconnect());

  it("permite que admin crie e desative usuário com senha protegida", async () => {
    const created = await createManagedUser(db, adminActor, {
      name: "Pessoa Vati",
      email: "PESSOA@VATI.ROCKS",
      password: "senha-segura-123",
      role: "USER",
    });

    expect(created).toMatchObject({ email: "pessoa@vati.rocks", active: true, role: "USER" });
    expect(created).not.toHaveProperty("passwordHash");

    await setUserActive(db, adminActor, created.id, false);
    expect(await db.user.findUnique({ where: { id: created.id } })).toMatchObject({ active: false });
  });

  it("impede usuário comum de gerir contas", async () => {
    await expect(
      createManagedUser(db, userActor, {
        name: "Pessoa",
        email: "pessoa@vati.rocks",
        password: "senha-segura-123",
        role: "USER",
      }),
    ).rejects.toThrow("Acesso negado");
  });

  it("revoga uma sessão quando a conta foi desativada", async () => {
    const user = await db.user.create({
      data: { name: "Pessoa", email: "pessoa@vati.rocks", passwordHash: "hash", active: false },
    });

    await expect(resolveActor(db, user.id)).rejects.toThrow("Sessão inválida");
  });

  it("impede desativar o último administrador ativo", async () => {
    const first = await db.user.create({
      data: { name: "Admin A", email: "admin-a@vati.rocks", passwordHash: "hash", role: "ADMIN" },
    });
    const second = await db.user.create({
      data: { name: "Admin B", email: "admin-b@vati.rocks", passwordHash: "hash", role: "ADMIN" },
    });

    await setUserActive(db, { id: first.id, role: "ADMIN" }, second.id, false);
    await expect(setUserActive(db, { id: second.id, role: "ADMIN" }, first.id, false)).rejects.toThrow(
      "último administrador",
    );
  });

  it("cria links automático e customizado e lista apenas os próprios", async () => {
    const owner = await db.user.create({
      data: { name: "Owner", email: "owner@vati.rocks", passwordHash: "hash" },
    });
    const other = await db.user.create({
      data: { name: "Other", email: "other@vati.rocks", passwordHash: "hash" },
    });

    const automatic = await createShortLink(
      db,
      { id: owner.id, role: "USER" },
      { destinationUrl: "https://vati.rocks/auto", title: "Automático" },
      { shortUrlBase: "https://lk.vati.rocks", random: () => 0 },
    );
    const custom = await createShortLink(
      db,
      { id: owner.id, role: "USER" },
      { destinationUrl: "https://vati.rocks/custom", slug: "meulink" },
      { shortUrlBase: "https://lk.vati.rocks" },
    );
    await createShortLink(
      db,
      { id: other.id, role: "USER" },
      { destinationUrl: "https://example.com", slug: "outrolink" },
      { shortUrlBase: "https://lk.vati.rocks" },
    );

    expect(automatic.slug).toBe("aaaaa");
    expect(custom.shortUrl).toBe("https://lk.vati.rocks/meulink");
    expect(await listShortLinks(db, { id: owner.id, role: "USER" })).toHaveLength(2);
    expect(await listShortLinks(db, { id: owner.id, role: "ADMIN" })).toHaveLength(3);

    await setShortLinkActive(db, { id: owner.id, role: "USER" }, custom.id, false);
    expect(await db.shortLink.findUnique({ where: { id: custom.id } })).toMatchObject({ active: false });
    await expect(
      setShortLinkActive(db, { id: other.id, role: "USER" }, custom.id, true),
    ).rejects.toThrow("Link não encontrado");
  });

  it("cria e edita destino, título, slug e expiração do próprio link", async () => {
    const owner = await db.user.create({
      data: { name: "Owner", email: "owner@vati.rocks", passwordHash: "hash" },
    });
    const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
    const created = await createShortLink(
      db,
      { id: owner.id, role: "USER" },
      { destinationUrl: "https://vati.rocks/original", slug: "original", expiresAt },
      { shortUrlBase: "https://lk.vati.rocks" },
    );

    expect(created.expiresAt?.toISOString()).toBe(expiresAt);

    const updated = await updateShortLink(
      db,
      { id: owner.id, role: "USER" },
      created.id,
      {
        destinationUrl: "https://vati.rocks/editado",
        title: "Editado",
        slug: "editado",
        expiresAt: "",
      },
      { shortUrlBase: "https://lk.vati.rocks" },
    );

    expect(updated).toMatchObject({
      destinationUrl: "https://vati.rocks/editado",
      title: "Editado",
      slug: "editado",
      expiresAt: null,
    });
  });

  it("rejeita expiração passada e edição de link de outro usuário", async () => {
    const owner = await db.user.create({
      data: { name: "Owner", email: "owner@vati.rocks", passwordHash: "hash" },
    });
    const other = await db.user.create({
      data: { name: "Other", email: "other@vati.rocks", passwordHash: "hash" },
    });

    await expect(createShortLink(
      db,
      { id: owner.id, role: "USER" },
      { destinationUrl: "https://vati.rocks", expiresAt: "2020-01-01T00:00:00.000Z" },
      { shortUrlBase: "https://lk.vati.rocks" },
    )).rejects.toThrow("futura");

    const created = await createShortLink(
      db,
      { id: owner.id, role: "USER" },
      { destinationUrl: "https://vati.rocks", slug: "privado" },
      { shortUrlBase: "https://lk.vati.rocks" },
    );
    await expect(updateShortLink(
      db,
      { id: other.id, role: "USER" },
      created.id,
      { destinationUrl: "https://example.com", slug: "roubado" },
      { shortUrlBase: "https://lk.vati.rocks" },
    )).rejects.toThrow("Link não encontrado");
  });
});
