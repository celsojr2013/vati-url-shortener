import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { Actor } from "./authorization";

type AnalyticsOptions = { linkId?: string };
type Ranking = { label: string; count: number }[];

type GroupRow = { _count: { _all: number }; [key: string]: unknown };

function ranking(rows: GroupRow[], field: string): Ranking {
  return rows
    .flatMap((row) => (typeof row[field] === "string" ? [{ label: row[field] as string, count: row._count._all }] : []))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label))
    .slice(0, 10);
}

export async function getClickAnalytics(db: PrismaClient, actor: Actor, options: AnalyticsOptions = {}) {
  const visibleLinkWhere: Prisma.ShortLinkWhereInput = {
    deletedAt: null,
    ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }),
    ...(options.linkId ? { id: options.linkId } : {}),
  };

  if (options.linkId && !(await db.shortLink.findFirst({ where: visibleLinkWhere, select: { id: true } }))) {
    throw new Error("Link não encontrado");
  }

  const eventWhere: Prisma.ClickEventWhereInput = { shortLink: visibleLinkWhere };
  const [
    clicks,
    analyzedClicks,
    botClicks,
    uniqueVisitors,
    countryRows,
    regionRows,
    deviceRows,
    browserRows,
    osRows,
    referrerRows,
    campaignRows,
  ] = await Promise.all([
    db.shortLink.aggregate({ where: visibleLinkWhere, _sum: { clickCount: true } }),
    db.clickEvent.count({ where: eventWhere }),
    db.clickEvent.count({ where: { ...eventWhere, isBot: true } }),
    db.clickEvent.findMany({
      where: { ...eventWhere, isBot: false, visitorDayHash: { not: null } },
      distinct: ["visitorDayHash"],
      select: { visitorDayHash: true },
    }),
    db.clickEvent.groupBy({
      by: ["countryCode"],
      where: { ...eventWhere, countryCode: { not: null } },
      _count: { _all: true },
    }),
    db.clickEvent.groupBy({
      by: ["regionCode"],
      where: { ...eventWhere, regionCode: { not: null } },
      _count: { _all: true },
    }),
    db.clickEvent.groupBy({ by: ["deviceType"], where: eventWhere, _count: { _all: true } }),
    db.clickEvent.groupBy({
      by: ["browserFamily"],
      where: { ...eventWhere, browserFamily: { not: null } },
      _count: { _all: true },
    }),
    db.clickEvent.groupBy({
      by: ["osFamily"],
      where: { ...eventWhere, osFamily: { not: null } },
      _count: { _all: true },
    }),
    db.clickEvent.groupBy({
      by: ["referrerHost"],
      where: { ...eventWhere, referrerHost: { not: null } },
      _count: { _all: true },
    }),
    db.clickEvent.groupBy({
      by: ["utmCampaign"],
      where: { ...eventWhere, utmCampaign: { not: null } },
      _count: { _all: true },
    }),
  ]);

  return {
    summary: {
      totalClicks: clicks._sum.clickCount ?? 0n,
      analyzedClicks,
      humanClicks: analyzedClicks - botClicks,
      botClicks,
      uniqueVisitors: uniqueVisitors.length,
    },
    countries: ranking(countryRows as GroupRow[], "countryCode"),
    regions: ranking(regionRows as GroupRow[], "regionCode"),
    devices: ranking(deviceRows as GroupRow[], "deviceType"),
    browsers: ranking(browserRows as GroupRow[], "browserFamily"),
    operatingSystems: ranking(osRows as GroupRow[], "osFamily"),
    referrers: ranking(referrerRows as GroupRow[], "referrerHost"),
    campaigns: ranking(campaignRows as GroupRow[], "utmCampaign"),
  };
}
