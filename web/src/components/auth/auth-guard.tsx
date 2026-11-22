"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { isApiDomain } from "@/config/data-source";
import { setUnauthorizedHandler } from "@/lib/api/http";
import { decideAccess, LOGIN_PATH } from "@/lib/auth/access";
import { sessionStore } from "@/lib/auth/session";
import type { Role } from "@/lib/roles";

type SessionState = Role | "none" | "loading";

// Sesi hanya berubah lewat login/logout yang selalu diikuti navigasi, jadi tidak ada event untuk disubscribe.
const subscribeNever = () => () => {};
const readSessionState = (): SessionState => sessionStore.get()?.role ?? "none";
const readServerState = (): SessionState => "loading";

/**
 * Penjaga rute untuk tampilan. Pada mode simulasi (auth belum memakai backend)
 * komponen ini meneruskan children tanpa pemeriksaan.
 */
export function AuthGuard({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter();
  const enabled = isApiDomain("auth");
  const state = useSyncExternalStore(subscribeNever, readSessionState, readServerState);

  const decision =
    enabled && state !== "loading"
      ? decideAccess(state === "none" ? null : { role: state }, role)
      : null;
  const redirectTo = decision?.action === "redirect" ? decision.to : null;

  useEffect(() => {
    if (!enabled) return;
    // 401 dari backend: sesi tidak berlaku lagi, kembali ke halaman login.
    setUnauthorizedHandler(() => {
      sessionStore.clear();
      router.replace(LOGIN_PATH);
    });
    return () => setUnauthorizedHandler(null);
  }, [enabled, router]);

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (!enabled || decision?.action === "allow") return <>{children}</>;

  return (
    <p role="status" className="grid min-h-dvh place-items-center bg-surface text-sm text-muted">
      Memeriksa sesi…
    </p>
  );
}
