"use client";

import { LOGIN_PATH } from "@/lib/auth/access";
import { authService } from "@/lib/auth/auth-service";
import { useConfirmDialog } from "@/components/ui/app-feedback-provider";

export function LogoutButton() {
  const confirm = useConfirmDialog();

  async function handleLogout() {
    const ok = await confirm({
      title: "Keluar dari Dashboard?",
      message:
        "Sesi login Anda akan diakhiri dan Anda perlu masuk kembali untuk mengakses panel Sahabat Alfary.",
      confirmLabel: "Ya, Keluar",
      variant: "danger",
    });
    if (!ok) return;
    authService.logout();
    window.location.assign(LOGIN_PATH);
  }

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      className="w-full cursor-pointer rounded-xl border border-line/80 bg-white/80 px-3 py-2.5 text-left text-xs font-semibold text-ink transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      Keluar
    </button>
  );
}
