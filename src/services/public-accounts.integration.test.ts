import { afterAll, beforeEach, describe, expect, it } from "vitest";
import argon2 from "argon2";
import { db } from "@/lib/db";
import { createPublicAccount } from "./public-accounts";

describe("cadastro público", () => {
  beforeEach(async () => {
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });

  afterAll(async () => db.$disconnect());

  it("cria somente usuário comum com e-mail normalizado e senha Argon2id", async () => {
    const created = await createPublicAccount(db, {
      name: "Nova Pessoa",
      email: " NOVA@VATI.ROCKS ",
      password: "uma-senha-bem-segura",
      passwordConfirmation: "uma-senha-bem-segura",
      role: "ADMIN",
      active: true,
    });

    expect(created).toMatchObject({ email: "nova@vati.rocks", role: "USER", active: false });
    const persisted = await db.user.findUniqueOrThrow({ where: { id: created.id } });
    expect(await argon2.verify(persisted.passwordHash, "uma-senha-bem-segura")).toBe(true);
  });

  it("rejeita confirmação divergente e e-mail duplicado", async () => {
    await expect(createPublicAccount(db, {
      name: "Pessoa",
      email: "pessoa@vati.rocks",
      password: "uma-senha-bem-segura",
      passwordConfirmation: "outra-senha-bem-segura",
    })).rejects.toThrow("não conferem");

    await createPublicAccount(db, {
      name: "Pessoa",
      email: "pessoa@vati.rocks",
      password: "uma-senha-bem-segura",
      passwordConfirmation: "uma-senha-bem-segura",
    });
    await expect(createPublicAccount(db, {
      name: "Outra Pessoa",
      email: "PESSOA@VATI.ROCKS",
      password: "outra-senha-bem-segura",
      passwordConfirmation: "outra-senha-bem-segura",
    })).rejects.toThrow("Não foi possível criar a conta");
  });
});
