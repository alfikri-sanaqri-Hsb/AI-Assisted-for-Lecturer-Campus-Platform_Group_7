# Laporan Perbaikan Temuan Uji 1 — Sahabat Alfary Web

**Tanggal:** 8 Desember 2026 (Asia/Jakarta)  
**Cakupan:** Frontend web/ saja. Tidak ada perubahan pada client/, source Backend, .env.local, atau file referensi sources/.

## A. Ringkasan

### Kondisi awal

- Branch feature/frontend-web, HEAD 0bbfb1b767cc83d60dc739e18ef0d6d56617985f.
- Working tree sudah berisi perubahan pengguna sebelum pekerjaan dimulai. Daftar awal dicatat pada bagian H dan dipertahankan.
- / masih menampilkan dua pilihan dashboard; /login sudah ada, tetapi hanya tampil jika domain auth aktif.
- Komponen menganggap rating, status, dan konten API selalu bertipe valid. Hal itu dapat memicu tiga error render yang dilaporkan.
- Adapter API menolak permintaan jadwal dan profil oleh Mentor sebelum request karena memeriksa role Admin. Adapter Mentor Tryout belum menerapkan kontrak dan mengembalikan error 501 secara lokal.
- API domain diatur per domain. Tidak ada domain data tambahan yang diaktifkan selama pekerjaan ini.

### Pekerjaan dan hasil

- / kini mengarahkan pengguna ke /login; login tunggal tetap menentukan tujuan berdasarkan role dari autentikasi.
- Header memakai nama profil tersimpan pada sesi atau email login, bukan identitas contoh. Nama profil yang berhasil disimpan diselaraskan ke sesi. Tombol Keluar kini berada di sidebar.
- Tampilan rating, badge status, dan ringkasan materi menangani string numerik, nilai kosong, dan tipe yang tidak sesuai. Ditambahkan test untuk kasus tersebut.
- Gate role pada operasi profil dan jadwal Mentor diperbaiki. Request tetap tidak dikirim sampai kontrak Backend terverifikasi.
- Runtime awal membuktikan Server Component dashboard memanggil API tanpa dapat membaca sessionStorage dan menerima SESSION_REQUIRED lokal. Kedua dashboard kini memuat data di Client Component setelah AuthGuard mengizinkan tampilan; halaman tanpa sesi tidak membuat request dashboard.
- Search global dan notifikasi tetap berstatus nonaktif karena dukungan API/kebutuhan operasionalnya belum ditemukan. Bank soal sudah memiliki aksi Admin untuk membuat, memeriksa, menyetujui, menerbitkan, dan menonaktifkan; aturan melarang Admin mengubah naskah soal milik Mentor tetap dijaga.

### Kesimpulan

Perbaikan Frontend yang didukung source dan kontrak yang tersedia telah diterapkan. Semua 14 temuan dicatat di bawah. Integrasi data Mentor, sesi runtime dengan akun uji, serta operasi CRUD API belum dapat diklaim berhasil karena kontrak Backend dashboard tidak tersedia/terverifikasi pada checkout ini. Tidak ada commit dibuat.

## B. Status seluruh 14 temuan

