import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "@/lib/site";
import SectionGlow from "./SectionGlow";

// Subtes UTBK-SNBT untuk ilustrasi. Lebar bar hanya dekoratif, bukan data nyata.
const illustrativeSubjects = [
  { name: "Penalaran Umum", width: "72%" },
  { name: "Pengetahuan Kuantitatif", width: "56%" },
  { name: "Literasi Bahasa Indonesia", width: "84%" },
  { name: "Literasi Bahasa Inggris", width: "44%" },
];

export default function HeroSection() {
  return (
    <section
      id="beranda"
      className="relative isolate overflow-hidden bg-gradient-to-b from-white to-brand-soft pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pb-28 lg:pt-20"
    >
      <SectionGlow side="right" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
          {/* Kolom teks & CTA */}
          <div className="lg:col-span-7">
            <p data-replay className="animate-enter mb-6 inline-flex items-center gap-2.5 rounded-full border border-blue-100 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-brand-strong shadow-sm backdrop-blur-md sm:text-sm">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-pulse-soft absolute inline-flex h-full w-full rounded-full bg-brand" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              <span>Teman Belajar dan Pendamping Persiapan Masa Depan</span>
            </p>

            <h1 data-replay className="animate-enter text-4xl font-bold leading-[1.15] tracking-tight text-slate-900 [animation-delay:90ms] sm:text-5xl lg:text-[3.25rem]">
              Belajar Lebih Terarah,{" "}
              <span className="bg-gradient-to-r from-blue-700 to-blue-500 bg-clip-text text-transparent">
                Raih Masa Depan
              </span>{" "}
              yang Lebih Cerah.
            </h1>

            <p data-replay className="animate-enter mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 [animation-delay:180ms]">
              Sahabat Alfary hadir sebagai teman perjalanan belajarmu dalam
              mempersiapkan UTBK-SNBT melalui materi, latihan soal, evaluasi
              progres, dan pendampingan mentor.
            </p>

            <div data-replay className="animate-enter mt-9 flex flex-col gap-3.5 [animation-delay:270ms] sm:flex-row sm:items-center">
              <Link
                href={siteConfig.appUrl}
                className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-action px-8 text-base font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-action-strong hover:shadow-xl hover:shadow-blue-500/30"
              >
                <span>Mulai Belajar</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="#tentang-kami"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-blue-100 bg-white/80 px-8 text-base font-semibold text-brand-strong shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white"
              >
                Kenali Sahabat Alfary
              </Link>
            </div>

            <p data-replay className="animate-enter mt-7 text-sm leading-relaxed text-slate-600 [animation-delay:350ms]">
              Untuk calon peserta UTBK-SNBT dan orang tua yang mendampingi.
            </p>
          </div>

          {/* Kolom visual: foto di atas lingkaran + kartu chart kaca */}
          <div className="lg:col-span-5">
            <div
              data-replay
              className="animate-enter relative isolate mx-auto w-full max-w-md [animation-delay:220ms] lg:max-w-none"
            >
              {/* Pendar dan lingkaran latar foto */}
              <div
                aria-hidden="true"
                className="absolute inset-x-[10%] bottom-4 -z-10 aspect-square rounded-full bg-blue-400/25 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-[4%] bottom-0 -z-10 aspect-square rounded-full bg-gradient-to-br from-blue-100 via-blue-200/80 to-sky-200/70"
              />

              {/* Foto (latar dihapus), memudar halus di bagian bawah */}
              <div className="relative z-10 mx-auto w-[80%] sm:w-[78%]">
                <Image
                  src="/images/hero-student.webp"
                  alt=""
                  width={880}
                  height={1348}
                  sizes="(min-width: 1024px) 340px, 70vw"
                  loading="eager"
                  fetchPriority="high"
                  className="h-auto w-full drop-shadow-xl [mask-image:linear-gradient(to_bottom,black_80%,transparent)]"
                />
              </div>

              {/* Kartu chart kaca: progres belajar per subtes (animasi dipertahankan) */}
              <div
                role="img"
                aria-label="Ilustrasi grafik progres belajar per subtes UTBK-SNBT"
                className="absolute -bottom-2 left-0 z-20 w-[84%] rounded-[1.75rem] border border-white/80 bg-white/85 p-4 shadow-2xl shadow-blue-900/15 backdrop-blur-xl sm:w-[68%] sm:p-5"
              >
                <div aria-hidden="true">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      Progres belajar per subtes
                    </p>
                    <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong">
                      Ilustrasi
                    </span>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    {illustrativeSubjects.map((subject, index) => (
                      <div key={subject.name}>
                        <p className="text-xs font-medium text-slate-700">
                          {subject.name}
                        </p>
                        <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                          <div
                            className="animate-grow h-2 origin-left rounded-full bg-gradient-to-r from-blue-600 to-sky-400"
                            style={{
                              width: subject.width,
                              animationDelay: `${600 + index * 130}ms`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
