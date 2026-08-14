import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { Actor } from "@/services/authorization";
import { resolveActor } from "@/services/authorization";

export async function requireActor(): Promise<Actor> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  try {
    return await resolveActor(db, session.user.id);
  } catch {
    redirect("/login");
  }
}

export async function requireAdminActor() {
  const actor = await requireActor();
  if (actor.role !== "ADMIN") redirect("/dashboard/links");
  return actor;
}