| No. | Temuan | Klasifikasi | Penyebab | Tindakan | Status |
|---:|---|---|---|---|---|
| 1 | / menampilkan dua kartu Admin/Mentor; login sebaiknya menjadi halaman utama | Frontend | src/app/page.tsx merender portal pilihan, sedangkan autentikasi dan role sudah berada di /login | Root sekarang redirect ke /login; halaman login tidak lagi redirect kembali ke root saat sakelar auth mati. Tidak ada pilihan role manual; tujuan login tetap berdasarkan response auth | **Selesai** |
| 2 | Akun pengujian aman | Belum ada cacat yang dilaporkan | Ini hasil pemeriksaan sebelumnya, bukan bug source. Tidak ada kredensial atau response runtime yang disertakan dalam temuan | Tidak mengubah alur akun. Nilai rahasia tidak dimasukkan ke laporan | **Selesai — tidak ada perubahan diperlukan** |
| 3 | Login Admin dan Mentor aman | Frontend; Backend runtime belum terverifikasi | Source login menerima role dari response auth dan memilih dashboard lewat ROLE_META; tidak ada role manual. Uji staging sebelumnya tidak menyediakan response terbaru | Mempertahankan alur dan proteksi; suite auth tetap dijalankan. Tidak mengklaim login server berhasil pada sesi ini | **Sebagian — source/test terverifikasi, runtime Backend belum** |
| 4 | RBAC aman | Frontend + Backend | AuthGuard membatasi tampilan berdasarkan role sesi; adapter juga punya pemeriksaan role. Otorisasi server tidak dapat dibuktikan dari frontend dan source Backend tidak tersedia di checkout | Memperbaiki gate lokal Jadwal/Profil agar role Mentor tidak salah ditolak. Tidak melemahkan proteksi Admin/Mentor. Backend RBAC tetap perlu diuji dengan akun masing-masing | **Sebagian — source/test terverifikasi, Backend belum** |
| 5 | Refresh aman | Frontend + Backend | Sesi disimpan di sessionStorage; browser dapat membacanya setelah refresh, tetapi Server Components tidak dapat membacanya. Refresh token Backend tidak dapat disimpulkan dari source frontend | Mempertahankan session store dan route guard client. Dokumentasi tidak mengklaim proteksi server-side. Uji browser lintas sesi belum dilakukan | **Sebagian — unit test; runtime login/refresh belum** |
| 6 | Pengujian session belum diketahui | Frontend + Backend | Tidak ada prosedur/hasil runtime pada temuan. Implementasi menggunakan key alfary.session di sessionStorage; token tanpa exp tetap harus diputuskan Backend | Prosedur dan hasil aktual dicatat pada bagian F. Test unit mencakup set/get, sesi rusak/kedaluwarsa, clear, dan notifikasi perubahan sesi | **Sebagian — unit test lulus; staging diblokir** |
| 7 | Mentor Admin gagal rating.toFixed; Paket Tryout Admin gagal toLowerCase; Review Admin gagal slice; Mentor Tryout/Jadwal/Profil menampilkan “Peran tidak memiliki akses…” | Frontend untuk crash dan gate yang terbukti; Backend/kontrak belum dapat dipastikan untuk request runtime | rating diasumsikan number; StatusBadge memanggil toLowerCase() tanpa menerima status kosong; service review memanggil m.content.slice() tanpa validasi. Source API tidak memetakan DTO untuk domain ini. Adapter Jadwal/Profil meminta role Admin walau dipakai halaman Mentor. Adapter Tryout sendiri menolak operasi dengan 501 karena kontrak belum dipetakan. Tidak ada request/response runtime yang tersedia | Formatter menerima rating number/string; status kosong tampil netral; ringkasan review memakai summary/content yang benar-benar berupa string atau pesan fallback. Gate Jadwal/Profil diubah menjadi pemeriksaan Mentor lalu kontrak yang belum diverifikasi berhenti lokal dengan 501. Tidak mengarang mapper/endpoint untuk data lain | **Sebagian — crash dan gate lokal diperbaiki; payload/endpoint runtime belum terverifikasi** |
| 8 | Search global dan tombol notifikasi tidak berfungsi | Belum didukung scope/API | Kontrol header memang disabled; tidak ditemukan kontrak pencarian global atau notifikasi pada dokumen/source yang tersedia. Pencarian pada tabel fitur sudah tersedia terpisah | Tidak menambahkan interaksi palsu atau mengaktifkan domain lain; header tetap jelas nonaktif sampai ada dukungan yang disepakati | **Selesai untuk kondisi saat ini — menunggu kebutuhan/kontrak** |
| 9 | Identitas profil header masih “Pengguna Contoh Administrator (contoh)” | Frontend | AppShell menampilkan ROLE_META.sampleUser, bukan identitas sesi | Header memakai displayName sesi atau email autentikasi dan label role. Tidak lagi memakai nama contoh | **Sebagian — identitas header diperbaiki; nama profil Backend belum dapat dibaca** |
| 10 | Tombol logout sebaiknya berada di sidebar | Frontend | Tombol logout sebelumnya berada di header | Tombol Keluar dipindah ke bagian bawah sidebar dan tetap memanggil authService.logout() sebelum redirect ke /login | **Selesai** |
| 11 | Apakah error poin 7 berasal dari Frontend atau Backend? | Frontend + Backend | Tiga exception terjadi pada operasi tampilan Frontend yang mengasumsikan tipe/field selalu ada. Namun, apakah response Backend memang mengirim string rating, status kosong, atau tanpa content tidak bisa dibuktikan tanpa payload. Pesan akses saja tidak membuktikan 403 Backend | Memperbaiki titik render Frontend yang terbukti. Untuk akses Jadwal/Profil, source gate Frontend yang keliru telah diperbaiki. Request/response HTTP aktual dicatat “tidak tersedia”, bukan diatribusikan ke Backend | **Sebagian — penyebab source lokal dibuktikan; asal payload/403 runtime belum** |
| 12 | Admin juga dapat menambahkan materi | Bertentangan dengan kesepakatan produk yang tersedia | Catatan proyek menyatakan konten akademik dibuat Mentor/Tim Akademik, sementara Admin memverifikasi dan mengelola publikasi. Tabel README API menyebut kebutuhan endpoint, tetapi secara eksplisit bukan bukti endpoint tersedia | Tidak menambah hak buat materi Admin atau payload API tanpa kontrak/keputusan yang konsisten. Mentor tetap pemilik alur draft dan pengajuan review; Admin tetap kurator | **Terblokir — perlu keputusan pemilik produk/kontrak Backend** |
| 13 | Bank soal tidak memiliki CRUD dan status tidak dapat diperiksa | Frontend; API Backend belum terverifikasi | Source halaman Admin sudah memiliki aksi buat, detail, approve, reject, publish, dan deactivate dengan reload daftar. Admin tidak boleh edit/hapus naskah Mentor; Mentor memiliki edit/hapus terbatas pada draft/ditolak di halaman authoring. Perubahan pada Mock tersimpan pada repository simulasi, bukan bukti integrasi API | Mempertahankan kewenangan tersebut dan badge status setelah reload. Tidak menambah edit/hapus Admin yang melanggar aturan bisnis. Menambah pengujian nilai status yang hilang; CRUD/staging API tidak diklaim | **Selesai di source/mock sesuai role; runtime API terblokir kontrak** |
| 14 | Perubahan nama profil tidak tampil | Frontend + Backend | Header memakai nama contoh terpisah dari halaman profil. Sesi auth awal hanya memiliki id, email, token, dan role; adapter profil lama memeriksa Admin dan memakai path yang tidak dibuktikan | Nama yang berhasil disimpan kini disinkronkan ke sessionStorage dan subscriber header. Halaman memakai ID sesi Mentor saat tersedia. Adapter tidak mengirim request profil sampai path/payload Backend dikonfirmasi | **Sebagian — sinkronisasi sesi/source selesai; penyimpanan profil API terblokir** |

