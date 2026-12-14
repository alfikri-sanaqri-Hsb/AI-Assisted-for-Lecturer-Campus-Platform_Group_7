import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "@/lib/site";

export default function CtaSection() {
  return (
    <section
      id="mulai-belajar"
      aria-labelledby="judul-ajakan"
      className="bg-gradient-to-b from-brand-soft to-white pb-20 pt-4 sm:pb-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div
          data-reveal="scale"
          className="relative isolate overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-action via-action-strong to-action-deep text-white shadow-2xl shadow-blue-500/20"
        >
          {/* Dekorasi: pendar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sky-300/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-blue-300/25 blur-3xl"
          />

          <div className="relative grid lg:grid-cols-12 lg:items-end">
            {/* Teks dan tombol */}
            <div className="p-8 text-center sm:p-12 lg:col-span-7 lg:p-16 lg:text-left">
              <h2
                id="judul-ajakan"
                className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl"
              >
                Setiap Progres Membawamu Lebih Dekat pada Impian
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white sm:text-lg lg:mx-0">
                Kenali kemampuanmu, tingkatkan pemahaman, dan bangun persiapan
                UTBK-SNBT dengan lebih terarah bersama Sahabat Alfary.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row lg:justify-start">
                <Link
                  href={siteConfig.appUrl}
                  className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-8 text-base font-semibold text-action-strong shadow-lg shadow-blue-950/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-soft hover:shadow-xl focus-visible:outline-white"
                >
                  <span>Mulai Belajar</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="#tentang-kami"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/40 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline-white"
                >
                  Kenali Sahabat Alfary
                </Link>
              </div>
            </div>

            {/* Foto menempel di tepi bawah panel */}
            <div className="relative flex items-end justify-center px-8 lg:col-span-5 lg:justify-end lg:px-12">
              <div
                aria-hidden="true"
                className="absolute -bottom-10 left-1/2 aspect-square w-[78%] -translate-x-1/2 rounded-full bg-white/15 ring-1 ring-white/25 lg:left-auto lg:right-10 lg:translate-x-0"
              />
              <Image
                src="/images/cta-student.webp"
                alt=""
                width={720}
                height={928}
                sizes="(min-width: 1024px) 340px, 68vw"
                className="relative h-auto w-[68%] max-w-[300px] lg:w-full lg:max-w-[340px]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
