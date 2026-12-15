# Laporan Day 7 — Student List API Pagination Integration Preparation

## 1. Executive summary

Halaman Admin Student List kini dapat memakai `getPage()` dan metadata pagination backend tanpa memperlakukan satu halaman API sebagai seluruh dataset. Mapper DTO memvalidasi bentuk serta nullability data yang benar-benar dikembalikan endpoint. Mode mock tetap menjadi jalur kompatibel dan tetap memakai pencarian, filter, sorting, CRUD, ekspor, serta pagination lokal yang ada.

API domain tidak diaktifkan, backend tidak dijalankan, dan pekerjaan Day 8 tidak dimulai.

## 2. Branch, commit, dan working tree

- Branch frontend: `feature/frontend-web`.
- HEAD frontend sebelum dan sesudah Day 7: `0bbfb1b767cc83d60dc739e18ef0d6d56617985f`.
- Backend source: `origin/feature/backend-ai`, commit `a804575949264e82f4a5ff2a2b74ad7c130db303`. Ref tersebut diverifikasi terhadap `git ls-remote` selama tugas.
- Tidak ada checkout branch, reset, clean, atau commit.

**Baseline working tree sebelum Day 7** sudah berisi perubahan Day 5–6 yang belum di-commit: `web/docs/project_context.md`, HTTP client/tests, API adapter/interfaces, services/types, pagination/dashboard contract, laporan Day 1–6, dan tests terkait.

**Setelah Day 7**, perubahan baseline tersebut tetap ada. Tambahan Day 7:

- `web/src/components/admin/student-management.tsx` dan `student-management.test.ts`
- `web/src/components/ui/data-table/data-table.tsx` dan `data-table.server-pagination.test.ts`
- `web/src/repositories/api/student-list-dto.ts` dan `student-list-dto.test.ts`
- Perubahan Student `getPage()` pada `web/src/repositories/api/api-adapter.ts`, `web/src/repositories/interfaces.ts`, `web/src/services/student-service.ts`, dan `web/src/types/student.ts`
- Laporan ini

Tidak ada perubahan pada backend, `client/`, dependency manifest, maupun konfigurasi aktivasi `NEXT_PUBLIC_API_DOMAINS`.

## 3. Backend Student API contract

**Evidence: SOURCE VERIFIED** — route, middleware, controller, model, parser, schema, dan error middleware pada ref di atas.

- Endpoint: `GET /api/admin/students`.
- Route Admin memasang `authMiddleware` dan `requireRole('admin')` untuk route di bawahnya.
- Controller memanggil `parseListQuery(req.query, adminModel.STUDENT_SORT)` lalu model `listStudents`.
- Sukses: envelope `{ success: true, message, data, meta }`; `meta` berisi `halaman`, `per_halaman`, `total`, `total_halaman`.
- Error query invalid: parser menghasilkan HTTP 400; error middleware mengembalikan `{ success: false, message }`. Auth menghasilkan 401 dan role tidak sesuai menghasilkan 403.
- Pagination: `halaman` default 1, rentang 1–1.000.000; `per_halaman` default 10, rentang 1–100.
- Pencarian: `cari` di-trim, maksimum 100 karakter; tiap kata mencari di nama lengkap, email, atau universitas.
- Sorting allowlist: `terbaru`, `nama`, `email`, `tryout`, `skor`. Default `terbaru desc`. Tidak ada parameter filter status/jenjang pada kontrak endpoint ini.

### Mapping field

