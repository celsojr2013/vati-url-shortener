import type { PrismaClient } from "@/generated/prisma/client";

export async function resolveShortLink(db: PrismaClient, slug: string) {
  const link = await db.shortLink.findUnique({ where: { slug } });
  if (!link || link.deletedAt) return { status: "not-found" as const };
  const now = new Date();
  if (!link.active || (link.expiresAt && link.expiresAt <= now)) return { status: "gone" as const };

  const updated = await db.shortLink.updateMany({
    where: {
      id: link.id,
      active: true,
      deletedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    data: { clickCount: { increment: 1 }, lastClickedAt: new Date() },
  });
  if (updated.count === 0) {
    const current = await db.shortLink.findUnique({ where: { id: link.id }, select: { deletedAt: true } });
    return current?.deletedAt ? { status: "not-found" as const } : { status: "gone" as const };
  }
  return { status: "found" as const, destinationUrl: link.destinationUrl };
}
