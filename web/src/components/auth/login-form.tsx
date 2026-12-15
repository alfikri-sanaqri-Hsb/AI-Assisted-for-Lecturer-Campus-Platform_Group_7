"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiRequestError } from "@/lib/api/errors";
import { authService } from "@/lib/auth/auth-service";
import { sessionStore } from "@/lib/auth/session";
import { ROLE_META, type Role } from "@/lib/roles";

const inputClass =
  "w-full rounded-xl border border-line bg-white py-3 pl-11 pr-12 text-sm text-ink placeholder:text-slate-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70";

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
      <p role="status" className="flex min-h-52 items-center justify-center gap-3 text-sm font-medium text-muted">
        <span className="size-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-hidden="true" />
        Memeriksa sesi…
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
          Email
        </label>
        <div className="relative">
          <svg className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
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
            onChange={(event) => { setEmail(event.target.value); setError(null); }}
            disabled={submitting}
            placeholder="nama@contoh.com"
            aria-describedby={error ? "login-error" : undefined}
            aria-invalid={Boolean(error)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
          Kata sandi
        </label>
        <div className="relative">
          <svg className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="4" y="10" width="16" height="11" rx="2.5" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
          </svg>
          <input
            id="login-password"
            name="password"
            type={passwordVisible ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => { setPassword(event.target.value); setError(null); }}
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
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-slate-400 transition hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 disabled:cursor-not-allowed"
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
      </div>

      {error ? (
        <p id="login-error" role="alert" className="flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-5 text-red-700">
          <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5m0 3h.01" />
          </svg>
          <span>{error}</span>
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-brand-600/20 transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-wait disabled:bg-brand-400"
      >
        {submitting ? (
          <>
            <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
            Memeriksa akun…
          </>
        ) : (
          <>
            Masuk ke dashboard
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </>
        )}
      </button>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted">Lupa kata sandi akun?</span>
        <Link
          href="/reset-password"
          className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
        >
          Reset Kata Sandi &rarr;
        </Link>
      </div>

      <p className="text-center text-xs leading-5 text-muted">
        Gunakan akun Admin atau Mentor yang telah terdaftar.
      </p>
    </form>
  );
}
