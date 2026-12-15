# LAPORAN AUDIT DAY 3 - BACKEND RUNTIME READINESS & AUTHENTICATION

**Tanggal audit:** 30 November 2026
**Repository:** `C:\Users\LENOVO\OneDrive\Desktop\sahabat-alfary`
**Branch frontend:** `feature/frontend-web`
**Frontend HEAD:** `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`
**Backend commit target:** `1d41c033101e545797cdd41514adfaca00221f65`
**Jenis pekerjaan:** audit read-only; tidak ada implementasi, perubahan source, konfigurasi, dependency, database, atau branch.

## 1. Executive Summary

Audit Day 3 selesai dengan bukti dokumentasi/source dan pemeriksaan runtime terbatas. Backend tidak dapat diverifikasi sebagai runtime karena tidak ada working tree backend pada repository frontend dan tidak ada service yang merespons pada port 5000. Port MySQL 3306 juga tidak terbuka/terjangkau pada pemeriksaan lokal.

Posisi frontend terhadap autentikasi adalah:

- Contract login frontend tersedia di source.
- HTTP client memasang Bearer token dan menangani 401.
- Session disimpan pada `sessionStorage`.
- Auth guard melakukan redirect berbasis role.
- Login dinonaktifkan dalam mode mock bila domain API `auth` tidak diaktifkan.
- Dashboard Mentor memakai `ACTIVE_MOCK_MENTOR.id`; ini belum identitas API yang sah.
- Dashboard Admin/Mentor masih Server Component yang mengambil data service mock, bukan request backend berbasis sesi browser.

**Verdict:** `NOT READY`.

Tidak ada P0 yang dapat dibuktikan dari runtime karena belum ada server. P1 terverifikasi meliputi ketidaksediaan runtime backend untuk integrasi, ketidakjelasan kredensial/layanan uji yang dapat dipakai, dan dashboard identity/API boundary yang belum selesai.

## 2. Audit Scope

Pemeriksaan mencakup:

- Branch, HEAD, working tree, laporan sebelumnya, dan ref backend.
- Source startup Express, auth, JWT, role, health, CORS, dan mentor panel.
- Node/npm, dependency frontend, listening port backend/MySQL, dan health HTTP.
- Kontrak auth frontend serta session, guard, 401, logout, dan role redirect.
- Pemetaan identitas user/Mentor dari source backend.

Pemeriksaan tidak mencakup:

- Migration, seed/import, write, akun baru, perubahan password, destructive endpoint.
- Fetch remote GitHub atau perubahan ref/branch.
- Nilai `.env`, credential, password, secret, token, atau API key.
- Penyiapan dependency/backend/database yang belum disediakan.

## 3. Repository/Backend Version

| Item | Hasil | Evidence Class |
|---|---|---|
| Branch aktif | `feature/frontend-web` | SOURCE VERIFIED |
| Frontend HEAD | `0bbfb1b767cc83d60dc739e18ef0d6d56617985f` | SOURCE VERIFIED |
| Working tree awal | `M web/docs/project_context.md`; `?? LAPORAN_AUDIT_DAY1.md`; `?? LAPORAN_AUDIT_DAY2.md`; `?? LAPORAN_AUDIT_M7_READINESS.md` | SOURCE VERIFIED |
| Backend source | Tidak ada working tree frontend; tersedia pada ref Git lokal `origin/feature/backend-ai` | SOURCE VERIFIED |
| Backend commit | `1d41c033101e545797cdd41514adfaca00221f65` | SOURCE VERIFIED |
| Backend remote freshness | Tidak di-fetch; versi GitHub terbaru tidak terverifikasi | NOT VERIFIED |
| Commit sama dengan Day 2 | Ya, commit target sama dengan audit Day 2 | SOURCE VERIFIED |

Backend commit target adalah versi ref lokal yang diperiksa, bukan bukti bahwa commit tersebut adalah versi terbaru GitHub.

## 4. Environment Readiness

| Pemeriksaan | Hasil | Evidence Class |
|---|---|---|
| Node.js | Tersedia, versi `v24.14.0` | RUNTIME VERIFIED |
| npm | Tersedia, versi `11.9.0` | RUNTIME VERIFIED |
| Dependency frontend | `web/node_modules` tersedia | RUNTIME VERIFIED |
| Backend source | Tidak tersedia sebagai working tree/run directory | BLOCKED |
| Backend dependency | Tidak diperiksa/diinstal | BLOCKED |
| MySQL port 3306 | Tidak terbuka/terjangkau | BLOCKED |
| Backend port 5000 | Tidak terbuka/terjangkau | BLOCKED |
| Backend service | Tidak merespons | BLOCKED |
| Environment variables | Nama variabel frontend terdaftar di `.env.local`, nilainya tidak dibaca | DOCUMENTATION/CONFIG VERIFIED |
| Local backend environment | Tidak diperiksa nilainya; belum ada lokasi source runnable | BLOCKED |

