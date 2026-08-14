"use server";

import { db } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/password-reset-email";
import { createPasswordReset } from "@/services/password-reset";

export type ForgotPasswordState = { submitted?: boolean; developmentUrl?: string };

export async function forgotPasswordAction(
  _: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  try {
    const email = String(formData.get("email") ?? "");
    const baseUrl = process.env.APP_URL ?? "http://localhost:3002";
    const reset = await createPasswordReset(db, email, { baseUrl });
    const showDevelopmentLink = process.env.PASSWORD_RESET_DEV_LINK === "true";

    if (reset && !showDevelopmentLink) {
      await sendPasswordResetEmail({ to: email.trim().toLowerCase(), resetUrl: reset.url });
    }
    return {
      submitted: true,
      developmentUrl: showDevelopmentLink ? reset?.url : undefined,
    };
  } catch {
    return { submitted: true };
  }
}
