# Laporan Perbaikan Pra-Push — Sahabat Alfary Web

**Tanggal:** 9 Desember 2026 (Asia/Jakarta)  
**Branch frontend:** `feature/frontend-web` (push tidak dilakukan)  
**Branch backend menurut laporan yang diterima:** `main` pada `alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7`; commit `3f20ac2` dilaporkan, belum diverifikasi langsung.

## Perubahan

1. **Ringkasan dashboard dan status integrasi** — metrik hanya dihitung dari repository domain terkait. Domain yang tidak aktif/gagal dibaca menjadi `null` dan UI menampilkan “Belum tersedia”, bukan nol. Banner dan badge menyatakan “API dipilih · belum diverifikasi”; mock data diberi label sebagai demo.
2. **Kontrak domain** — API base URL dibatasi ke URL lokal port 5000 atau Railway yang dilaporkan. Daftar domain yang boleh memilih adapter dipersempit ke `auth`, `materials`, `questions`, `tryouts`, `schedules`. `students`, `mentors`, `settings`, dan `audit` tidak aktif sampai kontraknya dikonfirmasi. Siswa Binaan tidak dihitung pada ringkasan Mentor.
3. **Aksi siswa** — API siswa belum dinyatakan dalam laporan Backend. Pada mode campuran, halaman memperingatkan bahwa data siswa adalah demo dan menonaktifkan create/edit/delete/export. UI tidak mengirim perubahan siswa ke endpoint yang belum didukung.
4. **Izin dan owner** — `project_context.md` kini memiliki matriks final: Mentor/Tim Akademik menulis materi; Admin mengkurasi tanpa mengedit naskah materi. Admin dapat membuat soal baru, tetapi tidak mengubah naskah soal Mentor. Identitas author untuk soal API dihilangkan dari payload; Backend wajib mengambil owner dari JWT. Penghapusan permanen oleh Admin ditolak pada service materi/soal/tryout; kurasi memakai status deaktif, bukan delete. Konflik laporan Backend yang menyebut Admin dapat membuat materi dicatat sebagai pekerjaan penyelarasan Backend, bukan diadopsi sebagai perubahan kebijakan produk.
5. **Seed dan metrik** — tidak ditemukan paket tanpa soal atau butir soal dengan teks identik pada daftar seed saat ini; tidak ada baris yang dihapus. Empat paket merujuk 2, 2, 1, dan 1 ID soal, sementara `totalQuestions` mencatat 155, 40, 40, dan 20. Subtes/soal demo tidak cukup untuk memverifikasi jumlah itu, jadi ketidaksesuaian dicatat untuk fixture lanjutan. Metrik mentor yang tidak tersedia memakai `null` dan ditampilkan “Belum tersedia”.
6. **Tanggal, review, ponsel** — tanggal ISO ditampilkan dengan lokal Indonesia/WIB pada daftar yang diperbarui; agenda review dimulai pada `SUBMITTED`; tabel menampilkan petunjuk geser dan menjadi area fokus keyboard pada layar kecil.
7. **Dokumentasi** — README memakai variabel konfigurasi kode yang sebenarnya dan menyebut repo/branch backend yang dilaporkan. Dua audit historis diberi catatan koreksi sumber agar referensi `rianfikri-beep/sahabat-alfary` tidak dipakai untuk status sekarang. `BACKEND_ACTION_REQUIRED.md` memuat daftar kontrak dan konfirmasi yang masih diperlukan.

## Batas yang masih terbuka

- Deploy Railway setelah fix18 dan migrasi database tidak terkonfirmasi. Karena ini, konfigurasi domain bukan bukti koneksi/runtime berhasil.
- Laporan Backend yang diterima secara eksplisit menyebut route jadwal Admin dan GET jadwal Mentor, tetapi tidak memberikan matriks method/DTO lengkap untuk PUT/DELETE, konflik, settings, audit, siswa, atau summary. Domain yang tidak cukup terkonfirmasi tetap nonaktif. Untuk jadwal API, UI dibuat baca-saja; method tulis dan konflik belum cukup rinci untuk diaktifkan. Pengujian operasi staging belum dilakukan.
- Repository Backend berada di luar checkout proyek ini; file backend tidak dimodifikasi.
- Seed paket perlu fixture question set lengkap agar `totalQuestions`, jumlah subtes, dan `questionIds` saling mengunci tanpa membuat isi fiktif.

## Hasil pemeriksaan proyek

- `npx tsc --noEmit --incremental false` — **lulus**.
- `npm test -- --reporter=dot` — **14 file dan 120 test lulus** setelah ekspektasi payload owner diperbarui agar mengabaikan author mock.
- `npm run lint` — **lulus, 0 error dan 0 warning** setelah test payload owner diperbaiki.
- `npm run build` — **pernah lulus** sebelum perubahan akhir jadwal baca-saja. Build ulang sesudah perubahan tersebut dua kali gagal sebelum kompilasi karena `EPERM` saat Next.js mencoba menghapus `.next/server/app/admin/content-review.segments` yang terkunci OneDrive; typecheck final lulus, tetapi build final belum dapat dikonfirmasi.
- `git diff --check` — mendeteksi trailing whitespace pada baris notulensi historis `project_context.md` yang memakai spasi Markdown untuk line break; isi tersebut dipertahankan.

Tidak ada push atau deploy yang dilakukan. Semua perubahan berada pada working tree branch frontend yang sudah berisi sejumlah pekerjaan lokal sebelum sesi ini; tinjau `git status` sebelum memilih file untuk commit.