Frontend dependency tidak perlu ditafsirkan sebagai backend dependency; backend memiliki dependency yang terdaftar pada source ref, tetapi tidak ada working tree untuk memastikan instalasi/runtime availability.

## 5. Health Result

Pemeriksaan `GET http://localhost:5000/api/health` menghasilkan `CONNECTION_FAILED`. TCP port 5000 juga tidak terbuka/terjangkau.

Source backend menunjukkan route `GET /api/health` pada port default 5000, tetapi route tersebut tidak diuji sebagai berhasil.

- HTTP status: tidak tersedia
- Response: tidak tersedia
- Response time: tidak tersedia
- Evidence: runtime connection failure
- Status: `BLOCKED`

## 6. CORS Result

Source backend menunjukkan CORS memakai satu origin dari `FRONTEND_URL`, default `http://localhost:3000`, dan mengizinkan credentials. Origin frontend yang benar, preflight browser, allowed methods/headers, dan Authorization header tidak diuji karena backend tidak berjalan.

- Allowed origin: tidak terverifikasi runtime
- Preflight: tidak terverifikasi runtime
- Authorization header: tidak terverifikasi runtime
- Status: `BLOCKED`

## 7. Authentication Results

### 7.1 Admin Login

- Login tidak dapat diuji; backend tidak merespons dan source backend tidak tersedia sebagai worktree runnable.
- Expected source: `POST /api/auth/login`, body `email/password`, sukses 200 dengan envelope `{success,message,data:{id,email,token,role}}`.
- Result: `BLOCKED`.
- Tidak ada password atau token yang dipakai/dicatat.

### 7.2 Mentor Login

- Login tidak dapat diuji dengan alasan yang sama.
- Sumber mengharapkan role `mentor` pada data login.
- Result: `BLOCKED`.

### 7.3 Invalid Login

- Tidak diuji agar tidak melakukan percobaan berulang.
- Source mengharapkan input kosong 400, kredensial salah 401, dan akun inactive 403.
- Result: `BLOCKED`.

### 7.4 Inactive Account

- Tidak ada akun uji inactive yang terverifikasi sebagai tersedia.
- Status: `NOT VERIFIED`.

## 8. JWT & Role Results

Source backend:

- JWT dibentuk dengan klaim `id`, `email`, dan `role`.
- Middleware membaca header `Authorization: Bearer <token>`.
- JWT diverifikasi oleh backend dan expired token ditolak secara middleware.
- Source tidak menggunakan refresh token.
- Protected route tanpa Authorization mengharapkan 401.
- Token role selain role route mengharapkan 403.

Semua hasil JWT dan RBAC berikut tidak dapat dinyatakan sebagai runtime verified:

- Bearer valid: `BLOCKED`
- Bearer invalid: `BLOCKED`
- Bearer expired: `BLOCKED`
- Tanpa token pada protected route: `BLOCKED`
- Mentor pada Admin route: `BLOCKED`
- Admin pada Mentor route: `BLOCKED`
- Admin dashboard: `BLOCKED`
- Mentor summary: `BLOCKED`
- Mentor materials: `BLOCKED`

## 9. RBAC Source Evidence

Source `admin.routes.js` melindungi seluruh route Admin dengan `authMiddleware` dan `requireRole('admin')`. Source `mentor.panel.routes.js` melindungi panel Mentor dengan `authMiddleware` dan `requireRole('mentor')`.

Untuk route read-only:

| Scenario | Expected Source Behavior |
|---|---|
| Tanpa token | 401 |
| Token invalid | 401 |
| Admin ke Admin route | 200 jika data valid |
| Mentor ke Mentor route | 200 jika data valid |
| Mentor ke Admin route | 403 |
| Admin ke Mentor route | 403 |

Source behavior di atas belum runtime verified.

## 10. Mentor Identity Mapping

