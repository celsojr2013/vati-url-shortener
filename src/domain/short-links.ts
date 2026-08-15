const BASE62 = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export class ShortLinkValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShortLinkValidationError";
  }
}
const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "login",
  "logout",
  "signup",
  "forgot-password",
  "reset-password",
  "dashboard",
  "health",
  "favicon.ico",
]);

export function generateSlug(random: () => number = Math.random, length = 5) {
  return Array.from({ length }, () => BASE62[Math.floor(random() * BASE62.length)]).join("");
}

export function generateSafeSlug(random: () => number = Math.random, length = 5) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const slug = generateSlug(random, length);
    if (!RESERVED_SLUGS.has(slug.toLowerCase())) return slug;
  }
  throw new Error("Não foi possível gerar um slug não reservado.");
}

export function validateCustomSlug(input: string) {
  const slug = input.trim();
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(slug)) {
    throw new ShortLinkValidationError("O slug deve ter entre 3 e 64 caracteres: letras, números, - ou _.");
  }
  if (RESERVED_SLUGS.has(slug.toLowerCase())) throw new ShortLinkValidationError("Este slug é reservado.");
  return slug;
}

export function validateDestinationUrl(input: string, shortUrlBase: string) {
  let destination: URL;
  let shortBase: URL;
  try {
    destination = new URL(input.trim());
    shortBase = new URL(shortUrlBase);
  } catch {
    throw new ShortLinkValidationError("Informe uma URL válida.");
  }
  if (!["http:", "https:"].includes(destination.protocol)) {
    throw new ShortLinkValidationError("A URL deve usar HTTP ou HTTPS.");
  }
  if (destination.host.toLowerCase() === shortBase.host.toLowerCase()) {
    throw new ShortLinkValidationError("A URL de destino não pode apontar para o próprio encurtador.");
  }
  return destination.toString();
}

export function buildShortUrl(base: string, slug: string) {
  return `${base.replace(/\/+$/, "")}/${slug}`;
}
