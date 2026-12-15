# Panduan Backend: Konten UTBK + Flashcard

Dokumen ini untuk tim backend (Fauzan). Ikuti urutannya dari atas ke bawah.

Semua perintah dijalankan di PowerShell, **dari folder `backend-ai`** (bukan folder root repo):

```powershell
cd "D:\Project Kuliah\ProjectTI_SEM3\AI-Assisted-for-Lecturer-Campus-Platform_Group_7\backend-ai"
```

Penyebab error `Cannot find module ... \scripts\seed-konten-utbk.js`: perintah dijalankan dari folder root, padahal file ada di `backend-ai\scripts\`. Jadi selalu `cd backend-ai` dulu.

---

## 0. Isi paket ini

| File | Fungsi |
|---|---|
| `database/migrations/011_durasi_desimal_flashcard.sql` | Durasi subtes jadi desimal (42.5), dan tabel `flashcards` |
| `scripts/seed-konten-utbk.js` | Mengisi materi, video, flashcard, tryout 160 soal, dan bank soal |
| `scripts/data/*.js` | Isi konten (tryout, bank, materi, video, flashcard) |
| `src/models/flashcard.model.js` | Query flashcard (baru) |
| `src/controllers/flashcard.controller.js` | Handler `GET /api/flashcards` (baru) |
| `src/routes/flashcard.routes.js` | Route flashcard, khusus siswa (baru) |
| `panduan/PANDUAN_KONTEN_UTBK_BACKEND.md` | Dokumen ini |

---

## 1. Cek tabel `flashcards` dulu (PENTING)

Saat migrasi 011 dijalankan di HeidiSQL, muncul peringatan:

> `Note: Table 'flashcards' already exists`

Artinya tabel `flashcards` **sudah ada** di database Railway sebelum migrasi (dibuat orang lain atau sebelumnya). Migrasi memakai `CREATE TABLE IF NOT EXISTS`, jadi tabel lama tidak diubah.

Langkah:

1. Di HeidiSQL, jalankan:
   ```sql
   DESCRIBE flashcards;
   ```
2. Pastikan ada kolom ini (nama dan tipenya boleh sedikit beda, yang penting nama kolomnya sama):
   `id`, `subject`, `front`, `back`, `sort_order`, `is_published`, `status`, `author_id`.
3. **Jika kolom lengkap:** lanjut ke langkah 2.
4. **Jika kolom berbeda:** jangan lanjut dulu. Kirim hasil `DESCRIBE flashcards;` ke asisten, lalu kami sesuaikan skrip dan endpoint-nya. Jangan menghapus tabel lama tanpa konfirmasi, karena bisa ada data di dalamnya.

Cek juga apakah tabel lama sudah berisi data:
```sql
SELECT COUNT(*) FROM flashcards;
```

---

## 2. Pastikan migrasi 011 sudah jalan

Cek durasi subtes sudah desimal:
```sql
SHOW COLUMNS FROM tryout_subtests LIKE 'duration_minutes';
```
Hasil yang benar: tipe `decimal(6,1)`.

Peringatan `Integer display width is deprecated` itu tidak berbahaya, abaikan saja.

Jika kolom masih `int`, jalankan ulang isi `011_durasi_desimal_flashcard.sql` di HeidiSQL (bagian `ALTER TABLE` saja).

---

## 3. Salin file ke repo

1. Ekstrak `konten-utbk.zip`.
2. Salin isi folder `backend-ai` dari zip ke `D:\...\Group_7\backend-ai\`. Timpa jika diminta, dan **jangan** menimpa `server.js` (lihat langkah 5).
3. Pastikan struktur ini ada:
   ```
   backend-ai\scripts\seed-konten-utbk.js
   backend-ai\scripts\data\tryout-utbk-part1.js
   backend-ai\scripts\data\tryout-utbk-part2.js
   backend-ai\scripts\data\tryout-utbk-part3.js
   backend-ai\scripts\data\bank-soal-part1.js
   backend-ai\scripts\data\bank-soal-part2.js
   backend-ai\scripts\data\bank-soal-part3.js
   backend-ai\scripts\data\materi-dan-video.js
   backend-ai\scripts\data\flashcard.js
   backend-ai\src\models\flashcard.model.js
   backend-ai\src\controllers\flashcard.controller.js
   backend-ai\src\routes\flashcard.routes.js
   ```

---

## 4. Jalankan seed konten

Pastikan `.env` di `backend-ai` menunjuk ke database yang benar (Railway atau lokal). Lalu:

```powershell
# Cek dulu, tidak menulis apa pun
node scripts\seed-konten-utbk.js

# Jalankan beneran (aman diulang, yang sudah ada dilewati)
node scripts\seed-konten-utbk.js --ya
```

Yang harus muncul di akhir: `Selesai. Materi, video, tryout, dan 16 bank soal baru ditambahkan.` dan semua baris `dibuat:` atau `lewati:`.

Jika error `Belum ada akun admin`: buat akun admin dulu (lihat bagian akhir `database.sql`, `UPDATE users SET role='admin' WHERE email='...'`).

Jika error di tabel `flashcards`: kembali ke langkah 1.

### Verifikasi di HeidiSQL

```sql
-- Tryout: harus ada 1 baris dengan 160 soal dan 195 menit
SELECT t.id, t.title, t.duration_minutes,
       (SELECT COUNT(*) FROM questions q WHERE q.tryout_id = t.id) AS jumlah_soal
FROM tryouts t WHERE t.title LIKE 'Tryout UTBK Simulasi #01%';

-- Subtes: 7 baris, durasi desimal (42.5 untuk LBI dan PM)
SELECT name, question_count, duration_minutes FROM tryout_subtests
WHERE tryout_id = (SELECT id FROM tryouts WHERE title LIKE 'Tryout UTBK Simulasi #01%')
ORDER BY sort_order;

-- Bank soal: 16 judul, masing-masing 10 soal (total 160)
SELECT subject AS judul_bank, COUNT(*) AS jumlah FROM questions
WHERE tryout_id IS NULL GROUP BY subject ORDER BY subject;

-- Materi: 16 baris
SELECT subject, title FROM materials ORDER BY subject, sort_order;

-- Flashcard
SELECT subject, COUNT(*) FROM flashcards GROUP BY subject;
```

---

## 5. Daftarkan route flashcard di `server.js`

Buka `backend-ai\server.js`, lalu tambahkan **dua baris** di tempat yang sesuai:

Di bagian `require` (sekitar baris 25–30, di bawah `notificationRoutes`):
```js
const flashcardRoutes = require('./src/routes/flashcard.routes');
```

Di bagian `Routes` (di bawah `app.use('/api/notifications', notificationRoutes);`):
```js
app.use('/api/flashcards', flashcardRoutes);
```

Tes lokal sebelum deploy:
```powershell
npm start
```
Pastikan server berjalan dan muncul `Server running`.

---

## 6. Ubah durasi desimal di kode backend (PENTING)

`mysql2` mengembalikan kolom `DECIMAL` sebagai **string**. Jadi `42.5` dikirim sebagai `"42.5"` ke mobile. Ini harus diubah jadi angka.

Cari di kode backend:
```powershell
Select-String -Path src\**\*.js -Pattern "duration_minutes" -SimpleMatch
```

Di file yang mengembalikan data subtes (biasanya `tryout.model.js` atau `tryout.controller.js`), ubah bagian yang membentuk `duration_minutes` menjadi:
```js
duration_minutes: Number(row.duration_minutes),
```

Contoh:
```js
// sebelum
subtests: rows.map((s) => ({ name: s.name, duration_minutes: s.duration_minutes }))
// sesudah
subtests: rows.map((s) => ({ name: s.name, duration_minutes: Number(s.duration_minutes) }))
```

Cek dengan Postman (langkah 8): hasilnya harus `42.5`, bukan `"42.5"`.

---

## 7. Ganti link video dengan video milik tim

Video sekarang masih placeholder. Ganti di HeidiSQL:

```sql
-- Lihat dulu id-nya
SELECT id, subject, title, url FROM videos ORDER BY id;

-- Ganti satu per satu (isi sesuai video kamu)
UPDATE videos
SET title = 'Judul video kamu', url = 'https://youtu.be/LINK_KAMU', duration_minutes = 12
WHERE id = 1;
```

Link video yang sekarang dipakai sebagai contoh adalah `https://youtu.be/q80WfmtMXlQ` dan `https://youtu.be/gybh-JAWLLM`. Ganti dengan video sendiri sebelum rilis APK.

---

## 8. Tes dengan Postman

Login dulu sebagai siswa, lalu pakai token di header `Authorization: Bearer <token>`.

| Request | Yang harus terlihat |
|---|---|
| `GET /api/tryouts` | Ada "Tryout UTBK Simulasi #01 (160 Soal, 7 Subtes)" |
| `GET /api/tryouts/:id/questions` | 160 soal. Pilihan A–E terisi. Isian singkat tanpa opsi. Tidak ada kunci jawaban |
| `GET /api/materials` | 16 materi |
| `GET /api/materials?subject=Penalaran Umum` | Materi PU saja |
| `GET /api/practice/questions` | Bank soal latihan. Pastikan hanya soal dengan `tryout_id` kosong yang muncul, dan bisa difilter `subject` |
| `GET /api/videos` | 2 video |
| `GET /api/flashcards` | Semua flashcard yang terbit |
| `GET /api/flashcards?subject=Penalaran Umum` | Flashcard PU saja |

Pastikan juga akun **admin** mendapat 403 di endpoint siswa (sudah diuji sebelumnya).

Jika `GET /api/practice/questions` ternyata mengambil soal tryout juga, perbaiki query di `practice.model.js` agar memakai `WHERE tryout_id IS NULL`.

---

## 9. Commit dan deploy

Commit sering: satu commit per langkah.

```powershell
git add backend-ai\scripts backend-ai\database\migrations backend-ai\src backend-ai\server.js backend-ai\panduan
git commit -m "feat(konten): seed UTBK, flashcard API, durasi desimal"
git push origin feature/backend-ai
```

Setelah `git push`, **wajib** deploy ulang ke Railway. Railway tidak mengambil dari Git, melainkan folder kerja:

```powershell
cd backend-ai
railway up
```

Migrasi 011 dan seed **tidak** perlu dijalankan ulang di server. Cukup pastikan sudah jalan sekali di database Railway (langkah 2 dan 4).

---

## 10. Checklist akhir

- [ ] `DESCRIBE flashcards;` sudah dicek (langkah 1)
- [ ] `duration_minutes` subtes berupa `decimal(6,1)` (langkah 2)
- [ ] `node scripts\seed-konten-utbk.js --ya` sukses (langkah 4)
- [ ] Verifikasi SQL di langkah 4 sesuai (160 soal, 195 menit, 16 bank, 16 materi)
- [ ] Route flashcard terdaftar di `server.js` (langkah 5)
- [ ] `Number(...)` di durasi subtes (langkah 6)
- [ ] Link video diganti (langkah 7)
- [ ] Semua tes Postman hijau (langkah 8)
- [ ] `git push` lalu `railway up` (langkah 9)
- [ ] Kabari tim mobile: endpoint siap dan contoh request-nya

---

## 11. Yang perlu dicatat ke tim mobile (Alfikri)

- Materi: `GET /api/materials?subject=...`
- Tryout: `GET /api/tryouts`, `GET /api/tryouts/:id/questions`, dan durasi per subtes dari respons (bukan lagi data statis)
- Bank soal: `GET /api/practice/questions`
- Flashcard: `GET /api/flashcards?subject=...`
- Video: `GET /api/videos`

Mobile saat ini masih memakai data statis di `study_content_service.dart` dan `tryout_content_service.dart`. Layar-layar itu perlu disambungkan ke API ini.

---

## 12. Catatan jujur

- Kunci jawaban soal ditulis AI dan belum diverifikasi satu per satu. Cek bagian PK (Pengetahuan Kuantitatif) dan PM (Penalaran Matematika) sebelum demo.
- Soal ini adalah soal latihan dengan format UTBK, bukan soal resmi.
- Repo `web/` dan `mobile/` tidak disentuh oleh paket ini.