## C. Perubahan source code dari pekerjaan ini

- web/src/app/page.tsx, web/src/app/login/page.tsx — menjadikan login pintu utama.
- web/src/app/admin/dashboard/page.tsx, web/src/app/mentor/dashboard/page.tsx — memakai connection() sebelum pembacaan mock repository yang menggunakan waktu, agar production build tidak gagal saat prerender.
- web/src/components/auth/session-identity.tsx, web/src/components/layout/app-shell.tsx, web/src/components/auth/logout-button.tsx — identitas header dari sesi/email, logout di sidebar.
- web/src/lib/auth/session.ts, web/src/components/auth/auth-guard.tsx, web/src/components/auth/login-form.tsx, web/src/components/mentor/profile-view.tsx — simpan nama tampilan setelah penyimpanan profil berhasil, berlangganan perubahan sesi, dan gunakan ID Mentor sesi bila tersedia.
- web/src/components/admin/mentor-management.tsx, web/src/components/dashboard/admin-management-section.tsx, web/src/lib/format.ts — rating aman untuk nilai angka dan string numerik; nilai tidak valid diberi placeholder netral.
- web/src/components/ui/data-table/status-badge.tsx, web/src/components/ui/data-table/content-status-badge.tsx, web/src/services/content-review-service.ts — status dan ringkasan konten tidak mengasumsikan field API selalu tersedia.
- web/src/repositories/api/api-adapter.ts — pemeriksaan role Jadwal/Profil sesuai role Mentor, sambil menahan request yang endpoint/payload-nya belum terverifikasi.
- Test baru: web/src/lib/format.test.ts, web/src/components/ui/data-table/status-badge.test.ts, web/src/services/content-review-service.test.ts; web/src/lib/auth/session.test.ts dan web/src/repositories/api/api-adapter.test.ts diperbarui.

