import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { isApiDomain } from "@/config/data-source";

export const metadata: Metadata = {
  title: "Masuk — Sahabat Alfary",
  description: "Masuk ke dashboard Admin atau Mentor Sahabat Alfary.",
};

export default function LoginPage() {
  // Pada mode simulasi (auth belum memakai backend) tidak ada halaman login.
  if (!isApiDomain("auth")) redirect("/");

  return (
    <div className="flex min-h-dvh flex-col bg-surface font-sans text-ink">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-500 text-sm font-bold text-white shadow-sm shadow-brand-500/30">
            SA
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold text-ink">Sahabat Alfary</p>
            <p className="text-xs font-medium text-brand-600">Dashboard Admin &amp; Mentor</p>
          </div>
        </div>

        <section className="rounded-card border border-line/80 bg-white/80 p-6 shadow-glass sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Masuk</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Gunakan akun Admin atau Mentor yang terdaftar untuk membuka dashboard.
          </p>
          <div className="mt-6">
            <LoginForm />
          </div>
        </section>
      </main>
    </div>
  );
}
