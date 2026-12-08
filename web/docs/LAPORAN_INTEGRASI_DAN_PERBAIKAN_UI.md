# Laporan Integrasi Backend & Perbaikan UI — Sahabat Alfary Web

**Tanggal:** 9 Desember 2026 (Asia/Jakarta)  
**Cakupan:** Hanya folder `web/` (tidak menyentuh `backend-ai/`, `frontendMobile/`, `client/`, atau `.env.local`).

---

## 1. Ringkasan Eksekutif

1. **Penemuan Kontrak Backend Aktual (`origin/main:backend-ai`):**
   - Pemeriksaan pada repository `https://github.com/alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7` (branch `main` dan `feature/backend-ai`) menunjukkan bahwa endpoint panel Admin (`/api/admin/*`) dan panel Mentor (`/api/panel/mentor/*`) **sudah tersedia** pada `backend-ai/src/routes/admin.routes.js` dan `backend-ai/src/routes/mentor.panel.routes.js` (termasuk `admin.web.controller.js`, `mentor.question.controller.js`, dan `mentor.panel.extra.controller.js`).
   - Endpoint health staging Railway pada `web/.env.local` (`https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api/health`) telah diverifikasi aktif dan merespons `{"success":true,"message":"Server running"}`.
2. **Integrasi Frontend-Backend:**
   - Guard base URL dan whitelist route pada `web/src/config/data-source.ts` serta `web/src/lib/api/http.ts` diperbarui agar menerima base URL staging Railway yang terverifikasi maupun `http://localhost:5000/api`, serta seluruh route panel Admin dan Mentor yang sudah tersedia di backend.
   - Ditambahkan DTO mapper `web/src/repositories/api/panel-dto.ts` untuk menormalkan perbedaan tipe/format respons MySQL/Express ke tipe TypeScript frontend (mis. `rating` string desimal → `number`, `status` lowercase/nullish → `ContentStatus`, `starts_at`/`ends_at` → `date`/`startTime`/`endTime`, dll.).
   - `web/src/repositories/api/api-adapter.ts` kini menghubungkan operasi CRUD, status workflow, jadwal, profil mentor, pengaturan admin, dan audit log ke endpoint backend yang sesuai.
3. **Perbaikan UI & Tabel (Temuan UJI 1):**
   - **Manajemen Materi Admin (`web/src/components/admin/material-management.tsx` & `web/src/services/material-service.ts`):** Menambahkan fitur **Tambah Materi** oleh Admin (sesuai Temuan UJI 1 poin 12 dan ketersediaan `POST /api/admin/materials`), modal **Lihat Isi Materi**, penanganan error via `useActionRunner` + `ActionAlert`, serta tombol aksi status (`Terbitkan` untuk `DRAFT`/`APPROVED`/`DEACTIVATED`/`REJECTED`, `Setujui`/`Tolak` untuk `SUBMITTED`, `Nonaktifkan` untuk `PUBLISHED`).
   - **Bank Soal Admin (`web/src/components/admin/question-bank-management.tsx`):** Melengkapi tombol aksi perubahan status pada seluruh state (`DRAFT` → Setujui/Terbitkan, `SUBMITTED` → Setujui/Tolak, `APPROVED`/`DEACTIVATED`/`REJECTED` → Terbitkan, `PUBLISHED` → Nonaktifkan) melengkapi modal detail dan form tambah soal.
   - **Paket Tryout Admin (`web/src/components/admin/tryout-package-management.tsx`):** Menambahkan `useActionRunner` + `ActionAlert` agar error backend (mis. 409 jika paket belum memiliki soal) tampil jelas, serta dukungan menerbitkan kembali paket berstatus `DRAFT`/`DEACTIVATED`.
   - **Manajemen Siswa Admin (`web/src/components/admin/student-management.tsx`):** Mengaktifkan aksi **Tambah, Ubah, dan Hapus** pada mode pagination server (`isServerPaginated`) karena backend `POST/PUT/DELETE /api/admin/students` sudah tersedia, serta memanggil `reloadData()` setelah mutasi.

---

## 2. Daftar Perubahan File (`web/`)

- `web/src/config/data-source.ts` — Mengizinkan host staging Railway terverifikasi dan `http://localhost:5000/api` untuk mengaktifkan domain API.
- `web/src/lib/api/http.ts` — Memperbarui `assertDocumentedBackendBaseUrl` dan `assertDocumentedBackendRequest` agar mengizinkan endpoint panel `/admin/*` dan `/panel/mentor/*` yang terverifikasi di `origin/main:backend-ai`.
- `web/src/repositories/api/panel-dto.ts` *(baru)* — DTO mapper aman untuk `Mentor`, `LearningMaterial`, `QuestionBankItem`, `TryoutPackage`, `ScheduleItem`, `MentorProfile`, `AuditLog`, dan `ContentStatus`.
- `web/src/repositories/api/api-adapter.ts` — Menghubungkan seluruh repository (`Student`, `Mentor`, `Material`, `QuestionBank`, `Tryout`, `Schedule`, `Settings`, `Audit`) ke endpoint backend aktual dengan DTO mapper.
- `web/src/services/material-service.ts` — Mengizinkan peran `admin` pada `createMaterial`.
- `web/src/components/admin/material-management.tsx` — Menambahkan form tambah materi Admin, modal detail isi materi, `ActionAlert`/`useActionRunner`, dan tombol aksi status lengkap.
- `web/src/components/admin/question-bank-management.tsx` — Melengkapi tombol aksi status pada baris `DRAFT`, `DEACTIVATED`, dan `REJECTED`.
- `web/src/components/admin/tryout-package-management.tsx` — Menambahkan `ActionAlert`/`useActionRunner` dan aksi terbitkan untuk status `DRAFT`/`DEACTIVATED`.
- `web/src/components/admin/student-management.tsx` — Mengaktifkan aksi CRUD (`create`, `edit`, `delete`) pada mode server pagination dan menyegarkan data via `reloadData()`.
- `web/src/lib/api/http.test.ts` & `web/src/repositories/api/api-adapter.test.ts` — Memperbarui unit test agar selaras dengan endpoint backend yang telah terverifikasi.

