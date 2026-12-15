# LAPORAN AUDIT DAY 1 — SAHABAT ALFARY

**Tanggal audit:** 29 November 2026
**Target audit:** Frontend Web Admin & Mentor, direktori `web/`
**Branch target:** `feature/frontend-web`
**Sifat audit:** Read-only terhadap aplikasi. File laporan ini adalah satu-satunya file baru yang dibuat.

## 1. Executive Summary

Frontend memiliki fondasi UI yang cukup luas untuk demo internal berbasis mock: 9 rute Admin, 7 rute Mentor aktif, login, pembatas akses UI, repository/service, CRUD simulasi, validasi, workflow kurasi, serta komponen loading/error/empty. Baseline pemeriksaan saat ini bersih: 60 unit test lulus, ESLint dan TypeScript lulus, dan production build berhasil.

**Kesiapan MVP terintegrasi: 58/100.** Ini bukan skor keamanan atau ukuran kualitas visual. Skor terutama dibatasi oleh adapter domain yang belum disesuaikan dengan route backend, fitur yang masih menggunakan data mock, serta autentikasi dan operasi lintas peran yang belum diverifikasi melalui backend berjalan.

**Kesimpulan:** layak untuk demo internal dalam Mock Mode dengan batasan yang diumumkan; belum layak disebut terintegrasi atau siap rilis publik. Target penyelesaian 10 hari masih mungkin dicapai **secara bersyarat** bila tim backend segera menyepakati/menyediakan kontrak yang belum ada, akun uji Admin/Mentor tersedia, dan alur browser serta role benar-benar diuji. Bila endpoint Mentor untuk soal, tryout, jadwal, dan profil mandiri tidak tersedia tepat waktu, scope tersebut harus dinyatakan tetap mock atau dibatasi, bukan diasumsikan selesai.

Tidak ditemukan blocker P0 terverifikasi. P1 terverifikasi mencakup mismatch path/payload API, aturan edit profil Mentor oleh Admin yang tidak ditegakkan UI, identitas Mentor yang masih tetap pada identitas mock saat alur API diaktifkan, dan tidak adanya route backend Mentor untuk beberapa fitur inti.

### Pemeriksaan ulang pekerjaan Antigravity

`LAPORAN_AUDIT_M7_READINESS.md` yang sudah ada tidak mencerminkan kondisi branch target sekarang. Laporan itu mengacu ke commit `730c23d` dan menyatakan autentikasi serta Vitest masih terpisah; faktanya HEAD target sekarang `0bbfb1b`, commit `d7fdf67` telah menggabungkan `feature/web-m6-1-auth`, `web/package.json` memiliki script `test`, dan test suite berjalan dengan hasil 60 test lulus. Laporan tersebut dipertahankan dan tidak ditimpa.

Sebagian kesimpulannya masih benar—fitur data masih mock dan belum ada pengujian browser—tetapi klaim “backend API/kontrak tidak tersedia” perlu diperhalus: source backend ditemukan pada ref lokal `origin/feature/backend-ai`, namun ref itu bukan branch yang sedang di-checkout pada workspace ini dan backend tidak dijalankan. Karena itu route dapat diverifikasi dari source, bukan dari runtime.

## 2. Repository & Working State

| Item | Kondisi yang diverifikasi |
|---|---|
| Repository | `C:\Users\LENOVO\OneDrive\Desktop\sahabat-alfary` |
| Branch target | `feature/frontend-web` |
| HEAD | `0bbfb1b fix(web): update vitest and resolve dependency vulnerabilities` |
| Tracking | HEAD sama dengan `origin/feature/frontend-web`; tidak ada ahead/behind yang dilaporkan Git |
| Perubahan lokal saat audit dimulai | `M web/docs/project_context.md`; `?? LAPORAN_AUDIT_M7_READINESS.md` |
| Dampak laporan ini | `LAPORAN_AUDIT_DAY1.md` menjadi file laporan baru; aplikasi tidak diubah |
| Worktree lain | Worktree `laporan_audit_day1` berada pada commit `0bbfb1b`; worktree `audit_web_dashboard` dan `feature/web-m6-1-auth` berada pada `ad928f4`; `integration/frontendweb` ditandai `prunable` oleh Git |
| Branch/recovery | `backup/frontend-web-pre-consolidation` tersedia pada commit lama `730c23d`; branch `feature/web-m6-1-auth` tetap ada sebagai referensi recovery |
| Backend pada workspace target | Tidak ada direktori `backend-ai` di HEAD/worktree target. Ref `origin/feature/backend-ai` tersedia lokal pada `1d41c03`, satu commit di depan `origin/main` `641e4d9`; backend tidak di-checkout atau dijalankan |

Perubahan lokal `web/docs/project_context.md` dipertahankan. Tambahan notulensi di file itu menyebut 65 endpoint dan refresh token 7 hari, sedangkan panduan backend pada ref yang diperiksa menyatakan belum ada refresh token. Di file yang sama, pemisah Markdown `---s` tampak salah format. Klaim notulensi tersebut tidak diperlakukan sebagai bukti implementasi backend.

Dokumen `target_proyek_sahabat_alfary.md` dan `API.md` di root tidak ditemukan. Dokumen proyek yang tersedia dan dibaca meliputi `web/docs/project_context.md`, `web/docs/penjelasan.md`, `web/docs/jobdesk.md`, `web/docs/progress-2026-11-28.md`, `web/docs/laporan-eksekusi-2026-11-29.md`, dan `web/README.md`. Panduan API berada pada ref backend di `backend-ai/docs/API.md` dan `backend-ai/docs/PANDUAN_FE_WEB.md`.

## 3. Verification Results

