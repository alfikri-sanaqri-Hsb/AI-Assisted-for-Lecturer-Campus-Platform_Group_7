# Tindakan yang Dibutuhkan dari Tim Backend — Sahabat Alfary Web

**Tujuan:** menutup blocker integrasi panel berdasarkan source/docs yang diperiksa pada 8 Desember 2026. Tidak meminta Backend mengulang kontrak yang sudah ada untuk aplikasi siswa. Jangan sertakan password, JWT, data siswa nyata, atau payload produksi dalam jawaban.

## P0 — URL dan akses uji

1. Konfirmasikan base URL staging Sahabat Alfary (prefix `/api`) dan apakah host Railway `ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app` yang terpasang sekarang memang milik proyek ini. Jika tidak, berikan URL yang benar. Frontend tidak mengganti `.env.local` atas dugaan.
2. Konfirmasikan endpoint health tanpa auth dan respons yang diharapkan. Source menyediakan `GET /api/health`, tetapi `http://localhost:5000/api/health` tidak merespons pada mesin audit.
3. Konfirmasikan origin CORS staging/dev. API guide menyebut default `http://localhost:3000`.
4. Setelah URL resmi tersedia, sediakan akun uji non-produksi Admin dan Mentor terpisah beserta status role dan cara reset aman. Jangan kirim token/password melalui source/laporan.

## P0 — Auth, RBAC, identitas

5. Konfirmasikan `/auth/login` mendukung role Admin/Mentor (source controller menerima role dari DB, tetapi belum ada route panel). Berikan contoh response ter-redaksi per role, claim JWT (`id/sub`, role, exp), masa berlaku, dan status 401/403.
6. API guide menyebut `localStorage`, Web menggunakan `sessionStorage`. Tetapkan apakah sesi harus bertahan setelah tab ditutup, apakah ada refresh/revoke token, dan perilaku logout.
7. Berikan sumber data Mentor profile: tabel/endpoint, ID profil, foreign key `user_id`, pemetaan ke `users.id`, claim JWT yang dipakai. Jelaskan ID untuk `author_id` materi/soal/tryout dan assignment/jadwal. Schema yang diperiksa belum punya tabel `mentors` atau relasi `mentors.user_id`.
8. Apakah `GET /users/dashboard` dan `PUT /users/profile` berlaku untuk role Admin/Mentor? Jika ya, field mana sumber nama header dan apakah ini memang profile Mentor? Endpoint user generik tidak otomatis menjadi profile panel.

## P1 — Kontrak fitur panel

Untuk setiap route di bawah, minta Backend memberikan HTTP method/path final, auth/role/permission, parameter, contoh request dan response sukses ter-redaksi, nullability/enum, serta status/error. Sebutkan route yang belum tersedia dengan jelas.

9. **Dashboard Admin/Mentor:** endpoint summary resmi atau daftar route baca yang menghasilkan jumlah siswa aktif/nonaktif, Mentor, review pending/published/rejected, tryout, jadwal, assignment, aktivitas. Pagination metadata wajib dinyatakan supaya total tidak dihitung dari halaman parsial.
10. **Siswa:** daftar/pagination, detail, update field/status, create account, deactivate/delete. Tentukan query pagination, bentuk `meta`, field yang diizinkan, status enum, permission. Kandidat Frontend `/admin/students` belum ada di Backend.
11. **Mentor dan assignment:** daftar/detail/verifikasi/status/permissions, pembuatan akun/profile, assignment siswa; role yang berhak dan hubungan profile ID/user ID. Tentukan route baca siswa binaan serta penolakan saat siswa bukan assignment. Kandidat `/admin/mentors` tidak ada di source.
12. **Materi:** endpoint authoring Mentor untuk list/detail/draft/create/edit/delete/submit; endpoint review Admin approve/reject/publish/deactivate; field author, reason, status transition, response setelah aksi. API `/materials` yang ada khusus `student` read/complete.
13. **Bank soal:** Mentor list/detail/draft/create/edit/delete/submit; Admin read/review/status/deactivate tanpa edit naskah; owner ID, format teks/gambar, upload vs base64, field jawaban benar, dan status yang dapat dibaca lagi setelah reload.
14. **Tryout:** Mentor list/detail/create/edit/submit/withdrawal; Admin review/approve/reject/publish/deactivate; owner/ID, hubungan soal-paket, aturan jika paket sudah terbit, state transition dan response terbaru.
15. **Jadwal:** Admin list/detail/create/update/cancel/check-conflicts; Mentor read-only jadwal miliknya. Tetapkan ID assignment, zona waktu/format tanggal, durasi, link meeting, dan response konflik.
16. **Profil/settings/audit:** tentukan apakah endpoint khusus Admin settings, profil Mentor self-service, dan audit log tersedia. `/settings` dalam API saat ini adalah preferensi user/notifikasi. Jika belum ada, nyatakan scope dan rencana endpoint/versinya.

## P1 — Struktur kontrak yang dibutuhkan

Untuk tiap endpoint: path/version; method; role; auth; query/path parameter dan batas; request; response item + pagination; status/error; nullable fields; ownership/ID; transisi status; idempotensi; apakah route sudah terpasang di branch dan staging.

## Keputusan produk terkait materi

Project context memiliki dua rumusan: satu menyebut Admin dapat menambah/mengurangi materi; jawaban rinci menyebut Mentor/Tim Akademik membuat/mengedit dan Admin memverifikasi/mengelola publikasi. Mohon pemilik produk memutuskan apakah Admin dapat membuat materi. Backend tidak perlu memberi permission sebelum keputusan itu disahkan.

## Sesudah kontrak siap

Sediakan fixture non-produksi: daftar kosong, lebih dari satu halaman, satu draft, satu rejected beserta alasan, satu published, assignment Mentor, dan konflik jadwal. Frontend akan memetakan DTO, mempertahankan sakelar domain, menguji 401/403, refresh, dan memeriksa status sesudah reload.

**Status komunikasi:** belum ada issue/komentar GitHub atau pesan yang dikirim. Dokumen ini hanya menyiapkan permintaan teknis konkret untuk ditinjau/dibagikan pemilik proyek.

## Status referensi backend yang benar (9 Desember 2026)

Laporan Backend yang diterima menunjuk ke [alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7](https://github.com/alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7), branch `main`, commit `3f20ac2` (dilaporkan, belum diverifikasi langsung). Referensi `rianfikri-beep/sahabat-alfary` pada audit historis adalah sumber yang keliru untuk status saat ini. Deploy Railway setelah fix18 dan migrasi database belum dikonfirmasi.

### Tindak lanjut Backend

- Konfirmasi OpenAPI/route aktual, DTO, role, pagination, dan transisi status untuk domain materi, soal, tryout, serta jadwal; terutama jadwal PUT/DELETE dan konflik.
- Sediakan endpoint/DTO summary dashboard, atau setujui penghitungan Frontend dari daftar domain.
- Sediakan kontrak siswa, direktori/profile Mentor, pengaturan, dan audit sebelum domain tersebut diaktifkan.
- Terapkan ownership dari JWT. Jangan terima authorId/authorName Frontend sebagai identitas pemilik.
- Selaraskan izin materi: Admin tidak membuat atau mengedit isi materi; Mentor/Tim Akademik menyusun. Untuk soal, Admin boleh membuat baru sesuai rapat tetapi tidak mengedit isi soal Mentor.
- Tambahkan route permohonan penarikan Mentor untuk konten terbit, jika keputusan produk tetap dipakai.
- Konfirmasi deployment Railway dan migrasi fix18/database dengan health check serta uji akun staging.