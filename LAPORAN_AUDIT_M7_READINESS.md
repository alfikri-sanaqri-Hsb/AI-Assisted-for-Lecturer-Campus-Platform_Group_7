# AUDIT PROGRESS WEB DASHBOARD SAHABAT ALFARY

**Tanggal Audit:** 29 November 2026  
**Branch Aktif:** `feature/frontend-web` (base commit `730c23d` + working tree lokal)  
**Target:** Kesiapan menuju **M7 — Validation & Finalization**

---

### A. Executive Summary

- **Kondisi Proyek Saat Ini:** Aplikasi Web Dashboard Admin dan Mentor di direktori `web/` telah memiliki struktur App Router lengkap (18 halaman), lapisan service, repository abstraction (`MockRepository` + skeleton `ApiAdapter`), komponen `DataTable` interaktif, serta penyesuaian scope terbaru (pengeluaran Siswa Binaan dari Mentor, Admin dapat membuat soal, proteksi UI konten `PUBLISHED`).
- **Posisi Milestone:** Berada di antara **M5/M6.1** (operasional UI lengkap di Mock Mode; namun fondasi autentikasi M6.1 + Vitest masih berada di branch terpisah `feature/web-m6-1-auth` dan integrasi Backend nyata M6.2–M6.5 belum dimulai).
- **Estimasi Readiness Menuju M7:** **64% (Cukup berkembang, belum siap finalisasi)**.
- **Kesimpulan Objektif:** Secara fungsionalitas UI dan aturan bisnis di Mock Mode, dashboard sudah sangat matang untuk demo internal. Namun, untuk memasuki tahap validasi & finalisasi M7 secara utuh, proyek masih terhalang oleh: (1) belum digabungkannya branch `feature/web-m6-1-auth` (login, route guard, Vitest), (2) belum adanya kontrak & endpoint Backend nyata untuk M6.2–M6.5, dan (3) belum dilakukannya pengujian browser E2E (desktop & mobile).

---

### B. Current Project Status

- **Branch Aktif:** `feature/frontend-web` (`730c23d`).
- **Working Tree:** 10 file dimodifikasi (`M`) + direktori `web/docs/` belum dilacak (`??`), seluruhnya lulus ESLint, TypeScript, dan production build.
- **Struktur Proyek (`web/src/`):**
  - `app/`: Root (`/`), `/admin/*` (9 rute), `/mentor/*` (7 rute, `/mentor/students` diarahkan ke `/mentor/dashboard`).
  - `components/`: `admin/` (8 modul), `mentor/` (6 modul), `dashboard/`, `layout/`, `ui/` (`DataTable`, `GlassModal`, `StatusBadge`, `useActionRunner`).
  - `services/` (9 service) & `repositories/` (`interfaces.ts`, `mock/`, `api/api-adapter.ts`).
  - `types/` (10 file definisi tipe).
- **Dokumentasi Tersedia:** `web/docs/project_context.md`, `web/docs/jobdesk.md`, `web/docs/penjelasan.md`, `web/docs/progress-2026-11-28.md`, `web/docs/laporan-eksekusi-2026-11-29.md`, `web/README.md`. Dokumen `API.md`, `progress_be.md`, dan `README.md` root **tidak ditemukan**.
- **Status Konsolidasi:** Branch `feature/web-m6-1-auth` (`ad928f4`, 6 commit di depan `730c23d`) siap di-merge ke `feature/frontend-web` tanpa konflik file (0% overlap).

---

### C. Feature Audit

