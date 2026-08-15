import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";

describe("persistência de usuários", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("cria um usuário com e-mail único", async () => {
    const user = await db.user.create({
      data: {
        name: "Admin Vati",
        email: "admin@vati.rocks",
        passwordHash: "hash-de-teste",
        role: "ADMIN",
      },
    });

    expect(user.email).toBe("admin@vati.rocks");
    expect(user.active).toBe(true);

    await expect(
      db.user.create({
        data: {
          name: "Outro Admin",
          email: "admin@vati.rocks",
          passwordHash: "outro-hash",
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("associa um link ao proprietário e impede slugs duplicados", async () => {
    const owner = await db.user.create({
      data: {
        name: "Pessoa Usuária",
        email: "pessoa@vati.rocks",
        passwordHash: "hash-de-teste",
      },
    });

    const link = await db.shortLink.create({
      data: {
        slug: "aQ23A",
        destinationUrl: "https://vati.rocks",
        ownerId: owner.id,
      },
      include: { owner: true },
    });

    expect(link.owner.email).toBe("pessoa@vati.rocks");
    expect(link.clickCount).toBe(0n);

    await expect(
      db.shortLink.create({
        data: {
          slug: "aQ23A",
          destinationUrl: "https://example.com",
          ownerId: owner.id,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("preserva exclusão lógica e registra um evento de clique", async () => {
    const owner = await db.user.create({
      data: {
        name: "Pessoa Usuária",
        email: "tracking@vati.rocks",
        passwordHash: "hash-de-teste",
      },
    });
    const link = await db.shortLink.create({
      data: {
        slug: "track1",
        destinationUrl: "https://vati.rocks",
        ownerId: owner.id,
      },
    });
    const deletedAt = new Date();

    await db.shortLink.update({ where: { id: link.id }, data: { deletedAt } });
    const click = await db.clickEvent.create({
      data: {
        shortLinkId: link.id,
        referrerHost: "example.com",
        deviceType: "DESKTOP",
        browserFamily: "Firefox",
        visitorDayHash: "a".repeat(64),
      },
      include: { shortLink: true },
    });

    expect(click.shortLink.deletedAt).toEqual(deletedAt);
    expect(click.clickedAt).toBeInstanceOf(Date);
    expect(click.referrerHost).toBe("example.com");
    expect(click.visitorDayHash).toBe("a".repeat(64));
  });
});
