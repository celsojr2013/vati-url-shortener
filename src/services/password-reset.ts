import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

const passwordSchema = z.string().min(12).max(200);

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

type CreateResetOptions = { baseUrl: string; now?: Date };

export async function createPasswordReset(db: PrismaClient, rawEmail: string, options: CreateResetOptions) {
  const email = z.string().trim().toLowerCase().email().parse(rawEmail);
  const user = await db.user.findUnique({ where: { email }, select: { id: true, active: true } });
  if (!user?.active) return null;

  const token = randomBytes(32).toString("base64url");
  const now = options.now ?? new Date();
  const expiresAt = new Date(now.getTime() + 30 * 60_000);

  await db.$transaction([
    db.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    db.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt, createdAt: now },
    }),
  ]);

  const url = new URL("/reset-password", options.baseUrl);
  url.searchParams.set("token", token);
  return { url: url.toString(), expiresAt };
}

export async function consumePasswordReset(
  db: PrismaClient,
  token: string,
  password: string,
  passwordConfirmation: string,
  now = new Date(),
) {
  const validPassword = passwordSchema.parse(password);
  if (validPassword !== passwordConfirmation) throw new Error("As senhas não conferem");
  const tokenHash = hashToken(token);

  return db.$transaction(async (tx) => {
    const reset = await tx.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (!reset || reset.usedAt || reset.expiresAt <= now) throw new Error("Token inválido ou expirado");

    const consumed = await tx.passwordResetToken.updateMany({
      where: { id: reset.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) throw new Error("Token inválido ou expirado");

    const passwordHash = await argon2.hash(validPassword, { type: argon2.argon2id });
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.passwordResetToken.updateMany({
      where: { userId: reset.userId, usedAt: null },
      data: { usedAt: now },
    });
    return { success: true as const };
  }, { isolationLevel: "Serializable" });
}
