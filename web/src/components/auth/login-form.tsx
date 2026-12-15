"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiRequestError } from "@/lib/api/errors";
import { authService } from "@/lib/auth/auth-service";
import { sessionStore } from "@/lib/auth/session";
import { ROLE_META, type Role } from "@/lib/roles";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3.5 pl-11 pr-12 text-sm text-[#0F2A5A] placeholder:text-slate-400 transition-all focus:border-[#1E40AF] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#1E40AF]/12 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70";

function getLoginError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === "UNVERIFIED_API_BASE_URL") {
      return "Alamat Backend belum dikonfirmasi untuk Sahabat Alfary. Login dibatalkan demi keamanan.";
    }
    if (error.status === 401) {
      return "Email atau kata sandi tidak cocok. Periksa kembali lalu coba lagi.";
    }
    if (error.status === 403) {
      return "Akun ini belum memiliki akses ke Dashboard Admin & Mentor.";
    }
    if (error.status === 0) {
      return "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
    }
    if (error.status >= 500) {
      return "Server sedang mengalami kendala. Silakan coba beberapa saat lagi.";
    }
  }
  return "Login belum berhasil. Periksa informasi Anda dan coba lagi.";
}

const readSessionRole = (): Role | "none" => sessionStore.get()?.role ?? "none";
const readServerRole = (): "loading" => "loading";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const sessionRole = useSyncExternalStore(sessionStore.subscribe, readSessionRole, readServerRole);

  useEffect(() => {
    if (sessionRole === "admin" || sessionRole === "mentor") {
      router.replace(ROLE_META[sessionRole].dashboardHref);
      return;
    }
    if (sessionRole === "none") {
      const timer = window.setTimeout(() => setSubmitting(false), 0);
      return () => window.clearTimeout(timer);
    }
  }, [router, sessionRole]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Masukkan email dan kata sandi untuk melanjutkan.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Masukkan alamat email dengan format yang benar.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const session = await authService.login(cleanEmail, password);
      router.replace(ROLE_META[session.role].dashboardHref);
    } catch (requestError) {
      setError(getLoginError(requestError));
      setSubmitting(false);
    }
  }

  if (sessionRole === "loading") {
    return (
      <p role="status" className="flex min-h-48 items-center justify-center gap-3 text-sm font-medium text-slate-500">
        <span className="size-5 animate-spin rounded-full border-2 border-blue-200 border-t-[#1E40AF]" aria-hidden="true" />
        Memeriksa sesi…
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="animate-fadeInUp space-y-2" style={{ animationDelay: "150ms" }}>
        <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
          Email
        </label>
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m4 7 8 6 8-6" />
          </svg>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            disabled={submitting}
            placeholder="nama@sahabatalfary.id"
            aria-describedby={error ? "login-error" : undefined}
            aria-invalid={Boolean(error)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="animate-fadeInUp space-y-2" style={{ animationDelay: "180ms" }}>
        <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
          Password
        </label>
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <rect x="4" y="10" width="16" height="11" rx="2.5" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
          </svg>
          <input
            id="login-password"
            name="password"
            type={passwordVisible ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError(null);
            }}
            disabled={submitting}
            placeholder="Masukkan kata sandi"
            aria-describedby={error ? "login-error" : undefined}
            aria-invalid={Boolean(error)}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setPasswordVisible((visible) => !visible)}
            disabled={submitting}
            aria-label={passwordVisible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={passwordVisible}
            className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-r-xl text-slate-400 transition hover:text-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E40AF] disabled:cursor-not-allowed"
          >
            {passwordVisible ? (
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5 0 8.5 4.3 9.5 6-.4.7-1.3 1.9-2.7 3M6.2 6.2C4.1 7.5 2.8 9.5 2.5 11c1 1.7 4.5 6 9.5 6 1 0 1.9-.2 2.7-.5" />
              </svg>
            ) : (
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="2.5" />
              </svg>
            )}
          </button>
        </div>

        <div className="flex justify-end pt-0.5">
          <Link
            href="/reset-password"
            className="text-xs font-semibold text-[#1E40AF] transition-colors hover:text-[#0F2A5A] hover:underline"
          >
            Lupa Password?
          </Link>
        </div>
      </div>

      {error ? (
        <p
          id="login-error"
          role="alert"
          className="animate-scaleIn flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-5 text-rose-700"
        >
          <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5m0 3h.01" />
          </svg>
          <span>{error}</span>
        </p>
      ) : null}

      <div className="animate-fadeInUp pt-1" style={{ animationDelay: "220ms" }}>
        <button
          type="submit"
          disabled={submitting}
          className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#2563EB] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1E40AF]/25 transition-all hover:-translate-y-0.5 hover:from-[#0F2A5A] hover:to-[#1E40AF] hover:shadow-xl hover:shadow-[#0F2A5A]/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
              Memeriksa akun…
            </>
          ) : (
            <>
              Masuk
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
