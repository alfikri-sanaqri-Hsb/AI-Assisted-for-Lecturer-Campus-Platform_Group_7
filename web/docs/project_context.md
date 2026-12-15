1. Sebenarnya, Sahabat Alfary ingin menjadi apa dalam jangka panjang? C. Ekosistem pendidikan berbasis teknologi: mencakup pembelajaran, mentoring, analisis progres, rekomendasi AI, dan berbagai layanan pendidikan lainnya.

2. Siapa pengguna utama yang ingin dilayani terlebih dahulu? siswa yang akan dilayani adalah dia yang akan mengikuti UTBK-SNBT. Untuk sekarang, kami belum ada gambaran untuk melayani sekolah atau instansi tertentu.

3. Bagaimana alur seorang siswa sejak pertama kali bergabung sampai selesai mengikuti program? Siswa selalu dapat mengakses fitur aplikasi selama masih menggunakan aplikasi tersebut. Tidak ada jangkauan program atau target jangka penggunaan. Siklusnya Aplikasi - Daftar/Login - Pakai. Sesi mentoring digunakan untuk layanan kelas online yang akan berlangsung dengan via zoom/Gmeet. Akan tetapi, fitur pemesanan mentor dan fitur chat tetap berada di dalam aplikasi.

4. Bagaimana hubungan antara Admin, Mentor, dan Siswa? Akun Siswa tetap pengguna itu sendiri, tetapi data regist tetap berada dan dikelola admin. Penugasan Mentor akan tetap berada di bawah kendali mentor tersebut, mentor tetap akan dapat briefing dari admin atau pihak akademik admin untuk menyelesaikan tanggung jawabnya memberikan tugas atau pembelajaran intensif. Siswa dapat memiliki lebih dari satu mentor selagi jadwal yang disusun tidak bertabrakan, baik jadwal mentor maupun jadwal siswa. Materi belajar, untuk saat ini, belum ada pengelompokkan ataupun materi tertentu saja. Semua bisa mengakses soal atau materi yang diinginkan. Pemantauan dapat digunakan sebagai perkembangan akademik siswa setelah menjalani binaan dengan mentor, apakah siswa berkembang atau tidak setelah menjalani proses mentoring. Akhir program yang dimaksud di sini adalah ketika pengguna/siswa menghapus akunnya, data tersebut akan hilang, baik dari progress, materi, dan analisis AI tentang pengguna layaknya aplikasi pada umumnya.

5. Apa yang ingin diselesaikan Admin dan Mentor melalui dashboard web ini? Pertanyaan ini sangat penting untuk diajukan. Aku akan menjelaskan singkat mengenai gambarannya. Tugas dari Admin dan Mentor mungkin sedikit berbeda (berdasarkan diskusi kita sebelumnya), Admin mengelola dan memverifikasi soal dan Paket TryOut yang sudah disetor oleh mentor ataupun tim akademik lainnya (bisa disebut sebagai mentor untuk saat ini), Menambah dan Mengurangi materi sesuai kebutuhan, Mengecek Bank Soal dan Paket TryOut yang sudah dipublikasikan, dan lainnya. Sedangkan Mentor, juga sama, tetapi perbedannya adalah status upload yang memberikan informasi, seperti Terbit, Draf, dan Menunggu Verifikasi, Metode CRUD pada setiap draf yang sudah dibuat, dan lainnya.

6. Apakah Admin dan Mentor memiliki tingkat kewenangan yang berbeda? Tentu saja. Akan tetapi, perlu aku luruskan, admin tidak berwenang mengubah isi dari soal yang sudah diberikan. Tentu saja, hal ini melanggar hak cipta soal. Untuk Bank Soal dan Paket TryOut, mentor hanya boleh membuat atau mengedit ketika paket tersebut belum terbit. Ketika sudah terbit dan sudah ada di aplikasi, mentor hanya bisa meminta menghapus dan menarik kembali melalui admin jika disetujui. Untuk menu Jadwal, ini adalah tanggung jawab admin sepenuhnya.

