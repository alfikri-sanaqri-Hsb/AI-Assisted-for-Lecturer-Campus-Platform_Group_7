"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { request as fetchApi } from "@/lib/api/http";
import { LOGIN_PATH } from "@/lib/auth/access";

export function ResetPasswordForm() {
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Masukkan alamat email Admin atau Mentor yang valid.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setInfo(null);
    try {
      await fetchApi("/auth/password-reset/request", {
        method: "POST",
        auth: false,
        body: { email: cleaned },
      });
      setEmail(cleaned);
      setInfo(
        "Kode verifikasi 6 digit telah dikirim jika email terdaftar. Periksa kotak masuk atau folder spam Anda.",
      );
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim kode verifikasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.trim().length < 6) {
      setError("Masukkan kode verifikasi 6 digit dari email Anda.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setSubmitting(true);
    try {
      await fetchApi("/auth/password-reset/confirm", {
        method: "POST",
        auth: false,
        body: {
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        },
      });
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mereset kata sandi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "done") {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <svg className="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold text-ink">Kata Sandi Berhasil Diperbarui</h2>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Silakan masuk kembali ke Dashboard Admin atau Mentor menggunakan kata sandi baru Anda.
          </p>
        </div>
        <Link
          href={LOGIN_PATH}
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition-colors"
        >
          Kembali ke Halaman Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {info && (
        <p className="rounded-xl bg-brand-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-brand-900 ring-1 ring-brand-200/80">
          {info}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      )}

      {step === "request" ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-sm font-semibold text-ink">
              Email Akun Admin / Mentor
            </label>
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@sahabatalfary.id"
              disabled={submitting}
              className="w-full rounded-xl bg-white/85 px-3.5 py-3 text-sm text-ink ring-1 ring-line/80 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Mengirim kode..." : "Kirim Kode Verifikasi"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email-confirm" className="block text-xs font-semibold text-ink">
              Email Akun
            </label>
            <input
              id="reset-email-confirm"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-ink ring-1 ring-line/80 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-code" className="block text-xs font-semibold text-ink">
              Kode Verifikasi (6 Digit)
            </label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="Contoh: 123456"
              disabled={submitting}
              className="w-full rounded-xl bg-white/85 px-3.5 py-2.5 text-sm font-mono tracking-widest text-ink ring-1 ring-line/80 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-new-password" className="block text-xs font-semibold text-ink">
              Kata Sandi Baru (Minimal 8 Karakter)
            </label>
            <input
              id="reset-new-password"
              type="password"
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Masukkan kata sandi baru"
              disabled={submitting}
              className="w-full rounded-xl bg-white/85 px-3.5 py-2.5 text-sm text-ink ring-1 ring-line/80 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-confirm-password" className="block text-xs font-semibold text-ink">
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              id="reset-confirm-password"
              type="password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              disabled={submitting}
              className="w-full rounded-xl bg-white/85 px-3.5 py-2.5 text-sm text-ink ring-1 ring-line/80 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Menyimpan kata sandi..." : "Simpan Kata Sandi Baru"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("request");
              setError(null);
            }}
            className="w-full text-center text-xs font-semibold text-muted hover:text-brand-600 cursor-pointer"
          >
            Kirim ulang kode atau ganti email
          </button>
        </form>
      )}

      <div className="pt-2 text-center">
        <Link
          href={LOGIN_PATH}
          className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
        >
          &larr; Kembali ke Halaman Login
        </Link>
      </div>
    </div>
  );
}