| Check | Result | Evidence |
|---|---|---|
| Unit test frontend | **PASS — 60 test, 6 file** | `cd web; npm test -- --reporter=dot`; tidak ada test browser/E2E |
| ESLint | **PASS** | `cd web; npm run lint`, exit code 0 |
| TypeScript | **PASS** | `cd web; npx tsc --noEmit`, exit code 0 |
| Production build | **PASS — 21 route prerendered** | `cd web; npm run build`; build berhasil |
| Git status / branch | **PASS — read-only diperiksa** | `git status --short --branch`, `git branch --show-current`, `git log -1` |
| Backend route inspection | **SOURCE-ONLY** | Baca `origin/feature/backend-ai` pada commit `1d41c03`; backend tidak dijalankan |
| Browser, visual, responsive, keyboard | **NOT VERIFIED** | Tidak dilakukan pengujian browser manual |
| Integrasi HTTP / kredensial nyata | **NOT VERIFIED** | Tidak ada request backend runtime dan kredensial tidak digunakan |

Vitest mengeluarkan peringatan non-blocking terkait konfigurasi Vite `configLoader: 'native'` dan sintaks ESM pada `vitest.config.ts`. Seluruh test tetap lulus. Build memuat konfigurasi `.env.local`, tetapi isi file tersebut tidak diperiksa; nilai domain API yang benar-benar aktif tidak diklaim.

## 4. Admin Feature Inventory

Status memakai klasifikasi yang ditetapkan pada arahan. “API source” berarti keberadaan route terlihat pada source backend di ref lokal; itu **bukan** bukti endpoint berhasil dijalankan.

| Feature | Route | Status | Data Source | API Evidence | Defect | Priority |
|---|---|---|---|---|---|---|
| Login, logout, session | `/login` | `PARTIAL` | API hanya bila domain `auth` diaktifkan; selain itu login route mengarahkan ke `/` | Frontend `auth-service.ts` mengirim `POST /auth/login`; backend route `POST /api/auth/login` ada di `backend-ai/src/routes/auth.routes.js` | Login belum diuji terhadap server. Guard client-side; session token di `sessionStorage`. Panduan menyebut `scripts/create-admin.js`, tetapi script itu tidak ada pada daftar file `backend-ai/scripts/` di ref tersebut | P1 |
| Dashboard Admin | `/admin/dashboard` | `MOCK / LOCAL DATA` | `dashboardService` agregasi repository; repository default mock | Backend memiliki `GET /api/admin/dashboard`; halaman tidak memanggil endpoint itu, melainkan mengambil data dari beberapa repository | Halaman prerender statis; judul “Data Riil Sistem” tidak konsisten dengan `SimulationBanner` dan mock source. Perubahan session mock berisiko tidak tercermin pada ringkasan | P1 |
| Manajemen siswa | `/admin/students` | `MOCK / LOCAL DATA` | `studentService` → repository mock secara default | Backend source mempunyai `/api/admin/students`, detail/create/update/delete dan status `PUT /api/admin/students/:id/status` | Adapter memakai path generik `/students...`; mapping status/domain serta pagination belum disesuaikan | P1 |
| Manajemen mentor | `/admin/mentors` | `MOCK / LOCAL DATA` | `mentorService` → repository mock secara default | Backend source mempunyai `/api/admin/mentors...`, permissions/status, dan delete | `AdminMentorManagement` menampilkan edit untuk data Mentor yang sudah terdaftar, padahal keputusan terbaru membatasi edit Admin pada tahap registrasi awal. Path frontend `/mentors...` berbeda dari path Admin backend | P1 |
| Materi akademik | `/admin/materials` | `MOCK / LOCAL DATA` | `materialService` dan repository mock | Backend source memiliki `/api/admin/materials`, review/publish/status; panel Mentor berbeda path `/api/panel/mentor/materials` | Frontend adapter menggunakan `/materials`; struktur status dan operasi perlu dimapping. Tidak ada integrasi terverifikasi | P1 |
| Bank Soal | `/admin/question-bank` | `MOCK / LOCAL DATA` | `questionBankService`, repository mock; Admin dapat membuat soal | Backend source mempunyai route Admin `/api/admin/questions` serta route soal per tryout | Adapter memakai `/questions`. Status backend (`review` dlsb.) perlu dipetakan ke status UI. Opsi A–E tersedia di UI, sedangkan dokumentasi backend contoh masih menyebut A–D; kontrak perlu dikonfirmasi sebelum integrasi | P1 |
| Paket TryOut | `/admin/tryout-packages` | `MOCK / LOCAL DATA` | `tryoutService`, repository mock; workflow approve/reject/publish/deactivate | Backend source menyediakan `/api/admin/tryouts...` dan operasi soal/subtes | Adapter `/tryouts...` tidak sama. Struktur targetBatch/author/subtests/history UI tidak setara dengan contoh response backend. API guide menyebut delete tryout dapat menghapus riwayat pengerjaan siswa | P1 |
| Jadwal | `/admin/schedules` | `MOCK / LOCAL DATA` | `scheduleService`, repository mock; validasi slot/bentrok pada service | Source backend memiliki `/api/admin/schedules` GET/POST/PUT/DELETE dan `/api/admin/schedules/check-conflicts` | Adapter memakai `/schedules...`; backend guide menyatakan jadwal umum belum tersedia, bertentangan dengan route source di commit backend yang lebih baru. Konfirmasi versi yang akan dijalankan dan mapping `starts_at`/`ends_at`, mentor, serta siswa | P1 |
| Peninjauan konten | `/admin/content-review` | `MOCK / LOCAL DATA` | `contentReviewService` menggabungkan tiga repository mock | Source backend memiliki `/api/admin/content-review`, route review/publish materi, dan status soal/tryout | Tidak ada repository API khusus `content-review`; workflow UI memutakhirkan domain repository generik yang path/status-nya belum sama. Perlu sepakati status transitions dan feedback | P1 |
| Pengaturan & audit | `/admin/settings` | `MOCK / LOCAL DATA` | `settingsService`, `auditRepository` mock | Source backend memiliki `/api/admin/settings` dan `/api/admin/audit-logs` | Frontend adapter menggunakan `/settings` dan `/audit-logs`; update audit/response belum diuji terhadap backend | P2 |

