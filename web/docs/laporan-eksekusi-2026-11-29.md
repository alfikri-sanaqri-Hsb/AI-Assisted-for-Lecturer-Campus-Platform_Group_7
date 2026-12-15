# Laporan Akhir Eksekusi Frontend — Sahabat Alfary Web

**Tanggal Laporan:** 29 November 2026  
**Branch Aktif:** `feature/frontend-web` (berbasis commit `730c23d`)

---

## A. Ringkasan Eksekusi

Audit kondisi aktual pada workspace `sahabat-alfary` menunjukkan bahwa branch aktif `feature/frontend-web` (commit `730c23d`) sudah memiliki arsitektur repository, service, dan modul operasional Admin/Mentor, sedangkan pekerjaan fondasi autentikasi M6.1 dan Vitest berada di branch terpisah (`feature/web-m6-1-auth` pada commit `ad928f4`).

Berdasarkan hasil rapat produk terbaru, penyesuaian scope dan perbaikan teknis telah dieksekusi pada `web/` tanpa mengubah `client/`, backend root, atau melakukan operasi Git destruktif:
1. Menghilangkan fitur **Siswa Binaan** dari pengalaman pengguna aktif Mentor.
2. Mengaktifkan kemampuan **Admin membuat soal** pada Bank Soal secara konservatif (tanpa membuka hak edit/hapus terhadap naskah Mentor).
3. Memperketat proteksi UI tabel authoring Mentor agar konten berstatus `PUBLISHED` tidak menampilkan aksi Ubah/Hapus.
4. Memvalidasi seluruh perubahan dengan ESLint, TypeScript, dan production build Next.js, serta mendokumentasikan progres di `web/docs/progress-2026-11-28.md`.

---

## B. Pekerjaan Selesai

1. **Pengeluaran Siswa Binaan dari Scope Aktif Mentor**
   - Menu `Siswa Binaan` dihapus dari navigasi sidebar Mentor.
   - Stat `Siswa Binaan Aktif` dan kartu akses cepat `/mentor/students` dihapus dari Dashboard Mentor dan diganti dengan `Paket TryOut Saya` serta kartu `Jadwal Sesi Saya` (`/mentor/schedules`).
   - Deskripsi kartu Portal Mentor di halaman root disesuaikan.
   - Rute `/mentor/students` diarahkan ke `/mentor/dashboard` menggunakan `redirect("/mentor/dashboard")`.
   - Model, repository, dan modul pengelolaan siswa milik Admin tetap dipertahankan.

2. **Pembuatan Soal oleh Admin**
   - `QuestionBankService.createQuestion` kini mengizinkan peran `"admin"` maupun `"mentor"`, sambil mempertahankan blokir `updateQuestionContent` untuk `"admin"`.
   - Modul Bank Soal Admin kini menyediakan form pembuatan butir soal baru (`capabilities={{ create: true, edit: false, delete: false }}`) serta opsi filter status `DRAFT`.

3. **Proteksi UI Hak Editorial Konten Mentor**
   - `DataTable` kini mendukung prop `canEditRow` dan `canDeleteRow` untuk mengontrol aksi per baris.
   - Modul Materi, Bank Soal, dan Paket TryOut Mentor menyembunyikan tombol Ubah pada konten berstatus `PUBLISHED` dan membatasi tombol Hapus hanya pada status `DRAFT` atau `REJECTED`.

---

## C. Perubahan Scope

- **Siswa Binaan Mentor:** Dikeluarkan dari navigasi, dashboard, dan rute aktif Mentor (`/mentor/students` → redirect ke `/mentor/dashboard`). Komponen lama (`student-binaan-management.tsx`) dan `studentRepository` tidak dihapus agar data/fitur Admin tetap utuh.
- **Kewenangan Admin atas Bank Soal:** Admin kini dapat membuat butir soal baru, namun secara konservatif UI menonaktifkan `edit` dan `delete` di Bank Soal Admin agar hak cipta dan naskah Mentor tetap terlindungi.
- **Jadwal:** Tetap sepenuhnya dikelola oleh Admin; `MentorScheduleView` hanya bersifat baca-saja (*read-only*).

---

## D. File Terdampak

