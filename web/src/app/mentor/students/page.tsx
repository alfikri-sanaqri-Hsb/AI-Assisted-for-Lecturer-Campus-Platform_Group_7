import { redirect } from "next/navigation";

/**
 * Fitur Siswa Binaan telah dikeluarkan dari scope aktif Mentor berdasarkan
 * keputusan produk terbaru. Rute diarahkan kembali ke Dashboard Mentor.
 */
export default function MentorStudentsPage() {
  redirect("/mentor/dashboard");
}