## 5. Mentor Feature Inventory

| Feature | Route | Status | Data Source | API Evidence | Defect | Priority |
|---|---|---|---|---|---|---|
| Login, logout, session | `/login` | `PARTIAL` | Sama dengan Admin | Endpoint login bersama tersedia di source backend; response mengandung `id`, `email`, `token`, `role` | Belum diuji runtime; guard bukan pengganti otorisasi server | P1 |
| Dashboard Mentor | `/mentor/dashboard` | `MOCK / LOCAL DATA` | Agregasi beberapa repository mock | Backend memiliki `GET /api/panel/mentor/summary` | Frontend menghitung ringkasan sendiri dan memakai `ACTIVE_MOCK_MENTOR.id`; tidak mengonsumsi sesi login untuk menentukan mentor aktif. Route prerender statis | P1 |
| Profil Mentor | `/mentor/profile` | `MOCK / LOCAL DATA` | `settingsService` dan `ACTIVE_MOCK_MENTOR` | Backend source hanya menunjukkan `/api/admin/mentors/:id/profile` pada router Admin; tidak ada route profil mandiri Mentor pada `mentor.panel.routes.js` | Form profil memakai identitas mock. Form ubah password hanya simulasi lokal dan menampilkan pesan sukses simulasi; tidak memanggil API | P1 |
| Materi Mentor | `/mentor/materials` | `MOCK / LOCAL DATA` | `materialService`, repository mock; ownership/status diperiksa di service | Backend mempunyai `/api/panel/mentor/materials` untuk list/create/update/submit/delete | Path generik adapter berbeda; skema/status dan identitas request harus dipetakan. Tidak diverifikasi dengan backend | P1 |
| Bank Soal Mentor | `/mentor/question-bank` | `MOCK / LOCAL DATA` | `questionBankService`, repository mock; validasi duplikasi lokal | Tidak ditemukan route soal di `mentor.panel.routes.js`; `/api/mentors` pada `mentor.routes.js` untuk role student, bukan panel Mentor | CRUD/submit Mentor tidak memiliki endpoint Mentor yang terverifikasi di ref backend | P1 — blocked by backend contract |
| TryOut Mentor | `/mentor/tryout-packages` | `MOCK / LOCAL DATA` | `tryoutService`, repository mock; ownership/status di service | `admin.routes.js` memiliki endpoint Admin `/api/admin/tryouts...`; `mentor.panel.routes.js` tidak memiliki route tryout Mentor | Tidak ada endpoint authoring Mentor yang ditemukan. Request withdrawal frontend generik tidak dapat dipakai sebagai endpoint Admin karena route backend ada di router yang mensyaratkan role Admin | P1 — blocked by backend contract |
| Jadwal Mentor (lihat saja) | `/mentor/schedules` | `MOCK / LOCAL DATA` | `scheduleService`, repository mock; UI read-only | Source backend `/api/admin/mentors/:id/schedules` berada pada router yang diproteksi role Admin; panel Mentor tidak menyediakan route jadwal | Memanggil endpoint Admin dengan sesi Mentor akan berkonflik dengan role restriction. Perlu endpoint/kontrak Mentor read-only | P1 — blocked by backend contract |
| Siswa Binaan | `/mentor/students` | `NOT IMPLEMENTED` (sengaja di luar scope aktif) | Tidak ada pada navigasi aktif | Route melakukan redirect ke `/mentor/dashboard` | Sesuai keputusan terbaru pada `web/docs/progress-2026-11-28.md`. Komponen lama dan agregasi `assignedStudentsCount` masih tersisa, tetapi bukan fitur rute aktif | P2 (sisa kode/kontrak) |

### Catatan operasional lintas fitur

- CRUD yang tampil pada modul utama menggunakan service/repository dan mock persistence, bukan backend live. Repository default memilih mock ketika domain API tidak disertakan pada `NEXT_PUBLIC_API_DOMAINS`.
- Validasi email dan telepon pada form siswa serta form Mentor menggunakan helper terpusat di `web/src/lib/validation/email.ts` dan `phone.ts`. Form jadwal menegakkan format/rentang waktu dan konflik pada service. Field angka TryOut Mentor membatasi durasi dan jumlah butir menjadi bilangan bulat positif (`min: 1`, `step: 1`).
- Halaman Admin/Mentor mempunyai error/loading boundaries dan sebagian besar komponen memuat empty state/validasi/konfirmasi melalui DataTable dan Modal. Rincian UX per viewport belum diuji manual.
- Workflow konten Mentor menggunakan `canEditRow`/`canDeleteRow` untuk melarang edit konten terbit dan membatasi hapus DRAFT/REJECTED di `material-authoring.tsx`, `question-authoring.tsx`, dan `tryout-authoring.tsx`. Aturan service tetap hanya simulasi frontend.
- Bukti test yang ada menguji session, auth service/access, HTTP client, konversi case, dan konfigurasi data-source. Tidak ditemukan test komponen/halaman CRUD, test integrasi ke server, maupun E2E.

## 6. API Integration Audit

### Infrastruktur frontend

