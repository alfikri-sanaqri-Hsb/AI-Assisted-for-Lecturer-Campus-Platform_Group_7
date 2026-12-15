# Alur Sistem: Web Admin → Backend → Mobile

Dokumen ini menjelaskan bagaimana semua bagian tersambung, dari admin membuat konten di web sampai siswa melihatnya di HP.

---

## 1. Gambaran besar

Hanya ada **satu backend** (`backend-ai`) dan **satu database** untuk satu lingkungan. Web dan mobile tidak saling terhubung langsung. Keduanya hanya bicara ke backend.

```
 ┌──────────────┐        ┌──────────────────────┐        ┌──────────────┐
 │  Web admin   │  HTTP  │   backend-ai (1x)    │  HTTP  │ Mobile (HP)  │
 │  (Ryan)      │ ─────► │   Express + JWT      │ ◄───── │ (Alfikri)    │
 │  Next.js     │        │                      │        │ Flutter      │
 └──────────────┘        │  ┌────────────────┐  │        └──────────────┘
                         │  │ MySQL (1x)     │  │
                         │  │ sahabat_alfary │  │
                         │  └────────────────┘  │
                         └──────────────────────┘
```

Aturan utamanya:

1. **Database adalah satu-satunya sumber kebenaran.** Konten yang dibuat admin langsung tersimpan di tabel, lalu mobile membacanya dari sana.
2. **Web dan mobile tidak perlu sinkron.** Tidak ada file yang dikirim-kirim. Begitu admin menyimpan dan menerbitkan, data langsung tersedia untuk siswa.
3. **Aturan tampil dijaga backend.** Siswa hanya melihat konten `published`. Draft dan soal yang belum terbit tidak pernah dikirim ke mobile.

---

## 2. Istilah yang perlu dipahami

| Istilah | Arti |
|---|---|
| Backend | Program Express (`backend-ai`) yang menerima request dan membaca/menulis database |
| Database | MySQL tempat semua data disimpan (materi, soal, tryout, nilai, akun) |
| Endpoint | Alamat API, misalnya `GET /api/materials` |
| JWT / token | Tanda login. Didapat dari `POST /api/auth/login`, dikirim di header `Authorization: Bearer <token>` |
| Role | Peran akun: `admin`, `mentor`, atau `student`. Menentukan endpoint mana yang boleh diakses |
| Status konten | `draft` → `pending_review` → `approved` → `published`. Siswa hanya melihat `published` |
| Base URL | Alamat dasar backend, misalnya `https://...railway.app/api` atau `http://localhost:5000/api` |

---

## 3. Alur lengkap, dari web sampai mobile

Contoh: admin membuat tryout UTBK, lalu siswa mengerjakannya di HP.

### Langkah A: Admin login di web
1. Admin membuka web, mengisi email dan password.
2. Web memanggil `POST /api/auth/login`.
3. Backend mengecek password (bcrypt) dan role.
4. Backend mengirim `token` dan `role: "admin"`.
5. Web menyimpan token (di memori atau `sessionStorage`) dan mengarahkan ke halaman admin.

### Langkah B: Admin membuat konten
1. Admin membuat soal: `POST /api/admin/questions` dengan `tryout_id` dan `subtest_id`. Status awal `draft`.
2. Admin menerbitkan soal: `PATCH /api/admin/questions/:id/status` ke `published`.
3. Admin menyusun soal ke subtes: `PUT /api/admin/tryouts/:id/subtests/:subtestId/questions`.
4. Admin menerbitkan tryout: `PATCH /api/admin/tryouts/:id/status` dengan `published`.
5. Backend menolak terbit (409) jika ada subtes tanpa durasi, subtes kosong, atau soal terbit yang belum masuk subtes. Pesannya ditampilkan apa adanya di web.

Setelah langkah ini, data sudah ada di tabel `tryouts`, `tryout_subtests`, dan `questions`.

### Langkah C: Siswa login di mobile
1. Siswa membuka aplikasi, mengisi email dan password.
2. Mobile memanggil `POST /api/auth/login` ke base URL yang diatur di aplikasi.
3. Backend mengirim `token` dan `role: "student"`.
4. Mobile menyimpan token dan membuka halaman utama.

### Langkah D: Mobile menampilkan konten
Setiap layar di mobile memanggil endpoint siswa:

| Layar mobile | Endpoint | Yang dikirim backend |
|---|---|---|
| Daftar materi | `GET /api/materials?subject=...` | Materi `published` saja |
| Daftar tryout | `GET /api/tryouts` | Tryout `is_published = 1` |
| Detail tryout | `GET /api/tryouts/:id` | Subtes, durasi tiap subtes, total keterangan |
| Soal tryout | `GET /api/tryouts/:id/questions?subtest_id=...` | Soal `published`, **tanpa kunci** |
| Latihan soal | `GET /api/practice/questions?subject=...&limit=10` | Soal bank (`tryout_id` NULL), **tanpa kunci** |
| Video | `GET /api/videos?subject=...` | Video `is_published = 1` |
| Flashcard | `GET /api/flashcards?subject=...` | Flashcard `is_published = 1` |

Setiap request menyertakan `Authorization: Bearer <token>`. Tanpa token atau dengan role salah, backend menjawab 401 atau 403.

### Langkah E: Siswa mengerjakan tryout
1. Mobile menampilkan keterangan total waktu dari `total_duration_minutes` dan daftar subtes.
2. Untuk tiap subtes, mobile mengambil soalnya dan menjalankan timer **di HP** sesuai `duration_minutes` subtes.
3. Setelah subtes terakhir, mobile mengirim semua jawaban sekaligus: `POST /api/tryouts/:id/submit`.
4. Backend menilai di server (kunci tidak pernah dikirim ke mobile), menyimpan `tryout_attempts` dan `attempt_answers`, lalu membalas hasilnya.
5. Mobile menampilkan hasil dengan `GET /api/tryouts/attempts/:attemptId`.

### Langkah F: Siswa berlatih (tanpa waktu)
1. Mobile mengambil soal latihan: `GET /api/practice/questions`.
2. Siswa menjawab. Mobile mengirim: `POST /api/practice/submit`.
3. Backend menilai, menyimpan jawaban, dan mencatat aktivitas harian (untuk streak).
4. Latihan **tidak punya timer**, baik di backend maupun di mobile.

### Langkah G: Admin melihat hasil
Admin melihat dashboard dan data siswa lewat `GET /api/admin/dashboard` dan `GET /api/admin/students`.

---

## 4. Di mana backend dijalankan: pilihan

Ini keputusan terpenting. Ada tiga opsi.

### Opsi 1: Railway (satu URL untuk semua) — **direkomendasikan untuk demo**

- Backend dan database di Railway. Semua orang memakai URL yang sama.
- Web: `NEXT_PUBLIC_API_URL=https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api`
- Mobile: base URL diarahkan ke URL yang sama.
- Konten yang diisi sekali di database Railway langsung muncul di web dan mobile.

**Kelebihan:** tidak tergantung laptop; semua tim melihat data yang sama; cocok untuk presentasi.
**Kekurangan:** kredit Railway terbatas (perkiraan habis sekitar 23 Des); perlu backup database sebelum demo.

### Opsi 2: Backend di laptop + database lokal (XAMPP) — **hanya untuk pengembangan**

- Tiap orang punya backend dan database sendiri di laptopnya.
- Web: `NEXT_PUBLIC_API_URL=http://localhost:5000/api`
- Mobile di emulator: `http://10.0.2.2:5000/api`. Mobile di HP fisik: `http://<IP-laptop>:5000/api` (satu WiFi).

**Kelebihan:** gratis, bisa diubah bebas.
**Kekurangan (penting):** database lokal **tidak sama** dengan Railway. Konten yang diisi di laptop tidak muncul di HP yang memakai Railway, dan sebaliknya. Ini penyebab paling umum "datanya kok tidak muncul".

### Opsi 3: Hybrid

- Backend dan database tetap di Railway.
- Web dijalankan lokal (`localhost:3000`) untuk pengembangan, tetap memakai URL Railway.
- Mobile memakai URL Railway.

**Kelebihan:** data selalu satu; web bisa dikembangkan tanpa menunggu deploy.
**Kekurangan:** butuh `FRONTEND_URL` di Railway memuat `http://localhost:3000` (sudah disiapkan lewat fix19, dipisah koma).

> **Aturan emas:** hanya ada **satu database** yang dipakai untuk demo. Pilih Opsi 1 atau 3 untuk demo. Opsi 2 hanya untuk eksperimen.

