"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/current-actor";
import { ApiKeyInputError, createApiKey, revokeApiKey } from "@/services/api-keys";

export type CreateApiKeyState = { token?: string; error?: string };

export async function createApiKeyAction(
  _: CreateApiKeyState,
  formData: FormData,
): Promise<CreateApiKeyState> {
  try {
    const actor = await requireActor();
    const scopes = formData.getAll("scopes").map(String);
    const created = await createApiKey(db, actor, {
      name: formData.get("name"),
      scopes,
      expiresAt: String(formData.get("expiresAt") ?? "") || undefined,
    });
    revalidatePath("/dashboard/api-keys");
    return { token: created.token };
  } catch (error) {
    if (error instanceof ApiKeyInputError) return { error: error.message };
    if (error instanceof ZodError) return { error: error.issues[0]?.message ?? "Dados inválidos" };
    console.error("Não foi possível criar a chave de API", error);
    return { error: "Não foi possível criar a chave" };
  }
}

export async function revokeApiKeyAction(formData: FormData) {
  const actor = await requireActor();
  await revokeApiKey(db, actor, String(formData.get("id") ?? ""));
  revalidatePath("/dashboard/api-keys");
}
