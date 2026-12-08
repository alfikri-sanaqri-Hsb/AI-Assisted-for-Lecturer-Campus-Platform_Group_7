# Laporan Kesiapan Integrasi Backend — Sahabat Alfary Web

**Tanggal:** 8 Desember 2026 (Asia/Jakarta)  
**Cakupan:** Frontend `web/`, referensi project read-only, dan Backend `backend-ai` pada `rianfikri-beep/sahabat-alfary` branch `main`. Tidak ada perubahan pada Backend, `client/`, `.env.local`, atau data remote.

## A. Ringkasan status integrasi

Dashboard Admin/Mentor **belum terintegrasi dengan API panel yang terverifikasi**. Backend source/docs yang ditemukan berfokus pada login dan fitur aplikasi siswa.

- Operasi yang source/document-verified dan cocok dengan Frontend: **1** (`POST /auth/login`); runtime-verified: **0**.
- Operasi data panel Admin/Mentor yang kontraknya terverifikasi: **0**.
- Kelompok fitur panel yang blocked: **17** (10 Admin, 7 Mentor; rincian D/E).
- Tidak ada login, bearer token, request panel, atau CRUD yang dikirim.

## B. Status base URL

API guide menyebut Web dev `http://localhost:5000/api`, CORS default `http://localhost:3000`. `.env.local` saat ini memakai host Railway `ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app`; tidak ada bukti Backend yang mengonfirmasi host tersebut milik Sahabat Alfary. Semua domain API tercantum aktif. Health check localhost yang terdokumentasi tidak merespons. Base URL **belum terverifikasi**; `.env.local` tidak diubah.

## C. API Contract Matrix

Rincian operasi, request/response, source links, status evidence, dan route panel kandidat ada di [BACKEND_API_CONTRACT_AUDIT.md](./BACKEND_API_CONTRACT_AUDIT.md). [API guide](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/docs/API.md), route registry, middleware, dan schema menegaskan API siswa tersedia, tetapi API panel Admin/Mentor tidak ditemukan.

## D. Status integrasi fitur Admin

| Fitur | Status |
|---|---|
| Dashboard | **Blocked:** belum ada endpoint metrik panel |
| Manajemen siswa | **Blocked:** `/admin/students`, DTO, pagination tidak ada dalam kontrak Backend |
| Manajemen Mentor | **Blocked:** daftar/status/permissions panel tidak ditemukan |
| Review konten | **Blocked:** moderation list, status workflow, dan endpoint keputusan belum ada |
| Materi | **Blocked:** Backend hanya membuktikan student read/complete; hak create Admin juga butuh keputusan produk |
| Bank soal | **Blocked:** tidak ada CRUD/review panel; API tryout siswa bukan authoring |
| Paket Tryout | **Blocked:** `GET /tryouts` hanya daftar siswa; route status/panel tak ditemukan |
| Jadwal | **Blocked:** tidak ada panel CRUD/assignment/conflict contract |
| Settings | **Blocked:** `/settings` yang ada mengelola preferensi user |
| Audit log | **Blocked:** route/table audit tidak ditemukan |

## E. Status integrasi fitur Mentor

| Fitur | Status |
|---|---|
| Dashboard | **Blocked:** belum ada metrik per Mentor |
| Siswa binaan | **Blocked:** assignment route tidak ada; adapter Frontend kandidatnya memeriksa role Admin |
| Materi | **Blocked:** authoring/draft/submit panel tidak ada; route `/materials` meminta role student |
| Bank soal | **Blocked:** authoring route Mentor tidak ditemukan |
| Paket Tryout | **Blocked:** list/create/edit/withdrawal panel tidak ada |
| Jadwal | **Blocked:** read-only jadwal milik Mentor tidak ada |
| Profil | **Blocked:** profile user generik belum membuktikan profile Mentor/ID yang benar |

## F. Ketidaksesuaian Frontend dan Backend

- Kandidat path Frontend `/admin/...` dan `/panel/mentor/...` tidak ada di route registry Backend.
- Pagination `halaman/per_halaman/cari/urut/arah`, DTO, error status dan permission panel belum kontrak.
- Schema memperlihatkan `users` + `user_profiles(user_id)`, tetapi tidak menunjukkan tabel Mentor, `author_id`, workflow status konten, audit log, atau jadwal yang terhubung ke Mentor.
- Jangan menyamakan `users.id`, Mentor profile ID, `author_id`, dan assignment ID; mapping Backend belum ditemukan.
- Auth docs mencontohkan response token; source menambah `id/email/role`. Frontend mendukung response fields/claim JWT.
- API guide menyebut `localStorage`, sedangkan web memakai `sessionStorage`; keputusan persistensi sesi perlu disahkan.
- Konteks produk punya dua rumusan hak Admin untuk membuat materi; permission tidak diubah sebelum keputusan produk jelas.

