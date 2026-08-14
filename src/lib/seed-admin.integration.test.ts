import argon2 from "argon2";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { seedAdmin } from "@/lib/seed-admin";

describe("seed do primeiro administrador", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });

  afterAll(async () => db.$disconnect());

  it("não cria conta sem configuração explícita", async () => {
    expect(await seedAdmin(db, {})).toEqual({ status: "skipped" });
    expect(await db.user.count()).toBe(0);
  });

  it("é idempotente e guarda a senha com Argon2id", async () => {
    const input = {
      name: "Admin Vati",
      email: "ADMIN@VATI.ROCKS",
      password: "senha-segura-de-teste",
    };

    await seedAdmin(db, input);
    await seedAdmin(db, input);

    const admins = await db.user.findMany();
    expect(admins).toHaveLength(1);
    expect(admins[0]).toMatchObject({ email: "admin@vati.rocks", role: "ADMIN", active: true });
    expect(admins[0].passwordHash).not.toBe(input.password);
    expect(await argon2.verify(admins[0].passwordHash, input.password)).toBe(true);
  });
});
