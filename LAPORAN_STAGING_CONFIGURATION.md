# Laporan Audit dan Konfigurasi Backend Staging

## 1. Konfigurasi sebelum perubahan

- Branch frontend: `feature/frontend-web`.
- HEAD frontend: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`.
- Working tree sebelum pekerjaan ini sudah berisi perubahan Day 5–10 yang belum di-commit. Semua dipertahankan.
- `web/.env.local` memiliki `STAGING_API_URL`, `STAGING_ADMIN_EMAIL`, dan `STAGING_ADMIN_PASSWORD`; nilai credential tidak dicetak atau disalin ke laporan.
- Source `web/src/config/data-source.ts` membaca `NEXT_PUBLIC_API_URL` dengan fallback `/api`, dan `NEXT_PUBLIC_API_DOMAINS` untuk opt-in per domain. Nilai domain kosong berarti mock.
- `web/src/lib/api/http.ts` menggabungkan base URL dan endpoint secara langsung; tidak menambahkan `/api` otomatis.
- Service login memanggil endpoint relatif `/auth/login`, menggunakan `POST`, body `{ email, password }`, dan tanpa Bearer.
- Contoh di `web/README.md` masih menyebut `http://localhost:4000/api`; tidak ada referensi `localhost:5000` di source/config `web/` yang dicari.

## 2. Environment variable yang digunakan

Konfigurasi lokal `web/.env.local` sekarang memuat:

- `NEXT_PUBLIC_API_URL=https://staging.sahabat-alfary.id/api`
- `NEXT_PUBLIC_API_DOMAINS=auth`
- `STAGING_API_URL`, `STAGING_ADMIN_EMAIL`, dan `STAGING_ADMIN_PASSWORD` yang sudah tersedia sebelumnya tetap dipertahankan; source aplikasi tidak membaca variabel tersebut.

Tidak ada variabel kredensial dengan prefix `NEXT_PUBLIC_`. Hanya domain `auth` yang diaktifkan; domain data lain tetap mock.

## 3. Base URL dan prefix API

- Base URL efektif: `https://staging.sahabat-alfary.id/api`.
- Prefix `/api` ditambahkan sekali di base URL. Endpoint login `/auth/login` menghasilkan path gabungan `/api/auth/login`, sesuai kontrak Backend.
- Nilai staging awal berasal dari `STAGING_API_URL` lokal dan berisi origin tanpa prefix `/api`; tidak ada duplikasi prefix.

## 4. Hasil audit Authentication

**SOURCE VERIFIED**

- Frontend login mengirim `POST /auth/login`, body `{ email, password }`, tanpa token.
- HTTP client memasang `Authorization: Bearer <token>` untuk request terproteksi menggunakan token dari session store, serta membuka envelope `data`.
- Auth service menerima role `admin` dan `mentor`, menolak role di luar dua role dashboard tersebut, dan memilih dashboard sesuai role melalui flow login.
- Logout frontend menghapus session store; tidak ada refresh token atau endpoint logout Backend yang digunakan oleh service ini.
- Session disimpan di `sessionStorage`. Server Components tidak dapat membaca `sessionStorage`; dashboard yang mengambil data dari Server Component tidak otomatis membawa token. Konfigurasi auth ini tidak memperbaiki batas arsitektur tersebut.
- Kontrak Backend diverifikasi pada commit `3f20ac22c8515f8c9a5671a839cb45d5fa542de3`: route `POST /api/auth/login`; controller mengembalikan envelope `{ success, message, data: { id, email, token, role } }`, menolak akun nonaktif dengan 403; route dashboard Admin adalah `GET /api/admin/dashboard` di bawah auth middleware dan role Admin.

## 5. Hasil pengujian

### Regression checks

| Pemeriksaan | Hasil |
|---|---|
| `npm test -- --reporter=dot` | TEST VERIFIED — 11 file, 105 tes lulus |
| `npm run lint` | Lulus |
| `npx tsc --noEmit` | Lulus |
| `npm run build` | Lulus — Next.js 16.4.6, 21 route statis |
| `git diff --check` | Gagal pada whitespace lama di `web/docs/project_context.md:204`, juga tercatat di laporan Day 9; file tersebut tidak disentuh dalam pekerjaan ini |

### Runtime checks

- URL staging dicek melalui HTTPS. Koneksi gagal sebelum mendapat respons HTTP karena DNS mengembalikan `No such host is known` untuk `staging.sahabat-alfary.id`.
- Smoke-test login Admin dan GET Admin Dashboard tidak memperoleh status HTTP atau response. Status transport `0` pada upaya tersebut bukan status respons Backend.
- Dengan demikian, tidak ada login, Bearer access, 401, 403, maupun response runtime yang dapat diklaim berhasil diverifikasi.
- Variabel credential Mentor tidak tersedia dalam `web/.env.local`; login Mentor tidak dijalankan.

## 6. File yang berubah

- `web/.env.local` — diperbarui lokal (diabaikan Git) hanya untuk base URL API dan opt-in domain `auth`; baris credential yang sudah ada dipertahankan.
- `LAPORAN_STAGING_CONFIGURATION.md` — laporan ini.
- Tidak ada file source frontend, folder `client/`, atau Backend yang diubah. Tidak ada commit dibuat.

## 7. Risiko dan blocker

- **P1 — DNS staging:** host staging tidak dapat di-resolve dari lingkungan ini; runtime belum terverifikasi.
- **P1 — Mentor credentials:** tidak ada akun uji Mentor lokal untuk pengujian terpisah.
- **P1 — Session architecture:** penyimpanan token di `sessionStorage` tidak dapat digunakan oleh Server Components untuk fetch dashboard.
- **P2 — Baseline diff check:** trailing whitespace lama di `web/docs/project_context.md:204` tetap ada dan tidak termasuk perubahan konfigurasi ini.

## 8. Status verifikasi

- **SOURCE VERIFIED:** konfigurasi frontend, route/login source, envelope, dan role Admin pada commit Backend yang disebut dalam arahan.
- **TEST VERIFIED:** regression suite, lint, TypeScript, dan build lulus.
- **RUNTIME VERIFIED:** belum ada.
- **RUNTIME NOT VERIFIED / BLOCKED:** host staging tidak ter-resolve; login Admin/Mentor dan endpoint terproteksi belum mendapat respons.

**Kesimpulan:** konfigurasi frontend lokal telah diarahkan ke base URL staging dan hanya domain auth yang diaktifkan. Integrasi runtime tetap terblokir oleh resolusi DNS; jangan menganggap login atau RBAC berhasil sampai host staging dapat diakses dan pengujian dijalankan ulang.