- `web/src/config/data-source.ts`: sumber data dipilih per domain melalui `NEXT_PUBLIC_API_DOMAINS`; domain data kosong berarti mock. URL API berasal dari `NEXT_PUBLIC_API_URL`, default `/api`.
- `web/src/lib/api/http.ts`: fetch JSON, Bearer token dari session store, konversi object camelCase → snake_case, unwrap `{ success, message, data }`, respons camelCase, error normalisasi, dan callback ketika menerima 401.
- `web/src/lib/auth/session.ts`: menyimpan sesi pada `sessionStorage`, membaca `exp` JWT untuk expiry tampilan, dan tidak memverifikasi tanda tangan token (dinyatakan sebagai tanggung jawab backend).
- `web/src/repositories/index.ts`: memilih repository API per domain; komentar menyebut API data masih kerangka M6.2. Semua fitur domain harus tetap mock kecuali kontrak yang benar-benar sudah disiapkan.
- Tidak ditemukan timeout atau retry eksplisit pada HTTP client. Retry tidak boleh ditambahkan otomatis tanpa mempertimbangkan operasi tulis/idempotency.

### Ketidaksesuaian payload dan coverage

1. Adapter repository mengirim body dengan `JSON.stringify(data)`. HTTP client hanya mengubah object body menjadi snake_case; body string dikirim apa adanya. Jadi body dari adapter tidak melewati converter snake_case yang sudah diuji.
2. Endpoint API adapter generik seperti `/students`, `/mentors`, `/materials`, `/questions`, `/tryouts`, `/schedules`, `/settings`, `/audit-logs` tidak sama dengan kebanyakan route Admin backend yang memakai prefix `/admin`. Resource `/api/materials`, `/api/tryouts`, `/api/mentors` juga dipakai backend untuk aplikasi siswa dengan role berbeda.
3. API backend memakai query pagination seperti `cari`, `urut`, `arah`, `halaman`, `per_halaman`, sementara adapter saat ini tidak membentuk kontrak pagination tersebut. Filter `authorId` generik juga bukan pengganti route panel Mentor yang role-aware.
4. Envelope/error HTTP sudah memiliki unit test, tetapi response domain aktual, field, enum status, list `meta`, penanganan null/404, dan operasi tulis belum diverifikasi terhadap server.
5. Tidak semua route UI memiliki API yang ekuivalen: endpoint soal/tryout/jadwal/profil Mentor mandiri tidak tampak pada panel Mentor di source backend ref yang diperiksa.

### Ringkasan endpoint dan status verifikasi

| Feature | Endpoint frontend saat ini | Backend source/doc yang ditemukan | Status bukti |
|---|---|---|---|
| Login | `POST /auth/login` | `POST /api/auth/login` | Path cocok bila base URL `/api`; route dan respons tercantum di backend guide/source. Runtime belum diuji |
| Dashboard Admin | Agregasi repository (students, mentors, materi, soal, tryout, jadwal, audit) | `GET /api/admin/dashboard` | Endpoint backend ada; frontend tidak menggunakannya |
| Siswa | `/students`, `/students/:id`, `POST/PUT/DELETE` | `/api/admin/students...`; status `PUT /api/admin/students/:id/status` | Mismatch prefix dan operasi status; API docs/source tersedia, belum runtime |
| Mentor | `/mentors...` | `/api/admin/mentors...`; permissions/status/delete | Mismatch prefix/struktur; `/api/mentors` publikasi mentor siswa ber-role student |
| Materi | `/materials...` | `/api/admin/materials...`, `/api/panel/mentor/materials...` | Mismatch path dan peran |
| Soal | `/questions...` | `/api/admin/questions...`; soal tryout `/api/admin/tryouts/:id/questions` | Endpoint Admin ada; endpoint authoring Mentor tidak ditemukan |
| Tryout | `/tryouts...` | `/api/admin/tryouts...`; endpoint siswa `/api/tryouts...` | Mismatch role/path; endpoint authoring Mentor tidak ditemukan |
| Jadwal | `/schedules...`, konflik dengan `mentorId` | `/api/admin/schedules...`, konflik di `/api/admin/schedules/check-conflicts` | Route source Admin ada; panduan backend menyatakan belum ada jadwal umum. Mentor read-only tidak tersedia |
| Review konten | Service memutakhirkan repository domain | `/api/admin/content-review`; route review/status material/question/tryout | Belum ada adapter review khusus; perlu menyepakati transisi dan payload |
| Profil/settings/audit | `/mentors/:id/profile`, `/settings`, `/audit-logs` | `/api/admin/mentors/:id/profile`, `/api/admin/settings`, `/api/admin/audit-logs` | Prefix berbeda; profil mandiri Mentor tidak ditemukan |

### Backend verification boundaries

Source diperiksa melalui ref lokal `origin/feature/backend-ai` pada commit `1d41c03`; ref tersebut satu commit di depan `origin/main` pada `641e4d9`. `backend-ai/src/routes/admin.routes.js` memasang auth middleware dan `requireRole('admin')` untuk route Admin. `backend-ai/src/routes/mentor.panel.routes.js` memasang auth middleware dan `requireRole('mentor')`, tetapi route yang tercantum hanya summary, students, dan materials. Backend tidak berjalan saat audit; label “Siap” dalam panduan berarti klaim dokumentasi/backend, bukan hasil test audit ini.

Ada kontradiksi spesifik yang perlu diselesaikan: `PANDUAN_FE_WEB.md` menyebut endpoint jadwal umum belum tersedia, tetapi `admin.routes.js` pada ref lebih baru mendaftarkan `/schedules` CRUD. Rute `request-withdrawal` tryout berada di `admin.routes.js` yang diproteksi role Admin, sementara operasi bisnisnya dimulai dari permintaan Mentor. Tidak aman untuk mengaktifkan adapter sebelum perbedaan ini diklarifikasi dan diuji.

## 7. Security & RBAC Findings

