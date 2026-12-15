import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { InteractiveStudyBg } from "@/components/ui/interactive-study-bg";

export const metadata: Metadata = {
  title: "Masuk — Sahabat Alfary",
  description: "Masuk ke Panel Admin & Mentor Sahabat Alfary.",
};

export default function LoginPage() {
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
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 -z-10 size-[24rem] -translate-x-1/2 rounded-full bg-white/70 blur-3xl"
        aria-hidden="true"
      />

      <InteractiveStudyBg />

      {/* Floating Rounded Split-Card (Glassmorphism Putih Bersih) */}
      <main className="relative z-10 w-full max-w-5xl overflow-hidden rounded-3xl border border-white/70 bg-white/80 p-2.5 shadow-[0_20px_60px_-15px_rgba(15,42,90,0.12)] backdrop-blur-2xl lg:grid lg:grid-cols-2">
        {/* Panel Kiri: Hero Showcase Gradien Navy-Biru */}
        <section
          aria-label="Identitas Sahabat Alfary"
          className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2A5A] via-[#1E40AF] to-[#0284C7] p-8 text-white sm:p-10"
        >
          {/* Aksen Cahaya Melengkung */}
          <div
            className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-sky-300/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 size-80 rounded-full bg-[#0F2A5A]/50 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-12 bottom-10 size-48 rounded-full border-[24px] border-white/10"
            aria-hidden="true"
          />

          <div className="relative flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-blue-50 backdrop-blur-md">
              <span className="size-2 rounded-full bg-sky-300" aria-hidden="true" />
              Dashboard Akademik Terpadu
            </span>
          </div>

          {/* Focal Point: Logo Besar Beranimasi Melayang */}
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
              Platform Belajar UTBK — Kelola materi, bank soal, tryout, dan bimbingan siswa dalam satu ruang terpadu.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-blue-50 backdrop-blur-sm">
                Kurasi Konten &amp; TryOut
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-blue-50 backdrop-blur-sm">
                Monitoring Progres Siswa
              </span>
            </div>
          </div>

          <p className="relative text-center text-xs font-medium text-blue-100/75 lg:text-left">
            &copy; 2026 Sahabat Alfary &middot; Panel Admin &amp; Mentor
          </p>
        </section>

        {/* Panel Kanan: Form Bersih dengan Staggered Animation */}
        <section
          aria-labelledby="login-heading"
          className="flex flex-col justify-center rounded-2xl bg-white/75 px-5 py-8 backdrop-blur-md sm:px-10 sm:py-10 lg:px-12 lg:py-12"
        >
          <div className="mx-auto w-full max-w-md">
            <div
              className="animate-fadeInUp mb-5 flex items-center overflow-hidden rounded-xl bg-white"
              style={{ animationDelay: "50ms" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-web.jpeg"
                alt="Sahabat Alfary — Platform Belajar UTBK"
                className="h-16 w-auto origin-left scale-125 object-contain sm:h-20"
              />
            </div>

            <div
              className="animate-fadeInUp mb-7"
              style={{ animationDelay: "100ms" }}
            >
              <h1
                id="login-heading"
                className="text-2xl font-extrabold tracking-tight text-[#0F2A5A] sm:text-3xl"
              >
                Halo! Selamat Datang
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Masuk ke Panel Admin &amp; Mentor Sahabat Alfary
              </p>
            </div>

            <LoginForm />
          </div>
        </section>
      </main>
    </div>
  );
}
