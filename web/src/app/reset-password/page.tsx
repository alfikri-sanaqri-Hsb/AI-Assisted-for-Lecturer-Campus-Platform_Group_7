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
          <div className="mx-auto inline-flex items-center justify-center rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-brand-100/80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-web.jpeg"
              alt="Sahabat Alfary"
              className="h-9 w-auto object-contain"
            />
          </div>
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
