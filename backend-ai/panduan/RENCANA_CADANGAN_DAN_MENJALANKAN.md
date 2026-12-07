# Rencana cadangan + cara menjalankan (backend-ai, web, mobile)

## 0. Pilih level sesuai keadaan

| Level | Keadaan | Backend | Database | Catatan |
|---|---|---|---|---|
| 0 | Normal | Railway | Railway | Yang dipakai sekarang |
| 1 | Backend Railway bermasalah | Laptopmu | Railway (lewat alamat publik) | Paling cepat (5 menit) |
| 2 | Kredit/trial Railway habis | Laptopmu | MySQL laptopmu (dari file backup) | Tidak butuh internet |
| 3 | Mau tetap online tanpa laptop | Render (gratis) | TiDB Cloud (gratis) | Perlu persiapan, lihat bagian 4 |

## 1. Persiapan SEKARANG (lakukan sebelum 10 Desember)

1. **Backup database**: HeidiSQL -> klik kanan database `railway` -> *Export database as SQL* -> pilih "Database(s) -> Create" dan Data. Simpan di 2 tempat (laptop + flashdisk/Drive). Ulangi H-1 demo.
2. **Salin `.env`** ke tempat aman di luar repo (jangan kirim ke chat atau GitHub).
3. Pasang di laptop: Node.js versi 20 atau lebih baru, MySQL (Laragon/XAMPP), Git, Flutter (untuk Alfikri).
4. Minta Alfikri menyiapkan **dua APK**: satu beralamat Railway (https), satu beralamat laptop. Lebih baik aplikasi punya pengaturan "alamat server" supaya tidak build ulang. Kalau tidak ada, siapkan APK dengan IP hotspot yang akan dipakai.
5. Latihan penuh sekali di tiap level yang mungkin dipakai (11 Des).

## 2. Menjalankan backend-ai dari nol

```
git clone <alamat repo>
cd AI-Assisted-for-Lecturer-Campus-Platform_Group_7
git checkout feature/backend-ai
cd backend-ai
npm install
copy .env.example .env      (lalu isi .env, lihat di bawah)
npm run dev
```
Cek di browser: `http://localhost:5000/api/health` harus `{"success":true,"message":"Server running"}`.
Tes otomatis (opsional): `node --test test/*.test.js`.

**Isi `.env` Level 1 (database tetap di Railway)** - samakan dengan variabel di Railway, tetapi:
- `DB_HOST` = host publik dari HeidiSQL (`shortline.proxy.rlwy.net`), `DB_PORT` = port proxy yang kamu pakai di HeidiSQL.
- `NODE_ENV=development`, `FRONTEND_URL=http://localhost:3000`.
- Kosongkan `REMINDER_JOB` kalau backend Railway masih menyala (hanya satu backend yang boleh menyalakannya).

**Level 2 (semua lokal):**
1. Nyalakan MySQL (Laragon/XAMPP). Di HeidiSQL buat database baru `sahabat_alfary` (utf8mb4).
2. Pilih database itu -> *File -> Run SQL file* -> pilih **file backup** dari langkah 1.1 -> F9. (Tanpa backup: jalankan `backend-ai/database.sql`, lalu `node scripts/import-ptn.js data/ptn_programs.csv` bila tabel `ptn_programs` kosong, lalu `node scripts/seed-demo.js --ya` untuk data contoh.)
3. `.env`: `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=` (sesuai MySQL-mu), `DB_NAME=sahabat_alfary`, `AI_PROVIDER=mock` bila internet tidak ada.
4. Jalankan `npm run dev`. Midtrans tidak bisa mengirim notifikasi ke laptop, jadi pakai `PAYMENT_MODE=simulation` di Level 2.
5. Windows Firewall: izinkan Node.js di jaringan Private (supaya HP bisa masuk), atau buka port 5000.

**Data demo:** `node scripts/seed-demo.js` hanya menampilkan database tujuan. Tambahkan `--ya` untuk mengisi. Aman diulang. Akun demo: `mentor.demo@sahabat.id`, `siswa.demo1@sahabat.id`, `siswa.demo2@sahabat.id`, password `Demo12345` (ganti/hapus setelah demo).

## 3. Menjalankan web (Ryan) dari nol

