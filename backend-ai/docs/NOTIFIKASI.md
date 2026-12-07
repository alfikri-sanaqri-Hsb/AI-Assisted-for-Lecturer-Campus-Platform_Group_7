# Notifikasi (Firebase Cloud Messaging)

Backend mengirim notifikasi ke HP lewat FCM (API HTTP v1). **Tidak ada library baru**: tanda tangan memakai modul `crypto` bawaan Node dan pengiriman memakai `fetch` bawaan Node 18+.

## Endpoint (semua peran yang sudah login)

| Method & path | Fungsi |
|---|---|
| `POST /api/notifications/devices` `{ "token": "<token FCM>", "platform": "android" }` | Daftarkan HP setelah login. `platform`: `android` (bawaan), `ios`, `web`. Token yang sama dipakai akun lain otomatis pindah ke akun yang login sekarang. |
| `DELETE /api/notifications/devices` `{ "token": "..." }` | Hapus saat logout. |
| `POST /api/notifications/test` | Kirim notifikasi uji ke HP milik sendiri. Maks 1 kali per 10 detik. 503 bila FCM belum diisi di server, 404 bila belum ada HP terdaftar. |

## Pengingat jadwal otomatis

Tiap 60 detik server mengecek tabel `schedules`. Jadwal aktif yang mulai dalam 30 menit ke depan dikirimi pengingat sekali saja (ditandai di `schedule_reminders`).

| Jenis jadwal | Dikirim ke siswa yang | Bawaan jika siswa belum pernah buka pengaturan |
|---|---|---|
| `tryout` | pengaturan notifikasi **reminder** = hidup | mati |
| `live_mentoring` | pengaturan notifikasi **online_class** = hidup | hidup |

Jadi untuk demo tryout, siswa harus menyalakan **Pengingat** di halaman Pengaturan (`PUT /api/settings/notifications`).

Isi data notifikasi: `type=schedule_reminder`, `schedule_id`, `schedule_type` (untuk membuka halaman yang tepat di aplikasi).

**Hanya satu backend yang boleh menyalakan pengingat** (yang di-deploy). Isi `REMINDER_JOB=on` hanya di backend itu. Backend lain (laptop teman) biarkan kosong.

Perbandingan waktu memakai jam WIB yang dihitung di backend, bukan `NOW()` MySQL (MySQL Railway memakai UTC).

## Mengisi kunci FCM (sekali saja)

Pakai **project Firebase yang sama dengan aplikasi mobile** (milik Alfikri).

1. Buka https://console.firebase.google.com, pilih project aplikasi.
2. Klik ikon roda gigi → **Project settings** → tab **Service accounts**.
3. Klik **Generate new private key** → **Generate key**. Browser mengunduh file `.json`. **Jangan commit, jangan kirim ke chat.**
4. Buka file itu di Notepad. Salin tiga nilainya ke `backend-ai/.env`:
   ```
   FCM_PROJECT_ID=<isi project_id>
   FCM_CLIENT_EMAIL=<isi client_email>
   FCM_PRIVATE_KEY="<isi private_key, tetap satu baris dengan \n apa adanya>"
   ```
   Contoh bentuk `FCM_PRIVATE_KEY`: `"-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"`. Salin persis dari file, termasuk tanda kutip.
5. Simpan, restart backend (`rs` di terminal nodemon).

Bila FCM belum diisi: endpoint tetap hidup, tetapi `POST /api/notifications/test` membalas 503 dan pengingat tidak berjalan (jadwal tidak "terbakar", akan dikirim begitu kunci diisi dan backend dijalankan ulang).

## Variabel .env

| Variabel | Bawaan | Keterangan |
|---|---|---|
| `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | kosong | dari file service account |
| `REMINDER_JOB` | kosong (mati) | `on` untuk menyalakan pengingat |
| `REMINDER_LEAD_MINUTES` | 30 | berapa menit sebelum mulai |
| `REMINDER_CHECK_SECONDS` | 60 | selang pengecekan |

## Cara mengetes

1. Aplikasi mendaftarkan token (atau uji manual di Postman dengan token palsu panjang ≥ 20 karakter untuk mengecek 201).
2. `POST /api/notifications/test` dengan token siswa. HP harus menerima notifikasi (saat aplikasi di latar belakang, sistem Android yang menampilkan).
3. Pengingat: buat jadwal di admin yang mulai 10-20 menit lagi, siswa menyalakan pengaturan yang sesuai, tunggu maksimal 1 menit.

## Batasan

- Kode pengiriman FCM diuji dengan simulasi (tanda tangan, alur, penghapusan token mati). **Pengiriman ke Firebase sungguhan belum diuji** dan baru terbukti setelah memakai kunci asli dan HP asli.
- Bila jadwal diubah jamnya sesudah pengingat terkirim, pengingat tidak dikirim ulang.
- Notifikasi bergantung pada izin notifikasi di HP (lihat `CATATAN_MOBILE_FIX13.md`).