Perubahan sebelum pekerjaan dimulai pada student-management, pagination, HTTP client, DTO siswa, serta laporan Day 1–10 tidak ditimpa. Daftar lengkap perubahan awal dan akhir ada pada bagian H.

## D. Hasil pengujian

### 1. Source-verified

- / mengarahkan ke /login; LoginForm memilih dashboard sesuai role hasil autentikasi dan tidak menyediakan pilihan role manual.
- Route Admin/Mentor memakai AuthGuard; keputusan ini berjalan di Client Component karena session disimpan di sessionStorage. Ini bukan route guard server-side.
- Session store menolak struktur sesi rusak dan menghapus token JWT yang sudah kedaluwarsa menurut klaim exp. Respons API 401 membersihkan sesi dan mengarahkan ke login melalui handler HTTP yang ada.
- Adapter API tetap sakelar per domain. Tidak ada sakelar seluruh domain yang diaktifkan sebagai bagian perbaikan.
- API access Mentor untuk jadwal/profil tidak lagi ditolak oleh pemeriksaan role lokal yang salah, tetapi operasi tidak mengirim request karena kontraknya belum dapat diverifikasi.
- Aksi Admin bank soal memeriksa/mengubah status lewat service lalu memuat ulang data. Mock repository bukan bukti integrasi Backend.

### 2. Test-verified

| Pemeriksaan | Hasil |
|---|---|
| npm test -- --reporter=dot | Lulus: 14 file, 115 test. Ada peringatan konfigurasi Vite configLoader: native; bukan kegagalan test. |
| npm run lint | Lulus, tanpa error/warning ESLint. |
| npx tsc --noEmit --incremental false | Lulus. |
| npm run build | Lulus: Next.js 16.4.6, 21 route; dashboard menjadi halaman statis dengan pemuatan data client-side. |
| git diff --check | Gagal pada trailing whitespace lama web/docs/project_context.md:204 (Tanggal: 28 November 2026 dengan dua spasi). File tersebut sudah berubah sebelum pekerjaan ini dan tidak disentuh untuk mempertahankan perubahan pengguna. |

Test baru membuktikan rating angka/string/invalid, status nullish/tipe tidak sesuai, ringkasan materi yang kehilangan content, perubahan sesi, serta tidak adanya request API untuk operasi Mentor yang kontraknya belum disahkan.

### 3. Runtime-verified

- Production build lokal dijalankan di http://localhost:3210.
- Di browser, membuka / berakhir di /login.
- Request langsung tanpa sesi ke /admin/dashboard dan /mentor/dashboard mengembalikan halaman penjaga “Memeriksa sesi…” (HTTP 200); konten dashboard/data tidak dirender server-side. /login mengembalikan HTTP 200. Log server tidak menunjukkan SESSION_REQUIRED ketika kedua dashboard diminta.
- Login Admin/Mentor, refresh setelah login, hapus session storage melalui DevTools, token invalid/expired terhadap server, request 401/403, serta CRUD API tidak diuji runtime pada sesi ini.
- Host pada .env.local saat ini adalah ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app, bukan host staging Sahabat Alfary yang dapat diverifikasi. Lookup DNS berhasil, tetapi tidak ada variabel STAGING_ADMIN_* atau STAGING_MENTOR_* yang tersedia. Tidak ada kredensial yang dikirim dan tidak ada endpoint pada host tersebut yang dipanggil.

