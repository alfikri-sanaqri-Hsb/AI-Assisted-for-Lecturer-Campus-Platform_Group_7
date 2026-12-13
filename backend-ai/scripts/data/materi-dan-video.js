// Materi belajar (2 per subtes, 14 total) dan video referensi.
// Isi materi ditulis ulang oleh asisten AI (contoh dan angka sudah diubah). Perlu dicek sebelum dipakai resmi.
// subject HARUS sama dengan nama subtes supaya muncul di filter per subtes.

const materials = [
  {
    subject: 'Penalaran Umum',
    title: 'Analisis Kesesuaian Bacaan',
    description: 'Cara menilai pernyataan benar, salah, tidak dapat dinilai, atau mungkin benar berdasarkan teks.',
    estimated_minutes: 20,
    sort_order: 1,
    content: `Inti: jawaban harus terikat pada teks. Jangan memakai pengetahuan di luar bacaan.

Empat status pernyataan:
1. Pasti benar: sama artinya dengan teks atau turunan logis langsung.
2. Pasti salah: bertentangan dengan teks (negasi, angka berbeda, sebab-akibat terbalik).
3. Tidak dapat dinilai: membahas hal yang tidak disinggung teks.
4. Mungkin benar: berupa asumsi atau prediksi, memakai kata dapat, berpotensi, kemungkinan.

Jebakan yang sering muncul:
- Kuantor berlebih: "sebagian" diubah menjadi "semua".
- Sebab-akibat dibalik.
- Data tertukar antara persentase dan nominal.
- Klaim eksklusif palsu: menambahkan kata "hanya" atau "satu-satunya".

Langkah cepat (target di bawah 90 detik per soal):
1. Baca pertanyaan dulu, cari tahu yang diminta: pasti benar, pasti salah, atau tidak dapat dinilai.
2. Tandai kata kunci setiap opsi.
3. Cari kalimat di teks yang memuat kata kunci tersebut.
4. Coret opsi yang memakai kata mutlak tanpa dasar.`,
  },
  {
    subject: 'Penalaran Umum',
    title: 'Penalaran Induktif dan Deduktif',
    description: 'Pola bilangan, silogisme, kesimpulan sah, dan analogi.',
    estimated_minutes: 20,
    sort_order: 2,
    content: `Penalaran deduktif: dari aturan umum ke kesimpulan khusus.
- Semua A adalah B. X adalah A. Maka X adalah B.
- Jika P maka Q. Q tidak terjadi. Maka P tidak terjadi (sah).
- Jika P maka Q. Q terjadi. Maka P belum tentu terjadi (tidak sah).

Penalaran induktif: dari beberapa contoh menuju pola atau kesimpulan umum. Kesimpulannya berupa kemungkinan, bukan kepastian.

Pola bilangan yang sering keluar:
- Tambah bertingkat: 2, 5, 10, 17, 26 (selisih 3, 5, 7, 9).
- Kali tetap: 3, 6, 12, 24 (kali 2).
- Kuadrat: 1, 4, 9, 16.
- Bilangan prima: 2, 3, 5, 7, 11, 13.

Analogi: cari hubungan antara pasangan pertama, lalu terapkan ke pasangan kedua. Contoh: penulis : buku = pelukis : lukisan.`,
  },
  {
    subject: 'Pengetahuan dan Pemahaman Umum',
    title: 'Reduplikasi dan Afiksasi',
    description: 'Kata ulang, imbuhan, dan kaidah peluluhan K-P-T-S.',
    estimated_minutes: 25,
    sort_order: 1,
    content: `Reduplikasi (kata ulang):
- Dwilingga: utuh, contoh buku-buku, rumah-rumah.
- Dwipurwa: suku pertama diulang dengan e pepet, contoh laki menjadi lelaki.
- Dwilingga salin suara: bunyi berubah, contoh sayur-mayur, bolak-balik.
- Reduplikasi semu: contoh kupu-kupu, laba-laba.

Makna gramatikal:
- Jamak: buku-buku.
- Saling: bersalam-salaman.
- Menyerupai: kebarat-baratan.
- Intensitas: baik-baik.
- Santai: duduk-duduk.

Gabungan kata: hanya unsur pertama yang diulang. Contoh: rumah sakit menjadi rumah-rumah sakit.

Peluluhan K-P-T-S pada meN- dan peN-:
- Luluh jika huruf kedua kata dasar vokal: kaji menjadi mengaji, pesona menjadi memesona.
- Tidak luluh jika huruf kedua konsonan: klasifikasi menjadi mengklasifikasi.

Konfiks (ke-...-an, per-...-an) melekat serentak. Imbuhan gabung dilepas bertahap.`,
  },
  {
    subject: 'Pengetahuan dan Pemahaman Umum',
    title: 'Ejaan Baku dan Kosakata',
    description: 'Bentuk baku, sinonim, antonim, dan padanan kata asing.',
    estimated_minutes: 15,
    sort_order: 2,
    content: `Kata baku mengikuti KBBI. Contoh:
- analisa menjadi analisis
- resiko menjadi risiko
- apotik menjadi apotek
- mikir menjadi berpikir atau pikir
- udah menjadi sudah

Sinonim dan antonim:
- Sinonim: ide, gagasan, pikiran.
- Antonim: optimis lawan pesimis, hemat lawan boros.

Padanan istilah asing: feedback menjadi umpan balik. Gunakan padanan baku dalam tulisan formal.

Peribahasa yang sering keluar: air beriak tanda tak dalam (banyak bicara tanda tidak berisi).`,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Tanda Baca (EYD V)',
    description: 'Titik, koma, titik koma, titik dua, tanda hubung, tanda pisah, dan petik.',
    estimated_minutes: 25,
    sort_order: 1,
    content: `Tanda titik: akhir pernyataan. Pemisah ribuan: 1.250. Waktu memakai titik dua: 07:30:15.

Tanda koma:
- Pemerincian tiga unsur atau lebih: buku, pensil, dan penghapus.
- Wajib setelah anak kalimat di depan: Karena hujan, pertandingan ditunda.
- Tidak boleh memisahkan subjek dan predikat: Siswa yang rajin pasti lulus.
- Wajib setelah konjungsi antarkalimat: Oleh karena itu, kita harus belajar.

Titik koma: memisahkan kalimat setara, Ayah mengurus kebun; Ibu memasak.

Titik dua: setelah pernyataan lengkap yang diikuti pemerincian. Jangan dipakai bila perincian melengkapi kalimat, misalnya "Mereka memerlukan kursi dan meja".

Tanda hubung: se-Indonesia, peringkat ke-1, tahun 1990-an.
Tanda pisah: rentang dengan spasi, tanggal 5 — 10 April.

Petik ganda: judul puisi "Aku". Petik tunggal: makna kata daerah atau asing.`,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Kalimat Efektif',
    description: 'Hemat kata, subjek dan predikat jelas, dan pilihan kata yang tepat.',
    estimated_minutes: 20,
    sort_order: 2,
    content: `Kalimat efektif adalah kalimat yang jelas, hemat, dan logis.

Ciri kalimat efektif:
- Subjek dan predikat jelas: "Rapat itu membahas anggaran", bukan "Dalam rapat itu membahas anggaran".
- Tidak mubazir: "para hadirin sekalian" dan "bersama-sama bekerja sama" berlebihan.
- Tidak ada predikat ganda.
- Memakai ragam formal: "hendak menanyakan", bukan "mau nanya".

Latihan: ubah kalimat panjang menjadi kalimat pendek tanpa mengubah makna.
Contoh: "Dalam hal ini saya akan mencoba menjelaskan" menjadi "Saya akan menjelaskan".`,
  },
  {
    subject: 'Pengetahuan Kuantitatif',
    title: 'Persamaan Aljabar dan Kuadrat',
    description: 'Persamaan linear dan kuadrat, pemfaktoran, rumus ABC, diskriminan, dan Vieta.',
    estimated_minutes: 30,
    sort_order: 1,
    content: `Persamaan kuadrat umum: ax² + bx + c = 0 dengan a ≠ 0.

Cara mencari akar:
1. Pemfaktoran: cari p dan q yang p + q = b dan p × q = a × c.
2. Melengkapkan kuadrat: pindahkan c, tambahkan (b/2a)² ke kedua ruas.
3. Rumus ABC: x = (−b ± √D) / 2a, dengan D = b² − 4ac.

Diskriminan D:
- D > 0: dua akar real berbeda.
- D = 0: dua akar real kembar.
- D < 0: tidak ada akar real.

Teorema Vieta:
- Jumlah akar = −b/a.
- Hasil kali akar = c/a.
- Persamaan baru dengan akar α dan β: x² − (α + β)x + αβ = 0.

Contoh: x² − 5x + 6 = 0 memiliki akar 2 dan 3.`,
  },
  {
    subject: 'Pengetahuan Kuantitatif',
    title: 'Eksponen: Sifat Dasar',
    description: 'Sifat perkalian, pembagian, pangkat negatif, dan pangkat pecahan.',
    estimated_minutes: 15,
    sort_order: 2,
    content: `Sifat-sifat eksponen (a dan b bilangan real, m dan n bilangan bulat):
- a^m × a^n = a^(m+n)
- a^m : a^n = a^(m−n)
- (a^m)^n = a^(m×n)
- a^0 = 1 (a ≠ 0)
- a^(−n) = 1 / a^n
- a^(1/2) = √a
- a^(m/n) = (√[n]a)^m

Contoh: 2³ × 2² = 2⁵ = 32. 2⁻³ = 1/8. 81^(1/2) = 9. 4^(3/2) = 8.`,
  },
  {
    subject: 'Literasi dalam Bahasa Indonesia',
    title: 'Paragraf Deduktif, Induktif, dan Campuran',
    description: 'Letak kalimat utama dan cara membedakan kalimat utama dengan kalimat penjelas.',
    estimated_minutes: 20,
    sort_order: 1,
    content: `Setiap paragraf padu memiliki satu kalimat utama yang didukung kalimat penjelas.

Tiga pola paragraf:
1. Deduktif (umum ke khusus): kalimat utama di awal, lalu rincian. Penanda: misalnya, contohnya.
2. Induktif (khusus ke umum): fakta dulu, kalimat utama di akhir. Penanda: oleh karena itu, dengan demikian, jadi.
3. Campuran: kalimat utama di awal dan ditegaskan kembali di akhir dengan parafrasa.

Jebakan soal:
- Opsi terlalu sempit: hanya mengambil contoh atau angka dari paragraf.
- Opsi terlalu luas: membahas topik yang tidak ada di paragraf.

Cara cepat: baca kalimat pertama dan terakhir, lalu cek apakah kalimat lain menjelaskan kalimat utama tersebut.`,
  },
  {
    subject: 'Literasi dalam Bahasa Indonesia',
    title: 'Ide Pokok dan Simpulan',
    description: 'Menemukan ide pokok, simpulan, makna tersirat, dan tujuan penulis.',
    estimated_minutes: 20,
    sort_order: 2,
    content: `Ide pokok: inti yang dibahas paragraf. Pilih opsi yang mencakup seluruh isi, bukan satu contoh saja.

Simpulan: pernyataan yang didukung seluruh fakta dalam teks, bukan hal baru.

Makna tersirat: arti yang tidak tertulis langsung. Contoh: "Ia selalu datang paling awal" menyiratkan ia rajin.

Tujuan penulis: menghibur, memberi informasi, membujuk, atau mengajak. Lihat kata kerja dan nada tulisan.

Fakta dan opini: fakta bisa diuji kebenarannya. Opini memakai kata seperti terbaik, paling indah, seharusnya.`,
  },
  {
    subject: 'Literasi dalam Bahasa Inggris',
    title: 'Stated Main Idea',
    description: 'Menemukan gagasan utama yang tertulis langsung dan menghindari jebakan opsi.',
    estimated_minutes: 20,
    sort_order: 1,
    content: `Stated main idea adalah gagasan utama yang ditulis langsung oleh penulis, biasanya di topic sentence.

Pola letak topic sentence:
- Deduktif: kalimat pertama.
- Induktif: kalimat terakhir.
- Pivot: kalimat kedua setelah kata however.

Strategi:
1. Cari topik: kata benda yang paling sering diulang.
2. Baca kalimat pertama dan terakhir.
3. Pastikan kalimat tengah mendukung kandidat kalimat utama.
4. Pilih opsi yang merupakan parafrase, bukan salinan kata per kata.

Jebakan opsi: too narrow (terlalu sempit), too broad (terlalu luas), off-topic, dan extreme (memakai always, never, only).`,
  },
  {
    subject: 'Literasi dalam Bahasa Inggris',
    title: 'Grammar Dasar',
    description: 'Simple past, present perfect, conditional, pronoun, dan preposition.',
    estimated_minutes: 20,
    sort_order: 2,
    content: `Tenses yang sering keluar:
- Simple past: I went to the market yesterday.
- Present continuous: They are doing their homework now.
- Present perfect: She has lost her keys. Dipakai dengan since atau for: I have lived here since 2020.
- Second conditional: If I were rich, I would travel. (Gunakan were untuk semua subjek.)

Kata sifat:
- Comparative: taller, more beautiful, better.
- Superlative: the tallest, the most beautiful.

Pronoun possessive: mine, yours, hers. Contoh: The book is mine.

Preposition: interested in, good at, arrive at (tempat kecil), arrive in (kota atau negara).

Bentuk tiga kata kerja tidak beraturan: write, wrote, written. Buy, bought, bought.`,
  },
  {
    subject: 'Penalaran Matematika',
    title: 'Bangun Datar',
    description: 'Luas dan keliling bangun datar, lingkaran, juring, dan soal kontekstual.',
    estimated_minutes: 30,
    sort_order: 1,
    content: `Rumus dasar:
- Persegi: K = 4s, L = s². Diagonal d = s√2.
- Persegi panjang: K = 2(p + l), L = p × l.
- Segitiga: L = ½ × alas × tinggi. Tinggi harus tegak lurus alas.
- Jajar genjang: L = alas × tinggi.
- Belah ketupat: L = ½ × d1 × d2.
- Trapesium: L = ½ (a + b) × t.
- Lingkaran: K = 2πr, L = πr². Sudut keliling yang menghadap diameter = 90°.
- Juring: L = (α/360°) × πr².

Pythagoras: sisi tegak 6 dan 8 menghasilkan sisi miring 10. Tripel: (3,4,5), (5,12,13), (8,15,17).

Trik daerah arsiran: luas total dikurangi luas kosong. Contoh: taman 24 × 16 m dengan jalan 2 m menghasilkan luas jalan 144 m².`,
  },
  {
    subject: 'Penalaran Matematika',
    title: 'Statistika Dasar',
    description: 'Mean, median, modus, jangkauan, dan peluang sederhana.',
    estimated_minutes: 20,
    sort_order: 2,
    content: `Ukuran pemusatan:
- Mean (rata-rata): jumlah seluruh data dibagi banyak data.
- Median: nilai tengah setelah data diurutkan. Jika jumlah data genap, rata-rata dua nilai tengah.
- Modus: nilai yang paling sering muncul.

Ukuran penyebaran:
- Jangkauan = nilai terbesar − nilai terkecil.

Peluang:
- P(A) = banyak kejadian A / banyak ruang sampel.
- Pelemparan dua koin memiliki 4 titik sampel.
- Satu kartu merah dari 52 kartu: 26/52 = 1/2.

Frekuensi relatif = frekuensi kejadian / total percobaan.`,
  },
  {
    subject: 'Penalaran Umum',
    title: 'Algoritma Dasar',
    description: 'Langkah, variabel, percabangan, perulangan, dan simbol flowchart.',
    estimated_minutes: 20,
    sort_order: 3,
    content: `Algoritma adalah urutan langkah yang jelas untuk menyelesaikan masalah.

Unsur dasar:
- Variabel: tempat menyimpan nilai, misalnya x = 3.
- Pernyataan penugasan: x = x × 2 berarti nilai x dikalikan 2 lalu disimpan lagi.
- Pertukaran dua nilai memerlukan variabel bantu t: t = p, p = q, q = t.

Percabangan: jika kondisi benar, kerjakan langkah A; selain itu, kerjakan langkah B.

Perulangan:
- Untuk i dari 1 sampai n dengan langkah 2: i = 1, 3, 5, ... Banyak perulangan dihitung dari nilai awal, akhir, dan langkah.
- Selama kondisi benar: ulangi langkah sampai kondisi salah.

Simbol flowchart:
- Oval: mulai atau selesai.
- Persegi panjang: proses.
- Belah ketupat: keputusan (ya atau tidak).
- Jajar genjang: input atau output.

Cara menelusuri algoritma: buat tabel isi variabel, lalu ubah nilainya langkah demi langkah.`,
  },
  {
    subject: 'Penalaran Matematika',
    title: 'Matriks Dasar',
    description: 'Ordo, transpose, penjumlahan, perkalian, determinan, dan invers matriks 2×2.',
    estimated_minutes: 25,
    sort_order: 3,
    content: `Matriks adalah susunan bilangan dalam baris dan kolom. Ordo ditulis m × n (m baris, n kolom).

Operasi dasar:
- Penjumlahan: hanya untuk matriks dengan ordo sama, dijumlahkan per elemen.
- Transpose Aᵀ: baris menjadi kolom. Contoh: [[1,2],[3,4]] menjadi [[1,3],[2,4]].
- Perkalian AB: baris A dikali kolom B. Ordo (m×n)(n×p) menghasilkan m×p. Syaratnya kolom A sama dengan baris B.
- Identitas I: A × I = A.

Determinan matriks 2×2: det [[a,b],[c,d]] = ad − bc.
- Jika det = 0, matriks tidak punya invers.

Invers matriks 2×2: A⁻¹ = (1 / det) × [[d,−b],[−c,a]].
Contoh: [[2,1],[1,1]] memiliki det = 1 sehingga invers = [[1,−1],[−1,2]].

Sifat: det(kA) = k² × det(A) untuk matriks 2×2.`,
  },
];