7. Status Back-End saat ini masih berjalan, tetapi temanku tetap berprogress, sejauh yang diinformasikan, dia sedang mengintegrasikan penggunaan dari bank soal terlebih dahulu, seperti penggunaan teks atau langsung tempel gambar. Jika Mungkin, kita bisa melewatkannya dulu. Kita akan berfokus pada pekerjaan kita, agar tim Back-End yang menyesuaikan.

8. Siapa yang menentukan dan mengerjakan desain UI/UX? Bagian UI/UX ditentukan oleh semua tim (3 Orang). Aku memberikan gambaran rancangan kepadamu murni dari hasil eksekusiku sendiri (karena sebelumnya belum terpikirkan untuk merancang web admin & mentor). Keuntungannya adalah kita bisa lebih mengeksplor pada bagian ini. Timku menyerahkan tanggung jawab sepenuhnya kepadaku.

9. Apakah kamu memiliki target waktu untuk merilis versi pertama Web Admin & Mentor? Targetku pada awal bulan Desember 2026. Tidak perlu fitur lengkap (Bank Soal 200 paket, Tryout 120 Paket, 14 Mentor), cukup fitur utama yang berfungsi sepenuhnya.

10. Bagaimana pembagian tanggung jawab pengembangan AI antara tim Mobile, tim Web, dan tim backend? Tanggung Jawab AI sepenuhnya dipegang oleh Tim Back-End di Sahabat Alfary. Ketika tim lainnya memerlukan AI, bisa dikonsultasikan dan ditugaskan kepadanya.

 *Integrasi AI di dalam aplikasi*
Proyek ini akan mengintegrasikan AI di dalamnya. AI ini, nantinya, akan bekerja di dalam aplikasi siswa yang akan menganalisis pengguna selama menggunakan aplikasi tersebut. Analisisnya merupakan menganalisis kekuatan & kelemahan siswa, membuat prediksi berdasarkan progress siswa, dan lainnya (tambahkan jika ada). Sekali lagi, aku mengatakan bahwa aplikasi ini sedang dirancang oleh salah satu tim Sahabat Alfary yang bekerja di pengembangan Aplikasi Mobile. Jika urusan AI ini ada kaitannya dengan Web Admin & Mentor, kamu pastinya lebih mengetahui sebagai proyek manager tim.

Rancangan AI masih dalam rancangan konsep awal dan masih berdiskusi. Mengenai saranmu ke mana arah dari AI ini dibuat, sudah aku catat dan akan menjadi topik diskusi ketika nanti kami kembali berdiskusi tentang proyek. Tambahan, AI ini juga akan digunakan untuk menampilkan rekomendasi topik dan tips belajar seperti sebuah card yang akan diletakkan di dalam navigasi "Study" pada aplikasi Mobile nantinya. Rekomendasi topik akan diambil berdasarkan materi pembelajaran yang tersedia. Sedangkan, tips belajar (Seperti pomodoro, teknik berpindah tempat, dll.) akan di-generate oleh AI sesuai dengan hasil analisis kemampuan siswa.

**Sidebar & penjelasan**
Sidebar Dashboard Admin berisi: Utama (Dashboard), Pengguna (Siswa dan Mentor), Akademik (Materi pembeajaran, Bank Soal, Paket TryOut, dan Jadwal), Konten (Peninjauan Konten), Pengaturan (pengaturan), dan dibawahnya terdapat card Mode Pratinjau yang bisa langsung beralih ke Dashboard Mentor. Sedangkan, Sidebar Dashboard Mentor Berisi: Utama (Dashboard), Pengguna (Siswa Binaan), Akademik (Materi Pembelajaran, Bank Soal, Paket TryOut, dan Jadwal), Akun (Profil), dan dibawahnya juga terdapat Mode Pratinjau yang  bisa langsung beralih ke Dashboard Admin.

