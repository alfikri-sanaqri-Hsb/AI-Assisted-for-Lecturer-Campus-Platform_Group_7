# Audit Kualitas Frontend — Sahabat Alfary

**Tanggal:** 8 Desember 2026 (Asia/Jakarta)
**Ruang lingkup:** Frontend `web/`, terutama panel Admin dan Mentor; audit berdasarkan source, test yang tersedia, serta tiga laporan Backend yang disebutkan. Perubahan implementasi dibatasi pada kejelasan status data dan aksesibilitas state loading. **Siswa Binaan tidak dikerjakan dan tidak diubah.**

## Ringkasan

- UI panel Admin dan Mentor memiliki struktur yang sejalan dengan scope kerja yang tersedia: Admin mengelola dan meninjau; Mentor menulis konten dan mengelola pekerjaan akademik. Sumber produk masih mencatat ketidakjelasan apakah Admin boleh membuat materi.
- Tidak ada kontrak API Backend yang terverifikasi untuk operasi panel Admin/Mentor. Adapter API panel tidak boleh dianggap integrasi aktif. Guard fail-closed dipertahankan.
- Saat mode mock dipilih, panel menggunakan repository simulasi. Saat domain API dipilih, request panel yang tidak ada dalam kontrak tetap ditolak. Tidak ada fallback diam-diam ke mock.
- Perbaikan audit: banner kini menyebut adapter API “belum terverifikasi”, label “Data Riil Sistem” pada dashboard Admin dihapus, dan loading tabel materi memakai komponen status aksesibel.
- Test, lint, TypeScript, dan build berhasil. Tidak ada verifikasi runtime terhadap Backend.

## Status Git dan perlindungan perubahan lokal

Pemeriksaan dilakukan sebelum perubahan audit dan diulang setelah pemeriksaan:

- Branch: `feature/frontend-web`
- HEAD: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`
- Sebelum audit terdapat 28 file tracked yang berubah, banyak file untracked (termasuk laporan dan test), serta dokumen Backend audit untracked. Perubahan tersebut adalah kondisi lokal yang sudah ada; semuanya dipertahankan.
- Tidak membuat commit. Tidak mengubah Backend, `client/`, atau `.env.local`.

## Source-verified

### Scope dan alur UI Admin/Mentor

- Layout Admin membungkus halaman dengan `AuthGuard role="admin"`; layout Mentor memakai `AuthGuard role="mentor"`.
- Navigasi Admin mencakup dashboard, siswa, mentor, materi, bank soal, tryout, jadwal, review konten, dan pengaturan. Navigasi Mentor mencakup dashboard, materi, bank soal, tryout, jadwal, dan profil. Siswa Binaan ada di proyek, tetapi dikecualikan dari pekerjaan audit ini.
- Admin materi meninjau naskah yang diajukan Mentor, menyetujui/menolak, menerbitkan, dan menonaktifkan materi. Hal ini cocok dengan rumusan rinci bahwa Mentor/Tim Akademik menulis materi dan Admin mengkurasi. Tidak ada fitur pembuatan materi Admin yang ditambahkan. Keputusan hak Admin membuat materi masih terbuka dalam konteks produk.
- Pencarian global, notifikasi, dan pratinjau lintas peran saat auth sungguhan ditandai nonaktif. Item navigasi tanpa tujuan juga dirender nonaktif, bukan tautan yang tampak bekerja.

### Mock, placeholder, dan integrasi

- `src/config/data-source.ts` memilih sumber berdasarkan domain yang dikonfigurasi. `IS_MOCK_MODE` hanya memberi tahu apakah domain data memilih mock atau API; itu bukan bukti bahwa endpoint Backend tersedia atau berhasil.
- Repository simulasi menyimpan perubahan dalam sesi browser; data tersebut bukan data Backend dan berakhir bersama sesi.
- Laporan Backend yang dirujuk menyatakan hanya operasi login yang cocok dengan kontrak yang diperiksa; operasi panel Admin/Mentor terverifikasi: **0**. Kandidat route panel pada adapter API belum merupakan kontrak.
- Fail-closed guard di `src/lib/api/http.ts` tetap memeriksa base URL dokumenter dan method/path yang diizinkan sebelum token, body, atau fetch diproses. Tidak dihapus atau dilonggarkan.
- Status mock/API kini ditampilkan jelas oleh banner pada halaman panel. Label lama “Mode Integrasi Backend Aktif” dan “API Adapter Aktif” telah diganti menjadi “Adapter API Dipilih — Integrasi Belum Terverifikasi”. Banner juga menegaskan bahwa request tanpa kontrak ditolak dan tidak dialihkan ke mock.
- Klaim “Ringkasan Kinerja Platform (Data Riil Sistem)” di dashboard Admin diubah menjadi “Ringkasan Kinerja Platform”, karena data di mode mock bukan data riil Backend.

### Loading, error, empty state, dan aksi

- Komponen bersama menyediakan loading dengan `role=status`/polite, error dengan `role=alert` dan tombol coba lagi, serta notifikasi aksi sukses/gagal.
- Terdapat loading/error boundary route untuk panel Admin dan Mentor. Komponen data utama, termasuk manajemen siswa Admin, mentor, materi, soal, tryout, jadwal, settings, authoring Mentor, jadwal Mentor, dan profil, memiliki jalur loading/error yang terlihat. Pola persisnya berbeda antar komponen.
- Tabel DataTable membedakan “Tidak ada data pada halaman ini” dan “Tidak ada data ditemukan”. Modal riwayat materi juga mempunyai pesan kosong.
- Form penting menerapkan field wajib; validasi email/telepon tersedia pada pengelolaan siswa dan mentor Admin. Form penolakan materi/tryout meminta alasan. Validasi Frontend ini bukan pengganti validasi/otorisasi Backend.
- Loading manajemen materi sebelumnya hanya teks biasa; kini menggunakan `LoadingState` bersama agar status dibaca oleh teknologi bantu.
- Batas temuan: beberapa state dashboard menggunakan teks status lokal dan pesan gagal dengan instruksi muat ulang halaman (tanpa tombol retry khusus). Jalur error aksi tiap layar tidak seragam; karena kontrak Backend belum ada, belum aman mengubah aksi panel agar menyatakan keberhasilan integrasi. Ini perlu ditinjau lagi setelah kontrak tersedia.

### Route protection

- **Source-verified:** route Admin dan Mentor dibungkus guard berdasarkan role. Saat auth API aktif, guard memeriksa sesi, menolak role yang tidak cocok, dan mengembalikan sesi 401 ke login.
- **Source-verified:** dalam mode simulasi/mock, guard meneruskan halaman tanpa pemeriksaan sesi. Karena itu ini adalah proteksi alur UI simulasi, bukan kontrol keamanan server.
- API role/permission Admin dan Mentor, serta otorisasi server untuk route panel belum tersedia dalam kontrak Backend.

## Test-verified

Pemeriksaan diminta dijalankan pada kondisi kerja ini:

| Pemeriksaan | Hasil |
|---|---|
| `npm test -- --reporter=dot` | Lulus: 14 file, 118 test |
| `npm run lint` | Lulus |
| `npx tsc --noEmit --incremental false` | Lulus |
| `npm run build` | Lulus; Next.js 16.4.6, 21 route dibuat |
| `git diff --check` | Belum bersih: trailing whitespace pada `web/docs/project_context.md:204` |

Test runner menampilkan peringatan konfigurasi Vite tentang `configLoader: 'native'`; seluruh test tetap lulus.

Temuan `git diff --check` tersebut berada di file yang sudah memiliki perubahan lokal sebelum audit dan tidak berasal dari perubahan audit ini. File tidak diubah agar pekerjaan lokal tetap terjaga.

## Runtime-verified

- **Runtime integrasi Backend: 0 operasi panel terverifikasi.** Tidak ada login atau request panel yang dikirim ke host remote.
- Build produksi berhasil, tetapi itu bukan bukti koneksi API, autentikasi runtime, RBAC Backend, atau persistensi data.
- Laporan kesiapan Backend yang dirujuk mencatat URL staging belum dikonfirmasi dan health localhost tidak merespons saat audit Backend. `.env.local` tidak diubah dan domain API yang belum terverifikasi tidak diaktifkan oleh pekerjaan ini.
- Tidak ada verifikasi interaktif browser pada giliran audit ini.

## Mock / belum terintegrasi

Kelompok fitur panel pada laporan kesiapan masih merupakan mock atau belum memiliki integrasi API terverifikasi:

- **Admin (10):** dashboard, manajemen siswa, manajemen Mentor, review konten, materi, bank soal, paket tryout, jadwal, pengaturan, dan audit log.
- **Mentor (7 dalam inventaris laporan Backend):** dashboard, siswa binaan, authoring materi, authoring bank soal, paket tryout, jadwal, dan profil. Fitur Siswa Binaan dicatat hanya sebagai status dari laporan sebelumnya; tidak diperiksa atau diubah dalam audit ini.

Pada konfigurasi mock, data perubahan hanyalah simulasi sesi. Jika konfigurasi memilih domain API, pemilihan adapter bukan klaim koneksi berhasil; operasi tanpa kontrak dihentikan oleh fail-closed guard. Tidak ada endpoint, payload, atau base URL baru yang diasumsikan.

## Blocked oleh Backend

Mengacu pada `BACKEND_API_CONTRACT_AUDIT.md`, `BACKEND_ACTION_REQUIRED.md`, dan `LAPORAN_BACKEND_INTEGRATION_READINESS.md`:

- Base URL staging, health check, origin CORS, serta akun uji non-produksi Admin/Mentor belum terkonfirmasi.
- Belum ada kontrak endpoint panel untuk metrik dashboard, daftar/paginasi siswa atau Mentor, workflow review dan status konten, authoring Mentor, jadwal dan assignment, pengaturan Admin, maupun audit log.
- Model identitas Mentor, relasi user/profile, owner/assignment ID, role permission, dan aturan status konten belum disepakati/ditemukan di Backend source yang diperiksa.
- Endpoint generik profile/preferences yang ada tidak cukup membuktikan scope profil Mentor atau pengaturan panel.
- Keputusan produk apakah Admin boleh membuat materi masih perlu diselesaikan sebelum permission UI/API ditambah.

Sampai blocker ini ditutup, fitur tersebut harus diperlakukan sebagai mock atau belum terintegrasi; adapter dan nama method Frontend saja bukan bukti dukungan Backend.

## Perubahan audit dan batasan

Perubahan audit kecil hanya menyentuh:
- `src/components/dashboard/simulation-badge.tsx`: keterangan sumber data dan status integrasi.
- `src/app/admin/dashboard/dashboard-client.tsx`: menghapus klaim “Data Riil Sistem”.
- `src/components/admin/material-management.tsx`: memakai state loading aksesibel bersama.

Tidak ada perubahan implementasi besar, tidak ada perubahan pada guard fail-closed, Backend, `client/`, atau `.env.local`. Tidak ada commit.
