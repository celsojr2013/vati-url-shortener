import argon2 from "argon2";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

const publicAccountSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(12).max(200),
  passwordConfirmation: z.string().min(1).max(200),
}).passthrough();

export async function createPublicAccount(db: PrismaClient, rawInput: unknown) {
  const input = publicAccountSchema.parse(rawInput);
  if (input.password !== input.passwordConfirmation) throw new Error("As senhas não conferem");

  try {
    return await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await argon2.hash(input.password, { type: argon2.argon2id }),
        role: "USER",
        active: false,
      },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      throw new Error("Não foi possível criar a conta");
    }
    throw error;
  }
}