| Finding | Evidence | Risk | Priority | Recommended Fix |
|---|---|---|---|---|
| Guard dashboard adalah client-side guard, dan dilewati seluruhnya ketika domain `auth` tidak aktif | `web/src/components/auth/auth-guard.tsx`; `web/src/config/data-source.ts`; `web/src/app/admin/layout.tsx`; `web/src/app/mentor/layout.tsx` | Deep link ke Admin/Mentor dapat dibuka dalam mode demo. Ini bukan perlindungan untuk deployment; halaman Server Component juga mengeksekusi pembacaan data sebelum UI client guard dapat melindungi apa pun | P1 sebelum publikasi | Pastikan route/API sensitif menegakkan auth dan role di server/backend. Uji direct URL, role salah, 401/403 pada backend berjalan |
| Autorisasi service frontend tidak dapat menjadi boundary keamanan | Service menerima `requesterRole` sebagai argumen literal seperti `"admin"`/`"mentor"`; backend source Admin memakai auth + role middleware | Caller di browser dapat memodifikasi JavaScript/request; semua ownership dan hak tulis wajib diverifikasi server-side | P1 | Backend harus derive actor/ownership dari token, bukan menerima role/author dari client sebagai bukti |
| Identitas Mentor tetap identitas mock pada workflow dengan domain auth | `web/src/config/mock-identities.ts`; penggunaan di dashboard, profile, materials, questions, tryouts, schedules | Login Mentor yang berbeda dapat melihat/mengirim ID mock tetap; risiko salah ownership atau akses gagal saat API diaktifkan | P1 | Ambil identitas dari session terverifikasi dan cocokkan contract ID; jangan mengaktifkan endpoint domain sebelum diuji |
| Administrasi dapat mengedit profil Mentor yang sudah terdaftar | `web/src/components/admin/mentor-management.tsx` menyediakan `onItemUpdate`; DataTable default edit aktif; hanya delete yang diberi capability | Bertentangan dengan keputusan terbaru: Admin hanya mengubah data profil saat pendaftaran awal | P1 | Pisahkan tindakan/status dari perubahan biodata; batasi form edit ke tahap pendaftaran yang disepakati dan uji workflow |
| Session token berada di `sessionStorage`, bukan HttpOnly cookie | `web/src/lib/auth/session.ts` | Script same-origin yang berhasil dieksekusi dapat membaca token; penyimpanan hanya mengurangi persistensi dibanding localStorage, bukan mencegah XSS | P2 | Pertahankan hygiene XSS/CSP/backend expiry; tim perlu memutuskan strategi cookie/BFF bila perlu proteksi lebih kuat |
| Client membaca klaim JWT tanpa memverifikasi tanda tangan | `web/src/lib/auth/session.ts` dan komentar terkait | Aman hanya jika dipakai untuk UX dan semua request diverifikasi server; tidak boleh dipakai sebagai otorisasi | P2 | Jangan gunakan klaim ini sebagai bukti otoritas; pertahankan verifikasi token dan role pada backend |

## 8. UX & Reliability Findings

- **Loading/error/empty:** Komponen `DataTable` memberi loading, error/retry, empty, dan filtered-empty. Admin/Mentor memiliki route `loading.tsx`/`error.tsx`; beberapa modul menggunakan inline loading. Cakupan komponen ada, konsistensi visual dan perilaku belum disaksikan di browser.
- **Form:** Form siswa dan Mentor memakai validator email/telepon terpusat; jadwal mempunyai validasi format/rentang/bentrok; angka TryOut Mentor mempunyai batas minimal positif. Validasi ini berjalan di frontend dan harus dicerminkan backend. Belum ada browser test untuk error focus atau pesan pada form.
- **Persistence mock:** `web/src/repositories/mock/storage.ts` menggunakan `sessionStorage` dan menangkap error baca/tulis tanpa memberi tahu UI. Jika storage diblokir/kuota penuh, data hanya ada di memori dan dapat hilang. Ini dapat diterima untuk demo bila status simulasi jelas, bukan untuk data produksi.
- **Dashboard refresh/data accuracy:** Dashboard Admin dan Mentor adalah Server Component; build menghasilkan route statis. Dashboard service menggabungkan repository mock, sedangkan storage mock hanya ada di browser. Data statistik berpotensi berasal dari seed/hasil build dan tidak menyegarkan perubahan sessionStorage secara konsisten. Admin dashboard juga menggunakan label “Data Riil Sistem” di `web/src/app/admin/dashboard/page.tsx` meskipun menampilkan banner simulasi.
- **Aksesibilitas:** DataTable memberi tombol dengan label, `aria-sort`, loading/error live regions, dan modal memiliki focus trap/Escape/focus restore di `web/src/components/ui/data-table/table-modal.tsx`. Kebenaran interaksi keyboard dan screen reader belum diuji manual.
- **Responsivitas:** Ada layout breakpoint dan tabel horizontal scroll, tetapi tidak ada bukti uji 320/390 px atau desktop browser pada audit ini. Tidak menyatakan visual responsif telah lulus.
- **Navigasi:** Semua fitur Admin mempunyai rute; Mentor memiliki rute materi, soal, tryout, jadwal, profil. `/mentor/students` redirect ke dashboard sesuai scope terbaru. Pencarian global dan notifikasi di AppShell disabled/visual-only dan bukan fitur MVP aktif.
- **Status konten:** Proteksi per baris di UI menahan edit konten `PUBLISHED` dan membatasi hapus draft/rejected pada authoring Mentor. Perlindungan final belum dapat diasumsikan selain dari backend.
- **Dokumentasi:** `web/docs/project_context.md` mempunyai keputusan terbaru yang bertentangan dengan bagian awal dokumen, menyimpan claim backend yang belum diverifikasi, dan delimiter `---s`. `web/docs/progress-2026-11-28.md` juga menggambarkan kondisi branch sebelum auth merge. Dokumentasi perlu diselaraskan setelah keputusan API final.

## 9. Consolidated Findings

