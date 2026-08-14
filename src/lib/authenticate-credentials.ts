import argon2 from "argon2";
import type { PrismaClient } from "@/generated/prisma/client";

export type CredentialsInput = {
  email: string;
  password: string;
};

export async function authenticateCredentials(db: PrismaClient, credentials: CredentialsInput) {
  const email = credentials.email.trim().toLowerCase();
  if (!email || !credentials.password) return null;

  const user = await db.user.findUnique({ where: { email } });
  if (!user?.active) return null;
  if (!(await argon2.verify(user.passwordHash, credentials.password))) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