---

## 5. Konfigurasi per bagian

### Backend (`backend-ai`)

Variabel di Railway (tab Variables) atau `.env` lokal:

| Variabel | Nilai untuk Opsi 1/3 | Keterangan |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | dari Railway | jangan di-commit |
| `JWT_SECRET` | teks acak panjang | jangan di-commit |
| `FRONTEND_URL` | `http://localhost:3000,<alamat web>` | daftar origin web, dipisah koma |
| `NODE_ENV` | `production` (Railway) | |
| `TRUST_PROXY` | `1` (Railway) | agar IP asli terbaca |

Setelah mengubah variabel, Railway melakukan restart otomatis.

### Web (`web/` folder, Ryan)

File `.env.local` (jangan di-commit):
```
NEXT_PUBLIC_API_URL=<base URL sesuai opsi>
```
Semua panggilan memakai variabel ini. Alamat tidak boleh ditulis langsung di kode.

### Mobile (`mobile/` (cek nama folder di branch `feature/mobile`), Alfikri)

- Base URL disimpan di satu tempat (file konfigurasi atau konstanta). Cek dengan Alfikri di mana tempatnya.
- Di emulator Android, `localhost` berarti emulator itu sendiri. Gunakan `10.0.2.2`.
- Izin cleartext HTTP hanya diperlukan untuk `http://` (lokal). URL Railway memakai `https://`.

---

## 6. Langkah demi langkah: menyambungkan semua bagian (Opsi 1, disarankan)

### Tahap 1: Siapkan satu database
1. Di HeidiSQL, pastikan koneksi ke database **Railway** (host `shortline.proxy.rlwy.net`, database `railway`).
2. Jalankan migrasi berurutan yang belum dijalankan: `010`, lalu `011_durasi_desimal_flashcard.sql`. Cek dengan `CEK_MIGRASI.sql`.
3. Cek tabel `flashcards`: `DESCRIBE flashcards;` (lihat panduan sebelumnya).
4. Pastikan ada akun admin di Railway.

### Tahap 2: Deploy backend ke Railway
1. Commit dan push `feature/backend-ai`.
2. Dari folder `backend-ai`: `railway up`.
3. Cek `GET <base URL>/health` → `Server running`.
4. Cek log di Railway: tidak ada error koneksi database.

### Tahap 3: Isi konten ke database Railway
1. Dari `backend-ai`: `node scripts\seed-konten-utbk.js --ya` (dengan `.env` mengarah ke Railway).
2. Verifikasi dengan SQL di panduan backend.

### Tahap 4: Sambungkan web
1. `web/.env.local` → `NEXT_PUBLIC_API_URL` ke base URL Railway.
2. Login admin di web. Cek dashboard tampil angka.
3. Di Railway Variables, `FRONTEND_URL` harus memuat alamat web (misalnya `http://localhost:3000`).

### Tahap 5: Sambungkan mobile
1. Base URL di mobile → URL Railway.
2. Login siswa. Cek layar Materi, Tryout, Latihan, Video, Flashcard menampilkan data.
3. Kerjakan satu tryout sampai selesai. Cek hasil muncul.

### Tahap 6: Tes end-to-end (wajib sebelum demo)
Jalankan skenario ini dari awal sampai akhir:

1. Admin buat soal baru di web → terbitkan.
2. Admin masukkan soal ke subtes → terbitkan tryout.
3. Siswa di HP refresh → tryout baru muncul.
4. Siswa kerjakan tryout → submit → hasil muncul.
5. Admin buka dashboard → angka berubah.

Kalau satu langkah gagal, periksa di urutan ini: token → base URL → role → status `published`.

### Tahap 7: Cadangan
Sebelum demo: backup database (HeidiSQL → Export), dan siapkan Opsi 2 sebagai cadangan.

---

## 7. Hal yang masih perlu diputuskan

### 7.1 Timer "27 menit"
Angka 27 tidak ditemukan di kode backend. Kemungkinan berasal dari data yang diisi admin lewat web atau dari data demo. Cek di database:
```sql
SELECT t.title, s.name, s.duration_minutes
FROM tryout_subtests s JOIN tryouts t ON t.id = s.tryout_id
WHERE s.duration_minutes = 27;

SELECT id, title, duration_minutes FROM tryouts WHERE duration_minutes = 27;
```
- `tryout_subtests.duration_minutes` adalah timer per subtes yang sebenarnya dipakai.
- `tryouts.duration_minutes` hanya keterangan total.

