import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Actor } from "./authorization";

export function serializeApiLink(link: {
  id: string;
  slug: string;
  destinationUrl: string;
  title: string | null;
  active: boolean;
  expiresAt: Date | null;
  ownerId: string;
  clickCount: bigint;
  lastClickedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}, shortUrlBase: string) {
  return {
    id: link.id,
    slug: link.slug,
    shortUrl: `${shortUrlBase.replace(/\/$/, "")}/${link.slug}`,
    destinationUrl: link.destinationUrl,
    title: link.title,
    active: link.active,
    expiresAt: link.expiresAt?.toISOString() ?? null,
    ownerId: link.ownerId,
    clickCount: link.clickCount.toString(),
    lastClickedAt: link.lastClickedAt?.toISOString() ?? null,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  };
}

export async function listApiLinks(
  db: PrismaClient,
  actor: Actor,
  input: { limit: number; cursor?: string },
  shortUrlBase: string,
) {
  const cursorId = input.cursor
    ? z.string().uuid().parse(Buffer.from(input.cursor, "base64url").toString("utf8"))
    : undefined;
  const links = await db.shortLink.findMany({
    where: { deletedAt: null, ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: input.limit + 1,
    ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
  });
  const hasMore = links.length > input.limit;
  const page = hasMore ? links.slice(0, input.limit) : links;
  return {
    data: page.map((link) => serializeApiLink(link, shortUrlBase)),
    meta: {
      limit: input.limit,
      nextCursor: hasMore && page.length > 0 ? Buffer.from(page.at(-1)!.id).toString("base64url") : null,
    },
  };
}

export async function getApiLink(db: PrismaClient, actor: Actor, linkId: string) {
  const link = await db.shortLink.findFirst({
    where: { id: linkId, deletedAt: null, ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }) },
  });
  if (!link) throw new Error("Link não encontrado");
  return link;
}

export async function deleteApiLink(db: PrismaClient, actor: Actor, linkId: string) {
  const link = await getApiLink(db, actor, linkId);
  return db.shortLink.update({ where: { id: link.id }, data: { deletedAt: new Date(), active: false } });
}
