# Laporan Review Ketercapaian Proyek — Sahabat Alfary Web

**Tanggal pemeriksaan:** 10 Desember 2026 (Asia/Jakarta)  
**Peran peninjau:** Dosen penguji — UI/UX dan Rekayasa Perangkat Lunak  
**Objek:** `web/` pada proyek AI-Assisted for Lecturer Campus Platform Group 7  
**Jenis pemeriksaan:** Telaah dokumen kebutuhan, source frontend, dan smoke review browser lokal; tanpa mengubah kode aplikasi.

## 1. Ringkasan penilaian

Dashboard telah berkembang dari fondasi multi-role menjadi prototipe dengan halaman Admin/Mentor, navigasi sesuai peran, lapisan service/repository, adapter API, dan state loading/error/empty. Keputusan mengeluarkan Siswa Binaan dari navigasi aktif juga tercermin pada source, selaras dengan rekonsiliasi rapat.

Namun, **ketercapaian produk belum dapat dinilai sebagai aplikasi operasional siap rilis**. Handover menyebut kelompok fitur panel masih mock atau menunggu integrasi. Browser lokal mengembalikan akses dashboard ke login; tidak ada akun demo yang aman tersedia, sehingga tampilan dan alur internal dashboard tidak dapat diperiksa langsung. Notulensi rapat menyebut 65 endpoint tersedia, tetapi laporan handover/audit menyatakan kontrak dan runtime panel belum terverifikasi. Perbedaan itu belum dapat diputuskan tanpa bukti branch backend dan uji staging.

**Putusan reviewer:** *Layak sebagai prototipe UI/fondasi pengembangan; belum layak dinyatakan MVP terintegrasi atau siap dipakai Admin/Mentor.* Fokus perbaikan adalah mengesahkan kontrak/environment backend, lalu membuktikan alur inti end-to-end per role. Halaman atau adapter tidak dihitung sebagai fitur selesai sebelum operasi tersimpan di server dan bertahan setelah reload.

## 2. Dasar dan batas pemeriksaan

Acuan PBL SM 3 yang dibaca: `project_context.md`, `penjelasan.md`, `jobdesk.md`, dan `target_proyek_sahabat_alfary.md`. Acuan web yang dicocokkan: `docs/project_context.md`, `docs/penjelasan.md`, `docs/PROJECT_HANDOVER_STATUS.md`, `docs/REKONSILIASI_HASIL_RAPAT_2026-12-09.md`, serta laporan kesiapan dan kontrak backend.

Source `src/` ditinjau secara struktural pada rute, navigasi, autentikasi, konfigurasi sumber data, HTTP client, repository, services, komponen Admin/Mentor, dan state UI. Browser lokal dibuka pada `/login`; akses ke `/admin/dashboard` berakhir kembali di `/login`. Tidak ada akun demo yang tampak tersedia, sehingga halaman setelah login tidak dinilai secara visual.

Tidak dilakukan login, perubahan data aplikasi, uji endpoint remote, pengujian otomatis, lint, build, maupun pemeriksaan backend runtime. Penilaian dibatasi pada bukti source dan dokumen yang tersedia.

## 3. Kecocokan terhadap tujuan proyek

| Sasaran/acuan | Temuan | Penilaian |
|---|---|---|
| Dashboard terpisah untuk Admin dan Mentor, bukan pengganti aplikasi siswa | Struktur rute `/admin/*` dan `/mentor/*` tersedia | **Tercapai pada struktur** |
| Bahasa Indonesia dan gaya profesional biru-putih, desktop-first dan responsif | Label Indonesia, warna brand, shell sidebar/header, dan kontrol navigasi seluler tampak di source | **Terlihat di source; tampilan aktual belum diverifikasi** |
| Memisahkan kemampuan Admin dan Mentor | Navigasi/layout per role, guard UI, dan pembatasan layanan tersedia | **Sebagian**; bukan bukti otorisasi Backend atau akses lintas role |
| Admin mengelola pengguna/jadwal; Mentor mengelola konten miliknya | Modul dan service untuk domain ini tersedia | **Tersedia sebagai UI/source; persistensi dan ownership belum terbukti** |
| Mentor membuat/mengedit materi; Admin meninjau dan mengelola publikasi | Authoring Mentor dan pusat review/Admin tersedia | **Sebagian**; workflow, catatan penolakan, batas edit soal, dan persistensi belum dibuktikan runtime |
| Fondasi repository untuk mengganti mock dengan API | Interface, mock, dan adapter API tersedia | **Tercapai pada fondasi; integrasi nyata belum terverifikasi** |
| Fitur utama berjalan dan siap demo | Handover menyatakan fitur panel masih mock/menunggu integrasi; login membatasi pengamatan browser | **Belum terbukti** |

