# Laporan Day 5 — Fondasi API Adapter

## Cakupan

Menyiapkan transport HTTP dan adapter repository untuk endpoint yang kontraknya
dapat diverifikasi dari source backend. Backend runtime tidak dijalankan dan
domain API frontend tetap tidak diaktifkan; aplikasi tetap menggunakan mock
secara default.

## Perubahan

- Transport HTTP menserialisasi body JSON tepat satu kali, menggunakan
  konversi `snake_case` secara default, dan menyediakan opsi mempertahankan
  casing untuk kontrak yang memerlukannya. Path endpoint relatif digabungkan
  dengan base URL `/api` tanpa menggandakan prefix.
- Adapter menambahkan pemeriksaan sesi/peran, pemetaan beberapa operasi
  Admin/Mentor yang terverifikasi, serta pemetaan status dan payload soal.
  Operasi dengan field atau kontrak yang belum terverifikasi ditolak secara
  eksplisit, bukan dikirim dengan asumsi.
- Contract tests mencakup serialisasi HTTP, error envelope, path/role adapter,
  payload soal, dan batas operasi yang belum didukung.
- Blueprint Day 4 mencatat bahwa route authoring pertanyaan Mentor tidak ada.
  Pemeriksaan source backend mengoreksi temuan tersebut: route tersedia pada
  `mentor.panel.routes.js`; adapter memakai endpoint daftar dan authoring
  Mentor yang sesuai. Laporan Day 4 dibiarkan utuh.

## Gap dan batasan

- Respons daftar backend dapat membawa metadata pagination (`meta`), sementara
  kontrak frontend repository masih berupa array. Pagination, filter, sorting,
  dan metadata belum dipetakan; jangan mengaktifkan domain terkait sebelum
  kontrak tersebut diselaraskan.
- Beberapa operasi CRUD, profil Mentor, jadwal, dan TryOut tetap ditolak ketika
  field atau transisi endpoint belum dapat dipetakan dengan aman.
- Tidak ada klaim integrasi runtime: backend tidak berjalan selama pekerjaan
  ini. Validasi terbatas pada tes kontrak frontend dan build.

## Verifikasi

- `npm test -- --reporter=dot`: **lulus**, 7 file dan 81 tes.
- `npm run lint`: **lulus**.
- `npx tsc --noEmit`: **lulus**.
- `npm run build`: **lulus**.
- `git diff --check`: menemukan trailing whitespace pada perubahan terdahulu
  di `web/docs/project_context.md:204`; baris tersebut tidak diubah sebagai
  bagian dari pekerjaan ini.