```
git checkout feature/frontend-web
cd web
npm install
copy .env.example .env.local      (isi mengikuti .env.example)
npm run dev
```
- `NEXT_PUBLIC_API_URL`: alamat backend (Railway atau `http://localhost:5000`). Pertahankan akhiran `/api` bila contoh di `.env.example` memakainya.
- `NEXT_PUBLIC_API_DOMAINS`: domain yang sudah memakai API sungguhan. Domain di luar daftar masih memakai data contoh.
- Buka `http://localhost:3000`. Backend hanya mengizinkan SATU alamat web (`FRONTEND_URL`), jadi pakai `localhost`, jangan campur dengan `127.0.0.1`.
- Ganti backend (Level 1 ke 3) = ubah `NEXT_PUBLIC_API_URL`, simpan, jalankan ulang `npm run dev`.

## 4. Menjalankan mobile (Alfikri) dari nol

```
git checkout feature/mobile
cd <folder aplikasi Flutter>
flutter pub get
flutter run                          (HP tersambung USB, USB debugging menyala)
flutter build apk --release          (hasil: build/app/outputs/flutter-apk/app-release.apk)
```
- Cari tempat alamat API didefinisikan (konstanta base URL) dan ganti sesuai level.
- Kirim `app-release.apk` ke HP (kabel/Drive), buka, izinkan "pasang dari sumber tidak dikenal".
- **Alamat lokal (`http://192.168...`)**: Android 9 ke atas memblokir `http` biasa. Pada `AndroidManifest.xml` perlu `android:usesCleartextTraffic="true"` di tag `<application>`. Alamat Railway (https) tidak perlu.
- Alamat IP laptop: PowerShell `ipconfig`, lihat IPv4 pada adapter Wi-Fi. Laptop dan HP harus di jaringan yang sama (hotspot salah satunya boleh). Alamatnya `http://<IP>:5000`.
- Izin kamera, notifikasi, dan sidik jari diminta saat pertama dipakai.

## 5. Level 3 (provider gratis lain) - kondisi yang kutemukan, belum diuji

- **Render (backend):** layanan web gratis **tertidur setelah 15 menit tanpa permintaan**, bangun lagi sekitar 1 menit, dan jatahnya 750 jam per bulan. Jadi buka `/api/health` beberapa menit sebelum demo. Sumber: [Render](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026). Render bisa menjalankan repo publik langsung dari URL GitHub.
- **Database gratis:** paket MySQL gratis Aiven **sudah dihentikan** ([Aiven](https://aiven.io/free-mysql-database-retired)), dan database gratis Render adalah PostgreSQL (bukan MySQL), jadi tidak cocok. Opsi yang kutemukan: **TiDB Cloud** (kompatibel MySQL; sebuah artikel PingCAP menyebut 25 GiB gratis tanpa kartu kredit, tapi tanggal artikelnya tidak jelas, cek ulang syaratnya: [artikel](https://www.pingcap.com/blog/beyond-planetscale-a-guide-to-choosing-your-next-free-dbaas/)).
- TiDB biasanya mewajibkan koneksi TLS. Backend sudah kusiapkan: isi `DB_SSL=true` di variabel.
- Pindah database = ekspor dari Railway lalu impor ke TiDB (beberapa sintaks bisa perlu penyesuaian, makanya ini hanya cadangan terakhir).
- Setiap pindah alamat backend: ubah `NEXT_PUBLIC_API_URL` (web), alamat API di mobile (APK ulang), dan Payment Notification URL di Midtrans.

## 6. Hari H

1. 15 menit sebelum: buka `/api/health` (membangunkan server), login admin lewat web/Postman, cek dashboard.
2. Kalau gagal lebih dari 2 menit: pindah ke Level 1, lalu Level 2. Putuskan cepat, jangan memperbaiki di depan penonton.
3. Bawa: laptop + charger, HP hotspot, kabel USB, APK di HP dan di Drive, file backup .sql, catatan akun demo.

## 7. Masalah umum

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| `ECONNREFUSED` / "Gagal terhubung ke database" | MySQL mati atau port salah | nyalakan MySQL; cek `DB_HOST/DB_PORT` |
| HP tidak bisa buka backend lokal | beda jaringan / firewall / http diblokir | satu jaringan, izinkan firewall, `usesCleartextTraffic` |
| Web: error CORS | `FRONTEND_URL` tidak sama dengan alamat web | samakan persis, restart backend |
| 401 setelah ganti backend | token dari backend lama | login ulang |
| 403 mentor saat buat materi/soal | izin belum dinyalakan admin | admin menyalakan izin mentor (akun demo sudah menyala) |
