"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import SectionGlow from "./SectionGlow";
import SectionHeading from "./SectionHeading";

const faqItems = [
  {
    question: "Apa itu Sahabat Alfary?",
    answer:
      "Sahabat Alfary adalah platform pembelajaran digital yang berperan sebagai teman belajar dan pendamping persiapan masa depan. Kami membantu siswa mempersiapkan UTBK-SNBT melalui materi, latihan soal, evaluasi progres, dan pendampingan mentor.",
  },
  {
    question: "Apakah Sahabat Alfary hanya menyediakan latihan soal atau TryOut?",
    answer:
      "Tidak. Sahabat Alfary dibangun sebagai ekosistem pembelajaran digital yang mencakup materi pembelajaran, bank soal, simulasi TryOut, analisis progres, sistem ranking, serta layanan pendampingan mentor agar proses belajar lebih utuh dan terarah.",
  },
  {
    question: "Bagaimana Sahabat Alfary membantu siswa memantau perkembangan belajarnya?",
    answer:
      "Setiap latihan soal dan TryOut dilengkapi dengan analisis progres dan pemetaan ranking. Melalui fitur ini, siswa dapat memahami perkembangan akademiknya secara terukur serta mengetahui materi mana yang perlu diperkuat.",
  },
  {
    question: "Bagaimana peran mentor di Sahabat Alfary?",
    answer:
      "Layanan mentoring menghadirkan pendampingan manusia di dalam ekosistem digital. Mentor membantu memberikan arahan, mendiskusikan evaluasi belajar, dan mendampingi siswa agar persiapan ujian berjalan konsisten.",
  },
  {
    question: "Apakah platform ini sesuai untuk dipantau oleh orang tua?",
    answer:
      "Ya. Sahabat Alfary dirancang dengan sistem pembelajaran yang jelas, terstruktur, dan transparan sehingga orang tua dapat memahami alur belajar serta bentuk pendampingan yang diterima oleh anak.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const baseId = useId();

  const toggleItem = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section
      id="faq"
      className="relative isolate overflow-hidden bg-gradient-to-b from-white to-brand-soft py-16 sm:py-24"
    >
      <SectionGlow side="left" />

      <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="FAQ"
          title="Pertanyaan yang Sering Diajukan"
          description="Informasi penting bagi calon peserta UTBK-SNBT dan orang tua mengenai sistem belajar di Sahabat Alfary."
        />

        <div data-reveal className="mt-10 space-y-3.5">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index;
            const triggerId = `${baseId}-trigger-${index}`;
            const panelId = `${baseId}-panel-${index}`;
            return (
              <div
                key={item.question}
                className={`relative rounded-3xl border backdrop-blur-xl transition-all duration-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2 ${
                  isOpen
                    ? "border-blue-200 bg-white/90 shadow-xl shadow-blue-900/10"
                    : "border-white/80 bg-white/60 shadow-sm hover:border-blue-200 hover:bg-white/80"
                }`}
              >
                {/* Bilah aksen: penanda item yang sedang terbuka */}
                <span
                  aria-hidden="true"
                  className={`absolute bottom-5 left-0 top-5 w-1 rounded-r-full bg-brand transition-all duration-300 ${
                    isOpen ? "opacity-100" : "scale-y-50 opacity-0"
                  }`}
                />

                <h3>
                  <button
                    id={triggerId}
                    type="button"
                    onClick={() => toggleItem(index)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className={`flex min-h-14 w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-brand-soft/50 focus-visible:outline-none ${
                      isOpen ? "rounded-t-3xl" : "rounded-3xl"
                    }`}
                  >
                    <span className="text-base font-semibold text-slate-900">
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                        isOpen
                          ? "bg-brand text-white"
                          : "bg-brand-soft text-brand"
                      }`}
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-300 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="border-t border-slate-100 px-6 pb-5 pt-4 text-base leading-relaxed text-slate-600">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
