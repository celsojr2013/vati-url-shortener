import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { getClickAnalytics } from "./click-analytics";

describe("analytics de cliques", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });
  afterAll(async () => db.$disconnect());

  it("agrega somente os links visíveis ao proprietário", async () => {
    const owner = await db.user.create({ data: { name: "Owner", email: "analytics-owner@vati.rocks", passwordHash: "hash" } });
    const other = await db.user.create({ data: { name: "Other", email: "analytics-other@vati.rocks", passwordHash: "hash" } });
    const link = await db.shortLink.create({
      data: { slug: "analytics", destinationUrl: "https://vati.rocks", ownerId: owner.id, clickCount: 4n },
    });
    const otherLink = await db.shortLink.create({
      data: { slug: "analytics-other", destinationUrl: "https://example.com", ownerId: other.id, clickCount: 10n },
    });
    await db.clickEvent.createMany({
      data: [
        {
          shortLinkId: link.id,
          countryCode: "BR",
          regionCode: "SP",
          deviceType: "MOBILE",
          osFamily: "iOS",
          browserFamily: "Safari",
          referrerHost: "instagram.com",
          utmCampaign: "verao",
          visitorDayHash: "a".repeat(64),
        },
        {
          shortLinkId: link.id,
          countryCode: "BR",
          regionCode: "RJ",
          deviceType: "MOBILE",
          osFamily: "Android",
          browserFamily: "Chrome",
          referrerHost: "instagram.com",
          utmCampaign: "verao",
          visitorDayHash: "a".repeat(64),
        },
        {
          shortLinkId: link.id,
          countryCode: "US",
          deviceType: "BOT",
          browserFamily: "Bot",
          isBot: true,
          visitorDayHash: "b".repeat(64),
        },
        { shortLinkId: otherLink.id, countryCode: "PT", deviceType: "DESKTOP" },
      ],
    });

    const analytics = await getClickAnalytics(db, { id: owner.id, role: "USER" }, { linkId: link.id });

    expect(analytics.summary).toEqual({
      totalClicks: 4n,
      analyzedClicks: 3,
      humanClicks: 2,
      botClicks: 1,
      uniqueVisitors: 1,
    });
    expect(analytics.countries).toEqual([
      { label: "BR", count: 2 },
      { label: "US", count: 1 },
    ]);
    expect(analytics.regions).toEqual([
      { label: "RJ", count: 1 },
      { label: "SP", count: 1 },
    ]);
    expect(analytics.devices[0]).toEqual({ label: "MOBILE", count: 2 });
    expect(analytics.referrers).toEqual([{ label: "instagram.com", count: 2 }]);
    expect(analytics.campaigns).toEqual([{ label: "verao", count: 2 }]);
  });

  it("impede consultar um link de outro proprietário e permite visão global ao admin", async () => {
    const owner = await db.user.create({ data: { name: "Owner", email: "scope-owner@vati.rocks", passwordHash: "hash" } });
    const admin = await db.user.create({ data: { name: "Admin", email: "scope-admin@vati.rocks", passwordHash: "hash", role: "ADMIN" } });
    const link = await db.shortLink.create({
      data: { slug: "scope-analytics", destinationUrl: "https://vati.rocks", ownerId: owner.id, clickCount: 2n },
    });

    await expect(
      getClickAnalytics(db, { id: admin.id, role: "USER" }, { linkId: link.id }),
    ).rejects.toThrow("Link não encontrado");
    expect((await getClickAnalytics(db, { id: admin.id, role: "ADMIN" })).summary.totalClicks).toBe(2n);
  });
});
