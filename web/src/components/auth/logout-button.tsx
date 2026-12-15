"use client";

import { useState } from "react";
import { LOGIN_PATH } from "@/lib/auth/access";
import { authService } from "@/lib/auth/auth-service";
import { ConfirmModal } from "@/components/ui/data-table/table-modal";

export function LogoutButton() {
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleLogout() {
    authService.logout();
    window.location.assign(LOGIN_PATH);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="w-full cursor-pointer rounded-lg border border-line/80 bg-white/70 px-3 py-2 text-left text-xs font-semibold text-ink transition-colors hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        Keluar
      </button>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleLogout}
        title="Keluar dari Dashboard?"
        message="Sesi login Anda akan diakhiri dan Anda perlu masuk kembali untuk mengakses panel Sahabat Alfary."
        confirmLabel="Ya, Keluar"
        confirmVariant="danger"
      />
    </>
  );
}
