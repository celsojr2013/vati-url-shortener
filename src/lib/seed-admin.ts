import argon2 from "argon2";
import type { PrismaClient } from "@/generated/prisma/client";

type SeedAdminInput = {
  name?: string;
  email?: string;
  password?: string;
};

export async function seedAdmin(db: PrismaClient, input: SeedAdminInput) {
  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = input.password;

  if (!name && !email && !password) return { status: "skipped" as const };
  if (!name || !email || !password) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD devem ser informadas juntas");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD deve ter ao menos 12 caracteres");
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const admin = await db.user.upsert({
    where: { email },
    create: { name, email, passwordHash, role: "ADMIN", active: true },
    update: { name, passwordHash, role: "ADMIN", active: true },
    select: { id: true, email: true },
  });

  return { status: "seeded" as const, admin };
}
