# Laporan Day 6 — Pagination Contract & Dashboard Preparation

## 1. Executive summary

Fondasi pagination telah ditambahkan tanpa mengganti kontrak array lama: client
HTTP kini dapat mempertahankan `meta`, repository API yang kontraknya
terverifikasi menyediakan `getPage()` opsional, dan query dasar dipetakan ke
parameter backend berbahasa Indonesia. Respons dengan daftar atau metadata yang
malformed ditolak secara eksplisit.

Kontrak summary Admin juga sudah diberi tipe dan mapper yang memvalidasi tepat
metrik yang disediakan backend. Mapper belum dihubungkan ke halaman dashboard:
shape backend tidak mencakup semua kebutuhan UI, dan Server Component saat ini
tidak dapat membaca Bearer token dari `sessionStorage`.

**Status Day 6: COMPLETE untuk fondasi/contract preparation, bukan integrasi
runtime atau aktivasi UI/API.** Semua domain data tetap tidak diaktifkan dan
mock tetap menjadi jalur default.

## 2. Branch, commit, dan working tree

- Branch frontend tetap `feature/frontend-web`; tidak ada checkout branch.
- Frontend HEAD: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`, sama dengan ref
  lokal `origin/feature/frontend-web` saat pemeriksaan.
- Backend source diperiksa dari ref lokal
  `origin/feature/backend-ai`, commit
  `a804575949264e82f4a5ff2a2b74ad7c130db303`. Ref ini berbeda dari commit
  `1d41c03` yang dikutip laporan Day 1–4; freshness terhadap GitHub tidak
  diverifikasi.
- Sebelum perubahan, worktree memuat perubahan lokal Day 5 pada HTTP client,
  HTTP tests, dan API adapter, perubahan `web/docs/project_context.md`, serta
  laporan/test yang belum terlacak dari pekerjaan sebelumnya. Semuanya
  dipertahankan dan diintegrasikan; laporan Day 5 sudah ada dan tidak ditimpa.
- Setelah perubahan, hanya file frontend terkait kontrak/test dan laporan Day 6
  yang ditambahkan atau diubah. Tidak ada perubahan backend, `client/`,
  dependency, atau konfigurasi domain API. Status akhir tetap pada branch
  target; seluruh laporan lama dan perubahan `project_context.md` tetap ada.

## 3. Investigasi kontrak pagination backend

**SOURCE VERIFIED** dari `backend-ai/src/utils/listQuery.js`:

- Page-based, bukan offset-based: `halaman` (default 1, minimum 1, maksimum
  1.000.000) dan `per_halaman` (default 10, rentang 1–100).
- Pencarian: `cari`, dipangkas whitespace dan maksimum 100 karakter.
- Sorting: `urut` harus ada pada allowlist khusus endpoint; `arah` hanya `asc`
  atau `desc`.
- Metadata umum: `halaman`, `per_halaman`, `total`, `total_halaman`; jumlah
  halaman dihitung dengan `ceil(total / per_halaman)`.
- Query invalid ditolak dengan HTTP 400. Ini source behavior, bukan hasil
  runtime.
- List ber-envelope `{ success, message, data, meta }`; kontrak khusus
  `/api/admin/orders` menambahkan `paid_count` dan `paid_amount` di dalam `meta`.
- Kontrak berbeda: `/api/admin/tryouts` dan list soal nested tryout mengembalikan
  `data` tanpa `meta` serta tidak memakai parser pagination bersama.

## 4. Endpoint pagination mapping

Semua status di kolom kontrak merujuk source backend pada commit di atas, bukan
runtime. Parameter `halaman`, `per_halaman`, `cari`, `urut`, dan `arah` adalah
parameter bersama hanya untuk route yang benar-benar memakai `parseListQuery`.

| Endpoint | Query contract dari source | Response contract | Frontend mapping | Status |
|---|---|---|---|---|
| `GET /api/admin/students` | Query bersama; sort `terbaru/nama/email/tryout/skor`; default terbaru-desc | `data[]` + metadata umum | `ApiStudentRepository.getPage()`; metadata dan query dasar dipetakan. Field filter khusus tidak ditambahkan | SOURCE VERIFIED |
| `GET /api/admin/mentors` | Query bersama; sort `terbaru/nama`; default terbaru-desc | `data[]` + metadata umum | `ApiMentorRepository.getPage()`; metadata dan query dasar dipetakan | SOURCE VERIFIED |
| `GET /api/admin/materials` | Query bersama + `status`, `subject`; sort `terbaru/judul/mapel/diperbarui` | `data[]` + metadata umum | `ApiMaterialRepository.getPage()` untuk role Admin | PARTIALLY VERIFIED |
| `GET /api/admin/content-review` | Query bersama + status; default status `pending_review`, sort `diperbarui` asc | Antrean materi saja, `data[]` + metadata umum | Belum ada repository content-review API khusus | SOURCE VERIFIED |
| `GET /api/admin/questions` | Query bersama + `status`, `subject`, `tryout_id`, `author_id`; sort `terbaru/mapel` | `data[]` hasil mapper soal + metadata umum | `ApiQuestionBankRepository.getPage()` untuk Admin; filter domain belum dipetakan | PARTIALLY VERIFIED |
| `GET /api/panel/mentor/questions` | Query bersama + `status`, `subject`; author berasal dari token, bukan query client | `data[]` hasil mapper soal + metadata umum | `ApiQuestionBankRepository.getPage()` untuk Mentor; endpoint terkonfirmasi ada pada source ref ini | PARTIALLY VERIFIED |
| `GET /api/panel/mentor/materials` | Query bersama + status; sort `terbaru/judul/mapel/diperbarui`, default diperbarui-desc; author dari token | `data[]` + metadata umum | `ApiMaterialRepository.getPage()` untuk Mentor | PARTIALLY VERIFIED |
| `GET /api/admin/schedules` | Query bersama + `mentor_id`, `status`, `type`, `date`; sort `terbaru/mulai`, default mulai-asc | `data[]` + metadata umum | `ApiScheduleRepository.getPage()` untuk Admin | PARTIALLY VERIFIED |
| `GET /api/admin/mentors/:id/schedules` | Query bersama; sort jadwal, default mulai-asc | `data[]` + metadata umum; route tetap Admin-only | Belum ada method page khusus per mentor | SOURCE VERIFIED |
| `GET /api/admin/audit-logs` | Query bersama + `actor`, `target`; sort hanya `terbaru` | `data[]` + metadata umum | `ApiAuditRepository.getPage()` untuk Admin | PARTIALLY VERIFIED |
| `GET /api/admin/mentor-sessions` | Query bersama + `mentor_id`, `akan_datang`; default mulai-desc | `data[]` + metadata umum | Belum menjadi repository frontend Day 6 | SOURCE VERIFIED |
| `GET /api/admin/orders` | Query bersama + `status`; sort `terbaru/nominal` | `data[]`; metadata umum ditambah `paid_count`, `paid_amount` | Belum menjadi repository frontend Day 6; metadata tambahan belum dimodelkan | PARTIALLY VERIFIED |
| `GET /api/admin/videos` | Query bersama + `subject`, `terbit`; sort `terbaru/judul/mapel/urutan`, default urutan-asc | `data[]` + metadata umum | Tidak ada repository video pada adapter yang diperiksa | SOURCE VERIFIED |
| `GET /api/admin/tryouts` | Tanpa query pagination bersama | `data[]`, tanpa `meta` | Sengaja tidak diberi `getPage()` | SOURCE VERIFIED — NOT PAGINATED |

`/api/panel/mentor/students` juga memakai pagination pada source, tetapi fitur
siswa binaan telah dikeluarkan dari scope frontend dan tidak dipetakan.
Endpoint-endpoint di atas tidak diuji dengan server hidup.

Ref backend yang diperiksa mendaftarkan route soal Mentor di
`mentor.panel.routes.js` melalui `mentor.question.controller`. Ini memperbarui
temuan “endpoint tidak ditemukan” pada blueprint Day 4 yang menggunakan ref
lebih lama.

## 5. Kontrak pagination frontend

- Sebelumnya semua `getAll()` repository mengembalikan array; HTTP client
  membuang `meta`. `DataTable` menjalankan pencarian, sorting, dan pagination
  secara lokal atas array yang diterima.
- Ditambahkan `PaginationQuery`, `PaginationMetadata`, dan
  `PaginatedResult<T>` di `web/src/types/pagination.ts`.
- Interface repository hanya mendapat method `getPage?()` opsional pada domain
  relevan. Method array `getAll()` tidak berubah dan mock repository tidak
  diwajibkan mengimplementasikan method baru.
- API pagination tersedia untuk siswa, mentor, materi, soal, jadwal, dan audit
  sesuai route yang memakai metadata. TryOut tidak dipaksa memakai kontrak ini.
- HTTP baru menyediakan `requestWithMeta()` tanpa mengubah hasil `request()`
  lama. Metadata camelCase dipetakan eksplisit ke
  `page/perPage/total/totalPages`; nilai hilang, tidak lengkap, tidak valid,
  maupun list bukan-array menghasilkan error eksplisit.
- Query dasar dipetakan ke parameter backend dengan `URLSearchParams`.
  Filter per endpoint dan validasi allowlist `urut` masih perlu mapper khusus.
- **Batas DTO:** item list tetap memakai tipe repository yang sudah ada, tetapi
  beberapa row backend berbeda secara semantik/field dari model UI. Mapper row
  domain belum dibuat. Konsumen UI belum dialihkan ke `getPage()` dan domain
  terkait tidak boleh diaktifkan sebelum DTO serta filter dipetakan.
- Pemanggilan `getAll()` pada API endpoint yang server-paginated masih berisiko
  hanya menerima page default backend. UI saat ini tetap menggunakan mock;
  migrasi UI ke `getPage()` adalah blocker sebelum aktivasi API domain.

## 6. Admin Dashboard contract

**SOURCE VERIFIED**:

- Endpoint: `GET /api/admin/dashboard`, terdaftar di router Admin setelah
  `authMiddleware` dan `requireRole('admin')`.
- Controller mengembalikan envelope sukses dengan objek `data`; error diteruskan
  ke middleware umum. Tidak ada pagination.
- Query SQL pada `admin.model.getDashboardSummary()` menghitung:
  `total_students`, `total_mentors` (mentor aktif saja), `total_tryouts`
  (TryOut terbit saja), `total_materials`, `pending_review` (materi berstatus
  `pending_review` saja), `paid_orders`, dan `total_ai_insights`.
- Response tidak menyediakan total siswa aktif/nonaktif, mentor nonaktif,
  konten ditolak/terbit, jadwal mendatang, atau audit activities. Field tersebut
  tidak dihitung atau direka oleh mapper frontend.
- Global error middleware memberi envelope gagal `{success:false,message}`;
  source route memasang autentikasi dan role Admin. HTTP status/error aktual
  **NOT VERIFIED** tanpa runtime.

Frontend saat ini: `app/admin/dashboard/page.tsx` adalah async Server Component
yang memanggil `dashboardService.getAdminDashboardMetrics()`. Service
mengagregasi tujuh repository dan membentuk metrik/list yang lebih luas dari
summary backend. Session token disimpan di `sessionStorage`; Server Component
tidak dapat membaca token tersebut melalui session store saat ini. Dashboard
masih memakai sumber mock/default dan tidak memanggil endpoint summary.

Ditambahkan `mapAdminDashboardMetrics()` dengan input dan output bertipe.
Mapper memberi nama yang mempertahankan semantik source (mentor aktif, TryOut
terbit, review materi), memvalidasi setiap count sebagai integer non-negatif,
dan melempar `INVALID_DASHBOARD_RESPONSE` untuk object/field/null yang tidak
valid. Mapper belum dihubungkan ke page karena tidak mencakup seluruh model UI
dan belum ada strategi token untuk Server Component.

## 7. Tests dan validation

**TEST VERIFIED**:

- HTTP tests memverifikasi metadata dipertahankan/camelCase, metadata yang
  tidak ada tetap tidak ada, dan error API tetap diteruskan.
- Adapter tests memverifikasi pemetaan query/metadata, empty list, metadata
  tidak lengkap, malformed list, error response, serta pemilihan endpoint
  Admin/Mentor.
- Dashboard mapper tests memverifikasi field yang tersedia saja dan menolak
  null/missing/malformed values.
- `npm test -- --reporter=dot`: **lulus, 8 file / 90 tes**. Dibanding Day 5
  baseline 7 file / 81 tes: satu file test baru dan sembilan tes tambahan.
- `npm run lint`: **lulus**.
- `npx tsc --noEmit`: **lulus**.
- `npm run build`: **lulus**, 21 route prerendered.
- `git diff --check`: pemeriksaan global menemukan trailing whitespace lama
  pada `web/docs/project_context.md:204`, tidak diubah oleh Day 6. Pemeriksaan
  scoped pada file perubahan Day 6 lulus.

Vitest tetap menampilkan warning konfigurasi `configLoader: 'native'`; test
berhasil dan warning tidak terkait perubahan Day 6.

## 8. Mock, auth, dan RBAC

- Mock repository dan service tidak diubah. `getAll()` tetap berupa array dan
  `DataTable` tetap melakukan pagination lokal.
- Repository method baru opsional, sehingga implementasi mock lama tidak
  mengalami breaking change. Tes, typecheck, dan build lulus.
- Sakelar `NEXT_PUBLIC_API_DOMAINS`, pemilihan repository, dan `API_BASE_URL`
  tidak diubah. Tidak ada domain API yang diaktifkan oleh perubahan ini; source
  memilih mock bila tidak ada domain data yang dikonfigurasi. Nilai `.env` tidak
  disalin ke laporan.
- Route summary Admin dilindungi auth + role Admin pada source. Token frontend
  berada di `sessionStorage` dan bukan boundary otorisasi; backend tetap wajib
  memeriksa token/role.
- Route Mentor question dan material bersifat Mentor-only; ownership difilter
  menggunakan user ID token. Client tidak boleh mengirim author ID sebagai
  otorisasi.

## 9. Evidence, limitations, dan runtime assumptions

| Evidence class | Hasil |
|---|---|
| SOURCE VERIFIED | Query parser, metadata builder, controller/model summary, route dan middleware pada backend ref lokal |
| DOCUMENTATION VERIFIED | Konteks proyek dan laporan Day 1–5 dibaca; laporan lama tidak ditimpa |
| TEST VERIFIED | Contract tests HTTP, pagination adapter, dashboard mapper, serta suite frontend lulus |
| RUNTIME VERIFIED | Tidak ada |
| NOT VERIFIED | Freshness GitHub ref, response aktual/MySQL scalar types, token/session runtime, response domain item, dan filter/sort request dari UI |
| BLOCKED | Integrasi Dashboard server-side tanpa desain token; migrasi UI dan DTO domain; test backend live tanpa runtime dan akun uji |

Tidak ada backend server yang dijalankan atau request live yang dilakukan.
Build frontend bukan bukti runtime API.

## 10. Blockers dan risk classification

| Priority | Risk/status |
|---|---|
| P0 | Tidak ada P0 yang terverifikasi dari pekerjaan ini. Ini bukan penilaian keamanan runtime. |
| P1 | Jangan aktifkan domain list API sebelum UI menggunakan `getPage()`, mapper DTO row/filter endpoint tersedia, dan respons tidak terpotong pada default page. |
| P1 | Dashboard API tidak boleh dipanggil dari Server Component dengan asumsi token `sessionStorage`; perlu keputusan client-fetch/BFF/cookie dan pengujian auth. |
| P1 | Backend commit yang diperiksa adalah ref lokal; belum dipastikan sama dengan backend yang akan dijalankan. Runtime, akun uji, dan RBAC response belum diverifikasi. |
| P2 | Summary backend tidak memenuhi seluruh metrik dan aktivitas UI; produk perlu memilih metrik UI yang didukung atau kontrak tambahan, bukan mengisi nilai buatan. |
| P2 | Filter query khusus endpoint dan nilai sort allowlist belum dimasukkan ke API `getPage()`; `/admin/orders` juga memiliki metadata tambahan. |
| P3 | Tidak ada temuan P3 baru. |

## 11. Day 7 recommended scope

Setelah backend owner mengonfirmasi commit target dan test environment:

1. Bekukan tipe DTO serta mapper row untuk satu endpoint read-only yang dipilih,
   termasuk filter/sort yang benar-benar dipakai halaman.
2. Migrasikan satu tabel UI ke `getPage()` agar server page tidak tersaji sebagai
   dataset lengkap; pertahankan mock implementation dan uji perbedaan total.
3. Sepakati batas metrik dashboard UI terhadap summary backend.
4. Pilih strategi fetch yang dapat mengirim token dengan aman, lalu uji 401/403
   pada backend uji sebelum mengaktifkan satu domain.

Tidak ada pekerjaan Day 7 atau aktivasi runtime dilakukan dalam Day 6.