1. konten akademik hanya dilakukan oleh mentor atau tim akademik (sebut saja mentor untuk saat ini). Admin hanya memverifikasi dan mengelola publikasi.

2. Yang berhak membuat dan mengedit materi pembelajaran Tim Mentor dan Akademik saja. Tugas admin tetap sebagai verifikasi.

3. Jika konten ditolak, mentor dapat memperbaiki atau menghapusnya. Jika materi terindentifkasi sama dengan soal yang sudah ditolak, materi tersebut tetap tidak bisa dipublikasikan.

4. Apakah Admin boleh menonaktifkan konten yang sudah terbit tanpa mengubah isi aslinya? Tentu saja, karena hal tersebut adlaah tugas dari admin.

5. Siapa yang mengelola jadwal ketersediaan Mentor? Pengelolaan melalui admin juga, tetap dengan briefing dengan mentor melalui via online atau meeting.

6. mana yang wajib berfungsi pada awal Desember 2026? semuanya, tapi cukup fungsinya saja tidak perlu sempurna dan lengkap.

   | Fitur               | Kandidat fungsi utama                               |
   | ------------------- | --------------------------------------------------- |
   | Dashboard           | Ringkasan operasional yang menggunakan data relevan |
   | Pengguna            | Pengelolaan dan verifikasi akun siswa               |
   | Mentor              | Pengelolaan data mentor dan kewenangannya           |
   | Materi Pembelajaran | Pengelolaan materi yang tersedia bagi siswa         |
   | Bank Soal           | Pembuatan draf, verifikasi, dan publikasi           |
   | Paket Tryout        | Pengelolaan paket dan proses publikasi              |
   | Jadwal              | Pengelolaan jadwal akademik atau mentoring          |
   | Peninjauan Konten   | Pemeriksaan konten yang diajukan Mentor             |
   | Siswa Binaan        | Pemantauan siswa yang didampingi Mentor             |
   | Profil Mentor       | Pengelolaan informasi profil mentor                 |

# 1. Apa yang ingin aku buat?

Aku ingin membangun **Sahabat Alfary**, khususnya sebuah dashboard web untuk Admin dan Mentor pada platform pendidikan Sahabat Alfary.

Dashboard ini merupakan bagian dari ekosistem Sahabat Alfary yang berfokus pada pendidikan dan persiapan UTBK-SNBT. Dashboard tersebut bukan sekadar halaman web biasa, melainkan fondasi untuk sistem yang nantinya dapat digunakan oleh pihak pengelola dan mentor.

Ada satu hal penting: **kita sedang membangun dashboard Admin dan Mentor, bukan mengganti frontend siswa yang sudah ada.**

## Gambaran produk yang ingin dibangun

Secara konseptual, arsitekturnya seperti ini:

                 SAHABAT ALFARY
                       |
          +------------+------------+
          |                         |
          v                         v
   FRONTEND SISWA             WEB DASHBOARD
   (Sudah ada)                (Sedang dibangun)
                                    |
                          +---------+---------+
                          |                   |
                          v                   v
                       ADMIN               MENTOR
                    Dashboard            Dashboard
                          |                   |
                          +---------+---------+
                                    |
                                    v
                             Backend/API
                           (Integrasi nanti)