| File | Perubahan Utama |
|---|---|
| `web/src/lib/navigation.ts` | Menghapus grup menu `Pengguna` (`Siswa Binaan`) dari `NAV_BY_ROLE.mentor`. |
| `web/src/app/mentor/dashboard/page.tsx` | Mengganti metrik & kartu akses cepat Siswa Binaan dengan Paket TryOut dan Jadwal Sesi Saya. |
| `web/src/app/mentor/students/page.tsx` | Mengalihkan rute `/mentor/students` ke `/mentor/dashboard`. |
| `web/src/app/page.tsx` | Memperbarui deskripsi Portal Mentor agar tidak menyebut Siswa Binaan. |
| `web/src/services/question-bank-service.ts` | Mengizinkan `requesterRole === "admin"` pada `createQuestion`. |
| `web/src/components/admin/question-bank-management.tsx` | Menambahkan form pembuatan soal Admin (`create: true, edit: false, delete: false`) dan filter `DRAFT`. |
| `web/src/components/ui/data-table/data-table.tsx` | Menambahkan prop `canEditRow` dan `canDeleteRow` untuk kontrol aksi per baris. |
| `web/src/components/mentor/material-authoring.tsx` | Menyembunyikan aksi Ubah untuk `PUBLISHED` dan Hapus untuk non-`DRAFT`/`REJECTED`. |
| `web/src/components/mentor/question-authoring.tsx` | Menyembunyikan aksi Ubah untuk `PUBLISHED` dan Hapus untuk non-`DRAFT`/`REJECTED`. |
| `web/src/components/mentor/tryout-authoring.tsx` | Menyembunyikan aksi Ubah untuk `PUBLISHED` dan Hapus untuk non-`DRAFT`/`REJECTED`. |
| `web/docs/progress-2026-11-28.md` | Dokumentasi progres eksekusi, perubahan scope, dan daftar dependensi Backend. |

---

## E. Hasil Pengujian

| Pengujian | Perintah / Metode | Hasil |
|---|---|---|
| **ESLint** | `cd web; npm run lint` | **PASS** (exit code 0) |
| **TypeScript** | `cd web; npx tsc --noEmit` | **PASS** (exit code 0) |
| **Production Build** | `cd web; npm run build` (`next build --webpack`) | **PASS** (exit code 0, 20/20 static routes berhasil dibangun setelah retry error transient Windows `EPERM mkdir`) |
| **Unit Test (Vitest)** | Pemeriksaan `web/package.json` | **Tidak tersedia pada branch ini** (`vitest` berada di branch `feature/web-m6-1-auth`) |

---

## F. Bug dan Risiko

1. **Sinkronisasi Branch M6.1 Auth:** Branch aktif `feature/frontend-web` belum memuat commit M6.1 (`ad928f4` – `5cd6070`) yang berisi session store, JWT helper, HTTP client, halaman login, route guard, dan 60 unit test Vitest. Jika kedua branch digabungkan nanti, perlu perhatian khusus pada `navigation.ts` dan `app-shell.tsx`.
2. **Persistensi Data Mock:** Seluruh modul masih berjalan menggunakan `MockRepository` (`localStorage`), bukan Backend API nyata.
3. **Hak Edit Draf Soal Admin:** Implementasi saat ini memblokir edit/hapus di UI Bank Soal Admin (`edit: false, delete: false`). Jika Admin diharapkan dapat mengedit draf soal yang dibuatnya sendiri (bukan milik Mentor) sebelum terbit, aturan tersebut perlu dikonfirmasi.

---

## G. Blocker Nyata

1. **Integrasi Backend API (`api-adapter.ts`):** Belum dapat diaktifkan penuh karena endpoint REST/JSON dari tim Backend untuk domain `/students`, `/mentors`, `/materials`, `/question-bank`, `/tryout-packages`, `/schedules`, `/content-review`, dan `/settings` serta kontrak autentikasi JWT server belum tersedia/terverifikasi di repository ini.
2. **Eksekusi Test Suite M6.1:** Tidak dapat dijalankan di branch `feature/frontend-web` karena konfigurasi dan file test Vitest berada di branch `feature/web-m6-1-auth` (dilarang mengganti branch).

---

## H. Pekerjaan Berikutnya

- **P0:** Menggabungkan (*merge*) branch `feature/web-m6-1-auth` ke `feature/frontend-web` (atau sebaliknya) dan menyelesaikan konflik jika ada pada shell/navigasi sehingga login, route guard, dan 60 test Vitest aktif bersama modul terbaru.
- **P1:** Menyepakati kontrak endpoint Backend per domain (termasuk RBAC server-side untuk hak editorial konten dan pembuatan soal Admin) lalu menghubungkan `api-adapter.ts`.
- **P2:** Menentukan kebijakan produk apakah Admin diperbolehkan mengedit/menghapus draf soal buatannya sendiri sebelum berstatus `PUBLISHED`.
- **P3:** Menambahkan unit test untuk `QuestionBankService.createQuestion` (peran Admin) dan proteksi `canEditRow`/`canDeleteRow` pada `DataTable` setelah Vitest tersedia di branch utama.

---

## I. Git

- **Branch aktif:** `feature/frontend-web`
- **Status working tree:** 10 file dimodifikasi (`M`), direktori baru `web/docs/` belum dilacak (`??`).
- **Commit:** Tidak ada commit yang dilakukan.