| ID | Finding | Evidence | Priority | Impact | Recommended Action |
|---|---|---|---|---|---|
| F-01 | API adapter domain tidak cocok dengan route backend dan body adapter tidak melewati konversi snake_case | `web/src/repositories/api/api-adapter.ts`, `web/src/lib/api/http.ts`; route backend di `backend-ai/src/routes/admin.routes.js` | P1 | API domain bila diaktifkan dapat mengirim request ke path/resource yang salah atau payload dengan bentuk berbeda | Sepakati route per role, response mapper, status enum, pagination; tambah contract test sebelum mengaktifkan domain |
| F-02 | Endpoint backend Mentor untuk soal, tryout authoring, jadwal, dan profil mandiri tidak ditemukan; withdrawal berada di router Admin | `backend-ai/src/routes/mentor.panel.routes.js`, `backend-ai/src/routes/admin.routes.js`; frontend Mentor components | P1 | Workflow inti Mentor gagal/403 bila dialihkan ke API secara langsung | Minta endpoint/kontrak resmi atau deklarasikan bagian tersebut tetap mock untuk MVP |
| F-03 | Edit profil Mentor Admin tidak dibatasi pada tahap pendaftaran | `web/src/components/admin/mentor-management.tsx`; keputusan terbaru `web/docs/project_context.md` | P1 | Pelanggaran batas peran dan keputusan produk | Batasi aksi edit dan konfirmasi perubahan status vs biodata |
| F-04 | Login/route guard belum menjadi akses terverifikasi end-to-end | `auth-guard.tsx`, `login-form.tsx`, `session.ts`, backend auth source | P1 | Dalam mock mode guard dimatikan; client guard bukan boundary keamanan | Verifikasi akun uji, CORS, 401/403, role dan enforcement API pada backend aktif |
| F-05 | Identitas Mentor statis masih dipakai di fitur yang memerlukan actor aktif | `mock-identities.ts`; dashboard, profile, material, question, tryout, schedule Mentor | P1 | Risiko request beridentitas salah setelah login nyata | Kaitkan UI ke session user dan uji dua akun Mentor berbeda |
| F-06 | Dashboard static/mock dapat stale dan label data Admin misleading | `dashboard-service.ts`, dua dashboard page, `storage.ts`, output build static routes | P1 | Ringkasan tidak mencerminkan perubahan data; demo memberi kesan data real | Pilih sumber dashboard yang refreshable; labeli semua angka mock secara konsisten |
| F-07 | Dokumen kontrak saling bertentangan dan ada prosedur setup yang merujuk file yang tidak ada | `web/docs/project_context.md`; remote `backend-ai/docs/PANDUAN_FE_WEB.md`; route backend; daftar `backend-ai/scripts/` | P1 | Salah implementasi jadwal/auth dan sulit menyiapkan akun uji | Backend owner menetapkan commit/contract source of truth dan memperbarui panduan/setup account |
| F-08 | Tidak ada browser/E2E test untuk role workflows dan layout | Vitest hanya include `src/**/*.test.ts`; enam test files | P2 | Build/type tidak membuktikan operasi CRUD dan UX keyboard/viewport | Tambah smoke/e2e setelah backend contract dan test account tersedia |
| F-09 | Simpanan mock menelan kegagalan sessionStorage | `web/src/repositories/mock/storage.ts` | P2 | Perubahan demo dapat hilang tanpa pemberitahuan | Beri status persistensi simulasi atau log development yang tidak berisi data sensitif |
| F-10 | Profil password Mentor serta search/notifikasi hanya simulasi/disabled | `web/src/components/mentor/profile-view.tsx`; `web/src/components/layout/app-shell.tsx` | P2 | UI dapat disalahpahami sebagai aksi aktif | Beri label batasan yang jelas/nonaktifkan aksi keamanan sampai endpoint disepakati |
| F-11 | README dan progress docs tidak seluruhnya sinkron dengan branch terbaru dan backend route snapshot | `web/README.md`, `web/docs/progress-2026-11-28.md`, laporan M7 lama | P2 | Tim berisiko mengikuti instruksi lama | Perbarui dokumentasi setelah audit disetujui dan contract freeze |

## 10. Critical Blockers

**Tidak ditemukan blocker P0 terverifikasi** yang membuat seluruh aplikasi tidak dapat dijalankan: lint, typecheck, unit test, dan production build lulus.

**Risiko yang menghambat klaim “integrated MVP” (P1, bukan P0):**

1. Domain API belum dapat dialihkan dengan aman karena path, payload, response/status, dan pagination tidak konsisten.
2. Beberapa operasi Mentor tidak memiliki route ber-role Mentor di source backend yang diperiksa.
3. Tidak ada verifikasi backend runtime, akun uji, browser E2E, atau UAT.
4. Pengelolaan profil Mentor Admin bertentangan dengan aturan terbaru dan identitas Mentor aktif belum berasal dari sesi login.

Jika target hanya demo Mock Mode, hal-hal tersebut harus dilabeli sebagai batasan demo, bukan disebut integrasi berhasil.

## 11. Backend Dependencies

