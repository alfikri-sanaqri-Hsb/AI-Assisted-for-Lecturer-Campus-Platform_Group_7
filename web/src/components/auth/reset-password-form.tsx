"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { request as fetchApi } from "@/lib/api/http";
import { LOGIN_PATH } from "@/lib/auth/access";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-11 pr-11 text-sm text-[#0F2A5A] placeholder:text-slate-400 transition-all focus:border-[#1E40AF] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#1E40AF]/12 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70";

const STEPS = [
  { id: 1, key: "email", label: "Email" },
  { id: 2, key: "otp", label: "Kode OTP" },
  { id: 3, key: "password", label: "Password Baru" },
] as const;

export function ResetPasswordForm() {
  const [step, setStep] = useState<"email" | "otp" | "password" | "done">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const activeStepNumber =
    step === "email" ? 1 : step === "otp" ? 2 : step === "password" ? 3 : 4;

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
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
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim kode verifikasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.trim().length < 6) {
      setError("Masukkan kode verifikasi 6 digit dari email Anda.");
      return;
    }
    setSubmitting(true);
    try {
      await fetchApi("/auth/password-reset/verify", {
        method: "POST",
        auth: false,
        body: {
          email: email.trim().toLowerCase(),
          code: code.trim(),
        },
      });
      setInfo("Kode OTP terverifikasi. Silakan buat kata sandi baru Anda.");
      setStep("password");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode OTP tidak valid atau kedaluwarsa.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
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
      <div className="animate-scaleIn space-y-5 text-center py-2">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <svg className="size-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-[#0F2A5A]">Kata Sandi Berhasil Diperbarui</h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
            Silakan masuk kembali ke Dashboard Admin atau Mentor menggunakan kata sandi baru Anda.
          </p>
        </div>
        <Link
          href={LOGIN_PATH}
          className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#2563EB] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1E40AF]/25 transition-all hover:-translate-y-0.5 hover:from-[#0F2A5A] hover:to-[#1E40AF]"
        >
          Kembali ke Halaman Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Indikator 3 Langkah */}
      <ol className="grid grid-cols-3 gap-2" aria-label="Langkah reset kata sandi">
        {STEPS.map((s) => {
          const isCompleted = activeStepNumber > s.id;
          const isCurrent = activeStepNumber === s.id;
          return (
            <li
              key={s.key}
              className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                isCurrent
                  ? "border-[#1E40AF] bg-blue-50/80 text-[#0F2A5A]"
                  : isCompleted
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                    : "border-slate-200 bg-slate-50/60 text-slate-400"
              }`}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                  isCurrent
                    ? "bg-[#1E40AF] text-white"
                    : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-500"
                }`}
              >
                {isCompleted ? "✓" : s.id}
              </span>
              <span className="truncate">{s.label}</span>
            </li>
          );
        })}
      </ol>

      {info ? (
        <p className="animate-fadeInUp rounded-xl border border-blue-200 bg-blue-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-[#0F2A5A]">
          {info}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="animate-scaleIn flex gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          <span>{error}</span>
        </p>
      ) : null}

      {step === "email" && (
        <form onSubmit={handleRequestCode} className="animate-fadeInUp space-y-4">
          <div className="space-y-2">
            <label htmlFor="reset-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Email Akun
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
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="admin@sahabatalfary.id"
                disabled={submitting}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#2563EB] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1E40AF]/25 transition-all hover:-translate-y-0.5 hover:from-[#0F2A5A] hover:to-[#1E40AF] disabled:translate-y-0 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                Mengirim Kode OTP…
              </>
            ) : (
              "Kirim Kode Verifikasi"
            )}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="animate-fadeInUp space-y-4">
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 border border-slate-200/80">
            Email tujuan: <strong className="text-[#0F2A5A]">{email}</strong>
          </div>

          <div className="space-y-2">
            <label htmlFor="reset-code" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Kode Verifikasi (6 Digit)
            </label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, ""));
                setError(null);
              }}
              placeholder="000000"
              disabled={submitting}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3.5 text-center font-mono text-xl font-bold tracking-[0.45em] text-[#0F2A5A] placeholder:text-slate-300 transition-all focus:border-[#1E40AF] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#1E40AF]/12 disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#2563EB] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1E40AF]/25 transition-all hover:-translate-y-0.5 hover:from-[#0F2A5A] hover:to-[#1E40AF] disabled:translate-y-0 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                Memverifikasi…
              </>
            ) : (
              "Verifikasi Kode OTP"
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("email");
              setError(null);
              setInfo(null);
            }}
            className="w-full cursor-pointer text-center text-xs font-semibold text-slate-500 hover:text-[#1E40AF]"
          >
            Ganti email atau kirim ulang kode
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handleConfirmReset} className="animate-fadeInUp space-y-4">
          <div className="space-y-2">
            <label htmlFor="reset-new-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Kata Sandi Baru (Min. 8 Karakter)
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
                id="reset-new-password"
                type={showNew ? "text" : "password"}
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Masukkan kata sandi baru"
                disabled={submitting}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-slate-400 hover:text-[#1E40AF]"
              >
                {showNew ? (
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5 0 8.5 4.3 9.5 6-.4.7-1.3 1.9-2.7 3M6.2 6.2C4.1 7.5 2.8 9.5 2.5 11c1 1.7 4.5 6 9.5 6 1 0 1.9-.2 2.7-.5" /></svg>
                ) : (
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></svg>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="reset-confirm-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Konfirmasi Kata Sandi Baru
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
                id="reset-confirm-password"
                type={showConfirm ? "text" : "password"}
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Ulangi kata sandi baru"
                disabled={submitting}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? "Sembunyikan konfirmasi sandi" : "Tampilkan konfirmasi sandi"}
                className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-slate-400 hover:text-[#1E40AF]"
              >
                {showConfirm ? (
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5 0 8.5 4.3 9.5 6-.4.7-1.3 1.9-2.7 3M6.2 6.2C4.1 7.5 2.8 9.5 2.5 11c1 1.7 4.5 6 9.5 6 1 0 1.9-.2 2.7-.5" /></svg>
                ) : (
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></svg>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#2563EB] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#1E40AF]/25 transition-all hover:-translate-y-0.5 hover:from-[#0F2A5A] hover:to-[#1E40AF] disabled:translate-y-0 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                Menyimpan Kata Sandi…
              </>
            ) : (
              "Simpan Kata Sandi Baru"
            )}
          </button>
        </form>
      )}

      <div className="pt-2 text-center">
        <Link
          href={LOGIN_PATH}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] transition-colors hover:text-[#0F2A5A] hover:underline"
        >
          &larr; Kembali ke Halaman Masuk
        </Link>
      </div>
    </div>
  );
}
