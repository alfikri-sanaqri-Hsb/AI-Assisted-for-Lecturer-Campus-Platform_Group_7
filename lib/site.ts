/**
 * Konfigurasi terpusat landing page Sahabat Alfary.
 * Semua tautan dan informasi yang dipakai di banyak komponen diatur di sini,
 * agar perubahan cukup dilakukan satu kali.
 */

export const siteConfig = {
  name: "Sahabat Alfary",
  tagline: "Teman Belajar dan Pendamping Persiapan Masa Depan",

  /**
   * Tujuan tombol "Mulai Belajar" (CTA utama).
   * TODO: ganti dengan URL pendaftaran/login aplikasi saat sudah tersedia,
   * misalnya "https://app.sahabatalfary.id/daftar".
   * Selama masih berupa anchor, tombol hanya menggulir ke bagian ajakan di
   * bawah halaman.
   */
  appUrl: "#mulai-belajar",

  /**
   * TODO: verifikasi bahwa informasi kontak ini benar-benar milik Sahabat Alfary.
   */
  contact: {
    email: "halo@sahabatalfary.id",
    domain: "sahabatalfary.id",
  },

  /**
   * Tautan hukum (kebijakan privasi, syarat & ketentuan).
   * Dikosongkan sampai halamannya tersedia. Footer hanya menampilkannya
   * jika daftar ini berisi data.
   */
  legalLinks: [] as { label: string; href: string }[],
} as const;

/**
 * URL dasar situs, dipakai untuk Open Graph, robots, dan sitemap.
 * Atur lewat variabel lingkungan NEXT_PUBLIC_SITE_URL saat deploy,
 * misalnya https://domain-resmi-kalian.id (tanpa garis miring di akhir).
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const siteDescription =
  "Platform pembelajaran digital yang membantu siswa mempersiapkan UTBK-SNBT melalui materi, latihan soal, evaluasi progres, dan pendampingan mentor.";

export const navLinks = [
  { label: "Beranda", href: "#beranda" },
  { label: "Tentang Kami", href: "#tentang-kami" },
  { label: "Fitur", href: "#fitur" },
  { label: "Cara Kerja", href: "#cara-kerja" },
  { label: "FAQ", href: "#faq" },
] as const;