| Feature | Role | Status | Evidence | Remaining Work | Blocker |
|---|---|---|---|---|---|
| Login & Autentikasi | Admin & Mentor | **BLOCKED** (di branch ini) | Belum ada di `feature/frontend-web`; tersedia di `feature/web-m6-1-auth` (`ad928f4`) | Merge `feature/web-m6-1-auth` + sambungkan ke API `/auth/login` | Penggabungan branch & endpoint auth BE |
| Route Protection & Logout | Admin & Mentor | **BLOCKED** (di branch ini) | `AuthGuard` & `LogoutButton` ada di `feature/web-m6-1-auth` | Merge `feature/web-m6-1-auth` | Penggabungan branch |
| Dashboard Overview | Admin & Mentor | **DONE** (Mock) | `app/admin/dashboard/page.tsx`, `app/mentor/dashboard/page.tsx`, `dashboardService` | Sambungkan ke metrik API nyata | Endpoint dashboard BE |
| Manajemen Siswa | Admin | **DONE** (Mock) | `components/admin/student-management.tsx`, `studentService` | Integrasi API `/students` | Endpoint `/students` BE |
| Manajemen Mentor | Admin | **DONE** (Mock) | `components/admin/mentor-management.tsx`, `mentorService` | Integrasi API `/mentors` | Endpoint `/mentors` BE |
| Manajemen Jadwal | Admin | **DONE** (Mock) | `components/admin/schedule-management.tsx`, validasi WIB | Integrasi API `/schedules` | Endpoint `/schedules` BE |
| Lihat Jadwal (Read-Only) | Mentor | **DONE** (Mock) | `components/mentor/schedule-view.tsx` | Integrasi API `/schedules` | Endpoint `/schedules` BE |
| Materi Pembelajaran | Admin & Mentor | **DONE** (Mock) | `material-management.tsx`, `material-authoring.tsx`, `materialService` | Integrasi API `/materials` | Endpoint `/materials` BE |
| Bank Soal (termasuk Admin buat soal) | Admin & Mentor | **DONE** (Mock) | `question-bank-management.tsx`, `question-authoring.tsx`, `questionBankService` | Integrasi API `/question-bank` | Endpoint `/question-bank` BE |
| Paket TryOut & Penarikan | Admin & Mentor | **DONE** (Mock) | `tryout-package-management.tsx`, `tryout-authoring.tsx`, `tryoutService` | Integrasi API `/tryout-packages` | Endpoint `/tryout-packages` BE |
| Peninjauan Konten (Approve/Reject/Publish/Deactivate) | Admin | **DONE** (Mock) | `content-review-hub.tsx`, `contentReviewService` | Integrasi API `/content-review` | Endpoint kurasi BE |
| Siswa Binaan (Scope Removal) | Mentor | **DONE** | Dihapus dari `navigation.ts`, `mentor/dashboard`, `app/page.tsx`; `/mentor/students` redirect | — | — |
| Profil Mentor & Pengaturan Admin | Admin & Mentor | **PARTIAL** (Mock) | `profile-view.tsx` (ubah password masih simulasi lokal), `settings-hub.tsx` | Integrasi API profil, ubah sandi, & settings | Endpoint `/settings` & `/auth/password` BE |

---

### D. Business Rules Audit

| Aturan Bisnis | Status | Bukti di Kode |
|---|---|---|
| Admin mengelola siswa & mentor | **VERIFIED** (Mock) | `AdminStudentManagement`, `AdminMentorManagement`, `studentService`, `mentorService` |
| Admin mengelola jadwal; Mentor tidak dapat mengubah jadwal | **VERIFIED** | `AdminScheduleManagement` (CRUD + validasi jam/tanggal), `MentorScheduleView` (read-only) |
| Admin melakukan review, approve, publish, deactivate, dan reject dengan alasan wajib | **VERIFIED** | `contentReviewService`, `questionBankService`, `materialService`, `tryoutService` (validasi `reason.trim()`) |
| Admin tidak mengedit isi soal/materi milik Mentor | **VERIFIED** | `updateQuestionContent`, `updateMaterialContent`, `updateTryoutContent` melempar error jika `requesterRole === "admin"`; UI Admin `edit: false` |
| Admin diperbolehkan membuat soal baru | **VERIFIED** | `QuestionBankService.createQuestion` mengizinkan `"admin"` & `"mentor"`; form aktif di `AdminQuestionBankManagement` |
| Mentor hanya mengedit konten sebelum `PUBLISHED`; konten `PUBLISHED` diproteksi | **VERIFIED** | Service menolak edit saat `PUBLISHED`; UI `DataTable` menyembunyikan tombol Ubah (`canEditRow`) & membatasi Hapus (`canDeleteRow`) |
| Mentor tidak lagi memiliki fitur Siswa Binaan | **VERIFIED** | Dihapus dari sidebar, dashboard, landing page; `/mentor/students` redirect ke `/mentor/dashboard` |
| Enforcement keamanan final di sisi server | **NEEDS VERIFICATION** | Frontend bukan enforcement final; menunggu validasi RBAC pada Backend |

---

### E. API Integration Audit

Seluruh modul saat ini berstatus **Mock Only** (menggunakan `MockRepository` + `localStorage` melalui `IS_MOCK_MODE = true` pada `web/src/config/data-source.ts`). `web/src/repositories/api/api-adapter.ts` baru berupa skeleton.

