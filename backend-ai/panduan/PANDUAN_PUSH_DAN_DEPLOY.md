# Panduan push dan deploy backend-ai ke Railway

## BAGIAN 1 — PUSH (2 commit terpisah)

Buka PowerShell di folder repo (yang berisi folder `backend-ai`).

### 1.1 Cek posisi
```
git status
git branch
```
Harus berada di `feature/backend-ai`. Kalau tidak: `git checkout feature/backend-ai`.
Pastikan `.env` TIDAK muncul di daftar file (kalau muncul, berhenti dan kabari aku).

### 1.2 Commit 1: perubahan yang sudah ada di laptopmu (SEBELUM menempel fix17)
```
git add backend-ai
git status
git commit -m "feat: panel mentor (tryout, jadwal, profil), akun mentor dari admin, antrean review khusus mentor"
```

### 1.3 Tempel fix17, lalu commit 2
1. Salin isi `backend-ai` di fix17.zip ke `backend-ai` repomu (timpa).
2. Hapus 1 baris di `backend-ai/src/routes/admin.routes.js`:
   `router.put('/mentors/:id/profile', web.updateMentorProfile);`
3. Tes: `cd backend-ai` lalu `node --test test/*.test.js` (harus 141 lulus), lalu `cd ..`
4. Commit:
```
git add backend-ai panduan
git commit -m "fix: izin materi mentor, hapus PUT profil mentor oleh admin dan kode siswa binaan, tes controller baru"
```

### 1.4 Push
```
git push origin feature/backend-ai
```
Buka GitHub -> branch `feature/backend-ai` -> pastikan 2 commit baru muncul dan tidak ada file `.env`.

### 1.5 Database
HeidiSQL (Railway) -> Query -> jalankan `009_hapus_mentor_students.sql` (hapus tabel yang kemarin dibuat manual), lalu `panduan/CEK_MIGRASI.sql`. Semua baris harus SUDAH.

---

## BAGIAN 2 — DEPLOY KE RAILWAY

Kamu sudah punya project Railway berisi MySQL. Backend ditambahkan sebagai service kedua di project yang sama.

### 2.1 Ambil kode ke Railway (pilih salah satu)
**Cara A: dari GitHub (coba dulu)**
1. Project Railway -> **+ New** -> **GitHub Repo**.
2. Cari `AI-Assisted-for-Lecturer-Campus-Platform_Group_7`. Repo ini milik akun alfikri-sanaqri-Hsb, jadi kalau tidak muncul, Railway belum punya izin ke repo itu. Jangan lanjut ke sini, pakai Cara B.
3. Setelah service dibuat: **Settings** -> **Root Directory** = `backend-ai`, **Branch** = `feature/backend-ai`.

**Cara B: dari laptop (tidak butuh izin GitHub)**
```
npm i -g @railway/cli
railway login
cd backend-ai
railway link      (pilih project sahabat alfary)
railway up
```
Kalau diminta memilih service, buat service baru lewat dashboard dulu (**+ New** -> **Empty Service**) lalu pilih itu.

### 2.2 Isi Variables
Service backend -> tab **Variables** -> **Raw Editor**. Isi (ganti yang di dalam <>):
```
NODE_ENV=production
TRUST_PROXY=1
JWT_SECRET=<teks acak panjang, lihat di bawah>
JWT_EXPIRE=7d
DB_HOST=<host internal dari service MySQL, mis. mysql.railway.internal>
DB_PORT=3306
DB_USER=<sama seperti .env laptopmu>
DB_PASSWORD=<sama seperti .env laptopmu>
DB_NAME=<sama seperti .env laptopmu>
FRONTEND_URL=http://localhost:3000
AI_PROVIDER=gemini
GEMINI_API_KEY=<dari .env laptopmu>
GEMINI_MODEL=gemini-3.5-flash-lite
PAYMENT_MODE=<midtrans kalau sudah kamu tes, kalau belum: simulation>
MIDTRANS_SERVER_KEY=<dari .env laptopmu>
MIDTRANS_IS_PRODUCTION=false
CLOUDINARY_CLOUD_NAME=<dari .env laptopmu>
CLOUDINARY_API_KEY=<dari .env laptopmu>
CLOUDINARY_API_SECRET=<dari .env laptopmu>
```
Jangan isi `PORT` (Railway mengisinya sendiri).
Buat JWT_SECRET: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
Host DB internal: service MySQL -> tab Variables -> `MYSQLHOST` (dan `MYSQLPORT`). Kalau backend gagal konek memakai host internal, pakai host publik `shortline.proxy.rlwy.net` dengan port proxy-nya.
Notifikasi FCM (kalau sudah punya kuncinya): tambah `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` (baris baru kunci ditulis `\n`) dan `REMINDER_JOB=on`. **Hanya di Railway.** Kosongkan `REMINDER_JOB` di .env laptopmu.

### 2.3 Buat alamat publik
Service backend -> **Settings** -> **Networking** -> **Generate Domain**. Hasilnya `https://xxxx.up.railway.app`.

### 2.4 Cek
1. Buka `https://xxxx.up.railway.app/api/health` -> harus `{"success":true,"message":"Server running"}`.
2. Tab **Deployments** -> **View Logs** -> harus ada `✅ Database terhubung`.
3. Postman: ganti base URL ke alamat itu, login admin, buka `GET /api/admin/dashboard`.

### 2.4b Midtrans (kalau PAYMENT_MODE=midtrans)
Dashboard Midtrans sandbox -> Settings -> Configuration -> **Payment Notification URL**:
`https://xxxx.up.railway.app/api/payments/midtrans/notification`

### 2.5 Hubungkan web dan mobile
- Web (laptop Ryan atau kamu): di `.env.local` ubah bagian depan `NEXT_PUBLIC_API_URL` ke alamat Railway (pertahankan akhiran `/api` kalau sekarang ada). `FRONTEND_URL` di Railway harus sama dengan alamat web (mis. `http://localhost:3000`). Hanya boleh satu alamat.
- Mobile: Alfikri mengganti alamat API ke alamat Railway (https), build APK sekali.

### 2.6 Kalau error
| Gejala di log / browser | Penyebab | Perbaikan |
|---|---|---|
| `JWT_SECRET belum diisi atau terlalu pendek` | variabel kosong | isi minimal 16 karakter |
| `Gagal terhubung ke database` | host/port/user/password/nama DB salah | samakan dengan service MySQL |
| `Application failed to respond` / 502 | server tidak jalan | baca log; pastikan Root Directory = `backend-ai` |
| Web: CORS error | `FRONTEND_URL` beda dengan alamat web | samakan persis (tanpa garis miring di akhir) |
| `PAYMENT_MODE=midtrans tetapi MIDTRANS_SERVER_KEY belum diisi` | kunci kosong | isi atau ganti ke `simulation` |

### 2.7 Sebelum demo
- Backup database Railway (HeidiSQL -> klik kanan database -> Export database as SQL).
- Pantau **Usage** di Railway: kredit trial terbatas dan dipakai bersama MySQL.
- Matikan backend di laptopmu saat demo supaya tidak ada dua backend ke database yang sama.
