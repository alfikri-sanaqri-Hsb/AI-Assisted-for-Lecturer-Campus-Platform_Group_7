import type { Metadata } from "next";
import Link from "next/link";
import StatusScreen from "@/components/landing/StatusScreen";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

export default function NotFound() {
  return (
    <StatusScreen
      label="Kesalahan 404"
      title="Halaman tidak ditemukan"
      description="Alamat yang kamu tuju tidak tersedia atau sudah dipindahkan. Kembali ke beranda untuk melanjutkan."
    >
      <Link
        href="/"
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-action px-8 text-base font-semibold text-white shadow-md shadow-blue-500/20 transition-colors hover:bg-action-strong"
      >
        Kembali ke Beranda
      </Link>
    </StatusScreen>
  );
}
