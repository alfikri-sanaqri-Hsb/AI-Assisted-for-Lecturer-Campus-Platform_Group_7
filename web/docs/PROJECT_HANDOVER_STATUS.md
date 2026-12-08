# Status Serah Terima Proyek — Sahabat Alfary Web

**Tanggal:** 8 Desember 2026 (Asia/Jakarta)

## Kondisi Frontend

UI panel Admin dan Mentor tersedia, dengan state loading, error, empty, validasi, dan guard role pada route. Operasi panel belum memiliki kontrak Backend yang terverifikasi dari repository dan branch yang diaudit. Pemeriksaan audit sebelumnya melaporkan test, lint, TypeScript, dan build lulus; belum ada verifikasi runtime terhadap Backend.

## Fitur yang tersedia di UI

- **Admin:** dashboard; manajemen siswa dan Mentor; review konten; materi; bank soal; paket tryout; jadwal; pengaturan; audit log.
- **Mentor:** dashboard; authoring materi; authoring bank soal dan tryout; jadwal; profil.

Fitur Siswa Binaan tidak termasuk fitur aktif Mentor karena telah resmi dihapus dari cakupan proyek dalam notulensi/kesepakatan tim 28 November 2026. Keberadaan layar atau aksi di UI juga tidak berarti data tersimpan di Backend.

## Aturan produk untuk materi

Mentor/tim akademik bertanggung jawab membuat dan mengedit materi. Admin melakukan verifikasi/review dan mengelola publikasi, termasuk menonaktifkan konten terbit tanpa mengubah isi aslinya. Aturan ini mengikuti kesepakatan proyek di `project_context.md`; tidak ada keputusan Admin membuat materi yang masih terbuka dalam acuan tersebut.

## Mock atau belum terintegrasi

Kelompok fitur Admin dan Mentor di atas masih menggunakan simulasi atau menunggu integrasi API panel. Data mock hanya berlaku selama sesi browser. Kontrak yang cocok dan digunakan Frontend saat ini pada tingkat source/dokumentasi mencakup login (`POST /auth/login`); runtime login maupun operasi panel belum diverifikasi. Request tanpa kontrak ditolak oleh fail-closed guard dan tidak dialihkan diam-diam ke mock.

## Catatan status endpoint Backend

Notulensi & Kesepakatan Integrasi Tim tertanggal 28 November 2026 menyatakan bahwa 65 endpoint Admin/Mentor telah tersedia, sekaligus mencatat sebagian kode Backend masih menunggu di-*push* ke repository GitHub. Hasil audit repository dan branch yang diperiksa belum menemukan kontrak panel Admin/Mentor yang dapat diverifikasi.

Kedua catatan ini memiliki dasar bukti yang berbeda: notulensi mencatat laporan/status dari tim, sedangkan audit memeriksa source, dokumentasi, route registry, dan schema yang tersedia pada repository/branch saat audit. Klaim ketersediaan endpoint dalam notulensi belum membuktikan bahwa source endpoint tersebut sudah dipush dan tersedia pada repository serta branch yang diaudit, atau bahwa kontraknya telah terverifikasi di sana. Karena itu, endpoint panel tetap dianggap belum terverifikasi untuk integrasi sampai source/kontrak pada branch yang disepakati dapat diperiksa dan dikonfirmasi.

## Blocker yang menunggu Backend

- Base URL staging resmi, health check, origin CORS, dan akun uji non-produksi Admin/Mentor.
- Kontrak endpoint panel lengkap pada source/branch yang dapat diperiksa: role/permission, request/response, pagination, status/error, ownership, serta transisi workflow.
- Pemetaan identitas Mentor, author, dan assignment; kontrak jadwal, profil, pengaturan, dan audit log.
- Konfirmasi dukungan login dan role Admin/Mentor, serta kebijakan sesi/token.
- Akses atau rujukan repository/branch yang memuat endpoint yang disebut dalam notulensi, bila berbeda dari repository/branch yang diaudit.

## Setelah Backend memberi konfirmasi

1. Cocokkan URL staging, health, CORS, dan akun uji dengan bukti Backend; aktifkan hanya base URL yang disahkan.
2. Periksa source dan kontrak endpoint pada repository serta branch yang disepakati. Cocokkan route dan kontrak aktual dengan notulensi 65 endpoint.
3. Petakan kontrak endpoint/DTO dan RBAC untuk setiap fitur; jangan mengasumsikan ID user, profil Mentor, author, atau assignment sama.
4. Integrasikan bertahap dengan adapter dan pertahankan fail-closed untuk operasi yang belum disepakati.
5. Verifikasi 401/403, pagination, perubahan status setelah reload, serta alur per role pada staging non-produksi.
6. Ubah daftar domain API hanya setelah host dan kontrak domain terkait disahkan serta diuji.

## Git dan perlindungan perubahan

Working tree sudah memiliki banyak perubahan tracked dan untracked sebelum handover; semuanya dipertahankan. Tidak ada commit, dan tidak ada perubahan pada Backend, `client/`, atau `.env.local`.

`.env.local` masih memuat host Railway dan daftar domain API yang belum terverifikasi. Agar host tersebut tidak mengaktifkan domain, konfigurasi Frontend mengabaikan daftar domain API kecuali base URL cocok dengan alamat dokumenter `http://localhost:5000/api`. Fail-closed guard tetap memvalidasi base URL dan pasangan method/path sebelum request.