| Dependency | Feature | Status | Evidence | Required Action |
|---|---|---|---|---|
| Backend commit/source of truth dan server dapat dijalankan | Semua fitur API | Source ref `origin/feature/backend-ai` tersedia lokal; backend tidak berjalan; ref satu commit di depan `origin/main` | `git log origin/main..origin/feature/backend-ai`; guide `backend-ai/docs/PANDUAN_FE_WEB.md` | Backend owner tentukan commit yang dipakai integrasi dan jalankan health check pada lingkungan lokal |
| Akun uji Admin/Mentor dan prosedur pembuatan | Login | Panduan menyuruh `node scripts/create-admin.js`, script tidak ditemukan di tree `backend-ai/scripts/` yang diperiksa | `backend-ai/docs/PANDUAN_FE_WEB.md`; daftar file `backend-ai/scripts/` | Sediakan prosedur yang benar dan kredensial uji melalui kanal lokal aman; jangan commit secret |
| Dashboard Admin | Statistik Admin | Endpoint tersedia di source, belum dipakai frontend | `GET /api/admin/dashboard` pada guide dan route | Tentukan apakah menggunakan dashboard endpoint atau agregasi frontend; sepakati mapper metrik |
| Students/Mentors | Data master | Route Admin tersedia, path frontend berbeda | backend `admin.routes.js`; adapter generik | Sepakati path, query, CRUD/status, response meta, kepemilikan dan delete semantics |
| Materi & review | Materi/kurasi | Route Admin dan panel Mentor tersedia dengan path berbeda | backend `admin.routes.js`, `mentor.panel.routes.js` | Sepakati route role, workflow submit/review/status dan bentuk response |
| Soal & TryOut Mentor | Authoring Mentor | Belum ditemukan di route panel Mentor; admin route ada | backend `mentor.panel.routes.js`, `admin.routes.js` | Backend tentukan dan implementasikan endpoint Mentor, atau tetapkan fitur tetap mock pada MVP |
| Sesi/jadwal | Jadwal Admin/Mentor | Route Admin ada di source, tetapi panduan menyebut endpoint jadwal umum belum ada; endpoint Mentor read-only tidak ada | backend `admin.routes.js`, `PANDUAN_FE_WEB.md` | Klarifikasi versi; definisikan akses Mentor serta pemetaan tanggal, jam, siswa dan mentor |
| Profil mandiri/password Mentor | Profil | API profile source berada pada route Admin; password UI simulasi | `admin.routes.js`, `profile-view.tsx` | Definisikan endpoint profil self-service dan password; jangan menyatakan aksi berhasil sebelum request sukses |
| CORS, expiry, 401/403 dan role enforcement | Auth & keamanan | Source docs/code tersedia; belum diuji runtime | backend docs, middleware di backend ref, frontend HTTP tests | Jalankan skenario autentikasi role Admin/Mentor dan expired/invalid token |

## 12. MVP Readiness Score

| Category | Weight | Score | Evidence | Gap |
|---|---:|---:|---|---|
| Admin functionality | 20% | 75 | 9 rute/Admin module dan workflow mock tersedia; form, service dan CRUD terlihat pada source | Tidak terhubung ke API; Admin mentor edit rule bertentangan |
| Mentor functionality | 20% | 62 | Dashboard, materi, soal, tryout, jadwal, profil tersedia dalam mock | Endpoint/role Mentor belum ada untuk beberapa fitur; identitas mock statis; password palsu |
| API integration | 20% | 25 | HTTP/auth layer, envelope mapper, repository adapters dan backend route source ada | Domain API tidak cocok path/payload dan belum pernah runtime-verified |
| Auth & RBAC | 15% | 45 | Login/session/role guard dan backend middleware source ada | Guard client-side/opsional; backend belum dijalankan; actor UI masih mock |
| Reliability & UX | 10% | 72 | Loading/error/empty, validasi, DataTable, Modal, error normalization tersedia | Dashboard stale, storage failure senyap, browser accessibility/responsive belum diuji |
| Testing & quality | 15% | 80 | 60 unit test, lint, typecheck, build lulus | Belum ada browser/E2E/integration test; warning konfigurasi Vitest |
| **Weighted total** | **100%** | **58.35 / 100** | Perhitungan: 75×20% + 62×20% + 25×20% + 45×15% + 72×10% + 80×15% | Skor tidak membuktikan keamanan atau integrasi; P1 tetap menjadi release gate |

## 13. 9-Day Execution Plan

Urutan berikut adalah rencana gate, bukan klaim bahwa backend sudah siap. Hari 2–8 tetap fokus P1. Bila kontrak/backend belum tersedia, pekerjaan yang bergantung padanya berstatus blocked; jangan menggantinya dengan mengaktifkan endpoint tebakan atau melompat ke polishing P2/P3.

