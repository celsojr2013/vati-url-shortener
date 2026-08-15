import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import {
  buildShortUrl,
  generateSafeSlug,
  ShortLinkValidationError,
  validateCustomSlug,
  validateDestinationUrl,
} from "@/domain/short-links";
import type { Actor } from "./authorization";

type LinkInput = { destinationUrl: string; slug?: string; title?: string; expiresAt?: string };
type LinkPatchInput = Omit<Partial<LinkInput>, "title" | "expiresAt"> & {
  title?: string | null;
  expiresAt?: string | null;
};
type CreateLinkOptions = { shortUrlBase: string; random?: () => number };
type ShortLinkDb = Pick<Prisma.TransactionClient, "shortLink">;

function parseExpiresAt(value?: string) {
  const input = value?.trim();
  if (!input) return null;
  const expiresAt = new Date(input);
  if (Number.isNaN(expiresAt.getTime())) throw new ShortLinkValidationError("Informe uma data de expiração válida.");
  if (expiresAt <= new Date()) throw new ShortLinkValidationError("A data de expiração deve ser futura.");
  return expiresAt;
}

export async function createShortLink(
  db: ShortLinkDb,
  actor: Actor,
  input: LinkInput,
  options: CreateLinkOptions,
) {
  const destinationUrl = validateDestinationUrl(input.destinationUrl, options.shortUrlBase);
  const title = input.title?.trim() || null;
  const expiresAt = parseExpiresAt(input.expiresAt);
  let slug = input.slug?.trim() ? validateCustomSlug(input.slug) : generateSafeSlug(options.random);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const link = await db.shortLink.create({
        data: { slug, destinationUrl, title, expiresAt, ownerId: actor.id },
      });
      return { ...link, shortUrl: buildShortUrl(options.shortUrlBase, link.slug) };
    } catch (error) {
      if (input.slug?.trim() || !isUniqueConstraintError(error) || attempt === 4) throw error;
      slug = generateSafeSlug(options.random);
    }
  }
  throw new Error("Não foi possível gerar um slug disponível");
}

export async function updateShortLink(
  db: PrismaClient,
  actor: Actor,
  linkId: string,
  input: LinkInput,
  options: CreateLinkOptions,
) {
  const existing = await db.shortLink.findFirst({
    where: { id: linkId, deletedAt: null, ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }) },
    select: { id: true },
  });
  if (!existing) throw new Error("Link não encontrado");

  return db.shortLink.update({
    where: { id: existing.id },
    data: {
      destinationUrl: validateDestinationUrl(input.destinationUrl, options.shortUrlBase),
      title: input.title?.trim() || null,
      slug: validateCustomSlug(input.slug ?? ""),
      expiresAt: parseExpiresAt(input.expiresAt),
    },
  });
}

export async function patchShortLink(
  db: PrismaClient,
  actor: Actor,
  linkId: string,
  input: LinkPatchInput,
  options: CreateLinkOptions,
) {
  const existing = await db.shortLink.findFirst({
    where: { id: linkId, deletedAt: null, ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }) },
    select: { id: true },
  });
  if (!existing) throw new Error("Link não encontrado");

  return db.shortLink.update({
    where: { id: existing.id },
    data: {
      ...(input.destinationUrl !== undefined
        ? { destinationUrl: validateDestinationUrl(input.destinationUrl, options.shortUrlBase) }
        : {}),
      ...(input.title !== undefined ? { title: input.title?.trim() || null } : {}),
      ...(input.slug !== undefined ? { slug: validateCustomSlug(input.slug) } : {}),
      ...(input.expiresAt !== undefined
        ? { expiresAt: input.expiresAt === null ? null : parseExpiresAt(input.expiresAt) }
        : {}),
    },
  });
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function listShortLinks(db: PrismaClient, actor: Actor) {
  return db.shortLink.findMany({
    where: { deletedAt: null, ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }) },
    include: { owner: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function setShortLinkActive(db: PrismaClient, actor: Actor, linkId: string, active: boolean) {
  const existing = await db.shortLink.findFirst({
    where: { id: linkId, deletedAt: null, ...(actor.role === "ADMIN" ? {} : { ownerId: actor.id }) },
  });
  if (!existing) throw new Error("Link não encontrado");
  return db.shortLink.update({ where: { id: linkId }, data: { active } });
}