Kalau baris muncul, berarti admin mengisi durasi itu. Perbaiki di web atau lewat SQL.

### 7.2 Skor UTBK (target 1000)

Ada tiga opsi. Yang sekarang berjalan adalah skor persentase (benar ÷ total × 100), belum sesuai target.

| Opsi | Cara hitung | Kelebihan | Kekurangan |
|---|---|---|---|
| **A. Dibagi rata (disarankan untuk demo)** | Skor subtes = (benar ÷ jumlah soal) × 1000. Skor total = rata-rata 7 subtes | Sederhana, bisa dijelaskan, cepat dibuat | Tidak memperhitungkan tingkat kesulitan soal |
| B. Bobot per jumlah soal | Skor total = (total benar ÷ 160) × 1000 | Sederhana | Subtes dengan soal banyak mendominasi |
| C. IRT (Item Response Theory) | Estimasi kemampuan (θ) dari pola benar-salah, lalu diubah ke skala 0–1000 | Paling mendekati UTBK asli | Butuh parameter soal (kesulitan, daya beda). Perlu lebih banyak waktu. Belum ada data kalibrasi |

Hal yang perlu diperhatikan jika memilih apa pun:
- Kolom `tryout_attempts.score` bertipe `DECIMAL(5,2)`, maksimal 999,99. Skor 1000 **tidak muat**. Perlu diubah ke `DECIMAL(6,2)`. Ini perubahan skema, perlu persetujuan.
- Untuk menyimpan skor per subtes, perlu tabel baru (misalnya `tryout_attempt_subtests`). Ini juga perubahan skema.
- Untuk IRT, field `difficulty` sudah ada di tabel `questions` (`mudah`/`sedang`/`sulit`). Sekarang semua soal berisi `sedang`, jadi hasilnya sama dengan opsi A sampai tingkat kesulitan diisi.

**Keputusan yang diminta:** pilih A, B, atau C. Kalau memilih A, perlu ditentukan apakah 1000 berlaku per subtes atau untuk total.

### 7.3 Latihan tanpa waktu
Sudah sesuai: backend latihan tidak punya timer. Perbaikan yang sudah dibuat: latihan sekarang hanya mengambil bank soal (`tryout_id` NULL). Sebelumnya soal tryout bisa ikut muncul di latihan. Pastikan mobile juga tidak menampilkan timer di layar latihan.

---

## 8. Ringkasan endpoint per peran

**Publik (tanpa login):** `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`

**Siswa (`student`):** `/api/users/*`, `/api/materials*`, `/api/tryouts*`, `/api/practice*`, `/api/videos*`, `/api/flashcards*`, `/api/progress*`, `/api/home`, `/api/ranking`, `/api/settings*`, `/api/subscriptions*`, `/api/payments*`, `/api/uploads*`, `/api/proctor*`, `/api/notifications*`, `/api/feedback`, `/api/mentors*`, `/api/ai*`, `/api/ptn*`

**Admin (`admin`):** `/api/admin/*`

**Mentor (`mentor`):** `/api/panel/mentor/*`

Token siswa ke endpoint admin = 403. Token admin ke endpoint siswa = 403.

---

## 9. Checklist sebelum demo

- [ ] Satu database Railway dipakai web dan mobile
- [ ] `FRONTEND_URL` berisi alamat web
- [ ] Web dan mobile memakai base URL yang sama
- [ ] Migrasi 010 dan 011 sudah dijalankan di Railway
- [ ] Seed konten sudah dijalankan sekali
- [ ] Keputusan skor (7.2) dan timer 27 menit (7.1) sudah diputuskan
- [ ] Tes end-to-end (tahap 6) lolos
- [ ] Backup database sudah dibuat
- [ ] Opsi cadangan sudah disiapkan

---

## Catatan verifikasi
- Nama endpoint admin (mis. `PATCH .../status`, `GET /api/admin/students`) disusun dari kontrak dan panduan yang ada. Sebelum dikirim ke tim web, cocokkan dengan `docs/PANDUAN_FE_WEB.md` dan `src/routes/admin*.js`.
- Dokumen ini hanya menjelaskan alur. Belum ada tes nyata ke Railway.