| Module | Integration Status | Evidence | Missing Endpoint / Work | Dependency |
|---|---|---|---|---|
| Auth & Session | **Not Implemented** (di branch ini) | Ada di `feature/web-m6-1-auth` | Merge branch + kontrak `/auth/login`, `/auth/logout` | Backend Auth API |
| Dashboard Metrics | **Mock Only** | `dashboardService` membaca `MockRepository` | Endpoint ringkasan metrik atau agregasi API | Backend API |
| Students | **Mock Only** | `ApiStudentRepository` skeleton `/students` | Kontrak & endpoint `/students` | Backend API |
| Mentors | **Mock Only** | `ApiMentorRepository` skeleton `/mentors` | Kontrak & endpoint `/mentors` | Backend API |
| Materials | **Mock Only** | `ApiMaterialRepository` skeleton `/materials` | Kontrak & endpoint `/materials` | Backend API |
| Question Bank | **Mock Only** | `ApiQuestionBankRepository` skeleton `/questions` | Kontrak & endpoint `/question-bank` | Backend API |
| Tryout Packages | **Mock Only** | `ApiTryoutRepository` skeleton `/tryouts` | Kontrak & endpoint `/tryout-packages` | Backend API |
| Schedules | **Mock Only** | `ApiScheduleRepository` skeleton `/schedules` | Kontrak & endpoint `/schedules` | Backend API |
| Content Review & Settings | **Mock Only** | `ApiSettingsRepository` & `ApiAuditRepository` skeleton | Kontrak & endpoint kurasi, settings, & audit log | Backend API |

---

### F. Testing Report

| Test | Result | Details | Severity |
|---|---|---|---|
| ESLint (`cd web; npm run lint`) | **PASS** | Exit code 0, tidak ada error/warning | — |
| TypeScript (`cd web; npx tsc --noEmit`) | **PASS** | Exit code 0, seluruh tipe valid | — |
| Production Build (`cd web; npm run build`) | **PASS** | Exit code 0, 20/20 static routes berhasil dibangun (memerlukan retry setelah error transient Windows `EPERM mkdir`) | Low (env Windows/OneDrive) |
| Unit Test (Vitest) | **NOT VERIFIED** | Belum tersedia di branch `feature/frontend-web` (berada di `feature/web-m6-1-auth`) | **High** |
| Browser E2E & Responsivitas (1440px & 390×844) | **NOT VERIFIED** | Tidak dilakukan pengujian browser interaktif pada sesi ini | **Medium** |

---

### G. UX/UI Audit

- **Critical:** Tidak ditemukan blocker UI yang merusak alur di Mock Mode.
- **High:**
  - Belum ada halaman `/login` dan route guard aktif di branch `feature/frontend-web` (menunggu merge `feature/web-m6-1-auth`).
- **Medium:**
  - Ubah kata sandi pada `MentorProfileView` masih berupa simulasi lokal (sudah diberi label jujur `(simulasi lokal)`).
  - Pengujian visual & responsivitas aktual pada viewport desktop (1440px) dan mobile (390×844) belum diverifikasi di browser.
- **Low:**
  - Error `EPERM mkdir` transient saat `next build` pada direktori yang disinkronkan OneDrive di Windows.

---

### H. Security & Reliability Audit

1. **Route Protection & Role Restriction:** Di branch `feature/frontend-web` saat ini belum ada autentikasi/guard aktif (pengguna dapat langsung mengakses `/admin/*` dan `/mentor/*`). Solusi sudah tersedia di `feature/web-m6-1-auth` dan wajib segera di-merge.
2. **Frontend-only RBAC:** Proteksi hak editorial (Admin tidak edit soal Mentor, Mentor tidak edit konten `PUBLISHED`) sudah diterapkan di service dan UI, namun **tidak dapat dijadikan pengaman final** tanpa validasi JWT dan RBAC di Backend.
3. **Secrets:** Tidak ditemukan secret/kredensial hardcoded di source code `web/src/`.
4. **Mock Mode Safety:** `SimulationBanner` dan label simulasi lokal sudah ditampilkan dengan jelas agar data mock tidak disamarkan sebagai data produksi.

---

### I. M7 Readiness Score

| Kategori | Bobot | Skor (0–100) | Kontribusi | Bukti & Kekurangan |
|---|---:|---:|---:|---|
| Functional completeness | 25% | 85 | 21.25 | Seluruh modul Admin & Mentor + penyesuaian rapat selesai di Mock Mode; kurang login/guard dari branch M6.1 & ubah password nyata. |
| API integration readiness | 20% | 25 | 5.00 | Skeleton `ApiAdapter` & `data-source.ts` ada, tetapi HTTP client/case converter masih di `feature/web-m6-1-auth` dan 0 domain terhubung ke BE nyata. |
| Testing & quality | 20% | 50 | 10.00 | ESLint, `tsc`, dan `next build` PASS; namun Vitest belum ter-merge ke branch ini dan browser E2E belum dijalankan. |
| Business rules & workflow | 15% | 90 | 13.50 | Aturan editorial, jadwal Admin, penghapusan Siswa Binaan Mentor, dan pembuatan soal Admin terverifikasi di kode & UI. |
| UX & responsive quality | 10% | 75 | 7.50 | Design system konsisten, loading/error/empty/confirmation state lengkap; belum diverifikasi langsung di browser 1440px & 390×844. |
| Security & reliability | 10% | 65 | 6.50 | Validasi input & error handling baik; namun route guard/auth belum aktif di branch ini dan RBAC server-side belum ada. |
| **Total Readiness Score** | **100%** | — | **63.75% (~64%)** | **Interpretasi (50–74%):** *Implementasi cukup berkembang, tetapi belum siap finalisasi.* |