```

Diagram ini menggambarkan arah arsitektur yang kita tuju. Integrasi dan pemisahan hak aksesnya belum selesai diimplementasikan.

### Teknologi yang digunakan

Kita sudah memulai fondasi dashboard baru dengan:

| Komponen | Teknologi |
|---|---|
| Framework web | Next.js 16.4.2 |
| Bahasa pemrograman | TypeScript |
| UI | React 19.3.0 |
| Styling | Tailwind CSS 4 |
| Linting | ESLint |
| Struktur aplikasi | Next.js App Router |
| Direktori aplikasi baru | `web/` |

Pemilihan teknologi ini merupakan fondasi teknis. Kita belum membangun fitur dashboard secara lengkap.

### Bagaimana dengan proyek yang sudah ada?

Di repository Sahabat Alfary, terdapat frontend React berbasis Vite dalam direktori `client/`, serta kode backend di root repository.

Kita sudah menetapkan batasan penting:

- **`client/` tetap dipertahankan** dan tidak boleh diubah dalam pekerjaan dashboard ini.
- Backend di root repository tidak boleh diubah sembarangan.
- Aplikasi Next.js baru ditempatkan di direktori `web/`.
- Pengembangan dashboard harus dilakukan secara bertahap dan tidak boleh merusak aplikasi yang sudah ada.

Dengan demikian, kita memiliki ruang pengembangan baru tanpa harus membongkar proyek yang sudah berjalan.

---

# 2. Apa tujuan proyek ini?

Menurut pemahaman kita dari awal, tujuan proyek ini bukan hanya menghasilkan website yang terlihat bagus.

Ada beberapa tujuan yang perlu dibedakan.

### Tujuan pertama: menghasilkan dashboard yang benar-benar dapat digunakan

Kita ingin menghasilkan antarmuka web profesional yang dapat menjadi tempat kerja Admin dan Mentor.

Arah desain yang sudah kita tentukan adalah:
- Menggunakan bahasa Indonesia.
- Memiliki tampilan profesional dan bersih.
- Menggunakan dominasi warna biru muda dan putih.
- Menggunakan kartu dengan sudut membulat dan bayangan lembut.
- Mengutamakan pengalaman desktop, tetapi tetap responsif.
- Memisahkan pengalaman dan hak akses Admin dengan Mentor.

Ini merupakan arah desain awal, bukan berarti seluruh fitur dan desain final sudah ditentukan.

### Tujuan kedua: menyiapkan fondasi yang mudah dikembangkan

Kita tidak ingin seluruh data ditulis langsung di komponen antarmuka.

Sebaliknya, kita ingin menyiapkan lapisan data atau repository yang memungkinkan dashboard menggunakan data sementara terlebih dahulu, kemudian diintegrasikan dengan backend/API ketika sudah siap.

Gambaran sederhananya:

```text
Antarmuka Dashboard
        |
        v
Lapisan Repository
        |
        +----> Mock Data (tahap awal)
        |
        +----> Backend/API (tahap integrasi)