| Identity | Source | Value Type | Mapping | Verified |
|---|---|---:|---|---|
| User ID | Login response/JWT `id` | Numeric DB ID | Identitas akun pada tabel `users` | SOURCE VERIFIED |
| Mentor profile ID | Tabel `mentors.id` | Numeric DB ID | Terpisah dari user ID; linked melalui `mentors.user_id = users.id` | SOURCE VERIFIED |
| JWT `id` claim | `req.user.id` | Numeric user ID | Dipakai sebagai identity/author ID pada panel Mentor | SOURCE VERIFIED |
| Material author ID | `materials.author_id` | Numeric user ID | Dibuat dan difilter menggunakan `req.user.id`, bukan mentor profile ID | SOURCE VERIFIED |
| Mentor student list | `mentor_students.mentor_id` | Numeric mentor profile ID | Summary mencari profile melalui `mentors.user_id = req.user.id`, lalu memakai `mentors.id` | SOURCE VERIFIED |
| FRONTEND ACTIVE_MOCK_MENTOR.id | Frontend mock config | Numeric mock ID | Bukan identity API; tidak boleh dipakai sebagai user/mentor ID API | SOURCE VERIFIED |

Kesimpulan mapping:

- JWT subject adalah user ID, bukan mentor profile ID.
- Mentor panel summary menghitung ownership dari user ID dan map ke mentor profile ID untuk resource assignment.
- Frontend session `id` seharusnya berasal dari login response/JWT user ID.
- Frontend tidak boleh memakai identitas mock sebagai parameter ownership API.

Runtime mapping dengan akun uji Mentor: `BLOCKED`.

## 11. Frontend Auth Compatibility

### Source-verified behavior

- Login service mengirim `POST` ke `/auth/login` dengan opsi auth false.
- Response frontend menerima `id`, `email`, `token`, dan `role`.
- Role diterima hanya `admin` atau `mentor`.
- Token disimpan pada `sessionStorage` dengan key session internal.
- HTTP client mengirim `Authorization: Bearer` untuk request authenticated.
- HTTP client memanggil unauthorized handler pada 401.
- Auth guard membersihkan sesi dan mengarahkan ke `/login` pada 401.
- Logout menghapus session storage dan mengganti URL ke login.
- Login berhasil mengarahkan Admin ke `/admin/dashboard` dan Mentor ke `/mentor/dashboard`.
- Client guard menyatakan otorisasi server tetap tanggung jawab backend.

### Compatibility findings

1. Login page dan guard hanya aktif saat domain `auth` ada pada konfigurasi API domain lokal. Tidak ada domain API `auth` terdaftar pada nama variabel `.env.local` yang diperiksa.
2. Dashboard Admin dan Mentor adalah Server Component dan mengambil service mock/repository, bukan request HTTP bearer ke backend.
3. Dashboard Mentor memanggil service metrics dengan `ACTIVE_MOCK_MENTOR.id`, bukan sesi login atau token user ID.
4. Backend data domain tidak boleh diaktifkan sebelum adapter, payload, pagination, dan role routing diselaraskan.
5. Browser guard tidak menggantikan pengawasan RBAC backend.

Frontend auth source compatibility: `SOURCE VERIFIED`.
Frontend auth runtime compatibility: `NOT VERIFIED/BLOCKED`.

## 12. Mentor API Identity & Readiness

Source backend menyediakan:

- `GET /api/panel/mentor/summary`
- `GET /api/panel/mentor/students`
- `GET /api/panel/mentor/materials`
- Create/update/submit/delete materi pada route panel Mentor.

Tidak ada endpoint Mentor source untuk soal, tryout, jadwal, atau profil mandiri pada panel route yang diperiksa. Route jadwal/soal/tryout yang tersedia berada pada role Admin atau konteks siswa.

Semua response, ownership, pagination, dan data list di atas: `NOT RUNTIME VERIFIED`.

## 13. Runtime Evidence Matrix