// Video materi UTBK SNBT (YouTube)
const videos = [
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 12',
    url: 'https://youtu.be/WK02nJth4MI',
    duration_minutes: 15,
    sort_order: 1,
    is_published: 1,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 11',
    url: 'https://youtu.be/SkVQFUmUVnQ',
    duration_minutes: 15,
    sort_order: 2,
    is_published: 1,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 10',
    url: 'https://youtu.be/ZBiJjaKiU1M',
    duration_minutes: 15,
    sort_order: 3,
    is_published: 1,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Pemahaman Bacaan dan Menulis | Soal UTBK SNBT | Part 9',
    url: 'https://youtu.be/9pejdmfJziU',
    duration_minutes: 15,
    sort_order: 4,
    is_published: 1,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Pemahaman Bacaan dan Menulis | Soal UTBK SNBT | Part 8',
    url: 'https://youtu.be/_tjt8nrErWg',
    duration_minutes: 15,
    sort_order: 5,
    is_published: 1,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Pemahaman Bacaan dan Menulis | Soal UTBK SNBT | Part 7',
    url: 'https://youtu.be/ncuSpQACAwM',
    duration_minutes: 15,
    sort_order: 6,
    is_published: 1,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Soal Pemahaman Bacaan dan Menulis | Soal Asli UTBK SNBT | Part 3',
    url: 'https://youtu.be/jdV8YNINrwc',
    duration_minutes: 15,
    sort_order: 7,
    is_published: 1,
  },
];

module.exports = { materials, videos };
