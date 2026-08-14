"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireActor, requireAdminActor } from "@/lib/current-actor";
import { createManagedUser, setUserActive } from "@/services/users";
import { createShortLink, setShortLinkActive, updateShortLink } from "@/services/short-links";

export async function createUserAction(formData: FormData) {
  const actor = await requireAdminActor();
  await createManagedUser(db, actor, {
    name: formData.get("name"), email: formData.get("email"),
    password: formData.get("password"), role: formData.get("role"),
  });
  revalidatePath("/dashboard/users");
  redirect("/dashboard/users");
}

export async function toggleUserAction(formData: FormData) {
  const actor = await requireAdminActor();
  await setUserActive(db, actor, String(formData.get("id")), formData.get("active") === "true");
  revalidatePath("/dashboard/users");
}

export async function createLinkAction(formData: FormData) {
  const actor = await requireActor();
  await createShortLink(db, actor, {
    destinationUrl: String(formData.get("destinationUrl") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    title: String(formData.get("title") ?? ""),
    expiresAt: String(formData.get("expiresAt") ?? ""),
  }, { shortUrlBase: process.env.SHORT_URL_BASE ?? "http://localhost:3002" });
  revalidatePath("/dashboard/links");
  redirect("/dashboard/links");
}

export async function updateLinkAction(formData: FormData) {
  const actor = await requireActor();
  await updateShortLink(db, actor, String(formData.get("id")), {
    destinationUrl: String(formData.get("destinationUrl") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    title: String(formData.get("title") ?? ""),
    expiresAt: String(formData.get("expiresAt") ?? ""),
  }, { shortUrlBase: process.env.SHORT_URL_BASE ?? "http://localhost:3002" });
  revalidatePath("/dashboard/links");
  redirect("/dashboard/links");
}

export async function toggleLinkAction(formData: FormData) {
  const actor = await requireActor();
  await setShortLinkActive(db, actor, String(formData.get("id")), formData.get("active") === "true");
  revalidatePath("/dashboard/links");
}
