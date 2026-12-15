import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { InteractiveStudyBg } from "@/components/ui/interactive-study-bg";

export const metadata: Metadata = {
  title: "Reset Kata Sandi — Sahabat Alfary",
  description: "Atur ulang kata sandi akun Admin atau Mentor Sahabat Alfary.",
};

export default function ResetPasswordPage() {
  return (
    <div className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-[#FFFFFF] px-4 py-8 font-sans text-ink sm:px-6 lg:px-8">
      {/* Frosted Blue-White Glass Waves & Soft Radial Glows */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/auth-bg-waves.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 size-full object-cover opacity-55"
      />
      <div
        className="pointer-events-none absolute -left-32 -top-32 -z-10 size-[30rem] rounded-full bg-[#38BDF8]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-36 -right-28 -z-10 size-[34rem] rounded-full bg-[#60A5FA]/25 blur-3xl"
        aria-hidden="true"
      />

      <InteractiveStudyBg />

      {/* Floating Rounded Split-Card (Glassmorphism Putih Bersih) */}
      <main className="relative z-10 w-full max-w-5xl overflow-hidden rounded-3xl border border-white/70 bg-white/80 p-2.5 shadow-[0_20px_60px_-15px_rgba(15,42,90,0.12)] backdrop-blur-2xl lg:grid lg:grid-cols-2">
        {/* Panel Kiri: Hero Showcase */}
        <section
          aria-label="Keamanan Akun Sahabat Alfary"
          className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2A5A] via-[#1E40AF] to-[#0284C7] p-8 text-white sm:p-10"
        >
          <div
            className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-sky-300/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 size-80 rounded-full bg-[#0F2A5A]/50 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-blue-50 backdrop-blur-md">
              <span className="size-2 rounded-full bg-sky-300" aria-hidden="true" />
              Pemulihan Akun Aman
            </span>
          </div>

          <div className="relative my-10 flex flex-col items-center text-center lg:my-12">
            <div className="relative animate-scaleIn">
              <div
                className="pointer-events-none absolute -inset-6 rounded-full bg-sky-300/35 blur-2xl"
                aria-hidden="true"
              />
              <div className="animate-floatSlow relative grid size-32 place-items-center rounded-[2rem] bg-white/95 p-4 shadow-2xl shadow-[#0F2A5A]/30 ring-4 ring-white/25 backdrop-blur-md sm:size-36">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-icon.png"
                  alt="Logo Sahabat Alfary"
                  className="size-full object-contain"
                />
              </div>
            </div>

            <h2 className="mt-7 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Sahabat Alfary
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-blue-100/90">
              Verifikasi kode OTP 6 digit yang dikirim ke email terdaftar untuk mengatur ulang kata sandi akun Anda.
            </p>
          </div>

          <p className="relative text-center text-xs font-medium text-blue-100/75 lg:text-left">
            &copy; 2026 Sahabat Alfary &middot; Platform Belajar UTBK
          </p>
        </section>

        {/* Panel Kanan: Form Reset Password 3 Langkah */}
        <section
          aria-labelledby="reset-heading"
          className="flex flex-col justify-center rounded-2xl bg-white/75 px-5 py-8 backdrop-blur-md sm:px-10 sm:py-10 lg:px-12 lg:py-12"
        >
          <div className="mx-auto w-full max-w-md">
            <div
              className="animate-fadeInUp mb-4 flex items-center overflow-hidden rounded-xl bg-white"
              style={{ animationDelay: "50ms" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-web.jpeg"
                alt="Sahabat Alfary — Platform Belajar UTBK"
                className="h-14 w-auto origin-left scale-125 object-contain sm:h-16"
              />
            </div>

            <div
              className="animate-fadeInUp mb-6"
              style={{ animationDelay: "100ms" }}
            >
              <h1
                id="reset-heading"
                className="text-2xl font-extrabold tracking-tight text-[#0F2A5A]"
              >
                Reset Kata Sandi
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                Ikuti 3 langkah singkat untuk memulihkan akses akun Admin atau Mentor Anda.
              </p>
            </div>

            <ResetPasswordForm />
          </div>
        </section>
      </main>
    </div>
  );
}