---

## 3. Catatan Kekurangan & Hal yang Perlu Ditindaklanjuti

1. **Fitur Header Search Global & Tombol Notifikasi (Temuan UJI 1 Poin 8):**
   - Masih berstatus nonaktif di header (`AppShell`). Pada `origin/main:backend-ai/server.js`, ditemukan route `/api/notifications` (`notification.routes.js`). Bila diperlukan, tombol notifikasi dapat diintegrasikan ke endpoint tersebut pada iterasi berikutnya, sedangkan pencarian global belum memiliki endpoint khusus lintas entitas (pencarian lokal per tabel sudah tersedia).
2. **Backend `listTryouts` (`admin.tryout.model.js`):**
   - Query `listTryouts()` pada backend mengembalikan `is_published` dan `question_count` tanpa kolom `status` string. Frontend sudah mengatasinya dengan fallback `isPublished ? "PUBLISHED" : "DRAFT"` di `panel-dto.ts`, namun idealnya backend juga menyertakan kolom `status` di `listTryouts()` agar status `review`/`approved`/`rejected` langsung terlihat di tabel daftar.
3. **Verifikasi Runtime Login & CRUD End-to-End:**
   - Karena kredensial akun uji Admin dan Mentor non-produksi tidak tersedia pada environment kerja ini, pengujian login langsung ke staging Railway belum dijalankan. Setelah akun uji tersedia, perlu diuji login Admin/Mentor, penyimpanan sesi `alfary.session`, serta uji CRUD di browser pada tiap halaman.
4. **Halaman Authoring Mentor (`ACTIVE_MOCK_MENTOR`):**
   - Beberapa komponen authoring Mentor (`material-authoring.tsx`, `question-authoring.tsx`, `tryout-authoring.tsx`) masih memakai `ACTIVE_MOCK_MENTOR.id` saat memanggil service; pada mode API, backend `mentor.panel` otomatis mengambil identitas dari token JWT (`req.user.id`), namun tampilan nama pembuat saat create di UI dapat diselaraskan dengan `sessionStore.get()` jika diperlukan.
5. **Peringatan `git diff --check` Lama:**
   - Trailing whitespace lama pada `web/docs/project_context.md:204` dibiarkan agar tidak mengubah catatan yang sudah ada sebelumnya.

---

## 4. Hasil Verifikasi

- `npm test -- --reporter=dot` (`web/`): **14 file test, 118 test lulus**.
- `npx tsc --noEmit --incremental false` (`web/`): **Lulus tanpa error**.
- `npm run lint` (`web/`): **Lulus tanpa error/warning**.
- `npm run build` (`web/`): **Lulus** (`next build --webpack`, 21/21 halaman statis berhasil dibangun, TypeScript lulus).

---

## 5. Tindak Lanjut Laporan Pemeriksaan Integrasi & UI/UX (9 Desember 2026)

1. **Ubah Kata Sandi & Umpan Balik Profil Mentor (`web/src/components/mentor/profile-view.tsx`):**
   - Menghapus simulasi lokal pada form ubah kata sandi; kini terhubung ke `PUT /api/users/password` saat mode server aktif (dengan validasi panjang minimal 8 karakter, kecocokan konfirmasi, status loading, dan pesan error/sukses dari server) serta dinonaktifkan dengan label `"Belum tersedia pada Mode Demo"` saat mode demo.
   - Menambahkan penanganan error (`saveError`) beserta tombol **Coba Lagi**, tombol **Batal** untuk mengembalikan perubahan yang belum disimpan, peringatan `beforeunload` saat ada perubahan belum tersimpan, pengelompokan field (**Identitas**, **Kontak**, **Informasi Mengajar**), dan tampilan `"Belum ada"` / `"Belum ada data"` saat metrik rating/siswa bernilai 0.
2. **Menu Akun di Header, Logout Mudah Ditemukan, & Navigasi Seluler (`web/src/components/auth/session-identity.tsx`, `web/src/components/layout/app-shell.tsx`, `web/src/components/layout/nav-link.tsx`):**
   - Mengubah identitas pengguna di header menjadi menu akun interaktif (menampilkan nama aktual sesi, email, badge role, tautan **Profil Saya** untuk Mentor, dan tombol **Keluar** di header selain tombol Keluar di sidebar).
   - Menambahkan badge indikator sumber data (`Terhubung ke Server` / `Data Demo`) tanpa membocorkan alamat internal, memperjelas label placeholder pencarian global yang nonaktif (`Pencarian global (segera hadir)`), serta menutup sidebar seluler otomatis saat item navigasi diklik.
3. **Verifikasi Ulang:**
   - `npm test -- --reporter=dot`, `npx tsc --noEmit --incremental false`, `npm run lint`, dan `npm run build` seluruhnya **lulus** setelah perubahan lanjutan ini.
