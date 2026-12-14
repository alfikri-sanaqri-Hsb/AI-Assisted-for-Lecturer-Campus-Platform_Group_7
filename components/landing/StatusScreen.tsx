import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";

type StatusScreenProps = {
  label: string;
  title: string;
  description: string;
  children: ReactNode;
};

/**
 * Tampilan layar penuh untuk halaman status (404 dan error),
 * dengan identitas visual yang sama dengan landing page.
 */
export default function StatusScreen({
  label,
  title,
  description,
  children,
}: StatusScreenProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-white to-brand-soft px-4 py-16">
      <div className="w-full max-w-lg rounded-[2rem] border border-white bg-white/80 p-8 text-center shadow-xl shadow-blue-900/5 backdrop-blur-xl sm:p-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg"
          aria-label="Sahabat Alfary, ke beranda"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Sahabat <span className="text-brand">Alfary</span>
          </span>
        </Link>

        <p className="mt-8 text-sm font-bold uppercase tracking-wider text-brand">
          {label}
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {description}
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
          {children}
        </div>
      </div>
    </main>
  );
}