## 4. Temuan prioritas

### P1 — Label “API Terhubung” tidak mengukur konektivitas runtime

Shell menampilkan status API berdasarkan `DATA_SOURCE_MODE`, yang diturunkan dari base URL/domain terpilih, bukan dari health check atau keberhasilan request. Pengguna dapat melihat kesan backend sehat ketika server tidak tersedia atau request ditolak.

**Saran:** jika label hanya menerangkan konfigurasi, ubah menjadi “Mode API”. Untuk “Terhubung”, gunakan health endpoint yang disepakati, tampilkan “Memeriksa/Terhubung/Terputus” dan waktu cek terakhir, serta tetap tampilkan error spesifik per fitur. Host staging/produksi harus disahkan Backend; jangan mengaktifkan domain hanya karena URL cocok dengan allowlist frontend.

Rujukan: [app-shell.tsx](../src/components/layout/app-shell.tsx), [data-source.ts](../src/config/data-source.ts), [PROJECT_HANDOVER_STATUS.md](./PROJECT_HANDOVER_STATUS.md).

### P1 — Integrasi panel dan persistensi belum terbukti

Handover menyatakan fitur panel masih mock/menunggu integrasi, dengan data mock yang hanya berlaku selama sesi browser. Adapter `Api*` membuktikan pola implementasi, tetapi bukan kontrak endpoint yang cocok, keberhasilan operasi CRUD, maupun persistensi setelah reload. Pernyataan 65 endpoint pada notulensi adalah laporan tim, belum verifikasi source branch dan staging.

**Saran:** sepakati branch/commit backend, URL staging dan health, CORS, akun uji nonproduksi, request/response, pagination, role/ownership, dan transisi status. Integrasikan satu alur vertikal per role: login → daftar → aksi → reload → data tetap ada. Catat status endpoint sebagai *source-verified*, *contract-verified*, dan *runtime-verified*.

Rujukan: [PROJECT_HANDOVER_STATUS.md](./PROJECT_HANDOVER_STATUS.md), [REKONSILIASI_HASIL_RAPAT_2026-12-09.md](./REKONSILIASI_HASIL_RAPAT_2026-12-09.md), [LAPORAN_BACKEND_INTEGRATION_READINESS.md](./LAPORAN_BACKEND_INTEGRATION_READINESS.md).

### P1 — Dashboard tidak dapat direview atau didemokan tanpa akun

Form login berbahasa Indonesia tersedia. Akses langsung `/admin/dashboard` diarahkan kembali ke login. Tidak ada akun demo nonproduksi dalam alur yang terlihat, sehingga pemeriksa tidak dapat menilai dashboard dan workflow sesudah login.

**Saran:** sediakan seed account khusus demo di environment lokal/staging, tampilkan penanda “Data simulasi”, dan pastikan akun/data tersebut terisolasi dari pengguna nyata. Jangan taruh kredensial statis di build produksi. Siapkan skenario demo Admin dan Mentor.

Rujukan: [login-form.tsx](../src/components/auth/login-form.tsx), [auth-guard.tsx](../src/components/auth/auth-guard.tsx), [PROJECT_HANDOVER_STATUS.md](./PROJECT_HANDOVER_STATUS.md).

### P1 — Jalur Mentor masih memakai identitas contoh di komponen tertentu

