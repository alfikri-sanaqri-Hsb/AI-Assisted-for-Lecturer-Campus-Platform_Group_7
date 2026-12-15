import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SimulationBanner } from "@/components/dashboard/simulation-badge";
import { AdminStudentManagement } from "@/components/admin/student-management";

export const metadata: Metadata = {
  title: "Siswa | Sahabat Alfary",
  description: "Daftar dan manajemen data siswa persiapan UTBK-SNBT Sahabat Alfary.",
};

export const instant = false;

export default function AdminStudentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Siswa"
        description="Kelola akun siswa yang mendaftar mandiri melalui aplikasi Mobile Sahabat Alfary, verifikasi atau nonaktifkan akun, serta pantau progres belajar siswa."
      />
      <SimulationBanner />
      <AdminStudentManagement />
    </div>
  );
}
