# Laporan Day 8 — Student Runtime Verification

## 1. Executive summary

Day 8 menyelesaikan audit source atas seluruh pemakaian Student `getAll()` dan memeriksa kompatibilitas integrasi yang sudah ada. Audit menemukan bahwa API Student belum aman untuk diaktifkan: Admin dashboard memakai `getAll()` sebagai keseluruhan dataset untuk menghitung total dan status, sedangkan backend endpoint yang dipanggil API adapter melakukan pagination default 10; selain itu, endpoint backend mengembalikan status dan DTO yang tidak sama dengan model `Student` yang dikonsumsi dashboard. Adapter mentor-assigned Student juga memiliki ketidakcocokan role terhadap route backend.

Runtime staging tidak diverifikasi. Tidak ada staging URL atau sesi/credential Admin yang diberikan untuk tes sah. Tidak ada request runtime yang dikirim dan tidak ada hasil simulasi yang dilaporkan sebagai hasil aktual. API domain tetap nonaktif. Tidak ada perubahan kode Day 8; isu yang ditemukan dicatat sebagai blocker untuk aktivasi.

**Status Day 8: COMPLETE untuk audit dan regresi; integrasi runtime BLOCKED dan Student API NOT READY.**

## 2. Branch, HEAD, dan working tree

- Branch: `feature/frontend-web`.
- HEAD: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`.
- Backend source ref: `origin/feature/backend-ai` pada `a804575949264e82f4a5ff2a2b74ad7c130db303`; diverifikasi ulang terhadap `git ls-remote`.
- Working tree sebelum Day 8 sudah berisi perubahan Day 5–7 yang belum di-commit. Perubahan itu tidak di-reset, dihapus, atau ditimpa.
- Tidak ada perubahan source, konfigurasi, dependency, backend, `client/`, branch, atau commit pada Day 8. File baru Day 8 hanya laporan ini.

## 3. Backend commit dan runtime availability

**SOURCE VERIFIED:** backend ref yang dipakai untuk menilai kontrak adalah commit di atas. Endpoint utama tetap `GET /api/admin/students`, berada di bawah autentikasi dan role Admin, dan parser pagination menerapkan ukuran default 10.

**RUNTIME NOT VERIFIED / BLOCKED:** tidak tersedia staging URL dan sesi Admin yang dapat digunakan dengan otorisasi eksplisit pada tugas ini. Keberadaan file konfigurasi lokal tidak dianggap sebagai bukti staging atau izin akses; nilai konfigurasi/credential tidak dibaca atau disalin ke laporan. Domain API tidak diaktifkan dan endpoint tidak dipanggil.

## 4. Endpoint, autentikasi, dan error

| Pemeriksaan | Hasil | Evidence |
|---|---|---|
| Admin membaca daftar Student | Tidak dijalankan terhadap runtime | BLOCKED |
| Tanpa autentikasi → HTTP 401 aktual | Tidak dijalankan | BLOCKED |
| Role selain Admin → HTTP 403 aktual | Tidak dijalankan | BLOCKED |
| Bentuk JSON response aktual | Tidak tersedia; bentuk yang diharapkan dari source adalah envelope sukses `{ success, message, data, meta }` | SOURCE VERIFIED, runtime tidak diverifikasi |
| Penanganan error oleh frontend | Adapter dan error envelope diuji melalui mocked/unit responses | TEST VERIFIED, bukan runtime |

Source route menempatkan `authMiddleware` dan `requireRole('admin')` di grup Admin. Auth middleware menghasilkan 401, role middleware menghasilkan 403, dan error middleware meneruskan `statusCode` ke envelope `{ success: false, message }`. Tidak ada status HTTP aktual yang diklaim pada laporan ini.

## 5. Pagination, search, dan sorting

Semua hasil pada bagian ini adalah **SOURCE VERIFIED** untuk kontrak backend dan/atau **TEST VERIFIED** untuk adapter frontend. Tidak ada yang **RUNTIME VERIFIED**.

- Query: `halaman`, `per_halaman`, `cari`, `urut`, `arah`.
- Halaman default 1; page size default 10 dan maksimum 100.
- Metadata yang dibentuk backend: `halaman`, `per_halaman`, `total`, `total_halaman`.
- Search source memeriksa nama lengkap, email, universitas; nilai di-trim dan maksimal 100 karakter.
- Sort allowlist Student: `terbaru`, `nama`, `email`, `tryout`, `skor`. UI API menggunakan `nama`, `tryout`, dan `skor`.
- Kesalahan query (termasuk `cari` lebih dari 100 karakter dan sort di luar allowlist) ditolak backend sebagai 400.
- Halaman pertama/berikutnya/terakhir, di luar rentang, page size, pencarian nama/email/universitas/tanpa hasil/spasi/batas, arah sorting, dan metadata tidak diuji terhadap staging karena runtime access tidak tersedia. Adapter query/metadata dan malformed response telah diuji secara unit pada baseline Day 7.

## 6. Perbandingan DTO dengan response aktual

Response aktual tidak dapat diperoleh tanpa runtime; kolom berikut adalah kontrak berbasis query model backend, bukan observasi response runtime. Backend query memilih `id`, `name`, `email`, `school`, `status`, `is_premium`, `joined_at`, `tryout_count`, `avg_score`, `target_major`; HTTP client mengubah key snake_case menjadi camelCase sebelum mapper menerima data.

| Field yang diminta | Source/DTO mapping | Runtime |
|---|---|---|
| `id` | `users.id`; mapper menerima integer positif dan mengubahnya menjadi string UI | NOT VERIFIED |
| `name` | `COALESCE(full_name, email)`; wajib string nonkosong | NOT VERIFIED |
| `email` | `users.email`; wajib string nonkosong | NOT VERIFIED |
| `university` | Response alias `school` (dari `user_profiles.university`); mapper mempertahankan nullability | NOT VERIFIED |
| `status` | Source `active`/`inactive`; mapper memetakan ke label UI `Aktif`/`Nonaktif`, nilai lain ditolak | NOT VERIFIED |
| `joined_at` | Aliased `joined_at`, menjadi `joinedAt` oleh HTTP case conversion | NOT VERIFIED |
| `tryout_count` | Aggregate count; mapper menerima number atau string numerik integer nonnegatif | NOT VERIFIED |
| `avg_score` | Nullable aggregate average; mapper menerima null, number, atau string numerik | NOT VERIFIED |
| `target_label` | Source alias adalah `target_major`, bukan `target_label`; HTTP menjadi `targetMajor`, mapper menaruh label gabungan itu di `targetLabel` | NOT VERIFIED |

Validitas bentuk runtime, serialisasi driver/database, dan nilai nullable aktual belum dibuktikan. Mapper, nullability, dan malformed case hanya **TEST VERIFIED** menggunakan fixture unit.

## 7. Audit seluruh konsumen Student `getAll()`

Audit pencarian source mencakup repository, service, halaman, dashboard, dan komponen Student. Tidak ada konsumen langsung `getAllStudents()` lain selain fallback Student List; tidak ada pemakaian Student repository `getAll()` selain dashboard admin dan wrapper service.

| Konsumen | Fungsi dan perilaku | Mengharapkan semua data? | Risiko pada API mode |
|---|---|---:|---|
| Admin Student List — `components/admin/student-management.tsx` | `getAllStudents()` hanya dipanggil saat repository tidak mendukung `getPage()`; pada API repository Day 7, halaman memilih `getPage()` | Tidak pada API; mock mode tetap mengambil mock penuh | Rendah untuk halaman yang sudah dimigrasikan; fallback tidak dipakai oleh API repository saat ini |
| `StudentService.getAllStudents()` — `services/student-service.ts` | Wrapper langsung ke `studentRepository.getAll()` | Tergantung pemanggil | API method tetap mengembalikan model `Student[]` tanpa DTO mapping atau pengambilan seluruh halaman |
| Admin Dashboard — `services/dashboard-service.ts:getAdminDashboardMetrics()` | Memakai `studentRepository.getAll()`, menghitung `students.length`, serta filter status aktif/nonaktif | **Ya**; menghasilkan angka agregat seluruh akun | **P1 BLOCKER**: backend default hanya memberi satu halaman (10 item); status response `active`/`inactive` tidak cocok dengan pembanding UI `Aktif`; total dan jumlah aktif dapat salah |
| Mentor Student Binaan — `components/mentor/student-binaan-management.tsx` | Memakai `studentService.getAssignedStudents()`, yang memanggil `getByMentorId()` (bukan `getAll()`) | Mengharapkan daftar siswa binaan | **P1 BLOCKER terkait aktivasi domain global**: adapter menuntut role Admin untuk request `/admin/mentors/:id/students`, sementara UI ini dipakai mentor; route berada di grup Admin. Selain itu API response bukan kontrak `Student` lengkap yang dikonsumsi komponen. |

`ApiStudentRepository.getAll()` memanggil `/admin/students` tanpa pagination query, sehingga source parser memberi page 1 dengan default `per_halaman=10`. Method tersebut juga menganggap response langsung `Student[]`, tanpa memakai mapper `StudentListItem`. Dengan demikian ia tidak kompatibel dengan agregasi dashboard yang saat ini mengandalkan jumlah penuh dan status frontend.

Tidak ada perubahan kontrak `getAll()` atau dashboard pada Day 8; perubahan seperti itu berisiko memperluas scope dan perlu kontrak dashboard/mentor tersendiri.

## 8. Risiko kompatibilitas dan keputusan

- **BLOCKED / NOT READY:** Student API domain belum aman diaktifkan di seluruh aplikasi.
- **P1:** Admin dashboard salah menghitung dataset dan status bila memakai `ApiStudentRepository.getAll()` saat ini.
- **P1:** Mentor Student Binaan tidak kompatibel dengan pemeriksaan role dan jalur Admin pada API repository.
- **P2:** Response aktual serta serialisasi runtime untuk DTO nullable/numerik belum diverifikasi.
- **P3:** Beberapa field UI (phone, grade, nickname, target campus terpisah) tidak hadir pada list DTO; fungsi terkait tetap terbatas pada mock mode.
- Tidak ada temuan yang diperbaiki karena perluasan ini akan mengubah kontrak dashboard/role dan berisiko mengubah behavior domain di luar Student List.
- Mock tetap default dan API domain tidak diaktifkan.

## 9. Perubahan source/test

Tidak ada source atau test baru/diubah pada Day 8. Perubahan Day 5–7 yang sudah berada di working tree dibiarkan utuh. Penilaian di atas menggunakan source yang ada dan regression tests.

## 10. Regression validation

| Command | Hasil |
|---|---|
| `npm test -- --reporter=dot` | **11 files passed, 105 tests passed** |
| `npm run lint` | Lulus |
| `npx tsc --noEmit` | Lulus saat dijalankan setelah build selesai |
| `npm run build` | Lulus; 21 route prerendered |
| `git diff --check` | Menemukan hanya trailing whitespace baseline di `web/docs/project_context.md:204`; pemeriksaan file laporan/source Day 8 lulus |

Jumlah test sama dengan baseline Day 7. Vitest menampilkan peringatan konfigurasi Vite `configLoader: 'native'`; test tetap lulus.

### Klasifikasi evidence

- **TEST VERIFIED:** 105 tests, lint, TypeScript, build, dan adapter error/query contract melalui test harness.
- **SOURCE VERIFIED:** backend ref/route/controller/model/parser/schema/error middleware dan pemakai repository pada frontend.
- **RUNTIME VERIFIED:** tidak ada.
- **RUNTIME NOT VERIFIED:** autentikasi, HTTP status aktual, pagination/search/sort end-to-end, dan bentuk response staging.
- **BLOCKED:** tidak tersedia staging URL dan sesi Admin yang diberikan/diotorisasi untuk pengujian.

## 11. Blocker dan rekomendasi berikutnya

1. Sediakan endpoint staging yang disetujui serta sesi/test account Admin dan akun role non-Admin untuk verifikasi status auth/role.
2. Selesaikan kontrak pengambilan seluruh siswa dan pemetaan status/DTO yang diperlukan Admin Dashboard sebelum mengaktifkan Student API domain.
3. Sepakati jalur dan role yang benar untuk Student Binaan mentor; endpoint Admin tidak dapat langsung dipakai oleh flow role Mentor.
4. Setelah blocker kontrak dan akses selesai, jalankan test pagination/search/sort/error aktual tanpa menyimpan token atau data personal ke log/laporan.
5. Jangan mengaktifkan API domain Student sampai konsumennya dan response runtime diverifikasi.

## 12. Status akhir Day 8

**COMPLETE — audit dan regression validation.**  
**BLOCKED — runtime verification.**  
**Student API activation decision: NOT READY.**

Tidak ada pekerjaan Day 9 yang dimulai.