| Test ID | Scenario | Expected | Actual | HTTP | Evidence | Status |
|---|---|---|---|---|---|---|
| D3-01 | Health | 200 dan envelope sehat | Tidak dapat menghubungi server | N/A | TCP 5000 closed/unreachable; GET connection failed | BLOCKED |
| D3-02 | CORS | Origin frontend diizinkan, preflight valid | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-03 | Admin login | 200, data login berisi role/token/id | Tidak diuji | N/A | Tidak ada backend runtime/akun uji terverifikasi | BLOCKED |
| D3-04 | Mentor login | 200, role mentor dan mapping token | Tidak diuji | N/A | Tidak ada backend runtime/akun uji terverifikasi | BLOCKED |
| D3-05 | Invalid login | 401/error envelope aman | Tidak diuji | N/A | Tidak ada backend runtime | BLOCKED |
| D3-06 | Token valid | Request authenticated diterima | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-07 | Token invalid | 401 | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-08 | Protected route tanpa token | 401 | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-09 | Mentor token ke Admin route | 403 | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-10 | Admin token ke Mentor route | 403 | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-11 | Admin dashboard summary | 200 untuk Admin | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-12 | Mentor dashboard summary | 200 untuk Mentor | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-13 | Mentor materials read | 200 dan data ownership mentor | Tidak diuji | N/A | Backend tidak berjalan | BLOCKED |
| D3-14 | Mentor identity mapping | JWT user ID berbeda dari mentor profile ID | User ID dan mentor profile mapping confirmed by source | N/A | Source model/controller route | SOURCE VERIFIED |
| D3-15 | Frontend login compatibility | Data login dapat dibentuk menjadi session | Contract available in source | N/A | auth-service/http/session source | SOURCE VERIFIED |
| D3-16 | 401 handling | Clear session and redirect login | Implemented in source | N/A | Http and AuthGuard source | SOURCE VERIFIED |
| D3-17 | Role redirect | Admin/Mentor redirect dashboard sesuai role | Implemented in source | N/A | Login form/access/roles source | SOURCE VERIFIED |

## 14. Findings & Priority

### P0

Tidak ada P0 runtime yang terverifikasi pada audit ini. Ketidaktersediaan backend bukan otomatis vulnerability P0; tetapi juga tidak boleh dinyatakan sebagai keberhasilan.

### P1

1. **Backend runtime unavailable for authentication integration.**
   - Evidence: port 5000 closed/unreachable; port 3306 closed/unreachable; source not runnable in working tree.
   - Dampak: login, JWT, CORS, health, dan RBAC tidak dapat diverifikasi.

2. **Frontend dashboard Mentor memakai identity mock.**
   - Evidence: `ACTIVE_MOCK_MENTOR.id` dipakai pada Server Component dashboard.
   - Dampak: data ownership API dapat salah jika domain backend diaktifkan.

3. **Dashboard data belum mengambil summary API berbasis sesi.**
   - Evidence: Admin/Mentor dashboard membaca service/repository mock melalui Server Component.
   - Dampak: tidak ada bukti ringkasan dashboard dan identity Mentor terhubung ke backend.

4. **Kontrak endpoint Mentor soal/tryout/jadwal/profil belum lengkap.**
   - Evidence: route panel Mentor yang ditemukan hanya summary, students, dan materials.
   - Dampak: fitur UI tersebut tetap bergantung pada mock atau perlu perubahan kontrak.

### P2

1. API data domains belum terverifikasi untuk adapter/pagination/payload.
2. CORS hanya terverifikasi sebagai source config, belum browser runtime.
3. Frontend tidak memiliki verifier tanda tangan JWT; verifikasi benar-benar diserahkan backend.
4. Dokumentasi notulensi lama menyebut seluruh endpoint tersedia, bertentangan dengan beberapa route panel yang tidak ditemukan pada source.

### P3

Tidak ada temuan P3 runtime baru pada audit ini.

## 15. Day 3 Blockers

- Backend tidak dapat dijalankan/diperiksa dari working tree saat ini.
- Port backend dan MySQL tidak tersedia.
- Akun uji Admin/Mentor dan status inactive belum terverifikasi.
- Health, CORS, login, JWT, dan RBAC belum runtime verified.
- Mentor dashboard still uses mock identity.

## 16. Day 3 Non-Blocking

- Frontend unit/source auth contract sudah tersedia.
- Mentor identity distinction dapat dipetakan dari source.
- Logout, 401 handling, role redirect, dan Bearer transport sudah ada pada source.
- Referral/worktree dan report Day 1/2 tetap tersedia.

## 17. Day 4 Prerequisites

1. Backend source tersedia pada worktree terpisah atau runtime setup aman.
2. Backend dependencies dan database uji terjangkau; tidak menggunakan database produksi.
3. Environment variable backend disiapkan oleh pemilik backend tanpa dibagikan ke report.
4. Akun uji Admin dan Mentor disediakan serta diizinkan pemilik proyek.
5. Endpoint health, CORS, login, dashboard, dan mentor materials siap untuk read-only test.
6. Kontrak identity disepakati: JWT `id` adalah user ID, sedangkan mentor profile memakai `mentors.id`.
7. Endpoint Mentor yang dibutuhkan scope resmi dikonfirmasi.
8. Frontend API domain dan base URL disiapkan untuk sesi test tanpa mengaktifkan domain data lain sebelum adapter siap.

