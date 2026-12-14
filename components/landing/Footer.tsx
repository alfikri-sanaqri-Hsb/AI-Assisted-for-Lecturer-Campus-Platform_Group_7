import Link from "next/link";
import { BookOpen, Globe, Mail } from "lucide-react";
import { navLinks, siteConfig } from "@/lib/site";
import CopyrightYear from "./CopyrightYear";

export default function Footer() {
  const { contact, legalLinks } = siteConfig;

  return (
    <footer className="relative isolate overflow-hidden rounded-t-[2.5rem] bg-blue-950 text-slate-300">
      {/* Pendar halus di sudut */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Identitas Resmi Brand */}
          <div className="md:col-span-5">
            <Link
              href="#beranda"
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-white"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/30">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                Sahabat <span className="text-sky-300">Alfary</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              {siteConfig.tagline}. Ekosistem pembelajaran digital yang membantu
              siswa mempersiapkan UTBK-SNBT melalui materi, latihan soal,
              evaluasi progres, dan pendampingan mentor.
            </p>
          </div>

          {/* Navigasi */}
          <nav className="md:col-span-3" aria-labelledby="footer-navigasi">
            <h2
              id="footer-navigasi"
              className="text-sm font-bold uppercase tracking-wider text-white"
            >
              Navigasi
            </h2>
            <ul className="mt-4 space-y-1 text-sm">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-9 items-center rounded-md transition-colors hover:text-white focus-visible:outline-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Informasi Resmi & Kontak */}
          <div className="md:col-span-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Kontak & Informasi Resmi
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-sky-300"
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${contact.email}`}
                  className="rounded-md transition-colors hover:text-white focus-visible:outline-white"
                >
                  {contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe
                  className="h-4 w-4 shrink-0 text-sky-300"
                  aria-hidden="true"
                />
                <span>{contact.domain}</span>
              </li>
            </ul>

            {legalLinks.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
                {legalLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="rounded-md hover:text-white focus-visible:outline-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Hak Cipta */}
        <div className="mt-12 border-t border-white/10 pt-8 text-center text-xs text-slate-400 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>
            &copy; <CopyrightYear /> Sahabat Alfary. Seluruh hak cipta
            dilindungi.
          </p>
          <p className="mt-2 sm:mt-0">
            Ekosistem Pembelajaran Digital Persiapan UTBK-SNBT
          </p>
        </div>
      </div>
    </footer>
  );
}
