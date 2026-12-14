import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, UserCheck } from "lucide-react";
import SectionGlow from "./SectionGlow";
import SectionHeading from "./SectionHeading";

const audiences = [
  {
    id: "siswa",
    icon: UserCheck,
    iconTile: "from-blue-500 to-blue-600 shadow-blue-500/25",
    label: "Calon peserta UTBK-SNBT",
    title: "Pengalaman Belajar yang Jelas, Terstruktur, dan Tidak Membingungkan",
    description:
      "Sahabat Alfary dirancang bukan sekadar sebagai kumpulan latihan soal, melainkan ekosistem pembelajaran yang menemani proses bertumbuhmu.",
    points: [
      "Akses materi dan latihan soal yang disusun terarah untuk persiapan UTBK-SNBT.",
      "Simulasi TryOut untuk mengukur kesiapan menghadapi ujian sesungguhnya.",
      "Pemantauan progres belajar agar kamu tahu bagian mana yang perlu ditingkatkan.",
      "Dukungan layanan mentor saat membutuhkan arahan strategi belajar.",
    ],
  },
  {
    id: "orang-tua",
    icon: ShieldCheck,
    iconTile: "from-sky-400 to-blue-500 shadow-sky-400/30",
    label: "Orang tua",
    title: "Kejelasan Sistem Belajar dan Pendampingan yang Dapat Dipercaya",
    description:
      "Kami memahami orang tua membutuhkan kepastian bahwa waktu belajar anak digunakan pada platform yang jelas, terarah, dan bertanggung jawab.",
    points: [
      "Identitas platform pendidikan digital yang fokus pada kesiapan akademik siswa.",
      "Sistem pembelajaran terstruktur dari pemahaman materi hingga evaluasi.",
      "Pendampingan mentor sebagai bentuk dukungan manusia dalam proses belajar.",
      "Transparansi layanan dan alur penggunaan platform yang mudah dipahami.",
    ],
  },
];

export default function AboutSection() {
  return (
    <section
      id="tentang-kami"
      className="relative isolate overflow-hidden bg-gradient-to-b from-brand-soft to-white py-16 sm:py-24"
    >
      <SectionGlow side="left" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Teks pengantar */}
          <div className="lg:col-span-7">
            <SectionHeading
              align="left"
              eyebrow="Tentang Sahabat Alfary"
              title="Bukan Sekadar Latihan Soal, Ini Tentang Perjalanan Bertumbuh"
              description="Sahabat Alfary hadir sebagai ekosistem pembelajaran digital yang menggabungkan materi terarah, evaluasi kemampuan, dan pendampingan mentor untuk membantu siswa mempersiapkan UTBK-SNBT dengan tenang dan terukur."
            />
            <div data-reveal className="mt-8">
              <Link
                href="#fitur"
                className="group inline-flex min-h-12 items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-7 text-base font-semibold text-brand-strong shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-white"
              >
                <span>Lihat ekosistem belajar</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Foto dalam persegi panjang membulat */}
          <div data-reveal="scale" className="lg:col-span-5">
            <div className="relative isolate mx-auto w-full max-w-sm lg:max-w-none">
              {/* Lapisan berwarna di belakang bingkai */}
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 translate-x-3 translate-y-3 rounded-[2.5rem] bg-blue-200/50 sm:translate-x-4 sm:translate-y-4"
              />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-blue-100 via-sky-100 to-indigo-100 shadow-xl shadow-blue-900/10">
                <div
                  aria-hidden="true"
                  className="aurora-b absolute inset-0 opacity-80"
                />
                <Image
                  src="/images/about-student.webp"
                  alt=""
                  width={760}
                  height={1293}
                  sizes="(min-width: 1024px) 290px, 66vw"
                  className="absolute bottom-0 left-1/2 h-auto w-[66%] -translate-x-1/2"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Dua audiens */}
        <div className="mt-16 grid gap-6 lg:grid-cols-2 lg:gap-8">
          {audiences.map((audience) => {
            const Icon = audience.icon;
            const headingId = `audiens-${audience.id}`;
            return (
              <article
                key={audience.id}
                aria-labelledby={headingId}
                data-reveal
                className="group relative flex flex-col rounded-[2rem] border border-white bg-white/75 p-6 shadow-xl shadow-blue-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-900/10 sm:p-8"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-white shadow-lg ${audience.iconTile}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-blue-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-brand-strong">
                    {audience.label}
                  </span>
                </div>

                <h3
                  id={headingId}
                  className="mt-6 text-xl font-bold leading-snug text-slate-900 sm:text-2xl"
                >
                  {audience.title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  {audience.description}
                </p>

                <ul className="mt-6 space-y-4 border-t border-blue-100/70 pt-6">
                  {audience.points.map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <span className="text-base leading-relaxed text-slate-700">
                        {point}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
