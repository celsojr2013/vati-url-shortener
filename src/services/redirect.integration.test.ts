import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { resolveShortLink } from "./redirect";

describe("resolução pública de links", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });
  afterAll(async () => db.$disconnect());

  it("resolve link ativo e incrementa contador", async () => {
    const owner = await db.user.create({ data: { name: "Owner", email: "owner@vati.rocks", passwordHash: "hash" } });
    await db.shortLink.create({ data: { slug: "publico", destinationUrl: "https://vati.rocks", ownerId: owner.id } });

    expect(await resolveShortLink(db, "publico")).toEqual({ status: "found", destinationUrl: "https://vati.rocks" });
    expect(await db.shortLink.findUnique({ where: { slug: "publico" } })).toMatchObject({ clickCount: 1n });
  });

  it("registra um evento reduzido para cada clique válido", async () => {
    const owner = await db.user.create({ data: { name: "Owner", email: "tracking@vati.rocks", passwordHash: "hash" } });
    const link = await db.shortLink.create({
      data: { slug: "rastreado", destinationUrl: "https://vati.rocks", ownerId: owner.id },
    });

    await resolveShortLink(db, "rastreado", {
      countryCode: "BR",
      regionCode: "SP",
      deviceType: "MOBILE",
      osFamily: "iOS",
      browserFamily: "Safari",
      referrerHost: "www.instagram.com",
      language: "pt-BR",
      utmSource: "instagram",
      utmMedium: "social",
      utmCampaign: "verao",
      utmContent: "story-a",
      isBot: false,
      visitorDayHash: "a".repeat(64),
    });

    const event = await db.clickEvent.findFirst({ where: { shortLinkId: link.id } });
    expect(event).toMatchObject({
      countryCode: "BR",
      regionCode: "SP",
      deviceType: "MOBILE",
      osFamily: "iOS",
      browserFamily: "Safari",
      referrerHost: "www.instagram.com",
      language: "pt-BR",
      utmSource: "instagram",
      isBot: false,
      visitorDayHash: "a".repeat(64),
    });
    expect(event).not.toHaveProperty("userAgent");
    expect(event).not.toHaveProperty("ipHash");
  });

  it("distingue link inexistente de link indisponível", async () => {
    const owner = await db.user.create({ data: { name: "Owner", email: "owner@vati.rocks", passwordHash: "hash" } });
    await db.shortLink.create({ data: { slug: "inativo", destinationUrl: "https://vati.rocks", ownerId: owner.id, active: false } });

    expect(await resolveShortLink(db, "inexistente")).toEqual({ status: "not-found" });
    expect(await resolveShortLink(db, "inativo")).toEqual({ status: "gone" });
  });
});