## G. Implementasi yang dilakukan

- HTTP client kini fail-closed: hanya menerima base URL Web lokal yang tercantum dalam dokumen dan path/method yang didukung kontrak terverifikasi. Request ditolak sebelum token dibaca, body diserialisasi, atau fetch dijalankan.
- Login menampilkan pesan yang jelas jika base URL belum dikonfirmasi.
- Unit test menguji host dan endpoint yang ditolak serta memastikan token/body/fetch tidak disentuh.
- Disusun [audit API](./BACKEND_API_CONTRACT_AUDIT.md) dan [daftar tindakan Backend](./BACKEND_ACTION_REQUIRED.md).
- `.env.local` tidak diubah. Tidak ada fallback mock produksi yang ditambahkan.

## H. Hasil automated test

| Check | Hasil |
|---|---|
| `npm test -- --reporter=dot` | **Lulus:** 14 file, 118 test; warning Vite configLoader bukan kegagalan |
| `npm run lint` | **Lulus** |
| `npx tsc --noEmit --incremental false` | **Lulus** |
| `npm run build` | **Lulus:** Next.js 16.4.6, 21 route |
| `git diff --check` | Trailing whitespace baseline di `web/docs/project_context.md:204`; file itu tidak diubah dalam audit ini |

## I. Hasil runtime test

Runtime API: **tidak terverifikasi**. Health check lokal timeout/tidak merespons; URL remote bukan host terkonfirmasi. Tidak diuji login, token, session terhadap Backend, 401/403, RBAC lintas-role, list/pagination panel, CRUD, atau status setelah reload. Tidak ada request ke host remote. Smoke test UI lokal sebelumnya membuktikan no-session route menuju login, bukan integrasi Backend.

## J. Daftar blocker Backend

1. URL staging resmi, health, CORS, dan akun uji non-produksi.
2. Kontrak endpoint panel Admin/Mentor: list/DTO/pagination, RBAC, owner/assignment, review/status, schedule, profile, settings/audit.
3. Model user ID vs Mentor profile ID dan skema author/assignment.
4. State transitions konten dan cara memeriksa status terbaru setelah reload.

Rincian permintaan spesifik per fitur: [BACKEND_ACTION_REQUIRED.md](./BACKEND_ACTION_REQUIRED.md).

## K. Keputusan produk yang masih dibutuhkan

- Apakah Admin boleh membuat materi? Rumusan rinci menyebut Mentor/Tim Akademik membuat dan Admin memverifikasi/publikasi; satu rumusan lain menyebut Admin bisa menambah/mengurangi materi.
- Hak Admin untuk status/permission Mentor dan batas assignment.
- Persistensi sesi web (`sessionStorage` atau `localStorage`) dan masa berlaku token.
- Workflow status materi, bank soal, dan tryout, termasuk penarikan konten terbit.

## L. Kondisi Git

- Branch `feature/frontend-web`; HEAD tetap `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`.
- Perubahan lokal sebelumnya dipertahankan. Tidak ada edit `client/`, Backend, atau `.env.local`; tidak ada commit.
- File kode yang disentuh audit ini: `web/src/lib/api/http.ts`, `web/src/components/auth/login-form.tsx`, `web/src/lib/api/http.test.ts` (test sudah memiliki perubahan lokal sebelum audit).
- Dokumen baru: `web/docs/BACKEND_API_CONTRACT_AUDIT.md`, `web/docs/BACKEND_ACTION_REQUIRED.md`, `web/docs/LAPORAN_BACKEND_INTEGRATION_READINESS.md`.
- `git diff --check` tetap menunjukkan whitespace baseline di `web/docs/project_context.md:204`.

> **Koreksi sumber (9 Desember 2026):** Referensi repository `rianfikri-beep/sahabat-alfary` pada audit ini bukan repository Backend yang ditunjuk oleh laporan Backend terbaru. Repository yang dilaporkan adalah [alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7](https://github.com/alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7), branch `main`. Rincian backend terbaru yang diterima menyebut commit `3f20ac2`; commit, source, dan runtime tidak diverifikasi langsung pada sesi ini. Gunakan matriks di README dan `BACKEND_ACTION_REQUIRED.md` sebagai status terkini. Deploy Railway pasca fix18 dan migrasi database tetap belum terkonfirmasi. Teks di bawah ini adalah audit historis terhadap repository yang disebut di dalamnya, bukan verifikasi source backend yang benar.