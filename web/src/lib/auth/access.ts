import { ROLE_META, type Role } from "@/lib/roles";
import type { Session } from "./session";

export const LOGIN_PATH = "/login";

export type AccessDecision =
  | { action: "allow" }
  | { action: "redirect"; to: string };

/**
 * Keputusan akses untuk TAMPILAN saja. Otorisasi sungguhan tetap di backend
 * (token siswa/mentor ke endpoint admin dijawab 403).
 */
export function decideAccess(
  session: Pick<Session, "role"> | null,
  role: Role,
): AccessDecision {
  if (!session) return { action: "redirect", to: LOGIN_PATH };
  if (session.role !== role) {
    return { action: "redirect", to: ROLE_META[session.role].dashboardHref };
  }
  return { action: "allow" };
}
