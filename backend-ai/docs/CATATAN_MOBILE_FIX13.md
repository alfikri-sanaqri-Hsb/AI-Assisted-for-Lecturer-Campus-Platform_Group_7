# Catatan untuk tim mobile (Alfikri): pengawasan tryout + notifikasi

Ini hanya catatan. Backend sudah menyediakan endpoint-nya. Yang dikerjakan di Flutter ada di bawah. Detail endpoint: `PENGAWASAN_TRYOUT.md` dan `NOTIFIKASI.md`.

## A. Izin hardware yang dipakai

| Fitur | Paket Flutter | Izin Android | Izin iOS (`Info.plist`) |
|---|---|---|---|
| Sidik jari / Face Unlock | `local_auth` | `USE_BIOMETRIC` | `NSFaceIDUsageDescription` |
| Kamera (deteksi wajah + foto bukti) | `camera`, `google_mlkit_face_detection` | `CAMERA` | `NSCameraUsageDescription` |
| Notifikasi | `firebase_core`, `firebase_messaging` | `POST_NOTIFICATIONS` (Android 13+, diminta saat berjalan) | minta izin lewat `requestPermission()` |

Tulis teks alasan izin dalam bahasa Indonesia yang jelas, misalnya "Kamera dipakai selama tryout untuk memastikan kamu sendiri yang mengerjakan."

## B. Alur di layar tryout

1. **Layar persetujuan** (wajib, sebelum mulai): jelaskan apa yang dicatat (kejadian wajah tidak terlihat / dua wajah / aplikasi ditinggal, dan beberapa foto bukti), siapa yang melihat (admin), dan tombol Setuju / Batal. Wajah termasuk data pribadi yang sensitif.
2. **Sidik jari / Face Unlock** lewat `local_auth`. Hasil lolos/tidak dikirim ke backend sebagai `biometric_verified`. Bila gagal, boleh coba lagi dan kirim event `biometric_failed`.
3. `POST /api/proctor/sessions` `{ "tryout_id": <id>, "biometric_verified": true }` → simpan `session_id`.
4. Selama mengerjakan:
   - Proses frame kamera depan **sekitar 1 kali per detik** (jangan setiap frame). ML Kit mengembalikan jumlah wajah.
   - 0 wajah selama > 5 detik → event `face_missing`. 2 wajah atau lebih → `multiple_faces`. Wajah menoleh lama (`headEulerAngleY` besar) → `face_turned_away`.
   - Aplikasi masuk latar belakang (`AppLifecycleState.paused`) → event `app_background`.
   - Izin kamera ditolak → event `camera_denied`, tryout boleh tetap jalan (keputusan tim).
   - Backend mengabaikan kejadian sama yang datang < 5 detik, jadi tidak masalah bila terkirim berulang.
   - Foto bukti (opsional): ambil foto di awal dan 2-3 kali acak → `POST /api/uploads?purpose=proctor` (multipart, field `file`) → ambil `data.url` → `POST /api/proctor/sessions/:id/events` `{ "event_type": "snapshot", "image_url": "<url>" }`.
5. Saat siswa mengirim jawaban (`POST /api/tryouts/:id/submit`) dan dapat `attempt_id` → `POST /api/proctor/sessions/:id/finish` `{ "attempt_id": <id> }`.
6. Pengiriman event jangan sampai memblokir layar soal: jalankan di latar belakang dan abaikan kegagalannya.

Header semua permintaan: `Authorization: Bearer <token>`. Format balasan tetap `{ success, message, data }`.

## C. Notifikasi

1. Setelah login: minta izin notifikasi, ambil token (`FirebaseMessaging.instance.getToken()`), kirim `POST /api/notifications/devices` `{ "token": "...", "platform": "android" }`.
2. Daftarkan ulang saat token berganti (`onTokenRefresh`).
3. Saat logout: `DELETE /api/notifications/devices` `{ "token": "..." }`.
4. Tombol/menu uji (untuk demo): `POST /api/notifications/test`.
5. Isi `data` notifikasi pengingat: `type=schedule_reminder`, `schedule_id`, `schedule_type` (`tryout` atau `live_mentoring`) untuk membuka halaman yang sesuai saat notifikasi diketuk.
6. Notifikasi saat aplikasi terbuka tidak tampil otomatis; tampilkan sendiri (mis. `flutter_local_notifications`) bila diperlukan.
7. Pengingat tryout hanya dikirim ke siswa yang menyalakan **Pengingat** di Pengaturan (`PUT /api/settings/notifications`); pengingat kelas live mengikuti **online_class** (bawaan hidup).

## D. Project Firebase

Backend memerlukan kunci service account dari **project Firebase yang sama** dengan aplikasi. Kabari Fauzan bila project-nya sudah dibuat dan `google-services.json` sudah dipasang. Fauzan yang mengisi kunci di server.
