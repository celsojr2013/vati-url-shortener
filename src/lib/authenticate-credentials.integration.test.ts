import argon2 from "argon2";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { authenticateCredentials } from "@/lib/authenticate-credentials";

describe("autenticação por credenciais", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();

    await db.user.create({
      data: {
        name: "Admin Vati",
        email: "admin@vati.rocks",
        passwordHash: await argon2.hash("senha-segura-de-teste", { type: argon2.argon2id }),
        role: "ADMIN",
      },
    });
  });

  afterAll(async () => db.$disconnect());

  it("autentica conta ativa sem expor o hash", async () => {
    const user = await authenticateCredentials(db, {
      email: " ADMIN@VATI.ROCKS ",
      password: "senha-segura-de-teste",
    });

    expect(user).toMatchObject({ name: "Admin Vati", email: "admin@vati.rocks", role: "ADMIN" });
    expect(user).not.toHaveProperty("passwordHash");
  });

  it.each([
    ["admin@vati.rocks", "senha-incorreta"],
    ["inexistente@vati.rocks", "senha-segura-de-teste"],
  ])("rejeita credenciais inválidas", async (email, password) => {
    expect(await authenticateCredentials(db, { email, password })).toBeNull();
  });

  it("rejeita usuário inativo", async () => {
    await db.user.update({ where: { email: "admin@vati.rocks" }, data: { active: false } });

    expect(
      await authenticateCredentials(db, {
        email: "admin@vati.rocks",
        password: "senha-segura-de-teste",
      }),
    ).toBeNull();
  });
});