```

Dengan pendekatan ini, perubahan sumber data diharapkan tidak mengharuskan kita menulis ulang seluruh antarmuka.

Namun, lapisan repository tersebut masih merupakan arah arsitektur yang ingin kita capai, bukan fitur yang sudah selesai dibuat.

### Tujuan ketiga: menjaga agar pengembangan tidak merusak proyek yang ada

Ini sangat penting.

Kita sedang bekerja di dalam repository yang sudah memiliki kode aplikasi dan backend. Karena itu, setiap perubahan harus mempertimbangkan dampaknya terhadap bagian lain.

Kita tidak boleh asal memasang paket, mengganti konfigurasi root, menghapus direktori, atau melakukan perubahan besar hanya demi membuat dashboard baru berjalan.

### Tujuan keempat: menghasilkan fondasi yang siap dilanjutkan menuju target proyek

Target yang telah kita bahas adalah pengembangan bertahap dengan tenggat proyek pada bulan Desember.

Karena itu, kita perlu menjaga keseimbangan antara kualitas teknis, kebutuhan produk, dan waktu pengerjaan.

Kita tidak perlu mengaktifkan setiap fitur terbaru Next.js sejak hari pertama. Kita perlu memilih teknologi dan konfigurasi yang benar-benar mendukung kebutuhan proyek.

**Kesimpulannya: tujuan proyek adalah membangun dashboard Admin dan Mentor Sahabat Alfary yang profesional, terstruktur, aman dikembangkan, dan siap diintegrasikan dengan backend, tanpa merusak aplikasi yang sudah ada.**

---

# 3. Apa tugasku sebagai pemilik proyek?

Aku adalah pemilik proyek sekaligus orang yang menjalankan proses pengembangan di komputer lokalku.

Aku tidak harus mengetahui seluruh detail teknis sejak awal. Justru proses kita dirancang agar aku dapat mengambil keputusan secara bertahap sambil memahami apa yang sedang dibangun.

Tugasku meliputi:

1. **Menentukan kebutuhan produk.** Kamu yang paling mengetahui tujuan Sahabat Alfary dan kebutuhan orang-orang yang akan menggunakan dashboard.
2. **Menjalankan perintah di PowerShell.** Semua perintah lokal dijalankan olehmu, bukan olehku atau Claude.
3. **Mengirimkan hasil eksekusi.** Output terminal, pesan kesalahan, dan hasil pemeriksaan menjadi dasar evaluasi berikutnya.
4. **Menyetujui perubahan penting.** Perubahan terhadap konfigurasi, dependensi, arsitektur, atau file yang sensitif tidak boleh dianggap otomatis disetujui.
5. **Memvalidasi hasil.** Kamu dapat menjalankan aplikasi, melihat tampilannya, dan melaporkan apakah hasilnya sesuai dengan kebutuhan.
6. **Memberikan keputusan akhir.** Keputusan mengenai arah produk dan persetujuan implementasi tetap berada di tanganmu.

Aku tidak perlu menjalankan banyak perintah sekaligus tanpa memahami tujuannya. Kita akan memecah pekerjaan menjadi langkah-langkah yang bisa diverifikasi.

---s

# Notulensi & Kesepakatan Integrasi Tim — Sahabat Alfary

**Tanggal:** 28 November 2026  
**Agenda:** Sinkronisasi Kesiapan Backend, Kontrak API, Aturan Bisnis (RBAC), dan Rencana Integrasi Web & Mobile

---

## 1. Status Kesiapan & Tata Kelola API (Backend ↔ Frontend)

* **Kesiapan Lokal:** Server Backend sudah dapat dijalankan secara lokal oleh seluruh anggota tim.
* **Ketersediaan Endpoint:** Seluruh endpoint untuk role **Admin** dan **Mentor** sudah 100% tersedia (total **65 endpoint**), namun sebagian kode Backend masih menunggu proses *push* ke repositori GitHub. Tidak ada endpoint baru yang sedang dikerjakan; tim cukup mengikuti pembaruan dari GitHub.
* **Status Frontend Web:** Dashboard Web saat ini masih banyak menggunakan data *dummy/mock* dan perlu segera dihubungkan ke API Backend nyata.
* **Penyelarasan Kontrak:** Pihak Backend menyesuaikan struktur API dengan ketentuan tim Frontend.
* **Protokol Perubahan API:**
  * Pihak **Backend** bertanggung jawab penuh atas setiap perubahan kontrak API dan **wajib mengabari** tim Frontend.
  * Setiap perubahan *field* atau *endpoint* wajib disampaikan dengan menyertakan: **URL**, **HTTP Method**, dan **lokasi penempatan *field*** (Request Body / Query / Params / Response).
* **Pengujian Integrasi:** Pengujian integrasi antar-aplikasi (Web, Mobile, dan Backend) dilakukan secara mandiri oleh tim Sahabat Alfary.

---

## 2. Autentikasi, Otorisasi (RBAC), & Keamanan Sistem

### Autentikasi & Manajemen Sesi
* **Endpoint Login:** `POST /api/auth/login` mengembalikan data `id`, `email`, `token`, dan `role`.
* **Masa Berlaku Token:** Penanganan *logout* dan token kedaluwarsa menggunakan mekanisme *refresh token* dengan masa berlaku **7 hari**.
* **Status Akun Nonaktif:** Akun yang telah dinonaktifkan tidak dapat melakukan login kembali.

### Aturan Kontrol Akses (RBAC)
* Setiap endpoint wajib memeriksa `role` pengguna (`student`, `mentor`, atau `admin`).
* **Isolasi Role:**
  * Pengguna dengan role **Mentor** dilarang mengakses endpoint milik **Admin**.
  * Pengguna dengan role **Admin** dilarang mengakses endpoint yang khusus diperuntukkan bagi **Mentor**.

### Lapisan Perlindungan Data Siswa
Sistem Backend menerapkan 8 lapis keamanan berikut untuk melindungi data pengguna:
1. **Security Headers:** Memblokir serangan berbasis browser (XSS, Clickjacking, dll.).
2. **Rate Limiting:** Memblokir upaya serangan *brute-force*.
3. **CORS:** Membatasi akses hanya dari domain/origin Frontend resmi.
4. **Auth Middleware (JWT):** Mewajibkan pengguna terautentikasi sebelum mengakses resource.
5. **Role Middleware:** Memvalidasi hak akses sesuai peran (`student` / `mentor` / `admin`).
6. **Input Validator:** Melakukan sanitasi dan validasi terhadap seluruh data yang masuk.
7. **Password Hashing (bcrypt):** Menyimpan kata sandi dalam bentuk terenkripsi (tidak *plain text*).
8. **Parameterized Query:** Mencegah celah serangan SQL Injection.

---

## 3. Aturan Bisnis & Alur Fitur Utama

### Manajemen Akun (Admin & Mentor)
* Fitur **verifikasi dan penonaktifan akun** wajib berfungsi dengan baik.
* Fitur **pembuatan dan pengelolaan akun Mentor** wajib berfungsi.
* **Batasan Edit Profil Mentor oleh Admin:** Admin hanya dapat mengubah data profil Mentor pada saat tahap pendaftaran awal. Setelah terdaftar, perubahan profil hanya dapat dilakukan oleh Mentor yang bersangkutan.
* **Pengelolaan Profil Mandiri:** Mentor wajib dapat mengubah data profilnya sendiri.

### Manajemen Materi, Soal, & Paket Tryout
* **Alur Kerja Mentor:**
  * Mentor wajib dapat membuat, menyimpan (draf), dan mengajukan materi maupun soal.
  * Penyusunan dan publikasi paket tryout/konten wajib berfungsi.
  * Mentor dapat mengunggah gambar pendukung pada soal melalui fitur *upload* (bersifat opsional).
* **Alur Kurasi Admin:**
  * Admin wajib dapat menerima (*approve*) atau menolak (*reject*) konten yang diajukan.
  * Jika Admin menolak materi/konten, Mentor **wajib menerima catatan revisi** dari Admin.
  * Jika Admin menonaktifkan konten, data konten tersebut **tetap tersimpan** di database (soft-hide/archived, tidak terhapus permanen).
* **Penarikan Konten Terbit:** Jika konten sudah berstatus terbit, Mentor diperbolehkan mengajukan permohonan penarikan konten.

### Jadwal & Sesi Live Mentoring
* Admin wajib dapat membuat dan mengubah jadwal pembelajaran/mentoring.
* **Integrasi ke Aplikasi Siswa (Mobile):**
  * Jadwal mentoring tampil di aplikasi siswa pada menu navigasi **Mentor** dengan tombol **"Sesi Live"**.
  * Hanya siswa berbayar yang dijadwalkan oleh Admin yang dapat mengakses fitur *live class* tersebut.

### Sinkronisasi Data Lintas Platform (Web ↔ Mobile)
* **Struktur Materi:** Struktur data materi yang ditampilkan di aplikasi Mobile harus identik dengan struktur materi yang dibuat oleh Mentor di Web.
* **Progres Belajar Siswa:** Data progres terakhir siswa diambil dan dikelola oleh Backend dari aktivitas pengguna di aplikasi siswa.
* **Perilaku Saat Konten Diubah/Dihapus:** Jika Mentor mengubah atau menghapus konten yang sedang tayang, konten tersebut **tetap dapat diakses** oleh siswa untuk sementara waktu, dan pembaruannya baru akan diterapkan setelah sesi *maintenance* aplikasi dilakukan.

---

## 4. Perubahan Kesepakatan & Action Items (Tambahan dari Backend)

Berikut adalah daftar pembaruan fitur serta tugas teknis prioritas yang harus segera dieksekusi:

- [ ] **Penghapusan Fitur Siswa Binaan (Keputusan Tim):** Fitur manajemen/monitoring *siswa binaan* pada role Mentor resmi **dihapus** dari cakupan aplikasi *(menggantikan kesepakatan poin 18 & 23)*.
- [ ] **Hak Pembuatan Soal untuk Admin:** Menambahkan akses bagi **Admin** agar juga dapat membuat soal secara langsung di sistem.
- [ ] **Implementasi Halaman `/login` & Route Guard (Kritis):** Membuat halaman `/login` pada Frontend Web dan menutup akses langsung ke `/admin/*` serta `/mentor/*` bagi pengguna yang belum login.
- [ ] **Migrasi Data Ringkasan Dashboard:** Mengganti fungsi `getMentorSummary()` dan `getAdminSummary()` dari data *dummy* menjadi *fetch* langsung ke API Backend.
- [ ] **Migrasi Data Master Admin:** Mengganti seluruh variabel data statis (`MOCK_STUDENTS`, `MOCK_MENTORS`, `MOCK_ADMIN_MATERIALS`) menjadi *fetch* nyata ke endpoint `GET /api/admin/...`.
## Matriks izin final (9 Desember 2026)

Matriks ini menetapkan aturan produk; kapabilitas API yang belum memiliki route/kontrak tetap dinonaktifkan sampai Backend menyediakannya.

| Domain | Mentor / Tim Akademik | Admin | Kondisi integrasi |
| --- | --- | --- | --- |
| Akun siswa | — | Mengelola akun, verifikasi, status | Route siswa belum dikonfirmasi; aksi tulis dan data live belum tersedia di Web. |
| Akun Mentor | Mengelola profilnya sendiri | Mengelola akun dan izin; edit profil terbatas pada pendaftaran awal | Direktori dan pengaturan Mentor belum aktif pada API Web. |
| Materi | Membuat dan mengedit naskah milik sendiri; mengajukan review | Meninjau, menyetujui/menolak, menerbitkan, menonaktifkan; tidak menulis/mengubah naskah | Laporan Backend mengizinkan Admin POST materi, namun aturan produk ini lebih ketat. Backend perlu menolak authoring Admin. |
| Soal | Membuat dan mengedit naskah sendiri; mengajukan review | Boleh membuat soal baru; meninjau, menyetujui/menolak, menerbitkan, menonaktifkan; tidak mengedit naskah milik Mentor | Owner harus ditetapkan dari identitas token Backend, bukan authorId dari payload Frontend. |
| Paket tryout | Membuat/mengedit draf sendiri; mengajukan review dan penarikan konten terbit | Meninjau dan mengelola publikasi | Permohonan penarikan Mentor belum memiliki route Backend yang dikonfirmasi. |
| Jadwal | Membaca jadwal miliknya | Membuat dan mengubah jadwal | GET Admin/Mentor dan POST Admin dilaporkan; dukungan PUT/DELETE dan pemeriksaan konflik perlu konfirmasi kontrak. |
| Pengaturan dan audit | — | Mengelola pengaturan / melihat audit | Endpoint belum dikonfirmasi; domain tetap nonaktif. |

Identitas pemilik konten pada operasi API wajib berasal dari JWT dan pemeriksaan otorisasi Backend. Identitas author lokal hanya dipakai untuk demo.