# Kontrak API: tryout dengan timer per subtes (fix18)

Aturan: tryout punya beberapa **subtes**. Tiap subtes punya waktu sendiri. **Total waktu hanya keterangan** di awal
(jumlah durasi semua subtes). Tryout yang tidak punya subtes tetap memakai satu timer total (cara lama).
Timer dijalankan di aplikasi (HP). Server tidak mematikan timer, tetapi mencatat jawaban saat dikirim.

## Untuk Alfikri (mobile, role student)

### GET /api/tryouts/:id  (detail sebelum mulai)
```json
{ "id": 1, "title": "Tryout UTBK Mini", "timer_mode": "per_subtest", "total_duration_minutes": 25,
  "question_count": 8,
  "subtests": [
    { "id": 10, "name": "Penalaran Umum", "duration_minutes": 10, "sort_order": 1, "question_count": 4 },
    { "id": 11, "name": "Matematika", "duration_minutes": 15, "sort_order": 2, "question_count": 4 } ] }
```
- `timer_mode`: `per_subtest` (pakai timer tiap subtes) atau `total` (tanpa subtes; pakai `duration_minutes` tryout).
- Layar awal menampilkan `total_duration_minutes` sebagai keterangan, lalu daftar subtes + durasinya.

### GET /api/tryouts/:id/questions?subtest_id=10
- Dengan `subtest_id`: hanya soal subtes itu (tanpa kunci jawaban). Tanpa parameter: semua soal, tiap soal punya `subtest_id`.
- Urutan: subtes (sort_order), lalu nomor soal. Soal pilihan ganda punya `option_a..e`, isian singkat punya `question_type: "short_answer"`.

### Alur yang disarankan di aplikasi
1. Buka detail tryout, tampilkan keterangan total waktu dan daftar subtes.
2. (Pengawasan) `POST /api/proctor/sessions` seperti biasa.
3. Untuk tiap subtes berurutan: ambil soal subtes itu, jalankan timer `duration_minutes` subtes itu. Waktu habis atau tombol "Selesai subtes" -> kunci subtes dan lanjut ke subtes berikutnya (tidak bisa kembali).
4. Setelah subtes terakhir: kirim **semua jawaban sekaligus** dengan `POST /api/tryouts/:id/submit` (bentuk body tidak berubah). Soal yang tidak sempat dijawab cukup tidak dikirim.
5. `POST /api/proctor/sessions/:id/finish`.

### Hasil: GET /api/tryouts/attempts/:attemptId dan balasan submit
Ada tambahan:
```json
"subtests": [ { "subtest_id": 10, "name": "Penalaran Umum", "duration_minutes": 10,
                "total_questions": 4, "correct_count": 3, "score": 75 } ],
"review": [ { "question_id": 1, "subtest_id": 10, ... } ]
```
`subtests` kosong bila tryout tanpa subtes.

## Untuk Ryan (web, role admin)

| Aksi | Endpoint |
|---|---|
| Buat/ubah/hapus subtes | `POST/PUT/DELETE /api/admin/tryouts/:id/subtests[/:subtestId]` (body: `name`, `duration_minutes`, `sort_order`) |
| Daftar subtes | `GET /api/admin/tryouts/:id/subtests` -> tiap subtes punya `attached_questions` (sudah dimasukkan) dan `published_questions` (sudah terbit) |
| **Susun soal ke subtes** | `PUT /api/admin/tryouts/:id/subtests/:subtestId/questions` body `{ "question_ids": [12, 15, 9] }` |
| Soal sebuah subtes | `GET /api/admin/questions?subtest_id=10` |
| Terbitkan tryout | `PATCH /api/admin/tryouts/:id/status` body `{ "status": "published" }` |

- Susun soal: urutan di array = nomor soal 1, 2, 3 dalam subtes. Soal yang tadinya di subtes itu tapi tidak ada di array **kembali ke bank soal**. Soal yang sedang dipakai tryout lain ditolak (409). Array kosong = kosongkan subtes.
- Soal tetap harus berstatus `published` supaya terlihat siswa (ubah lewat `PATCH /api/admin/questions/:id/status`).
- **Terbitkan ditolak (409)** dengan pesan yang bisa ditampilkan apa adanya, bila: tryout belum punya soal terbit; subtes tanpa durasi; subtes tanpa soal terbit; atau ada soal terbit yang belum masuk subtes.
- Field `duration_minutes` pada tryout hanya keterangan; siswa melihat jumlah durasi subtes.
- Membuat soal langsung ke subtes juga bisa: `POST /api/admin/questions` dengan `tryout_id` dan `subtest_id` (subtes harus milik tryout itu).
