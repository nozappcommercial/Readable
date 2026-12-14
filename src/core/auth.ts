import "server-only";
import { redirect } from "next/navigation";
import { getProfile } from "@/modules/onboarding/queries";

export type Role = "reader" | "editor" | "admin";

/** Blocca la pagina se l'utente non ha uno dei ruoli richiesti. */
export async function requireRole(...roles: Role[]) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (!roles.includes(profile.role as Role)) redirect("/libreria");
  return profile;
}