Jadwal Mentor meminta data memakai `ACTIVE_MOCK_MENTOR.id`, dan profil memakai identitas contoh ketika sesi mock. Ini wajar untuk simulasi, tetapi jika jalur API dan sumber sesi tidak konsisten, halaman dapat mengambil data Mentor yang salah. Ownership adalah kebutuhan inti.

**Saran:** teruskan identitas aktif dari session/repository ke semua service; larang fallback identitas contoh pada mode API. Uji dua akun Mentor, pemisahan daftar, percobaan akses item milik Mentor lain, dan respons 401/403 tanpa kebocoran data.

Rujukan: [schedule-view.tsx](../src/components/mentor/schedule-view.tsx), [profile-view.tsx](../src/components/mentor/profile-view.tsx), [auth-guard.tsx](../src/components/auth/auth-guard.tsx).

### P1 — Guard frontend hanya melindungi tampilan

Source `decideAccess` menyatakan keputusan akses berlaku untuk tampilan; otorisasi sebenarnya harus dilakukan Backend. `AuthGuard` juga meneruskan halaman tanpa pemeriksaan saat domain auth nonaktif. Jika konfigurasi salah terbawa ke rilis, panel dapat terlihat tanpa sesi; API tetap harus menolak akses di server.

**Saran:** wajibkan auth di environment rilis dan gagalkan konfigurasi produksi yang tidak aman. Uji 401/403, role lintas panel, serta ownership di Backend. Pisahkan dengan jelas mode demo dari mode operasional dan jangan gunakan data nyata di mode demo.

Rujukan: [auth-guard.tsx](../src/components/auth/auth-guard.tsx), [access.ts](../src/lib/auth/access.ts), [http.ts](../src/lib/api/http.ts).

### P2 — Sumber data dan hasil tindakan perlu transparan

Loading/error/empty state serta alert tersedia sebagai fondasi UX. Pengguna tetap perlu tahu apakah aksi disimpan ke mock atau server dan apakah konten berstatus draf, menunggu verifikasi, perlu revisi, terbit, atau dinonaktifkan. Pesan sukses tidak boleh memberi kesan publikasi nyata bila yang berubah hanya data simulasi.

**Saran:** pasang penanda sumber data konsisten; tampilkan status dan waktu perubahan; setelah approve/reject/publish, berikan hasil server, aktor, dan catatan revisi. Konfirmasi tindakan yang mengubah status publikasi. Pastikan penonaktifan berupa arsip/soft-hide sesuai aturan.

Rujukan: [async-state.tsx](../src/components/ui/async-state.tsx), [content-review-hub.tsx](../src/components/admin/content-review-hub.tsx), [content-status.ts](../src/lib/content-status.ts).

### P2 — Keputusan produk dan dokumentasi backend perlu dirapikan

Acuan rinci menetapkan Mentor/tim akademik membuat atau mengedit materi, Admin memverifikasi dan mengelola publikasi. Sebagian catatan lama menyebut Admin menambah/mengurangi materi. Status backend juga berbeda antar dokumen: handover menyebut endpoint panel belum terverifikasi, notulensi menyebut 65 tersedia, sedangkan laporan historis memeriksa backend/repository yang kemudian dikoreksi.

**Saran:** pakai aturan rinci sebagai aturan kerja sementara: Mentor menulis, Admin meninjau/mempublikasikan/menonaktifkan tanpa mengubah isi. Buat satu keputusan produk yang disetujui dan satu catatan status backend terbaru yang memuat branch, commit, URL, tanggal, serta tingkat bukti. Tandai laporan sebelumnya sebagai historis.

Rujukan: [project_context.md](./project_context.md), [PROJECT_HANDOVER_STATUS.md](./PROJECT_HANDOVER_STATUS.md), [LAPORAN_BACKEND_INTEGRATION_READINESS.md](./LAPORAN_BACKEND_INTEGRATION_READINESS.md).

### P2 — Responsif dan aksesibilitas belum teruji secara visual

