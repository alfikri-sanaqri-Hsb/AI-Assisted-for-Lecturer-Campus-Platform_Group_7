import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AdminTestimonialManagement } from "@/components/admin/testimonial-management";

export const metadata: Metadata = {
  title: "Testimoni Alumni | Sahabat Alfary",
  description: "Kelola testimoni alumni (Apa Kata Mereka?) yang tampil di aplikasi mobile Sahabat Alfary.",
};

export const instant = false;

export default function AdminTestimonialsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Testimoni / Apa Kata Alumni"
        description="Tambah, edit, dan aktifkan testimoni alumni yang tampil di halaman Home aplikasi mobile."
      />
      <AdminTestimonialManagement />
    </div>
  );
}
