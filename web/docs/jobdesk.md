## Penyegaran konteks proyek

Berikut pemahaman yang akan kita gunakan mulai sekarang.

- **Tujuan proyek:** membangun web dashboard Admin dan Mentor untuk Sahabat Alfary, platform pendidikan yang berfokus pada persiapan UTBK-SNBT.
- **Folder `client/`:** web pertama yang arah pengembangannya keliru karena salah memahami tujuan proyek. Bukan aplikasi siswa yang sudah ada. Folder ini harus dipertahankan dan tidak boleh diubah sembarangan.
- **Folder `web/`:** tempat pengembangan web dashboard Admin dan Mentor yang sekarang menjadi fokus utama.
- **Backend:** tersedia di root repository, tetapi belum siap diintegrasikan ke dashboard.
- **Kondisi terakhir:** M1, yaitu fondasi dashboard multi-role, telah selesai, diuji, dan disimpan dalam commit `4394307`.

Tahap	Fokus	Hasil yang diharapkan
1. M1 	Fondasi dashboard multi-role	Kerangka Admin dan Mentor tersedia.
2. M2	Fondasi fitur dan model data	Struktur data serta pola interaksi yang konsisten untuk fitur berikutnya.
3. M3	Pengelolaan pengguna	Alur pengelolaan siswa dan mentor sesuai kebutuhan yang disepakati.
4. M4	Pengelolaan akademik	Materi, bank soal, paket tryout, dan jadwal.
5. M5	Aktivitas pendampingan	Kebutuhan khusus Mentor dan siswa binaan.
6. M6	Integrasi sistem	Integrasi API, autentikasi, dan data nyata setelah kontrak backend tersedia.
Tahapan integrasi API
1. M6.1 — Infrastruktur API
   Base URL, autentikasi, token, normalisasi respons, error handling.
   Prioritas pertama

2. M6.2 — Integrasi Admin
   Dashboard, siswa, dan mentor.

3. M6.3 — Integrasi konten akademik
   Materi, bank soal, tryout, dan peninjauan konten.

4. M6.4 — Integrasi Mentor
   Dashboard dan pengelolaan materi milik mentor.

5. M6.5 — Fallback dan pengujian
   Halaman yang belum didukung backend tetap menggunakan MockRepository.


M7	Penyempurnaan	Pengujian menyeluruh, keamanan, aksesibilitas, dan kesiapan rilis.

Prinsip yang akan kupegang adalah:

> **Kita tidak sekadar membangun web yang berfungsi. Kita membangun web yang tepat untuk tujuan Sahabat Alfary, secara bertahap, terukur, dan terverifikasi.**

---

## Checklist Tahapan Pengerjaan

### [x] M1: Fondasi Dashboard Multi-Role (Selesai pada commit `4394307`)
- [x] Kerangka layout Admin dan Mentor
- [x] Navigasi sidebar & kartu Mode Pratinjau
- [x] Setup Next.js App Router & Tailwind CSS di direktori `web/`

### [ ] M2: Fondasi Model Data & Lapisan Repository
- [ ] 2.1 Definisi tipe TypeScript untuk entitas (User, Materi, Soal, PaketTryout, Jadwal, ReviewItem, StatusKonten)
- [ ] 2.2 Abstraksi antarmuka repository (UserRepository, AcademicRepository, ScheduleRepository)
- [ ] 2.3 Implementasi Mock Data Adapter berbasis Promise untuk simulasi API lokal

### [ ] M3: Pengelolaan Pengguna (Admin & Mentor)
- [ ] 3.1 Manajemen Siswa (Admin): Tabel daftar siswa, filter status akun, detail progres, aksi verifikasi
- [ ] 3.2 Manajemen Mentor (Admin): Tabel mentor, penugasan subtes/keahlian UTBK, rating & status aktif

### [ ] M4: Pengelolaan Akademik (Materi, Bank Soal, Paket Tryout, Jadwal)
- [ ] 4.1 Modul Materi Pembelajaran: UI draf materi oleh Mentor, simpan draf, ajukan verifikasi
- [ ] 4.2 Modul Bank Soal & Paket Tryout: UI pembuatan soal, penyusunan paket tryout, proteksi edit pada konten `Terbit`
- [ ] 4.3 Modul Penjadwalan (Admin): Tabel/kalender jadwal sesi online (Zoom/GMeet) dan ketersediaan mentor

### [ ] M5: Aktivitas Pendampingan & Peninjauan Konten
- [ ] 5.1 Peninjauan Konten (Admin): Halaman review queue, aksi Approve/Reject (disertai catatan perbaikan)
- [ ] 5.2 Siswa Binaan (Mentor): Daftar pemantauan progres belajar siswa yang dibimbing
- [ ] 5.3 Profil Mentor: Pengaturan biodata, keahlian subtes UTBK, dan ketersediaan waktu

### [ ] M6: Integrasi Sistem & Autentikasi
- [ ] 6.1 State autentikasi multi-role dan route guard
- [ ] 6.2 HTTP Client Adapter yang menghubungkan repository ke endpoint backend nyata

### [ ] M7: Penyempurnaan & Validasi Rilis
- [ ] 7.1 Polishing UI (skeleton loading, toast notification, konfirmasi modal)
- [ ] 7.2 Audit kepatuhan RBAC (memastikan Admin tidak bisa edit isi soal & Mentor tidak bisa publish langsung)
- [ ] 7.3 Pengujian menyeluruh dan validasi `npm run build`
