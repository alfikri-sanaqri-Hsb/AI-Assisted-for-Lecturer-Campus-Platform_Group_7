import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset Kata Sandi | Sahabat Alfary",
  description: "Atur ulang kata sandi akun Admin atau Mentor Sahabat Alfary.",
};

export default function ResetPasswordPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-4 sm:p-6">
      <div className="glass-container w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-brand-500 text-sm font-bold text-white shadow-sm shadow-brand-500/30">
            SA
          </span>
          <p className="pt-2 text-xs font-bold uppercase tracking-wider text-brand-600">
            Area Pengelola · Admin &amp; Mentor
          </p>
          <h1 className="text-xl font-bold text-ink">Reset Kata Sandi</h1>
          <p className="text-xs text-muted">
            Masukkan email akun Anda untuk menerima kode verifikasi 6 digit dan mengatur kata sandi baru.
          </p>
        </div>

        <ResetPasswordForm />
      </div>
    </main>
  );
}
