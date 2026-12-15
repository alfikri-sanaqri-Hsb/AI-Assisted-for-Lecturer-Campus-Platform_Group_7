import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";

export const instant = false;

export default function MentorLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard role="mentor">
      <AppShell role="mentor">{children}</AppShell>
    </AuthGuard>
  );
}