## E. Temuan Backend dan bukti request/response

Checkout yang dapat diperiksa berisi frontend web/; source Backend untuk operasi dashboard tidak tersedia. sources/API.md berisi kontrak aplikasi siswa, bukan kontrak CRUD Admin/Mentor. Tabel pada web/README.md diberi label sebagai kebutuhan frontend yang masih perlu disepakati, bukan daftar endpoint terverifikasi.

| Area | Bukti yang ada | Request/response runtime | Yang dibutuhkan dari Backend |
|---|---|---|---|
| Daftar Mentor | Komponen membaca rating sebagai angka; adapter API memberi tipe Mentor tanpa mapper response. | Tidak ada request dibuat; tidak ada payload aktual. | Contoh response GET /admin/mentors dan tipe rating, termasuk kebijakan nilai kosong. |
| Paket Tryout Admin | Badge lama memanggil status.toLowerCase(); response bertipe langsung sebagai TryoutPackage. | Tidak ada response aktual/status HTTP. | Response resmi daftar paket beserta field status yang wajib/nullable dan enum transisinya. |
| Peninjauan Materi | Service review memakai summary atau content.slice; belum ada mapper DTO materi API. | Tidak ada response aktual. | Nama field konten/ringkasan dan aturan nullability untuk daftar materi. |
| Tryout Mentor | Adapter menghasilkan 501 CONTRACT_NOT_IMPLEMENTED sebelum jaringan karena daftar/payload Mentor belum dipetakan. | Tidak ada request ke Backend. | Endpoint daftar milik Mentor, CRUD draf, submit/review, withdrawal, ownership, dan bentuk response. |
| Jadwal Mentor | Source sebelumnya menghasilkan 403 ROLE_FORBIDDEN di Frontend karena requireRole("admin"); sekarang pemeriksaan role menerima Mentor lalu mengembalikan 501 kontrak belum diverifikasi. | 403 tersebut berasal dari Frontend lokal, bukan response HTTP; tidak ada request/response Backend. | Endpoint baca jadwal milik Mentor, method, parameter ID, response, dan role yang diizinkan. |
| Profil Mentor | Source sebelumnya menghasilkan 403 Frontend lokal karena method service memanggil adapter dengan role Mentor tetapi adapter mewajibkan Admin. Kini role check Mentor diterima; endpoint/payload belum dipanggil. | Tidak ada response HTTP. | Endpoint profil self-service, field update, response, dan aturan akses. |

Pesan 403 yang pernah terlihat pada UI tidak cukup untuk menyimpulkan Backend menolak. Di source yang dapat diperiksa, penolakan Jadwal/Profil berasal dari guard Frontend; untuk Tryout, adapter berhenti dengan 501 lokal. Hanya log jaringan aktual yang dapat mengubah klasifikasi tersebut.

## F. Pengujian session

### Prosedur runtime yang perlu dilakukan saat akun dan staging Sahabat Alfary tersedia

1. Login memakai akun uji Admin tanpa menyalin password/token ke log. Pastikan halaman menuju Dashboard Admin.
2. Di DevTools Application → Session Storage, pastikan key alfary.session tersedia; jangan salin atau membagikan nilainya.
3. Refresh dashboard. Pastikan sesi masih dikenali dan data/guard memuat ulang sesuai desain.
4. Hapus key sesi dari Session Storage, lalu refresh route terlindungi. Pastikan pengguna diarahkan ke /login.
5. Ulangi login dengan akun Mentor, pastikan menuju Dashboard Mentor, dan pastikan route Admin lintas role tidak dapat dibuka.
6. Gunakan token fixture kedaluwarsa untuk menguji pembersihan lokal; untuk token tidak valid yang ditolak server, pastikan response 401 menghapus sesi dan redirect. Jangan menaruh token di laporan.

### Hasil aktual sesi ini

