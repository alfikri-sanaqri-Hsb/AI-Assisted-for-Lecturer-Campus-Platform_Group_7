import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk — Sahabat Alfary",
  description: "Masuk ke dashboard Admin atau Mentor Sahabat Alfary.",
};

function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl text-sm font-extrabold tracking-tight ${light ? "bg-white text-brand-700 shadow-sm" : "bg-brand-600 text-white shadow-md shadow-brand-900/15"}`} aria-hidden="true">
      SA
    </span>
  );
}

export default function LoginPage() {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[#f4f8ff] font-sans text-ink">
      <div className="pointer-events-none absolute -left-40 -top-40 -z-10 size-[30rem] rounded-full bg-brand-200/40 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-52 -right-40 -z-10 size-[34rem] rounded-full bg-sky-100/80 blur-3xl" aria-hidden="true" />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10 lg:py-7">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div className="leading-tight">
            <p className="text-sm font-extrabold tracking-tight text-ink">Sahabat Alfary</p>
            <p className="mt-1 text-[11px] font-medium tracking-wide text-muted">UTBK · SNBT · BELAJAR BERSAMA</p>
          </div>
        </div>
        <span className="hidden rounded-full border border-brand-100 bg-white/70 px-3.5 py-2 text-xs font-semibold text-brand-700 shadow-sm sm:inline-flex">
          Dashboard Admin &amp; Mentor
        </span>
      </header>

      <main className="mx-auto grid w-full max-w-7xl gap-10 px-5 pb-10 pt-3 sm:px-8 lg:min-h-[calc(100dvh-104px)] lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:px-10 lg:pb-16 lg:pt-0">
        <section className="mx-auto hidden w-full max-w-xl lg:block" aria-labelledby="welcome-heading">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/75 px-3.5 py-2 text-xs font-bold text-brand-700 shadow-sm">
            <span className="size-2 rounded-full bg-brand-500" aria-hidden="true" />
            Ruang belajar Sahabat Alfary
          </span>
          <h1 id="welcome-heading" className="mt-6 max-w-lg text-4xl font-extrabold leading-[1.12] tracking-tight text-ink xl:text-5xl">
            Selamat Datang Kembali!
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted xl:text-lg">
            Kelola pembelajaran dan aktivitas akademik bersama Sahabat Alfary.
          </p>

          <div className="relative mt-10 max-w-lg">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-brand-200/60 via-white/50 to-sky-100/70 blur-xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/90 bg-white/75 p-6 shadow-glass backdrop-blur-xl xl:p-7">
              <div className="absolute -right-10 -top-12 size-40 rounded-full border-[24px] border-brand-50" aria-hidden="true" />
              <div className="relative flex items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                  <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H20v16H5.5A2.5 2.5 0 0 0 3 21.5v-16Z" />
                    <path d="M3 17.5A2.5 2.5 0 0 1 5.5 15H20M8 7h7M8 10h5" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">Satu ruang untuk mendampingi belajar</p>
                  <p className="mt-1.5 max-w-xs text-sm leading-6 text-muted">
                    Materi, latihan UTBK, dan kegiatan mentoring tertata dalam satu dashboard.
                  </p>
                </div>
              </div>
              <div className="relative mt-7 grid grid-cols-3 gap-3 border-t border-line/80 pt-5">
                <div className="rounded-xl bg-brand-50/80 px-3 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">Belajar</p>
                  <p className="mt-1 text-xs font-semibold text-ink">Terarah</p>
                </div>
                <div className="rounded-xl bg-sky-50 px-3 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">Latihan</p>
                  <p className="mt-1 text-xs font-semibold text-ink">Konsisten</p>
                </div>
                <div className="rounded-xl bg-indigo-50/70 px-3 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">Mentoring</p>
                  <p className="mt-1 text-xs font-semibold text-ink">Kolaboratif</p>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-8 text-xs font-medium text-slate-400">Mendampingi langkahmu menuju kampus impian.</p>
        </section>

        <section className="mx-auto w-full max-w-md lg:max-w-[29rem]" aria-labelledby="login-heading">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-3 py-1.5 text-[11px] font-bold text-brand-700 shadow-sm sm:hidden">
            <span className="size-2 rounded-full bg-brand-500" aria-hidden="true" />
            Dashboard Admin &amp; Mentor
          </div>
          <div className="rounded-[1.75rem] border border-white bg-white p-6 shadow-[0_24px_70px_-28px_rgba(31,58,125,0.25)] sm:p-8 lg:p-9">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">Area pengelola</p>
              <h2 id="login-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-[1.75rem]">
                Masuk ke Dashboard
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Silakan masuk menggunakan akun Admin atau Mentor Anda.
              </p>
            </div>
            <LoginForm />
            <div className="mt-7 flex items-center justify-center gap-2 border-t border-line/80 pt-5 text-xs text-slate-400">
              <svg className="size-4 text-brand-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 3 4.5 6v5.3c0 4.4 3.2 7.7 7.5 9.7 4.3-2 7.5-5.3 7.5-9.7V6L12 3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Akses aman untuk tim Admin dan Mentor
            </div>
          </div>
          <p className="mt-5 text-center text-xs text-slate-400">© Sahabat Alfary · Platform persiapan UTBK-SNBT</p>
        </section>
      </main>
    </div>
  );
}