| Frontend/list field | Backend source | Status | Catatan |
|---|---|---|---|
| `id` | `users.id` (`INT`) | SOURCE VERIFIED | Divalidasi sebagai positive safe integer lalu menjadi string UI. |
| `name` | `COALESCE(user_profiles.full_name, users.email)` | SOURCE VERIFIED | String wajib dan tidak kosong. |
| `email` | `users.email` | SOURCE VERIFIED | String wajib dan tidak kosong. |
| `university` | `user_profiles.university AS school` | SOURCE VERIFIED | Nullable; dipetakan sebagai `university`, bukan dianggap sekolah menengah. |
| `status` | `users.status` | SOURCE VERIFIED | `active` → `Aktif`, `inactive` → `Nonaktif`; nilai lain ditolak, bukan disintesis. |
| `joinedAt` | `users.created_at AS joined_at` | SOURCE VERIFIED | Timestamp wajib dipertahankan sebagai string JSON. |
| `tryoutCount` | `COUNT(*)` dari `tryout_attempts` | SOURCE VERIFIED | Nilai number/string tervalidasi sebagai integer nonnegatif. |
| `avgScore` | `ROUND(AVG(score), 2)` | SOURCE VERIFIED | Nullable; nilai number/decimal-string dipetakan menjadi number. |
| `targetLabel` | `CONCAT(program_name, ' - ', university)` dari target pertama | SOURCE VERIFIED | Nullable dan tetap berupa label gabungan. Tidak dipecah menjadi jurusan/PTN terpisah. |
| `is_premium` | `users.is_premium` | SOURCE VERIFIED | Ada pada response, tetapi tidak dibutuhkan oleh list UI dan tidak dipetakan. |
| `phone`, `grade`, `nickname`, `targetCampus` terpisah | Tidak dipilih oleh query list | SOURCE VERIFIED | Tidak dipetakan atau dibuatkan nilai pengganti. UI menampilkan placeholder hanya untuk display. |

## 4. DTO mapping

`mapStudentListItem()` menerima `unknown`, memeriksa field wajib, status yang dikenal, nullability, jumlah tryout, serta skor. Field database desimal/count yang dapat diserialisasi sebagai string diproses dengan validasi numerik. Data malformed melempar `ApiRequestError` 502 berkode `INVALID_STUDENT_LIST_ITEM`; tidak ada fallback sukses atau nilai sintetis.

DTO API dipisahkan dari model `Student` lengkap melalui `StudentListItem`. Kolom universitas dan target gabungan ditampilkan sesuai makna response. Skor null ditampilkan sebagai “—”.

**Evidence: TEST VERIFIED** — valid data, nilai nullable, field yang tidak tersedia, ID/status/angka malformed diuji pada `student-list-dto.test.ts`.

## 5. Repository pagination dan query mapping

- `ApiStudentRepository.getPage()` mempertahankan pemeriksaan role Admin dan route `/admin/students`, mengambil data beserta metadata melalui fondasi `requestWithMeta()`, lalu memetakan setiap DTO.
- Query memakai mapping Day 6: `page` → `halaman`, `perPage` → `per_halaman`, `search` → `cari`, `sort` → `urut`, `direction` → `arah`.
- Query Student membatasi nilai sorting ke allowlist backend. Tidak ada filter yang tidak didukung.
- `getAll()` dipertahankan dan tidak dihapus. Halaman Admin Student List memakai `getPage()` jika repository menyediakan pagination.
- `MockStudentRepository` tidak diubah dan tidak dipaksa memakai API pagination.

**Evidence: TEST VERIFIED** — tests menguji query pagination/search/sort, metadata/empty page, invalid metadata/list, request error, role, dan mapping DTO.

## 6. Migrasi halaman Admin Student List

- Mode API memakai pagination terkontrol DataTable; angka total dan halaman berasal dari `PaginatedResult`.
- Baris API tidak difilter, diurutkan, atau di-slice lagi secara lokal. Search memakai debounce 250 ms, dibatasi 100 karakter, dan mengembalikan halaman ke 1; perubahan sort/ukuran halaman juga kembali ke halaman 1.
- API UI hanya mengaktifkan sorting yang didukung oleh backend: nama, jumlah tryout, dan skor. Kolom lain tidak ditawarkan sebagai sorting API.
- Filter status dan jenjang disembunyikan pada API mode dengan keterangan bahwa kontrak backend belum mendukungnya. Mock mode mempertahankan kedua filter.
- Create/edit/delete dinonaktifkan dalam API mode karena CRUD berada di luar lingkup Day 7; ekspor juga dinonaktifkan agar tidak menyajikan satu halaman sebagai ekspor seluruh dataset.
- Loading, error/retry, empty, search, dan pagination ditangani. DataTable menerima prop `serverPagination` opsional; pemanggil lain tetap memakai perilaku lokal/terkontrol sebelumnya. Navigasi nomor halaman dibatasi agar metadata total besar tidak membuat array tombol tak terbatas.