## 18. Backend Owner Requests

1. Sediakan backend runnable pada environment uji beserta MySQL uji.
2. Konfirmasi commit GitHub yang benar-benar menjadi backend target.
3. Sediakan akun uji Admin/Mentor dan konfirmasi akun inactive bila tersedia.
4. Konfirmasi response login fields dan role values.
5. Konfirmasi CORS origin untuk frontend.
6. Konfirmasi endpoint/read-only dan response:
   - `GET /api/admin/dashboard`
   - `GET /api/panel/mentor/summary`
   - `GET /api/panel/mentor/materials`
7. Konfirmasi apakah endpoint soal/tryout/jadwal/profil disediakan pada role Mentor atau tidak.
8. Konfirmasi mapping user ID vs mentor profile ID dan material author ID.

## 19. Frontend Owner Requests

1. Ganti `ACTIVE_MOCK_MENTOR.id` dari dashboard/API flow dengan identity dari session/JWT/backend.
2. Pastikan dashboard summary Server Component tidak memanggil protected API tanpa Bearer.
3. Aktifkan domain `auth` hanya setelah backend test tersedia.
4. Tambahkan/pertahankan handling 401 sebagai clear-session + redirect login.
5. Jangan mengaktifkan domain data tanpa adapter dan source contract yang lengkap.
6. Tambahkan test integrasi browser/E2E untuk login dan role redirect hanya setelah backend tersedia.

## 20. Risk Register

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Backend commit/runtime tidak sesuai target | Medium | High | Sematkan commit target dan test dari worktree terpisah |
| JWT user ID disalahartikan mentor profile ID | High if mock identity remains | High | Gunakan mapping source dan backend-owned identity |
| Protected API dikirim tanpa token oleh Server Component | Medium | High | Gunakan client boundary atau server session token bridge |
| CORS origin salah | Medium | Medium | Konfirmasi origin browser di environment uji |
| RBAC cross-role tidak ditegakkan | Unknown until runtime | High | Uji Admin/Mentor cross-role read-only |
| Test credential/account bocor | Low if procedure maintained | Critical | Jangan nyimpan/print/token/log |
| Database produksi digunakan saat start/test | Low if instructions maintained | Critical | Gunakan database uji dan owner approval |

## 21. Audit Limitations

- Backend tidak dijalankan pada audit ini.
- Remote GitHub tidak di-fetch.
- Tidak ada account test yang disediakan/terverifikasi sebagai tersedia.
- Tidak ada request login, Bearer, or RBAC runtime.
- Tidak ada response HTTP/CORS/health yang dapat digunakan sebagai evidence runtime.
- Nilai `.env` tidak dibaca atau dilaporkan.
- Source backend hanya diperiksa dari ref Git lokal, bukan working tree terpisah.

## 22. Definition of Completion

Checklist Day 3:

- [x] Backend commit target teridentifikasi.
- [x] Environment readiness diperiksa.
- [x] Health endpoint ditandai BLOCKED dengan alasan jelas.
- [x] CORS ditandai BLOCKED.
- [x] Login Admin ditandai BLOCKED.
- [x] Login Mentor ditandai BLOCKED.
- [x] Authentication behavior ditandai BLOCKED.
- [x] RBAC read-only ditandai BLOCKED.
- [x] Mentor identity mapping diperiksa dari source.
- [x] Frontend auth compatibility diperiksa.
- [x] Evidence matrix dibuat.
- [x] Temuan dan blocker diklasifikasikan.
- [x] Day 4 prerequisites disusun.
- [x] Laporan dibuat.
- [x] Working tree sebelumnya dipertahankan.
- [x] Tidak ada source/config/dependency/database/branch yang berubah.

## 23. Final Conclusion

Day 3 sudah selesai sebagai audit dokumentasi/source dan readiness check. Namun backend runtime, health, CORS, autentikasi, JWT, RBAC, dan Mentor API tidak dapat dinyatakan lolos. Mentor identity mapping jelas dari source: JWT dan author menggunakan user ID, sedangkan mentor profile ID terpisah dan dihubungkan melalui `mentors.user_id`.

Integrasi Day 4 hanya dapat dimulai secara terbatas setelah backend runnable, database uji, dan akun uji disediakan. Sampai itu, verdict tetap `NOT READY` dan tidak boleh dinyatakan READY FOR FULL INTEGRATION.
