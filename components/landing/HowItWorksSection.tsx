import SectionGlow from "./SectionGlow";
import SectionHeading from "./SectionHeading";

const steps = [
  {
    number: "01",
    title: "Pendaftaran Akun",
    description:
      "Buat akun Sahabat Alfary untuk mulai masuk ke ekosistem pembelajaran digital dan mengenal alur persiapan yang tersedia.",
  },
  {
    number: "02",
    title: "Pelajari Materi & Bank Soal",
    description:
      "Mulai belajar secara bertahap melalui materi terarah dan kerjakan latihan soal untuk memperkuat pemahaman konsep.",
  },
  {
    number: "03",
    title: "Ikuti TryOut & Analisis Progres",
    description:
      "Uji kesiapan melalui TryOut, lalu tinjau analisis progres dan posisi ranking untuk mengetahui perkembangan akademikmu.",
  },
  {
    number: "04",
    title: "Evaluasi Bersama Mentor",
    description:
      "Manfaatkan layanan pendampingan mentor untuk mengevaluasi hasil belajar dan menyusun langkah perbaikan berikutnya.",
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="cara-kerja"
      className="relative isolate overflow-hidden bg-gradient-to-b from-brand-soft to-white py-16 sm:py-24"
    >
      <SectionGlow side="left" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cara Kerja"
          title="Langkah Sederhana Memulai Persiapan UTBK-SNBT"
          description="Alur penggunaan aplikasi dirancang jelas mulai dari pendaftaran hingga pemantauan progres belajar."
        />

        <div className="relative mt-14">
          {/* Garis penghubung antar langkah, hanya terlihat di desktop */}
          <div
            className="absolute left-0 right-0 top-12 hidden h-px bg-gradient-to-r from-transparent via-blue-300/70 to-transparent lg:block"
            aria-hidden="true"
          />

          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <li
                key={step.number}
                data-reveal
                className="relative rounded-[1.75rem] border border-white bg-white/80 p-6 shadow-lg shadow-blue-900/5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/10 sm:p-7"
              >
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-action text-base font-bold text-white shadow-md shadow-blue-500/25 ring-4 ring-brand-soft"
                  aria-hidden="true"
                >
                  {step.number}
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  <span className="sr-only">Langkah {step.number}: </span>
                  {step.title}
                </h3>
                <p className="mt-2.5 text-base leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
