"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createPublicAccount } from "@/services/public-accounts";

export type SignupState = { error?: string };

export async function signupAction(_: SignupState, formData: FormData): Promise<SignupState> {
  try {
    await createPublicAccount(db, {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      passwordConfirmation: formData.get("passwordConfirmation"),
    });
  } catch {
    return { error: "Não foi possível criar a conta. Revise os dados ou use outro e-mail." };
  }
  redirect("/login?pendingApproval=1");
}
