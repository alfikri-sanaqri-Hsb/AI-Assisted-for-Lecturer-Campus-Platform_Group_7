# Catatan singkat untuk tim (fix15)

Rincian lengkap URL, method, dan posisi field: `KONTRAK_API_SOAL.md`.

## Ryan (web)
- **Form Buat/Ubah Soal** (admin dan mentor, satu form): Subtes, Tingkat, Soal ke- (kosong = otomatis), Pertanyaan, Gambar (opsional, upload dulu lalu simpan URL),
  Jenis jawaban (Pilihan ganda / Isian singkat). Pilihan ganda: kolom A-D (+E), **pilihan kunci jawaban wajib**. Isian singkat: daftar jawaban benar (boleh lebih dari satu). Pembahasan opsional.
- Tombol berbeda per peran: mentor `[Simpan Draft]` `[Ajukan ke Admin]` (+ `[Terbitkan]` bila `canDirectPublish`); admin `[Simpan Draft]` `[Simpan & Terbitkan]`.
- Mentor memakai `/api/panel/mentor/questions`, admin memakai `/api/admin/questions` (jangan tertukar; role salah → 403).
- Soal ditolak: tampilkan `rejection_reason` ke mentor. Mentor hanya bisa mengubah soal berstatus draft/rejected.
- Antrean Peninjauan admin: `GET /api/admin/questions?status=review`.
- Impor dari link/file TIDAK dibuat (keputusan tim).

## Alfikri (mobile)
- Soal punya `image_url` (tampilkan gambar) dan `question_type`. `short_answer` = kotak teks, kirim `answer_text`.
- Pilihan E mungkin ada (`option_e`).
- Halaman hasil tryout: gunakan `answer_text` dan `correct_answers` untuk soal isian singkat.