**Evidence: TEST VERIFIED** — tests UI server pagination memastikan semua baris halaman server ditampilkan sesuai urutannya, metadata total/rentang benar, dan mock tetap melakukan pagination lokal. Component/DataTable tests menguji mode loading mock/API, filter yang disembunyikan, loading, error, empty result, serta bounded page controls.

## 7. Mock compatibility

Repository mock, konfigurasi default, domain lain, dan CRUD mock tidak diubah. Ketika repository tidak menyediakan `getPage()`, Student List tetap memakai `getAllStudents()` dan DataTable local mode. DataTable server mode hanya aktif saat repository yang dipilih benar-benar menyediakan pagination contract.

**Evidence: TEST VERIFIED** untuk perilaku lokal DataTable dan tampilan loading mock. **RUNTIME VERIFIED: NOT CLAIMED** — aplikasi/backend tidak dijalankan untuk integrasi API.

## 8. Tests dan validation

- `npm test -- --reporter=dot`: **11 test files, 105 tests passed**.
- `npm run lint`: lulus.
- `npx tsc --noEmit`: lulus.
- `npm run build`: lulus; 21 route prerendered.
- `git diff --check`: mendeteksi trailing whitespace baseline di `web/docs/project_context.md:204` (`Tanggal`), bukan ditambahkan oleh Day 7. Pemeriksaan whitespace pada source Day 7 lulus.
- Vitest menampilkan peringatan konfigurasi Vite `configLoader: 'native'` yang sudah ada; test tetap lulus.

## 9. Security dan RBAC

Adapter tetap memerlukan role `admin` sebelum request. Source backend melindungi endpoint melalui authentication middleware dan role middleware Admin; authorization tetap ditentukan backend, bukan asumsi client. Tidak ada token/credential yang dimasukkan ke source atau laporan. Tidak ada request ke backend live.

## 10. Limitations, runtime assumptions, dan risks

- **P0:** Tidak ada temuan.
- **P1:** Tidak ada temuan.
- **P2:** Contract dan source terverifikasi, tetapi runtime terhadap backend/database belum dijalankan. Nilai status lain selain `active`/`inactive` atau bentuk DTO berbeda akan menghasilkan error eksplisit; validasi staging tetap diperlukan sebelum mengaktifkan domain.
- **P3:** Filter status/jenjang serta CRUD dan ekspor tidak tersedia pada API mode; fitur ini dipertahankan pada mock mode. Field `phone`, `grade`, `nickname`, dan pemisahan target jurusan/PTN belum tersedia dari list endpoint.
- `getAll()` yang dipertahankan dan konsumen dashboard lain belum dimigrasikan ke DTO/pagination Student Day 7. Jangan aktifkan domain Student secara global sebelum konsumen tersebut ditinjau.
- API mode hanya digunakan bila konfigurasi domain Student diaktifkan kemudian. Day 7 tidak mengubah aktivasi maupun memverifikasi konfigurasi runtime lokal.

## 11. Rekomendasi Day 8

Gunakan backend staging dengan sesi Admin untuk memverifikasi response JSON aktual dan pagination end-to-end. Setelah itu, tentukan kontrak backend untuk filter status/jenjang serta review seluruh pemakai `getAll()` sebelum aktivasi domain Student. Jangan mengaktifkan API domain atau memulai pekerjaan Day 8 tanpa instruksi terpisah.

## 12. Status

**Day 7: COMPLETE** — source contract, DTO, repository pagination, migrasi Student List, mock compatibility, tests, validation, dan laporan selesai. Runtime backend tetap belum diverifikasi.