Source menyediakan navigasi seluler, skip link, label form, dan fokus keyboard pada sebagian kontrol. Breakpoint, kontras, urutan fokus, overflow tabel ponsel, ukuran target sentuh, dan manajemen fokus modal belum bisa dipastikan tanpa mengakses dashboard dalam browser pada beberapa viewport.

**Saran:** lakukan review desktop dan ponsel; periksa tabel, filter, drawer, modal, fokus keyboard, status yang tak hanya bergantung pada warna, serta nama aksesibel tiap aksi ikon. Catat screenshot dan tingkat keparahan per halaman.

## 5. Hal yang sudah baik

- Bahasa navigasi dan halaman menggunakan bahasa Indonesia.
- Menu dikelompokkan menurut fungsi kerja dan dipisah per role.
- Shell menyediakan skip link, navigasi berlabel, pencarian menu, notifikasi, serta kontrol menu seluler.
- Tabel, badge status, modal, validasi, dan state loading/error/empty dibuat sebagai pola yang dapat digunakan ulang.
- Ada perhatian pada batas edit konten terbit, review konten, dan jadwal Mentor yang ditetapkan Admin.

Catatan ini dinilai dari source, bukan observasi visual halaman sesudah login.

## 6. Urutan penyelesaian yang disarankan

1. **P0 — Pastikan bukti backend:** konfirmasi repo/branch/commit, URL staging, health, CORS, akun uji, dan kontrak; selaraskan dokumentasi sebelum mengaktifkan domain API.
2. **P1 — Buktikan workflow Admin:** siswa/mentor, verifikasi/nonaktif, review dengan catatan, jadwal dan konflik; reload sesudah tiap perubahan.
3. **P1 — Buktikan workflow Mentor:** draf milik sendiri, pengajuan review, revisi, jadwal/profil sendiri, dan larangan mengubah konten terbit.
4. **P1 — Audit akses dan sumber data:** role lintas panel, 401/403, ownership, persistensi, serta label koneksi yang akurat.
5. **P2 — Review UI lintas ukuran dan aksesibilitas:** desktop/ponsel, keyboard, tabel, modal, validasi, empty/error state, dan konsistensi bahasa.
6. **P2 — Tutup kesiapan demo/rilis:** checklist acceptance per alur, bukti build/test oleh tim, data dan akun demo terisolasi, serta panduan presentasi.

## 7. Kriteria penerimaan MVP

- Admin dan Mentor dapat login dengan role yang benar; route tidak memberi akses lintas role.
- Halaman inti memakai environment backend yang disahkan atau diberi label simulasi yang jelas.
- Perubahan tersimpan setelah reload dan hanya terlihat/terubah oleh role yang berhak.
- Penolakan menyimpan catatan revisi; Mentor tidak dapat mengedit konten terbit; Admin mengelola status sesuai kewenangan tanpa mengubah isi soal.
- Jadwal dikelola Admin, konflik ditangani, dan Mentor hanya melihat jadwalnya.
- Loading, empty, error, sukses, dan sesi kedaluwarsa menyampaikan pesan yang dapat ditindaklanjuti.
- Uji lintas role dan review desktop/ponsel terdokumentasi.

## 8. Kesimpulan penguji

Fondasi UI dan pemisahan domain cukup matang untuk prototipe, serta pemahaman terhadap kurasi konten dan batas kewenangan mulai tercermin. Kekurangan terbesar bukan jumlah layar, melainkan **belum ada bukti memadai bahwa panel tersambung ke backend yang disepakati dan alur datanya konsisten setelah digunakan**. Kualitas visual dashboard secara menyeluruh serta perilaku responsif juga masih perlu divalidasi langsung.

Klaim presentasi yang aman saat ini: **“Prototipe dashboard Admin/Mentor dengan fondasi repository dan alur UI yang disiapkan untuk integrasi.”** Hindari klaim “terintegrasi penuh”, “API aktif”, atau “siap operasional” sampai kriteria MVP dibuktikan pada backend staging nonproduksi.
