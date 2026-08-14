import type { PrismaClient } from "@/generated/prisma/client";

export type Actor = { id: string; role: "USER" | "ADMIN" };

export async function resolveActor(db: PrismaClient, userId: string): Promise<Actor> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, active: true },
  });
  if (!user?.active) throw new Error("Sessão inválida");
  return { id: user.id, role: user.role };
}

export function requireAdmin(actor: Actor) {
  if (actor.role !== "ADMIN") throw new Error("Acesso negado");
}
