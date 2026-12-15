# Laporan Day 9 — Regression & Final Readiness

## Ringkasan keputusan

- **Regresi frontend: LULUS** — 105 tes pada 11 file, lint, TypeScript, dan production build berhasil.
- **Kesiapan UI mode mock/preview: SIAP untuk validasi visual/fungsional sesuai data mock.**
- **Kesiapan aktivasi API untuk production: NO-GO / BLOCKED.** Adapter belum mencakup alur aktif secara menyeluruh, beberapa API list masih dipanggil melalui `getAll()`, terdapat operasi yang sengaja belum didukung, dan runtime dengan backend serta akun berotorisasi belum diuji.
- **Tidak ada runtime API yang dinyatakan terverifikasi.** Build dan contract tests bukan bukti integrasi backend hidup.
- **P0:** tidak ada yang dapat dikonfirmasi dari pemeriksaan source statis ini. Ini bukan audit keamanan runtime.

## Batas audit dan kondisi repository

- Branch: `feature/frontend-web`.
- HEAD: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`.
- Perubahan Day 5–7, laporan Day 1–8, dan file lain yang telah ada di worktree dipertahankan. Tidak ada source, konfigurasi, backend, `client/`, atau dependency yang diubah pada Day 9.
- Perubahan Day 9 hanya berupa laporan ini.
- Tidak ada domain API yang diaktifkan. Isi `.env.local` dan nilai credential tidak dibaca atau disalin.
- Pemeriksaan kontrak endpoint sebelumnya mengacu pada ref backend lokal `a804575949264e82f4a5ff2a2b74ad7c130db303`; kesesuaian ref tersebut dengan backend target/deployment belum diverifikasi.

## Area audit

### Autentikasi, sesi, dan RBAC

**SOURCE VERIFIED**

- `NEXT_PUBLIC_API_DOMAINS` adalah opt-in per domain. Tanpa domain `auth`, `AuthGuard` meneruskan children tanpa pemeriksaan sesi; ini adalah perilaku mode simulasi, bukan kontrol akses.
- Login API mengirim kredensial tanpa Bearer, lalu sesi disimpan di `sessionStorage`. Klaim JWT dapat dibaca untuk menentukan role UI, tetapi pembacaan tersebut tidak memverifikasi signature.
- Repository adapter memeriksa keberadaan sesi dan role sebelum request tertentu. Server tetap harus memvalidasi signature, status akun, role, dan ownership. Guard client bukan batas keamanan backend.
- HTTP layer meneruskan error API; handler 401 yang dipasang oleh AuthGuard membersihkan sesi dan mengarahkan ke login. Error 403 tidak boleh dianggap sebagai akses berhasil.
- Auth/dashboard flow belum bisa berfungsi sebagai integrasi penuh untuk Server Components: session store mengandalkan browser `sessionStorage`, yang tidak tersedia ketika dashboard Admin/Mentor melakukan fetch di server.

**TEST VERIFIED**

- Tes auth/session mencakup validasi input login, role yang diizinkan, respons tidak lengkap, 401/403, penyimpanan sesi gagal, token kedaluwarsa, dan payload JWT yang malformed.
- Tes tersebut memverifikasi logika frontend terisolasi, bukan autentikasi backend live atau ketahanan deployment.

### Dashboard Admin dan Mentor

**SOURCE VERIFIED**

- Dashboard Admin adalah Server Component yang meminta `dashboardService.getAdminDashboardMetrics()`. Service membentuk metrik dari tujuh repository melalui `getAll()`, lalu menghitung status, konten, jadwal, dan aktivitas secara lokal.
- Fondasi mapper untuk `GET /api/admin/dashboard` tersedia, tetapi belum dipakai oleh halaman. Summary backend yang telah diperiksa tidak mencakup seluruh metrik dan aktivitas UI.
- Dashboard Mentor juga Server Component. Ia memakai `ACTIVE_MOCK_MENTOR.id`, mengambil data melalui beberapa repository, serta meminta jadwal berdasarkan mentor ID.
- Parameter mentor pada halaman/dashboard masih berasal dari identitas mock; jangan menganggapnya sebagai identitas sesi API yang terverifikasi.
- Dashboard tetap menampilkan `SimulationBanner`; banner membantu membedakan mode data, tetapi bukan bukti request runtime berhasil.

**Implikasi:** dashboard belum siap dialihkan ke API. Selain strategi token untuk Server Component, perlu disepakati sumber data/mapping untuk setiap metrik dan pemilihan identitas Mentor dari sesi backend.

### Admin dan fitur Mentor yang masih aktif

| Area | Kondisi source | Risiko sebelum aktivasi API |
|---|---|---|
| Daftar Siswa Admin | Integrasi `getPage()` tersedia untuk tabel dan DTO list telah ditambahkan. | Dashboard Admin masih meminta `studentRepository.getAll()`. Aktivasi domain `students` dapat membuat hitungan dashboard hanya menghitung page default dan memakai semantik status yang berbeda. |
| Daftar Mentor | API adapter menyediakan `getPage()`, sementara konsumen list yang memakai `getAll()` belum menggunakan pagination metadata. | Endpoint backend berpaginasi; data dapat terpotong. Pembuatan, perubahan profil umum, dan penghapusan Mentor memiliki kontrak yang belum didukung. |
| Materi | Adapter menyediakan list/page dan operasi status tertentu. | UI/service masih memiliki alur `getAll()`; beberapa filter/DTO belum dipetakan, dan create/update sengaja ditolak sampai field UI cocok dengan kontrak backend. |
| Bank Soal | Adapter menyediakan page; endpoint Admin dan Mentor tersedia pada source backend yang diperiksa. | UI dan beberapa service masih menggunakan `getAll()`. Filter khusus belum seluruhnya dipetakan; pemeriksaan duplikasi atas hasil list ber-page tidak dapat dianggap memeriksa seluruh dataset. |
| Paket TryOut | Kontrak list Admin pada source tidak memakai pagination bersama. | Sejumlah operasi Mentor (`getByAuthorId`, create/update, dan permohonan penarikan) sengaja belum didukung; model/UI belum siap dianggap cocok hanya karena list Admin tersedia. |
| Jadwal | Adapter menyediakan page untuk list Admin. | UI belum mengonsumsi metadata pagination secara menyeluruh dan operasi CRUD tertentu belum didukung. Jalur `getByMentorId()` yang digunakan fitur Mentor dibatasi role Admin pada adapter/endpoint yang diperiksa. |
| Profil Mentor | Halaman profil termasuk fitur aktif. | Pembacaan profil pada adapter yang diperiksa mensyaratkan role Admin, sementara pengguna halaman adalah Mentor; pembaruan profil pasca-pendaftaran belum didukung. |
| Peninjauan Konten | UI/service mengagregasi materi, soal, dan TryOut. | Endpoint content-review backend yang diperiksa hanya memberi antrean materi; belum ada adapter khusus yang menyatukan kebutuhan UI. Status/transisi lintas jenis konten tidak boleh diasumsikan seragam. |
| Audit/Pengaturan | Adapter tersedia untuk sebagian operasi Admin. | Audit list mempunyai metadata pagination di backend, tetapi konsumen `getAll()` tidak mempertahankannya. Operasi dan shape response tetap membutuhkan pengujian runtime sebelum dipakai. |

`getPage()` tersedia di beberapa adapter, tetapi pada integrasi service/UI aktif yang diperiksa, penggunaan produksinya baru melalui alur Student List. Contract tests adapter tidak membuktikan bahwa setiap halaman UI telah bermigrasi.

Operasi yang belum aman dipetakan melempar error eksplisit melalui `unsupportedContract()`; ini lebih baik daripada mengirim payload tebakan, tetapi berarti domain tersebut tidak lengkap untuk penggunaan production.

### Siswa Binaan Mentor

Fitur Siswa Binaan telah dikeluarkan dari scope aktif berdasarkan keputusan produk terdokumentasi. Rute `/mentor/students` mengarahkan kembali ke dashboard Mentor; komponen lama dan repository dipertahankan. Karena tidak menjadi fitur aktif, incompatibility endpoint/role dari komponen lama **tidak dihitung sebagai blocker aktivasi fitur aktif**. Jangan mengaktifkan atau memulihkan flow tersebut tanpa keputusan scope baru.

### Environment, deployment, dan credential

**SOURCE VERIFIED**

- Konfigurasi frontend mengenali `NEXT_PUBLIC_API_DOMAINS` untuk pemilihan domain dan `NEXT_PUBLIC_API_URL` untuk base URL.
- Fallback base URL adalah `/api`. `next.config.ts` yang diperiksa tidak mendefinisikan rewrite/proxy; deployment harus menyediakan URL backend yang sesuai atau reverse proxy same-origin.
- `web/.env.local` diabaikan oleh Git melalui `web/.gitignore`. Isi file tidak diperiksa. Tidak ada nilai rahasia yang disalin ke laporan.
- Tidak ditemukan konfigurasi deployment/environment contoh yang terkelola dalam pemeriksaan terbatas ini. Prosedur pengisian env, routing, dan penyimpanan secret di platform deployment belum diverifikasi.
- Nilai environment yang dibenamkan ke bundle `NEXT_PUBLIC_*` harus diperlakukan sebagai konfigurasi publik, bukan tempat menyimpan secret.

Status env di mesin pengembangan bukan bukti konfigurasi staging/production yang valid. Hindari mengaktifkan domain hanya untuk mencoba build lokal.

## Blocker dan prioritas

| Prioritas | Temuan | Dampak / tindakan |
|---|---|---|
| **P1 — Release gate** | Tidak ada runtime API, staging target, atau akun uji terotorisasi yang diverifikasi. | Belum ada bukti autentikasi, RBAC, response/error aktual, atau jalur deployment bekerja. Jalankan smoke test di environment yang disetujui sebelum aktivasi. |
| **P1** | Dashboard Admin/Mentor melakukan fetch dari Server Component, sementara token berada di `sessionStorage`. | Tentukan strategi token/fetch (mis. client fetch atau BFF/cookie yang disetujui), lalu uji login, reload, 401, dan 403. Jangan menganggap Server Component otomatis membawa sesi browser. |
| **P1** | Dashboard Admin mengagregasi `getAll()` dari tujuh repository; summary API yang tersedia tidak mencakup semua field UI. | Pilih metrik yang didukung atau sepakati kontrak backend tambahan. Jangan menghitung total dari page pertama atau mengarang nilai yang tidak tersedia. |
| **P1** | Sebagian besar list UI belum menggunakan `getPage()` meski endpoint sumber berpaginasi. | Migrasikan konsumen aktif beserta metadata/filter/sort sebelum mengaktifkan domain terkait; `getAll()` berpotensi hanya memuat page default. |
| **P1** | Sejumlah operasi aktif masih `unsupportedContract`, dan beberapa flow Mentor memiliki mismatch role/endpoint (jadwal serta profil). | Tutup kontrak read/write dan kepemilikan tiap flow, atau jangan aktifkan domain yang menyentuhnya. Error eksplisit saat ini tetap merupakan operasi yang tidak berfungsi. |
| **P1** | Content Review menggabungkan tiga jenis konten, sedangkan endpoint content-review yang diperiksa hanya mencakup materi. | Selaraskan kontrak/API dengan workflow UI sebelum mengaktifkan review lintas jenis konten. |
| **P2** | Session JWT berada di `sessionStorage`, dapat dibaca JavaScript same-origin; role client berasal dari klaim yang belum diverifikasi. | Perlakukan sebagai trade-off keamanan yang perlu ditinjau sebelum production; backend wajib memverifikasi token/role/ownership dan deployment perlu meninjau mitigasi XSS. |
| **P2** | Ref backend kontrak belum dipastikan sama dengan backend deployment; tidak ada validasi live. | Konfirmasi commit/versi backend target dan ulangi contract/integration tests terhadap environment tersebut. |
| **P2** | Konfigurasi API URL/proxy dan pengelolaan env deployment belum diverifikasi. | Dokumentasikan env publik yang dibutuhkan, reverse proxy, CORS/cookie bila berlaku, dan pengelolaan credential platform tanpa memasukkan secret ke repo. |
| **P3 — Baseline** | `git diff --check` menemukan trailing whitespace lama di `web/docs/project_context.md:204` (`Tanggal`); file tersebut sudah berubah dari pekerjaan sebelumnya dan tidak disentuh pada Day 9. | Tidak terkait audit ini; catat sebagai baseline dan jangan mengubahnya tanpa scope yang sesuai. |

## Validasi regresi

| Pemeriksaan | Hasil |
|---|---|
| `npm test -- --reporter=dot` | **LULUS** — 11 test files, 105 tests |
| `npm run lint` | **LULUS** |
| `npm run build` | **LULUS** — 21 route statis terbangun |
| `npx tsc --noEmit` (setelah build) | **LULUS** |
| `git diff --check` | **GAGAL karena baseline** — trailing whitespace terdahulu pada `web/docs/project_context.md:204`; tidak diperbaiki dalam Day 9 |

Vitest masih menampilkan warning konfigurasi `configLoader: 'native'`; test tetap lulus. Production build yang berhasil hanya memverifikasi compile/prerender pada konfigurasi lokal, bukan API runtime.

## Rekomendasi untuk Day 10 (belum dikerjakan)

1. Konfirmasi backend commit/environment target dan siapkan akun uji Admin serta Mentor yang disetujui.
2. Putuskan strategi sesi yang mendukung fetch dashboard dan boundary keamanan server; uji kasus 401/403.
3. Pilih satu domain/flow aktif berisiko rendah. Lengkapi DTO, filter/sort, pagination, status, dan ownership end-to-end; arahkan UI ke repository yang tepat.
4. Tutup atau tandai dengan jelas seluruh operasi `unsupportedContract` yang diperlukan flow terpilih. Selesaikan mismatch role jadwal/profil Mentor sebelum domain terkait diaktifkan.
5. Selaraskan kebutuhan dashboard dan Content Review dengan kontrak backend; jangan mengganti data yang hilang dengan asumsi.
6. Tambahkan konfigurasi deployment tanpa secret dalam repo, lalu jalankan smoke test backend nyata sebelum mempertimbangkan aktivasi domain berikutnya.
7. Pertahankan Siswa Binaan di luar scope aktif kecuali keputusan produk berubah.

**Pekerjaan Day 9 berhenti pada audit dan laporan ini. Day 10 belum dimulai, tidak ada API domain yang diaktifkan, dan tidak ada source/backend/dependency yang diubah.**
