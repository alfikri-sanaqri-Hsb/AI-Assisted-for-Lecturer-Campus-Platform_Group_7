import {
  Award,
  BarChart2,
  BookOpen,
  ClipboardCheck,
  FileQuestion,
  Users,
} from "lucide-react";
import SectionGlow from "./SectionGlow";
import SectionHeading from "./SectionHeading";

// Tiga fondasi identitas merek, masing-masing membawahi fitur terkait.
const pillars = [
  {
    number: "01",
    title: "Pembelajaran Terarah",
    description:
      "Siswa belajar melalui susunan materi dan latihan soal yang jelas sehingga persiapan UTBK-SNBT berjalan sistematis.",
    features: [
      {
        icon: BookOpen,
        title: "Materi Pembelajaran",
        description:
          "Materi belajar yang disusun sistematis untuk membangun pemahaman konsep dasar hingga lanjutan dalam persiapan UTBK-SNBT.",
      },
      {
        icon: FileQuestion,
        title: "Bank Soal",
        description:
          "Kumpulan latihan soal terstruktur yang membantu siswa mengasah ketelitian, pemahaman pola soal, dan konsistensi berlatih.",
      },
    ],
  },
  {
    number: "02",
    title: "Perkembangan Terukur",
    description:
      "Setiap latihan dan evaluasi membantu siswa memahami progres serta perkembangan akademik dari waktu ke waktu.",
    features: [
      {
        icon: ClipboardCheck,
        title: "Simulasi TryOut",
        description:
          "Sarana evaluasi berkala untuk melatih manajemen waktu dan mengukur kesiapan siswa dalam menghadapi ujian.",
      },
      {
        icon: BarChart2,
        title: "Analisis Progres",
        description:
          "Pemantauan hasil belajar dan evaluasi perkembangan akademik agar siswa memahami capaian serta area yang perlu diperbaiki.",
      },
      {
        icon: Award,
        title: "Sistem Ranking",
        description:
          "Pemetaan posisi hasil TryOut sebagai tolok ukur objektif bagi siswa untuk mengevaluasi kesiapan belajarnya.",
      },
    ],
  },
  {
    number: "03",
    title: "Pendampingan Manusia",
    description:
      "Teknologi dilengkapi dengan dukungan layanan mentor agar siswa memperoleh arahan yang personal dan relevan.",
    features: [
      {
        icon: Users,
        title: "Pendampingan Mentoring",
        description:
          "Layanan pendampingan bersama mentor untuk berdiskusi mengenai strategi belajar dan menjaga arah persiapan tetap konsisten.",
      },
    ],
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="fitur"
      className="relative isolate overflow-hidden bg-gradient-to-b from-white to-brand-soft py-16 sm:py-24"
    >
      <SectionGlow side="right" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Ekosistem Belajar"
          title="Fitur Utama yang Mendukung Setiap Tahap Belajarmu"
          description="Seluruh komponen pembelajaran di Sahabat Alfary saling terhubung untuk membantu siswa belajar secara bertahap dan terukur."
        />

        <div className="mt-14 space-y-12 lg:space-y-16">
          {pillars.map((pillar) => (
            <div
              key={pillar.number}
              data-reveal
              className="grid gap-6 lg:grid-cols-12 lg:gap-10"
            >
              {/* Penjelasan pilar: teks terbuka, tanpa kotak pembungkus */}
              <div className="lg:col-span-4">
                <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  {pillar.description}
                </p>
              </div>

              {/* Fitur di bawah pilar */}
              <ul
                className={`grid gap-5 lg:col-span-8 ${
                  pillar.features.length === 1 ? "" : "sm:grid-cols-2"
                }`}
              >
                {pillar.features.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <li
                      key={feature.title}
                      className="group rounded-[1.75rem] border border-white bg-white/80 p-6 shadow-lg shadow-blue-900/5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/10 sm:p-7"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-md shadow-blue-500/25 transition-transform duration-300 group-hover:scale-105">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h4 className="mt-5 text-lg font-bold text-slate-900">
                        {feature.title}
                      </h4>
                      <p className="mt-2 text-base leading-relaxed text-slate-600">
                        {feature.description}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
