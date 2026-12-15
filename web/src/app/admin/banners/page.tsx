import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AdminBannerManagement } from "@/components/admin/banner-management";

export const metadata: Metadata = {
  title: "Banner Promo | Sahabat Alfary",
  description: "Kelola banner iklan dan promo yang tampil di halaman Home aplikasi mobile Sahabat Alfary.",
};

export const instant = false;

export default function AdminBannersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Banner Promo Home Mobile"
        description="Atur gambar, tautan, urutan tampil, dan status aktif banner promo yang ditampilkan pada halaman Home aplikasi mobile."
      />
      <AdminBannerManagement />
    </div>
  );
}
