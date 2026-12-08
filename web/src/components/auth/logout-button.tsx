"use client";

import { useRouter } from "next/navigation";
import { LOGIN_PATH } from "@/lib/auth/access";
import { authService } from "@/lib/auth/auth-service";

export function LogoutButton() {
  const router = useRouter();

  function handleLogout() {
    authService.logout();
    router.replace(LOGIN_PATH);
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="w-full rounded-lg border border-line/80 bg-white/70 px-3 py-2 text-left text-xs font-semibold text-ink transition-colors hover:bg-white hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      Keluar
    </button>
  );
}
