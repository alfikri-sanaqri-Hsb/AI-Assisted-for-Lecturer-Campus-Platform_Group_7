"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import StatusScreen from "@/components/landing/StatusScreen";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      label="Terjadi kendala"
      title="Halaman belum bisa ditampilkan"
      description="Ada gangguan saat memuat halaman ini. Coba muat ulang. Jika masih berlanjut, kembali ke beranda dan coba lagi beberapa saat lagi."
    >
      <button
        type="button"
        onClick={() => retry()}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-action px-8 text-base font-semibold text-white shadow-md shadow-blue-500/20 transition-colors hover:bg-action-strong"
      >
        <RotateCw className="h-4 w-4" aria-hidden="true" />
        <span>Coba Lagi</span>
      </button>
      <Link
        href="/"
        className="inline-flex min-h-12 items-center justify-center rounded-full border border-blue-100 bg-white/80 px-8 text-base font-semibold text-brand-strong transition-colors hover:border-blue-200 hover:bg-white"
      >
        Kembali ke Beranda
      </Link>
    </StatusScreen>
  );
}