---

### J. Remaining Work

- **P0 — Critical Blocker:**
  1. Commit perubahan lokal di `feature/frontend-web` dan merge `feature/web-m6-1-auth` (mengaktifkan login, route guard, HTTP client, dan Vitest).
  2. Menyepakati kontrak endpoint REST API dengan tim Backend (`API.md`).
- **P1 — Must Complete Before Demo/Finalization:**
  1. Integrasi domain prioritas (minimal Auth + 1–2 domain utama bila BE siap, atau pastikan Mock Mode stabil untuk demo).
  2. Menjalankan seluruh unit test Vitest + menambah test untuk `QuestionBankService.createQuestion` (Admin) dan `DataTable` `canEditRow`/`canDeleteRow`.
  3. Verifikasi browser manual pada viewport desktop (1440px) dan mobile (390×844).
- **P2 — Important Improvements:**
  1. Konfirmasi kebijakan apakah Admin boleh mengedit/menghapus draf soal buatannya sendiri sebelum `PUBLISHED`.
  2. Integrasi API untuk modul tersisa (M6.2–M6.5).
- **P3 — Optional Improvements:**
  1. Polishing aksesibilitas keyboard & audit performa bundle.

---

### K. Roadmap to M7

| Task ID | Deskripsi | Prioritas | Dependency | Acceptance Criteria | Effort | Status |
|---|---|---|---|---|---|---|
| **M7-01** | Commit working tree & merge `feature/web-m6-1-auth` ke `feature/frontend-web` | P0 | Persetujuan Project Owner | Working tree bersih, auth/guard/Vitest aktif, `npm test` PASS | S | TODO |
| **M7-02** | Tambah unit test untuk fitur baru (Admin create soal, `canEditRow`/`canDeleteRow`) | P1 | M7-01 | Test baru lulus di Vitest | S | TODO |
| **M7-03** | Verifikasi browser desktop (1440px) & mobile (390×844) seluruh rute | P1 | M7-01 | Tidak ada console error & horizontal overflow | M | TODO |
| **M7-04** | Integrasi API per domain (`M6.2`–`M6.5`) sesuai kontrak Backend | P0/P1 | Endpoint & `API.md` dari BE | Domain terhubung ke BE dengan error handling & fallback | L | BLOCKED (BE) |
| **M7-05** | Finalisasi & validasi rilis M7 (`lint`, `tsc`, `test`, `build`, UAT) | P1 | M7-01 s.d. M7-04 | Seluruh checklist M7 terpenuhi | M | TODO |

---

### L. Final Verdict

1. **Apakah dashboard sudah siap memasuki tahap validasi?**  
   **Belum sepenuhnya** di branch `feature/frontend-web` saat ini karena fondasi autentikasi & Vitest masih terpisah di `feature/web-m6-1-auth`. Setelah di-merge, dashboard **siap** untuk validasi UI/UX & alur bisnis (Mock Mode).
2. **Apakah dashboard sudah siap finalisasi?**  
   **Belum.** Masih membutuhkan integrasi Backend (atau keputusan final demo berbasis Mock Mode) dan verifikasi browser E2E.
3. **Berapa persen readiness saat ini?**  
   **64%**.
4. **Apa 5 pekerjaan paling penting yang masih tersisa?**  
   (1) Konsolidasi/merge `feature/web-m6-1-auth` ke `feature/frontend-web`, (2) Menjalankan & melengkapi unit test Vitest, (3) Pengujian browser desktop & mobile, (4) Menyepakati kontrak endpoint Backend, (5) Integrasi bertahap `ApiAdapter` untuk domain prioritas.
5. **Apa blocker terbesar?**  
   Belum tersedianya kontrak & endpoint REST API dari tim Backend untuk mengaktifkan `ApiAdapter` secara nyata.
6. **Apa strategi paling realistis untuk menyelesaikan proyek sebelum deadline?**  
   Segera konsolidasikan `feature/web-m6-1-auth` ke `feature/frontend-web`, verifikasi penuh di Mock Mode sebagai *baseline demo yang aman*, lalu integrasikan domain satu per satu menggunakan sakelar `NEXT_PUBLIC_API_DOMAINS` seiring kesiapan endpoint Backend.
7. **Apa yang harus dihentikan agar scope tidak melebar?**  
   Hentikan penambahan fitur baru di luar scope inti (fitur AI di web, gamification, atau pengembalian Siswa Binaan Mentor) sampai integrasi dan validasi M7 selesai.
