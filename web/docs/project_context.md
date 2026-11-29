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

---