| Day / Task | Priority | Feature | Relevant file/path | Dependency | Expected outcome | Verification criteria |
|---|---|---|---|---|---|---|
| Day 2 — Bekukan source of truth backend dan matriks kontrak per role | P1 | Semua API | `web/src/repositories/api/api-adapter.ts`; `backend-ai/docs/PANDUAN_FE_WEB.md`; `backend-ai/src/routes/` | Backend owner menetapkan commit backend yang dipakai dan menjawab perbedaan route/docs | Matriks method/path/role/request/response/status/error/pagination serta fitur yang tetap mock disepakati tertulis | Cocokkan setiap path dengan route/controller pada commit yang disepakati; catat endpoint yang tidak ada, jangan menebaknya |
| Day 3 — Siapkan dan verifikasi health/login role Admin & Mentor | P1 | Auth | `web/src/lib/auth/auth-service.ts`; `web/src/lib/auth/session.ts`; `web/src/components/auth/` | Backend hidup, CORS cocok, akun uji tersedia, prosedur akun Admin benar | Login, penyimpanan token, role redirect, logout dan 401 behavior tervalidasi | Request ke `/api/health` dan `/api/auth/login`; uji akun Admin/Mentor serta token invalid/expired tanpa mencatat secret |
| Day 4 — Selaraskan HTTP adapter dan kontrak repository | P1 | Infrastruktur API | `web/src/lib/api/http.ts`; `web/src/repositories/api/api-adapter.ts`; `web/src/repositories/interfaces.ts` | Day 2; kontrak sudah disetujui | Body, prefix Admin/Mentor, response mapping, query/meta dan status domain dipetakan satu kali pada adapter | Unit contract tests untuk request URL/method/headers/body/envelope/error; `npm test`, `tsc`, lint |
| Day 5 — Integrasi alur Admin dashboard, siswa, dan mentor | P1 | Admin | `web/src/services/dashboard-service.ts`; `web/src/components/admin/student-management.tsx`; `mentor-management.tsx` | Day 3–4; endpoint tersedia dan role Admin | Dashboard/CRUD/status menggunakan kontrak Admin; pembatas edit profil Mentor dipatuhi | Uji create/list/update/status/detail dan role 403 pada server; validasi form dan refresh data |
| Day 6 — Integrasi materi dan kurasi Admin/Mentor | P1 | Materi/review | `web/src/components/admin/material-management.tsx`; `content-review-hub.tsx`; `web/src/components/mentor/material-authoring.tsx`; adapter material/review | Day 4–5; mapping status/feedback disetujui | Mentor submit materi; Admin review/reject/publish/deactivate; catatan revisi kembali ke pemilik | Uji status transition dan ownership pada backend; cek response/error/loading/refresh |
| Day 7 — Putuskan dan tangani kontrak Bank Soal serta TryOut Mentor | P1 | Soal/TryOut | `web/src/components/admin/question-bank-management.tsx`; `web/src/components/mentor/question-authoring.tsx`; `tryout-authoring.tsx`; adapters | Backend menyediakan/menyepakati route Mentor; keputusan opsi A–E dan bentuk payload | Admin/Mentor dapat menggunakan endpoint sesuai kewenangan, atau modul yang belum didukung tetap eksplisit Mock | Test role, status publish/edit/delete/withdrawal; jangan aktifkan `questions`/`tryouts` API domain sebelum endpoint setara terverifikasi |
| Day 8 — Integrasi/konfirmasi jadwal dan profil Mentor | P1 | Schedule/profile | `web/src/components/admin/schedule-management.tsx`; `web/src/components/mentor/schedule-view.tsx`; `profile-view.tsx`; settings adapter | Day 2–4; route versi yang benar dan endpoint Mentor self-service | Jadwal Admin dan read-only Mentor mengikuti data/backend role; profil/password tidak mengklaim simulasi sebagai sukses nyata | Uji konflik, mapping slot, akses Mentor 403/200 sesuai kontrak, profil self-update; route guide vs source direkonsiliasi |
| Day 9 — Validasi browser lintas role dan perangkat | P1 release gate | Semua alur inti | `web/src/app/`; `web/src/components/auth/`; halaman CRUD Admin/Mentor | Semua fitur yang dinyatakan integrated pada Day 3–8 tersedia di server uji | Alur login → CRUD/workflow → logout berfungsi di desktop dan mobile; mock/API label jelas | Catat browser/viewport, console/network, direct URL, 401/403, keyboard/focus, horizontal overflow, hasil setiap skenario |
| Day 10 — Regression, keputusan scope, dan sign-off MVP | P1 release gate | Semua | `web/package.json`; test suite; laporan UAT | Day 2–9; P1 blocker selesai atau dikecualikan secara eksplisit dari scope MVP | Build kandidat demo/rilis memiliki scope dan dependensi yang disetujui | `npm test`, lint, tsc, build, smoke test ulang; daftar fitur mock/blocked disetujui owner/backend |

## 14. Immediate Next Action

**Tugas tunggal paling penting:** bekukan kontrak API dan commit backend yang akan menjadi target integrasi sebelum mengaktifkan domain API apa pun.

- **Mengapa pertama:** sekarang path generik adapter tidak cocok dengan route Admin backend; beberapa route Mentor tidak ada, dan dokumentasi jadwal bertentangan dengan source route. Implementasi sebelum kesepakatan berisiko memanggil endpoint yang salah atau mem-bypass model role yang benar.
- **Mulai dari:** `web/src/repositories/api/api-adapter.ts`, dibandingkan dengan `backend-ai/src/routes/admin.routes.js`, `backend-ai/src/routes/mentor.panel.routes.js`, `backend-ai/docs/API.md`, dan `backend-ai/docs/PANDUAN_FE_WEB.md` pada commit backend yang ditetapkan.
- **Dependensi:** Backend owner memastikan commit/server yang dijalankan, menyediakan akun uji, serta memutuskan kontrak untuk question/tryout Mentor, jadwal Mentor, profil self-service, dan request withdrawal.
- **Hasil yang diharapkan:** matriks endpoint per role yang menandai verified, documented-only, inferred, atau missing; domain tanpa kontrak tetap mock.
- **Verifikasi:** cocokkan method/path/middleware/controller dan payload; setelah backend tersedia, jalankan request auth/role serta smoke test yang ditentukan tanpa menampilkan credential.

## 15. Audit Limitations

1. Backend tidak dijalankan dan tidak ada request real ke `localhost:5000`; health, CORS, database, akun, response waktu jalan, dan status endpoint belum diverifikasi.
2. Source backend dibaca dari ref lokal `origin/feature/backend-ai` pada commit `1d41c03`, bukan dari checkout target `feature/frontend-web`. Ref itu satu commit di depan `origin/main`; belum dipastikan commit itulah yang akan dijalankan oleh anggota backend.
3. Tidak ada kredensial/akun uji yang digunakan. Isi `.env.local` dan secret lain tidak dibaca atau ditampilkan.
4. Tidak dilakukan browser E2E, visual QA desktop/mobile, assistive technology, atau uji keyboard manual.
5. Test suite yang lulus adalah unit test frontend untuk helper/auth/http/config; tidak membuktikan CRUD halaman, API runtime, persistence database, atau enforcement RBAC server.
6. Backend guide menyatakan endpoint tertentu siap diuji Postman, tetapi klaim itu tidak diuji ulang pada audit. Route source yang terdaftar juga tidak menjamin endpoint bekerja terhadap database/runtime.
7. Tidak ditemukan `target_proyek_sahabat_alfary.md` atau `API.md` di root target. Kontrak API diambil dari dokumen backend pada ref lokal dan implementasi route; keputusan tim terbaru dibaca dari tambahan lokal yang belum di-commit pada `web/docs/project_context.md`.
8. Skor readiness adalah penilaian audit untuk mengarahkan pekerjaan, bukan metrik produk tervalidasi; skor tidak menghapus P1 sebagai gate.

