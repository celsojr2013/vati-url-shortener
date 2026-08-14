import { afterAll, beforeEach, describe, expect, it } from "vitest";
import argon2 from "argon2";
import { db } from "@/lib/db";
import { consumePasswordReset, createPasswordReset } from "./password-reset";

describe("redefinição de senha", () => {
  beforeEach(async () => {
    await db.passwordResetToken.deleteMany();
    await db.clickEvent.deleteMany();
    await db.shortLink.deleteMany();
    await db.user.deleteMany();
  });

  afterAll(async () => db.$disconnect());

  it("cria token de uso único armazenando apenas o hash", async () => {
    const user = await db.user.create({
      data: { name: "Pessoa", email: "pessoa@vati.rocks", passwordHash: "hash" },
    });
    const reset = await createPasswordReset(db, "PESSOA@VATI.ROCKS", {
      baseUrl: "http://localhost:3002",
      now: new Date("2030-01-01T12:00:00.000Z"),
    });

    expect(reset?.url).toContain("/reset-password?token=");
    const token = new URL(reset!.url).searchParams.get("token")!;
    const persisted = await db.passwordResetToken.findFirstOrThrow({ where: { userId: user.id } });
    expect(persisted.tokenHash).not.toBe(token);
    expect(persisted.expiresAt.toISOString()).toBe("2030-01-01T12:30:00.000Z");
  });

  it("troca a senha uma vez e rejeita token expirado ou reutilizado", async () => {
    const user = await db.user.create({
      data: { name: "Pessoa", email: "pessoa@vati.rocks", passwordHash: "hash" },
    });
    const now = new Date("2030-01-01T12:00:00.000Z");
    const reset = await createPasswordReset(db, user.email, { baseUrl: "http://localhost:3002", now });
    const token = new URL(reset!.url).searchParams.get("token")!;

    await consumePasswordReset(db, token, "nova-senha-super-segura", "nova-senha-super-segura", now);
    const updated = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await argon2.verify(updated.passwordHash, "nova-senha-super-segura")).toBe(true);
    await expect(consumePasswordReset(db, token, "outra-senha-super-segura", "outra-senha-super-segura", now))
      .rejects.toThrow("inválido ou expirado");
  });

  it("não cria registro para e-mail inexistente", async () => {
    expect(await createPasswordReset(db, "ausente@vati.rocks", { baseUrl: "http://localhost:3002" })).toBeNull();
    expect(await db.passwordResetToken.count()).toBe(0);
  });
});
