# Laporan Day 10 — Runtime Integration & Staging Verification

## A. Repository Safety

- Branch: `feature/frontend-web`.
- HEAD: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`.
- Working tree: sudah memiliki perubahan tracked pada 11 file web serta laporan Day 1–9 dan test/DTO baru yang belum di-commit. Semua perubahan tersebut dipertahankan.
- Tidak ada reset, clean, checkout branch, atau commit.
- Perubahan Day 10: hanya file laporan ini. Tidak ada file source, konfigurasi, `client/`, atau Backend yang diubah.
- `web/package.json` menunjukkan Next.js `16.4.6`, bukan versi `16.4.2` yang disebut pada arahan; regresi memakai versi yang terpasang di repo.

## B. Environment

- `web/.env.local` memuat assignment nonkosong untuk `STAGING_API_URL`, `STAGING_ADMIN_EMAIL`, dan `STAGING_ADMIN_PASSWORD`.
- Nilai URL, email, password, token, dan credential lain tidak dicetak atau disalin ke laporan.
- Target staging tidak dicocokkan dengan source Backend/commit yang melayaninya. Repo lokal hanya berisi frontend; remote Git lokal adalah `alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7.git`. Repo bernama `sahabat-alfary` yang tersedia lewat koneksi GitHub berbeda dan pencarian branch backend tidak menghasilkan source yang dapat memverifikasi target staging.
- Backend ref historis `a804575949264e82f4a5ff2a2b74ad7c130db303` disebut di laporan Day 8/9, tetapi kesesuaiannya dengan deployment staging belum dibuktikan.

## C. Backend Contract

- Source frontend menggunakan `POST /auth/login` dengan body `{ email, password }` tanpa Bearer. Ini hanya verifikasi source frontend, bukan verifikasi kontrak Backend target terbaru.
- Laporan Day 8 mencatat kontrak Student historis `GET /api/admin/students`, role Admin, query pagination `halaman`, `per_halaman`, `cari`, `urut`, `arah`, dan envelope `{ success, message, data, meta }`; kontrak tersebut tidak dikonfirmasi ulang terhadap Backend staging.
- Tidak ada endpoint staging yang dipanggil. Response runtime tidak tersedia.
- Klasifikasi: SOURCE VERIFIED untuk pemanggilan auth pada source frontend; SOURCE VERIFIED historis untuk temuan laporan Day 8; kontrak Backend yang benar-benar melayani staging belum terverifikasi.

## D. Authentication Testing

- Login Admin: BLOCKED — tidak dijalankan.
- Login Mentor: BLOCKED — tidak dijalankan.
- Token handling, refresh, logout, dan sesi browser di staging: tidak diuji.
- Request tanpa token, token tidak valid, 401, serta 403/cross-role: tidak diuji terhadap Backend.
- Tidak ada credential atau token yang masuk ke log/laporan.
- Laporan Day 9 menyatakan session frontend tersimpan di `sessionStorage`; fetch Server Components tidak dapat membaca store tersebut. Ini tetap risiko source, belum diuji runtime.

## E. RBAC Testing

- Akses Admin, akses Mentor, dan kedua arah cross-role: RUNTIME NOT VERIFIED.
- Route guard frontend: source telah diaudit pada Day 9; tidak ada pengujian browser baru pada Day 10.
- Route guard frontend tidak membuktikan pembatasan akses oleh Backend.

## F. Integrasi Fitur

- Tidak ada domain Admin baru yang diaktifkan atau diintegrasikan pada Day 10.
- Student List tidak dipilih: laporan Day 8/9 mencatat risiko pagination, ketergantungan Dashboard pada keseluruhan data dari `getAll()`, ketidakcocokan status/DTO, dan kontrak backend target yang belum dicocokkan.
- Tidak ada DTO, pagination API, loading/error/empty state, atau data runtime baru yang dapat diverifikasi untuk alur terpilih.
- Status fitur: RUNTIME NOT VERIFIED. Tidak ada fallback mock yang dilaporkan sebagai integrasi Backend.

## G. Regression Testing

Dijalankan dari folder `web/`:

| Pemeriksaan | Hasil |
|---|---|
| `npm test -- --reporter=dot` | TEST VERIFIED — 11 file, 105 tes lulus |
| `npm run lint` | Lulus |
| `npx tsc --noEmit` | Lulus |
| `npm run build` | Lulus — Next.js 16.4.6, 21 route statis |
| `git diff --check` | Gagal pada `web/docs/project_context.md:204` karena trailing whitespace pada baris `Tanggal`; sudah dicatat sebagai baseline pada laporan Day 9 dan tidak diubah karena termasuk pekerjaan lokal sebelumnya |

Tes dan build memverifikasi frontend lokal; keduanya bukan bukti runtime staging.

## H. Blocker dan Risiko

- **P1 — Runtime gate:** source/commit Backend yang benar-benar menjadi target staging belum dapat dicocokkan. Karena arahan mewajibkan kontrak source terbaru sebelum request, login, RBAC, dan request data tidak dijalankan.
- **P1 — Session architecture:** `sessionStorage` tidak tersedia untuk Server Components yang melakukan fetch; perlu keputusan/perbaikan scope kecil setelah strategi runtime disepakati.
- **P1 — Student List/Dashboard:** pagination dan konsumsi data penuh pada dashboard membuat aktivasi domain Student belum aman menurut audit Day 8/9.
- **P2 — Git diff check:** trailing whitespace lama pada file yang sudah berubah sebelum Day 10.
- Environment staging memiliki assignment variable nonkosong, tetapi status variabel saja bukan bukti target atau kontrak yang benar.

## I. Kesimpulan

**PARTIALLY COMPLETE** — repository safety audit, pemeriksaan laporan/source yang tersedia, regression testing, dan laporan Day 10 selesai. Runtime auth/RBAC dan integrasi fitur Admin belum dapat diverifikasi karena source Backend target staging belum dapat dicocokkan. Tidak ada klaim RUNTIME VERIFIED.
