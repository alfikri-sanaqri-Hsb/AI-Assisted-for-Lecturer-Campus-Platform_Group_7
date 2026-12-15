"use client";

import { LOGIN_PATH } from "@/lib/auth/access";
import { authService } from "@/lib/auth/auth-service";
import { useConfirmDialog } from "@/components/ui/app-feedback-provider";

function LogOutDoorIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function LogoutButton({ variant = "sidebar" }: { variant?: "sidebar" | "navbar" }) {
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

  if (variant === "navbar") {
    return (
      <button
        type="button"
        onClick={() => void handleLogout()}
        title="Keluar dari Dashboard"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 shadow-2xs transition-all hover:border-rose-600 hover:bg-rose-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
      >
        <LogOutDoorIcon className="size-4 shrink-0" />
        <span className="hidden sm:inline">Keluar</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600 shadow-2xs transition-all hover:border-rose-600 hover:bg-rose-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
    >
      <LogOutDoorIcon className="size-4 shrink-0" />
      <span>Keluar</span>
    </button>
  );
}
