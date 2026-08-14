import argon2 from "argon2";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { requireAdmin, type Actor } from "./authorization";

const userInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(12).max(200),
  role: z.enum(["USER", "ADMIN"]),
});

export async function createManagedUser(db: PrismaClient, actor: Actor, rawInput: unknown) {
  requireAdmin(actor);
  const input = userInputSchema.parse(rawInput);
  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  return db.user.create({
    data: { name: input.name, email: input.email, passwordHash, role: input.role },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  });
}

export async function listUsers(db: PrismaClient, actor: Actor) {
  requireAdmin(actor);
  return db.user.findMany({
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function setUserActive(db: PrismaClient, actor: Actor, userId: string, active: boolean) {
  requireAdmin(actor);
  if (actor.id === userId && !active) throw new Error("Você não pode desativar sua própria conta");
  if (active) {
    return db.user.update({ where: { id: userId }, data: { active }, select: { id: true, active: true } });
  }

  return db.$transaction(async (tx) => {
    const target = await tx.user.findUnique({ where: { id: userId }, select: { role: true, active: true } });
    if (target?.role === "ADMIN" && target.active) {
      const activeAdmins = await tx.user.count({ where: { role: "ADMIN", active: true } });
      if (activeAdmins <= 1) throw new Error("Não é possível desativar o último administrador ativo");
    }
    return tx.user.update({ where: { id: userId }, data: { active: false }, select: { id: true, active: true } });
  }, { isolationLevel: "Serializable" });
}