- Unit test session lulus, termasuk set/get, format rusak, role salah, token kedaluwarsa, storage tidak tersedia, clear, dan subscriber perubahan sesi.
- Browser tanpa sesi pada production build diarahkan dari /admin/dashboard ke /login.
- Login nyata, persistensi setelah login, hapus storage melalui DevTools, token tidak valid terhadap Backend, serta 401/403 tidak dijalankan karena konfigurasi yang tersedia tidak mengidentifikasi staging Sahabat Alfary dan tidak menyediakan akun uji.
- Session disimpan di sessionStorage; tidak ada klaim bahwa Server Components dapat membaca token atau melakukan proteksi server-side.

## G. Risiko dan blocker

1. **Kontrak Backend Admin/Mentor belum ada pada materi yang dapat diverifikasi.** Diperlukan response contoh/kontrak tertulis untuk mentor, materi, tryout, jadwal, profil, role, dan status.
2. **Target API lokal belum terverifikasi sebagai Sahabat Alfary.** Host di .env.local tampak merujuk deployment proyek lain; file konfigurasi tidak diubah. Minta base URL API Sahabat Alfary yang benar sebelum menguji kredensial atau operasi data.
3. **Akun uji tidak tersedia sebagai variabel staging.** Login Admin/Mentor dan siklus refresh/401/403 harus diuji ulang setelah host dan akun uji dikonfirmasi.
4. **Permintaan Admin membuat materi bertentangan dengan catatan pembagian kerja proyek.** Perlu keputusan bisnis tertulis sebelum membuka hak tersebut atau mengubah service/API.
5. **Search global dan notifikasi belum mempunyai kontrak/kebutuhan yang jelas.** Keduanya tetap nonaktif; pencarian lokal tabel tetap tersedia.
6. **git diff --check masih gagal pada trailing whitespace lama di web/docs/project_context.md:204.** Dibiarkan agar perubahan lokal awal tetap utuh.

## H. Kondisi Git

### Baseline sebelum pekerjaan

- Branch: feature/frontend-web
- HEAD: 0bbfb1b767cc83d60dc739e18ef0d6d56617985f
- Tracked modified: web/docs/project_context.md, web/src/app/login/page.tsx, web/src/components/admin/student-management.tsx, web/src/components/auth/login-form.tsx, web/src/components/ui/data-table/data-table.tsx, web/src/lib/api/http.test.ts, web/src/lib/api/http.ts, web/src/repositories/api/api-adapter.ts, web/src/repositories/interfaces.ts, web/src/services/index.ts, web/src/services/student-service.ts, web/src/types/index.ts, web/src/types/student.ts.
- Untracked: laporan LAPORAN_AUDIT_DAY1.md, LAPORAN_AUDIT_DAY2.md, LAPORAN_AUDIT_DAY3.md, LAPORAN_AUDIT_M7_READINESS.md, LAPORAN_DAY10_RUNTIME_INTEGRATION.md, LAPORAN_DAY4_API_CONTRACT_BLUEPRINT.md, LAPORAN_DAY5_API_ADAPTER_FOUNDATION.md, LAPORAN_DAY6_PAGINATION_DASHBOARD_PREPARATION.md, LAPORAN_DAY7_STUDENT_LIST_INTEGRATION_PREPARATION.md, LAPORAN_DAY8_STUDENT_RUNTIME_VERIFICATION.md, LAPORAN_DAY9_REGRESSION_FINAL_READINESS.md, LAPORAN_STAGING_CONFIGURATION.md; serta web/src/components/admin/student-management.test.ts, web/src/components/ui/data-table/data-table.server-pagination.test.ts, web/src/repositories/api/api-adapter.test.ts, web/src/repositories/api/student-list-dto.test.ts, web/src/repositories/api/student-list-dto.ts, web/src/services/admin-dashboard-contract.test.ts, web/src/services/admin-dashboard-contract.ts, web/src/types/pagination.ts.

### Kondisi setelah pekerjaan

- Branch tetap feature/frontend-web; HEAD tetap 0bbfb1b767cc83d60dc739e18ef0d6d56617985f.
- Perubahan awal tracked/untracked di atas tetap ada. Perubahan source tambahan pada pekerjaan ini tercatat di bagian C; test/laporan baru masing-masing berupa file baru.
- git status tidak menunjukkan perubahan pada client/, Backend, atau .env.local.
- Tidak ada commit baru.

