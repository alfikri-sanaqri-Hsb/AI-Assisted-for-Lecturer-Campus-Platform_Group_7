# Sahabat Alfary Web

Frontend Next.js untuk dashboard Admin dan Mentor. Repository ini berisi UI dan adapter; backend, database, dan keberhasilan deploy adalah tanggung jawab repository Backend.

## Menjalankan frontend

```powershell
npm install
npm run dev
```

Buka http://localhost:3000. Pemeriksaan lokal:

```powershell
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

## Sumber data dan status integrasi

Tanpa konfigurasi API, aplikasi menggunakan data demo dari `src/repositories/mock/initial-data.ts`. Konfigurasi API dibaca saat build:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_API_DOMAINS=auth,materials,questions,tryouts,schedules
```

Hanya domain `auth`, `materials`, `questions`, `tryouts`, dan `schedules` yang saat ini diizinkan memilih adapter API berdasarkan laporan backend yang tersedia. Keberadaan konfigurasi hanya berarti API dipilih; bukan bukti server aktif atau operasi berhasil. UI menampilkan status yang belum terverifikasi.

Domain `students`, `mentors`, `settings`, dan `audit` tetap memakai demo sampai kontrak aktualnya dikonfirmasi. Akibatnya metrik domain tersebut ditampilkan sebagai **Belum tersedia**, dan aksi tulis siswa dinonaktifkan pada mode campuran. Endpoint ringkasan dashboard khusus belum dikonfirmasi; angka ringkasan yang tersedia dihitung dari daftar domain terkait.

URL Railway yang dirujuk dalam laporan backend adalah `https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api`. Deploy setelah perbaikan backend dan migrasi database belum terkonfirmasi. Jangan menganggap URL ini aktif sebelum health check dan uji integrasi.

Sumber dokumentasi backend dan branch yang dilaporkan: [AI-Assisted-for-Lecturer-Campus-Platform_Group_7](https://github.com/alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7), branch `main`. Commit `3f20ac2` disebut dalam laporan yang diterima dan belum diverifikasi langsung.

## Struktur modul

- `src/app/`: routing halaman Admin dan Mentor.
- `src/components/`: UI, formulir, tabel, modal, dan umpan balik.
- `src/services/`: aturan penggunaan data dan alur kerja UI.
- `src/repositories/`: kontrak repository dan implementasi mock/API.
- `src/repositories/mock/`: seed data dan penyimpanan simulasi sesi browser.
- `src/repositories/api/`: adapter HTTP; tidak mengimplementasikan server.
- `src/config/`: pemilihan sumber data per domain.
- `docs/`: konteks produk, pemeriksaan kontrak, dan laporan status integrasi.

Lihat `docs/BACKEND_ACTION_REQUIRED.md` untuk kesenjangan yang masih perlu ditangani tim Backend dan `docs/project_context.md` untuk matriks izin produk.