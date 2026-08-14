"use server";

import { db } from "@/lib/db";
import { consumePasswordReset } from "@/services/password-reset";

export type ResetPasswordState = { error?: string; success?: boolean };

export async function resetPasswordAction(
  _: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  try {
    await consumePasswordReset(
      db,
      String(formData.get("token") ?? ""),
      String(formData.get("password") ?? ""),
      String(formData.get("passwordConfirmation") ?? ""),
    );
    return { success: true };
  } catch {
    return { error: "O link é inválido ou expirou, ou os dados da nova senha não são válidos." };
  }
}
