// Materi belajar UTBK-SNBT lengkap (16 modul terstruktur + ilustrasi image_url) dan 7 video materi YouTube.
// Setiap modul memuat: Tujuan Belajar, Konsep Inti / Rumus, Contoh Soal + Pembahasan, dan Tips Cepat UTBK.

const SUBTEST_IMAGES = {
  'Penalaran Umum': 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80',
  'Pengetahuan dan Pemahaman Umum': 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=900&q=80',
  'Pemahaman Bacaan dan Menulis': 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80',
  'Pengetahuan Kuantitatif': 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=900&q=80',
  'Literasi Bahasa Indonesia': 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80',
  'Literasi Bahasa Inggris': 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=80',
  'Penalaran Matematika': 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80',
};

const materials = [
  // ===================== 1. PENALARAN UMUM =====================
  {
    subject: 'Penalaran Umum',
    title: 'Pengantar Penalaran Umum',
    description: 'Peta materi, komponen penilaian, dan strategi menaklukkan subtes Penalaran Umum UTBK-SNBT.',
    estimated_minutes: 20,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Penalaran Umum'],
    content: `## Tujuan Belajar
Memahami ruang lingkup subtes Penalaran Umum (PU) pada UTBK-SNBT, mengenali tiga komponen utamanya, serta menerapkan teknik berpikir logis agar tidak terjebak pengecoh.

## 1. Apa Itu Penalaran Umum?
Penalaran Umum menguji kemampuan memecahkan masalah baru menggunakan logika yang terstruktur, bukan hafalan rumus semata. Subtes ini terdiri dari 30 soal dengan waktu 30 menit (rata-rata 1 menit per soal), yang terbagi ke dalam tiga bagian besar:
- **Penalaran Induktif (10 soal):** menarik kesimpulan umum dari data, fakta, pola, atau hasil pengamatan. Fokus pada penguatan/pelemahan argumen dan kecocokan pernyataan dengan teks.
- **Penalaran Deduktif (10 soal):** menarik kesimpulan pasti dari premis umum menggunakan silogisme, implikasi (jika–maka), ekuivalensi logis, dan negasi.
- **Penalaran Kuantitatif (10 soal):** membaca pola bilangan, tabel, grafik, rasio, dan perhitungan sederhana dalam konteks cerita sehari-hari.

## 2. Prinsip Emas Penalaran Logis
1. **Patuhi premis secara mutlak:** Di soal logika, anggap semua pernyataan pada soal benar meskipun terasa aneh di dunia nyata. Jangan memasukkan asumsi pribadi.
2. **Bedakan "Semua" dan "Sebagian":** Kata *sebagian/beberapa* artinya minimal ada 1 anggota, bukan berarti sisanya pasti sebaliknya.
3. **Kenali Implikasi (p -> q):**
   - Jika hujan (p), maka jalan basah (q).
   - **Modus Ponens:** p terjadi -> q pasti terjadi (hujan -> jalan basah).
   - **Modus Tollens:** ~q terjadi -> ~p pasti terjadi (jalan tidak basah -> tidak hujan).
   - **Jebakan Umum:** q terjadi (jalan basah) TIDAK otomatis berarti p terjadi (bisa saja disiram air).

## 3. Contoh Soal & Pembahasan
**Premis 1:** Semua peserta tryout yang lulus target belajar minimal 2 jam sehari.
**Premis 2:** Raka tidak belajar minimal 2 jam sehari.
**Simpulan yang paling tepat adalah...**

**Pembahasan:**
- Ubah ke bentuk implikasi: Jika lulus target (p), maka belajar >= 2 jam (q).
- Premis 2 menyatakan ~q (tidak belajar >= 2 jam).
- Dengan Modus Tollens (~q -> ~p), simpulan sahnya adalah **Raka tidak lulus target**.

## 4. Tips Cepat UTBK
- Baca pertanyaan terlebih dahulu sebelum membaca teks panjang agar langsung tahu informasi apa yang dicari.
- Jika menemui soal deret angka yang macet lebih dari 45 detik, tandai dan lanjutkan dulu agar 10 soal induktif/deduktif tidak kehabisan waktu.`,
  },
  {
    subject: 'Penalaran Umum',
    title: 'Analisis Kesesuaian Bacaan',
    description: 'Cara menilai pernyataan benar, salah, tidak dapat dinilai, atau mungkin benar berdasarkan teks secara objektif.',
    estimated_minutes: 18,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Penalaran Umum'],
    content: `## Tujuan Belajar
Mampu membedakan pernyataan yang pasti benar, pasti salah, mungkin benar, dan tidak dapat dinilai dari sebuah teks tanpa terjebak pengetahuan luar.

## 1. Empat Kategori Status Pernyataan
Dalam soal Penalaran Induktif UTBK, kamu akan sering diminta menilai kualitas suatu pernyataan terhadap teks bacaan:
- **Pasti Benar (Sesuai Teks):** Pernyataan tercantum langsung (tersurat) atau merupakan parafrase logis yang 100% didukung data teks.
- **Pasti Salah (Bertentangan):** Pernyataan berlawanan langsung dengan fakta, angka, atau kata kunci di dalam teks.
- **Mungkin Benar:** Pernyataan masih sejalan dengan arah informasi teks, namun belum dipastikan terjadi (sering memuat kata *dapat, berpotensi, kemungkinan*).
- **Tidak Dapat Dinilai (Tidak Relevan):** Informasi yang ditanyakan sama sekali tidak dibahas di teks, sehingga tidak bisa dibuktikan benar maupun salah.

## 2. Kata Kunci Penjebak (Red Flags)
Hati-hati dengan kata pemutlak atau pengubah makna berikut saat membandingkan opsi dengan teks:
- **Pemutlak:** *selalu, semua, hanya, pasti, satu-satunya, tidak pernah*. Jika teks menyebut *"sebagian besar"*, maka opsi dengan kata *"semua"* adalah **SALAH**.
- **Pembalik Sebab–Akibat:** Teks menyebut *"A menyebabkan B"*, tetapi opsi menulis *"B menyebabkan A"*.
- **Perbandingan Tanpa Data:** Teks menyebut *"Penjualan produk X naik 20%"*, opsi menulis *"Produk X paling laris"*. Ini **tidak dapat dinilai** karena tidak ada data produk lain.

## 3. Teknik Memperkuat & Memperlemah Argumen
- **Memperkuat argumen:** cari opsi yang mendukung hubungan sebab-akibat peneliti/penulis atau menyingkirkan faktor pengganggu lain.
- **Memperlemah argumen:** cari opsi yang menunjukkan adanya **penyebab alternatif** atau bukti tandingan bahwa akibat tetap muncul tanpa sebab yang diklaim.

## 4. Contoh Soal & Pembahasan
**Teks:** "Sebagian besar siswa yang rutin mengerjakan latihan soal setiap malam mengalami peningkatan skor UTBK lebih dari 50 poin dalam dua bulan."
- Pernyataan A: *Semua siswa yang latihan malam skornya naik > 50 poin.* -> **Pasti Salah** (teks menyebut *sebagian besar*, bukan *semua*).
- Pernyataan B: *Ada siswa yang latihan setiap malam dan skornya meningkat > 50 poin.* -> **Pasti Benar** (minimal satu/sebagian besar mengalami hal itu).
- Pernyataan C: *Latihan soal di pagi hari tidak efektif.* -> **Tidak Dapat Dinilai** (teks tidak membahas latihan pagi hari).

## 5. Tips Cepat UTBK
- Cocokkan **subjek, predikat, angka, dan batasan waktu** pada opsi dengan kalimat di teks. Satu kata pemutlak saja cukup untuk mengeliminasi opsi salah.`,
  },
  {
    subject: 'Penalaran Umum',
    title: 'Penalaran Induktif dan Deduktif',
    description: 'Pola bilangan, silogisme kategoris, ekuivalensi implikasi, negasi, dan analogi verbal.',
    estimated_minutes: 20,
    sort_order: 3,
    image_url: SUBTEST_IMAGES['Penalaran Umum'],
    content: `## Tujuan Belajar
Menguasai penarikan simpulan deduktif (silogisme, implikasi, kontraposisi) serta pengenalan pola induktif (deret angka dan analogi).

## 1. Penalaran Deduktif (Umum -> Khusus)
Penalaran deduktif menghasilkan simpulan yang **pasti benar** jika premisnya benar. Rumus kunci yang wajib dikuasai:
- **Silogisme Transitif:**
  - Premis 1: p -> q
  - Premis 2: q -> r
  - Simpulan: **p -> r**
- **Ekuivalensi Implikasi (Kontraposisi):**
  - \`p -> q\` setara dengan \`~q -> ~p\`
  - \`p -> q\` juga setara dengan \`~p atau q\`
- **Negasi (Ingkaran) yang Sering Keluar:**
  - Ingkaran dari "Semua A adalah B" = **"Ada/Sebagian A bukan B"** (BUKAN "Semua A bukan B").
  - Ingkaran dari \`p dan q\` = \`~p atau ~q\`.
  - Ingkaran dari \`p -> q\` = \`p dan ~q\`.

## 2. Penalaran Induktif: Pola Bilangan
Saat melihat deret angka, uji secara berurutan dari pola termudah:
1. **Aritmetika (selisih tetap):** contoh 4, 9, 14, 19 -> +5 tiap suku.
2. **Bertingkat (selisih berubah teratur):** contoh 2, 5, 10, 17, 26 -> selisih +3, +5, +7, +9.
3. **Geometri (rasio tetap):** contoh 3, 6, 12, 24 -> x2 tiap suku.
4. **Fibonacci (jumlah 2 suku sebelumnya):** contoh 2, 3, 5, 8, 13, 21.
5. **Larik / Selang-seling (2 pola digabung):** cek suku ganjil (ke-1, 3, 5) terpisah dari suku genap (ke-2, 4, 6).

## 3. Contoh Soal & Pembahasan
**Soal 1 (Deduktif):**
"Jika harga BBM naik, maka biaya distribusi meningkat. Jika biaya distribusi meningkat, maka harga pangan naik. Ternyata harga pangan tidak naik."
- P1: BBM naik (p) -> distribusi naik (q)
- P2: distribusi naik (q) -> pangan naik (r)
- Gabungan: p -> r. Fakta: ~r (harga pangan tidak naik).
- Dengan kontraposisi (~r -> ~p): **Harga BBM tidak naik**.

**Soal 2 (Deret):**
Tentukan angka berikutnya dari: 3, 6, 8, 16, 18, 36, ...
- Pola bergantian: x2, +2, x2, +2, x2 -> berikutnya **+2** = **38**.

## 4. Tips Cepat UTBK
- Jika ada dua premis dengan kata **"Sebagian"** di salah satunya, simpulan yang sah hampir selalu memuat kata **"Sebagian"** juga.
- Jangan langsung menyerah pada deret yang naik-turun: segera cek pola lompat 1 suku (selang-seling).`,
  },
  {
    subject: 'Penalaran Umum',
    title: 'Algoritma Dasar',
    description: 'Langkah terurut, variabel, percabangan (IF-ELSE), perulangan (LOOP), dan pembacaan flowchart.',
    estimated_minutes: 18,
    sort_order: 4,
    image_url: SUBTEST_IMAGES['Penalaran Umum'],
    content: `## Tujuan Belajar
Mampu menelusuri alur algoritma, menghitung nilai akhir variabel pada percabangan & perulangan, serta membaca diagram alir (flowchart) dengan akurat.

## 1. Komponen Utama Algoritma
Algoritma adalah urutan langkah logis yang terbatas dan jelas untuk menyelesaikan masalah. Di UTBK, soal algoritma umumnya meminta kamu melakukan **tracing** (menelusuri nilai variabel baris demi baris):
- **Variabel:** wadah penyimpan nilai yang isinya bisa berubah. Contoh \`x = x + 3\` artinya nilai \`x\` yang baru sama dengan nilai \`x\` lama ditambah 3.
- **Percabangan (IF – ELSE):** memilih satu jalur aksi berdasarkan syarat. Jika syarat bernilai **Benar (True)** jalankan cabang IF; jika **Salah (False)** jalankan cabang ELSE.
- **Perulangan (LOOP / WHILE / FOR):** mengulang langkah selama kondisi masih terpenuhi. Perhatikan kapan perulangan **berhenti** agar tidak kelebihan atau kekurangan 1 iterasi.

## 2. Simbol Flowchart yang Wajib Dikenal
- **Oval (Terminator):** Mulai (Start) dan Selesai (End).
- **Jajar Genjang (Input / Output):** Membaca masukan data atau menampilkan hasil.
- **Persegi Panjang (Proses):** Operasi hitung atau pengubahan nilai variabel.
- **Belah Ketupat (Decision / Percabangan):** Pertanyaan Ya/Tidak (True/False) yang memiliki dua panah keluar.

## 3. Contoh Soal & Pembahasan (Tracing Tabel)
Diberikan algoritma:
1. Mulai dengan \`total = 0\`, \`i = 1\`
2. Selama \`i <= 4\`:
   - Jika \`i\` genap, maka \`total = total + (i * 2)\`
   - Jika \`i\` ganjil, maka \`total = total + i\`
   - \`i = i + 1\`
3. Tampilkan \`total\`.

**Tracing langkah demi langkah:**
- \`i = 1\` (ganjil): \`total = 0 + 1 = 1\`, lalu \`i = 2\`
- \`i = 2\` (genap): \`total = 1 + 4 = 5\`, lalu \`i = 3\`
- \`i = 3\` (ganjil): \`total = 5 + 3 = 8\`, lalu \`i = 4\`
- \`i = 4\` (genap): \`total = 8 + 8 = 16\`, lalu \`i = 5\`
- \`i = 5\` tidak memenuhi \`i <= 4\` -> berhenti! Output: **16**.

## 4. Tips Cepat UTBK
- **Wajib buat tabel kecil di kertas buram** berisi kolom nama variabel (\`i\`, \`total\`, dll.) dan catat perubahannya tiap putaran. Jangan menghitung di kepala karena sangat rawan salah satu iterasi.`,
  },

  // ===================== 2. PENGETAHUAN DAN PEMAHAMAN UMUM =====================
  {
    subject: 'Pengetahuan dan Pemahaman Umum',
    title: 'Reduplikasi dan Afiksasi',
    description: 'Bentuk kata ulang, makna imbuhan (meN-, ber-, ter-, ke-an, peN-an), dan peluluhan konsonan KPTS.',
    estimated_minutes: 18,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Pengetahuan dan Pemahaman Umum'],
    content: `## Tujuan Belajar
Memahami proses pembentukan kata melalui afiksasi (pengimbuhan) dan reduplikasi (pengulangan), termasuk aturan peluluhan K-P-T-S yang sangat sering diujikan di PPU.

## 1. Aturan Peluluhan K-P-T-S pada Imbuhan meN- dan peN-
Kata dasar yang diawali huruf **K, P, T, S** akan **LULUH** apabila bertemu imbuhan \`meN-\` atau \`peN-\` **DAN huruf keduanya adalah vokal**:
- \`meN- + sapu\` -> **menyapu** (luluh, karena setelah s ada a)
- \`meN- + tulis\` -> **menulis** (luluh)
- \`peN- + pengaruh\` -> **pemengaruh** (luluh)
- \`meN- + ubah\` -> **mengubah** (bukan *merubah*!)

**Pengecualian (TIDAK LULUH):**
1. Diawali **klaster/gugus konsonan** (huruf kedua konsonan): \`meN- + kritik\` -> **mengkritik**, \`meN- + proses\` -> **memproses**, \`meN- + transfer\` -> **mentransfer**.
2. Pengecualian khusus KBBI: \`meN- + punya\` -> **mempunyai**; \`meN- + kaji\` -> **mengkaji** (mempelajari) vs **mengaji** (membaca Al-Qur'an).

## 2. Jenis dan Makna Reduplikasi (Kata Ulang)
- **Dwilingga (utuh):** *buku-buku* (jamak), *rumah-rumah*.
- **Dwipurwa (suku pertama):** *lelaki, tetangga, sesama*.
- **Berubah bunyi (salin suara):** *bolak-balik, sayur-mayur, serba-serbi*.
- **Berimbuhan:** *berlari-lari* (berulang), *saling bantu-membantu* -> **tidak efektif**, cukup *bantu-membantu* atau *saling membantu* (karena kata ulang sudah bermakna saling!).

## 3. Makna Imbuhan yang Sering Ditanyakan
- **ke-an:** menyatakan keadaan (*kedinginan*), tempat (*kedutaan*), abstrak (*keadilan*), atau terlalu (*kebesaran*).
- **ter-:** paling (*tertinggi*), tidak sengaja (*terjatuh*), atau dapat di- (*terbaca*).
- **ber-:** memiliki (*beranak*), memakai (*bersepatu*), melakukan kegiatan (*berolahraga*).

## 4. Contoh Soal & Pembahasan
Manakah kalimat dengan makna imbuhan **ke-an** yang sama dengan kata *kehujanan* pada kalimat "Adik pulang kehujanan"?
- *Kehujanan* bermakna **terkena/mengalami hal yang tidak diinginkan**.
- Pembanding yang tepat: *kemalaman* atau *kedinginan* (bukan *kelurahan* = tempat, bukan *kebesaran* = terlalu).

## 5. Tips Cepat UTBK
- Untuk soal "makna imbuhan yang sama", ganti kata berimbuhan dengan parafrase singkatnya (misal: *terkena ...*, *terlalu ...*, *tempat ...*) lalu cocokkan dengan opsi.`,
  },
  {
    subject: 'Pengetahuan dan Pemahaman Umum',
    title: 'Ejaan Baku dan Kosakata',
    description: 'Kata baku vs tidak baku KBBI, makna kontekstual, sinonim-antonim, dan hubungan makna kata.',
    estimated_minutes: 15,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Pengetahuan dan Pemahaman Umum'],
    content: `## Tujuan Belajar
Mengenali kata baku sesuai KBBI terbaru, memahami makna kata berdasarkan konteks kalimat, serta membedakan asosiasi dan relasi makna.

## 1. Daftar Kata Baku Favorit UTBK (Wajib Hafal!)
Banyak siswa keliru karena bentuk tidak baku lebih sering dipakai dalam percakapan sehari-hari:
- **analisis** (bukan *analisa*)
- **apotek** (bukan *apotik*)
- **atlet** (bukan *atlit*)
- **aktivitas** (bukan *aktifitas*)
- **efektivitas** (bukan *efektifitas*)
- **hakikat** (bukan *hakekat*)
- **ijazah** (bukan *ijasah*)
- **jadwal** (bukan *jadual*)
- **karier** (bukan *karir*)
- **kualitas** (bukan *kwalitas*)
- **mengubah** (bukan *merubah*)
- **nasihat** (bukan *nasehat*)
- **praktik** (bukan *praktek*)
- **risiko** (bukan *resiko*)
- **sekadar** (bukan *sekedar*)
- **sistem** (bukan *sistim*)
- **teknik** (bukan *tehnik*)

## 2. Makna Denotatif, Konotatif & Kontekstual
- **Denotatif:** makna sebenarnya/kamus (*tangan kanan* = anggota tubuh sebelah kanan).
- **Konotatif:** makna kiasan (*tangan kanan* = orang kepercayaan).
- **Makna Kontekstual:** makna sebuah kata sangat ditentukan oleh kalimat sekitarnya. Contoh kata **bunga**: *bunga mawar* (tanaman), *bunga bank* (imbalan jasa uang), *bunga desa* (gadis tercantik).

## 3. Relasi Makna Kata
- **Hipernim & Hiponim:** kata umum & kata khusus (*buah* = hipernim; *mangga, apel, jeruk* = hiponim).
- **Polisemi:** satu kata dengan beberapa makna yang masih berkaitan (*kepala sekolah, kepala surat, kepala keluarga*).
- **Homonim:** ejaan & lafal sama, makna sama sekali tidak berkaitan (*bisa* = mampu vs *bisa* = racun ular).

## 4. Contoh Soal & Pembahasan
"Pemerintah berupaya menekan **risiko** krisis pangan melalui **aktivitas** lumbung daerah yang dikelola secara **sistematis**."
- Semua kata bercetak tebal (*risiko, aktivitas, sistematis*) sudah **100% baku** sesuai KBBI.

## 5. Tips Cepat UTBK
- Jika diminta mencari kata yang paling tepat menggantikan kata bercetak tebal, masukkan opsi langsung ke dalam kalimat aslinya (uji substitusi) dan cek apakah rasa bahasa serta maknanya tetap utuh.`,
  },

  // ===================== 3. PEMAHAMAN BACAAN DAN MENULIS =====================
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Tanda Baca (EYD V)',
    description: 'Aturan penggunaan koma, titik koma, titik dua, tanda hubung, huruf kapital, dan penulisan di-/ke-.',
    estimated_minutes: 20,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Pemahaman Bacaan dan Menulis'],
    content: `## Tujuan Belajar
Menguasai kaidah EYD Edisi V untuk tanda baca, huruf kapital, dan preposisi vs imbuhan agar akurat mengerjakan soal penyuntingan PBM.

## 1. Aturan Tanda Koma (,) yang Paling Sering Diuji
1. **Perincian >= 3 unsur:** wajib ada koma sebelum *dan/atau*. Contoh: *Ibu membeli apel, jeruk, dan mangga.*
2. **Konjungsi intrakalimat tertentu (wajib koma sebelumnya):** *..., melainkan ...*, *..., sedangkan ...*, *..., padahal ...*, *..., kecuali ...*, *..., yaitu ...*.
3. **Anak kalimat mendahului induk kalimat:** wajib koma! Contoh: *Karena hujan deras, pertandingan ditunda.* (Jika dibalik: *Pertandingan ditunda karena hujan deras* -> **tanpa koma**!).
4. **Konjungsi antarkalimat di awal kalimat:** wajib diikuti koma! Contoh: *Oleh karena itu, ...*, *Namun, ...*, *Akan tetapi, ...*, *Selain itu, ...*, *Dengan demikian, ...*.
5. **Keterangan aposisi (tambahan):** diapit koma. Contoh: *Soekarno, Presiden pertama RI, lahir di Surabaya.*

## 2. Tanda Titik Koma (;) & Titik Dua (:)
- **Titik koma (;):** memisahkan kalimat setara tanpa konjungsi (*Ayah membaca koran; Ibu memasak di dapur.*) atau memisahkan perincian yang di dalamnya sudah ada koma.
- **Titik dua (:):** dipakai di akhir pernyataan lengkap yang diikuti perincian (*Kita membutuhkan alat tulis: pensil, penghapus, dan penggaris.*). **Jangan** pakai titik dua jika perincian merupakan pelengkap langsung predikat (*Kita membutuhkan pensil, penghapus, dan penggaris.*).

## 3. Penulisan \`di\` dan \`ke\` (Preposisi vs Imbuhan)
- **Dipisah** jika menunjukkan **tempat/arah** (bisa ditanya "di mana?" / "ke mana?"): *di rumah, di atas, di samping, ke sekolah*.
- **Digabung** jika merupakan **imbuhan kata kerja pasif** (bisa diubah ke bentuk \`me-\`): *ditulis (menulis), dibaca (membaca), diubah (mengubah)*.

## 4. Huruf Kapital (EYD V)
- Nama geografi yang diikuti nama diri ditulis kapital: *Gunung Semeru, Sungai Bengawan Solo, Selat Sunda*.
- Nama jenis/produk khas daerah yang sudah umum ditulis kecil: *gula jawa, batik pekalongan, jeruk bali, kacang bogor*.

## 5. Tips Cepat UTBK
- Saat menyunting kalimat panjang, cek dulu **konjungsi antarkalimat** (*Namun,* / *Oleh karena itu,*) dan **anak kalimat di depan** (*Jika ..., ...*). Dua titik itu adalah sumber kesalahan koma nomor 1 di soal PBM.`,
  },
  {
    subject: 'Pemahaman Bacaan dan Menulis',
    title: 'Kalimat Efektif',
    description: 'Syarat kalimat efektif: kelengkapan S-P, kehematan kata, kesejajaran bentuk, dan ketepatan konjungsi.',
    estimated_minutes: 18,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Pemahaman Bacaan dan Menulis'],
    content: `## Tujuan Belajar
Mampu mengidentifikasi dan memperbaiki kalimat tidak efektif berdasarkan syarat kelengkapan struktur, kehematan, keparalelan, dan kelogisan.

## 1. Lima Syarat Kalimat Efektif
1. **Kesepadanan Struktur (Minimal Subjek + Predikat jelas):**
   - Salah: *Bagi semua siswa wajib mengikuti upacara.* (Tidak ada Subjek karena didahului preposisi *Bagi*!)
   - Benar: **Semua siswa wajib mengikuti upacara.**
2. **Kehematan (Hindari Pleonasme / Pemborosan Kata):**
   - Salah: *para hadirin sekalian, sangat indah sekali, agar supaya, naik ke atas, maju ke depan, saling bantu-membantu, hanya ... saja*.
   - Benar: **hadirin, sangat indah, agar, naik, maju, saling membantu, hanya ...**.
3. **Keparalelan / Kesejajaran Bentuk:**
   - Unsur dalam perincian harus punya imbuhan/kelas kata yang sejajar.
   - Salah: *Tahap penelitian meliputi pengumpulan data, menganalisis hasil, dan penulisan laporan.*
   - Benar: *Tahap penelitian meliputi **pengumpulan** data, **penganalisisan** hasil, dan **penulisan** laporan.*
4. **Ketegasan & Kelogisan Makna:**
   - Salah: *Waktu dan tempat kami persilakan.* (Yang dipersilakan orangnya, bukan waktu dan tempat!)
   - Benar: **Bapak Kepala Sekolah kami persilakan.**
5. **Ketepatan Konjungsi:**
   - Jangan menggabungkan dua konjungsi subordinatif sekaligus: *Meskipun hujan, tetapi ia tetap datang* (Salah -> hapus *tetapi*!).

## 2. Cara Cepat Menemukan Inti Kalimat
Untuk soal "Inti kalimat di atas adalah...", buang semua:
- Keterangan tempat/waktu/cara (diawali *di, pada, dalam, dengan, untuk*)
- Anak kalimat penjelasan (diawali *yang ...*)
Yang tersisa adalah **Subjek inti + Predikat inti (+ Objek inti)**.

## 3. Contoh Soal & Pembahasan
Perbaiki kalimat: *"Dalam rapat tersebut membahas tentang rencana kegiatan tahunan sekolah."*
- Kesalahan 1: Preposisi *Dalam* membuat kalimat kehilangan Subjek.
- Kesalahan 2: *membahas* adalah kata kerja transitif sehingga tidak perlu *tentang*.
- Perbaikan efektif: **"Rapat tersebut membahas rencana kegiatan tahunan sekolah."**

## 4. Tips Cepat UTBK
- Jika melihat kalimat diawali *Dalam..., Bagi..., Kepada..., Untuk..., Mengenai...* lalu langsung diikuti kata kerja *me-*, hampir pasti kalimat itu **cacat Subjek**!`,
  },

  // ===================== 4. PENGETAHUAN KUANTITATIF =====================
  {
    subject: 'Pengetahuan Kuantitatif',
    title: 'Persamaan Aljabar dan Kuadrat',
    description: 'SPLDV, pemfaktoran persamaan kuadrat, rumus jumlah & hasil kali akar, serta diskriminan.',
    estimated_minutes: 22,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Pengetahuan Kuantitatif'],
    content: `## Tujuan Belajar
Menguasai manipulasi aljabar cepat, sistem persamaan linear dua variabel (SPLDV), serta sifat akar-akar persamaan kuadrat yang rutin muncul di Pengetahuan Kuantitatif.

## 1. Identitas Aljabar Wajib Hafal
Rumus berikut sangat sering dipakai untuk menyederhanakan perhitungan tanpa mencari nilai variabel satu per satu:
- \`(a + b)^2 = a^2 + 2ab + b^2\`
- \`(a - b)^2 = a^2 - 2ab + b^2\`
- \`a^2 - b^2 = (a - b)(a + b)\`  *(paling sering dipakai di UTBK!)*
- \`a^2 + b^2 = (a + b)^2 - 2ab\`

## 2. Persamaan Kuadrat \`ax^2 + bx + c = 0\`
Jika akar-akarnya adalah \`x1\` dan \`x2\`, maka tanpa perlu memfaktorkan kita langsung tahu:
- **Jumlah akar:** \`x1 + x2 = -b / a\`
- **Hasil kali akar:** \`x1 * x2 = c / a\`
- **Diskriminan:** \`D = b^2 - 4ac\`
  - \`D > 0\`: dua akar real berbeda
  - \`D = 0\`: dua akar real kembar (menyinggung sumbu-X)
  - \`D < 0\`: tidak punya akar real (definit positif jika \`a > 0\`, definit negatif jika \`a < 0\`)

## 3. Contoh Soal & Pembahasan
**Soal 1 (Identitas Aljabar):**
Hitung nilai \`2026^2 - 2024^2\`.
- Gunakan \`a^2 - b^2 = (a - b)(a + b)\`:
- \`(2026 - 2024)(2026 + 2024) = 2 * 4050 = 8100\`. (Selesai dalam 5 detik!)

**Soal 2 (Sifat Akar Kuadrat):**
Jika \`x1\` dan \`x2\` adalah akar dari \`x^2 - 6x + 5 = 0\`, tentukan nilai \`x1^2 + x2^2\`.
- Dari persamaan: \`a = 1, b = -6, c = 5\`.
- \`x1 + x2 = -(-6)/1 = 6\`
- \`x1 * x2 = 5/1 = 5\`
- \`x1^2 + x2^2 = (x1 + x2)^2 - 2(x1 * x2) = 6^2 - 2(5) = 36 - 10 = 26\`.

## 4. Tips Cepat UTBK
- Untuk soal SPLDV yang menanyakan \`x + y\` atau \`2x - y\`, cek dulu apakah kedua persamaan bisa langsung **dijumlahkan atau dikurangkan** tanpa mencari \`x\` dan \`y\` satu per satu!`,
  },
  {
    subject: 'Pengetahuan Kuantitatif',
    title: 'Eksponen: Sifat Dasar',
    description: 'Aturan pangkat bulat, pangkat negatif, pangkat pecahan (akar), dan persamaan eksponen sederhana.',
    estimated_minutes: 18,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Pengetahuan Kuantitatif'],
    content: `## Tujuan Belajar
Menguasai seluruh sifat eksponen (bilangan berpangkat) dan menggunakannya untuk menyederhanakan bentuk pangkat besar maupun persamaan eksponen.

## 1. Delapan Sifat Dasar Eksponen (Basis \`a != 0\`)
1. **Perkalian basis sama (pangkat ditambah):** \`a^m * a^n = a^(m + n)\`
2. **Pembagian basis sama (pangkat dikurang):** \`a^m / a^n = a^(m - n)\`
3. **Pangkat dipangkatkan (pangkat dikali):** \`(a^m)^n = a^(m * n)\`
4. **Perkalian dalam kurung:** \`(a * b)^n = a^n * b^n\`
5. **Pembagian dalam kurung:** \`(a / b)^n = a^n / b^n\`
6. **Pangkat nol:** \`a^0 = 1\` (untuk semua \`a != 0\`)
7. **Pangkat negatif:** \`a^(-n) = 1 / a^n\`
8. **Pangkat pecahan (bentuk akar):** \`a^(m/n) = akar pangkat n dari (a^m)\`

## 2. Trik Mengubah ke Basis Prima
Kunci soal eksponen UTBK adalah **menyamakan basis ke bilangan prima terkecil** (2, 3, 5, 7):
- \`4 = 2^2\`, \`8 = 2^3\`, \`16 = 2^4\`, \`32 = 2^5\`, \`64 = 2^6\`
- \`9 = 3^2\`, \`27 = 3^3\`, \`81 = 3^4\`
- \`25 = 5^2\`, \`125 = 5^3\`

## 3. Contoh Soal & Pembahasan
**Soal 1:** Sederhanakan \`(8^4 * 4^3) / 16^4\`.
- Ubah semua ke basis 2:
  - \`8^4 = (2^3)^4 = 2^12\`
  - \`4^3 = (2^2)^3 = 2^6\`
  - \`16^4 = (2^4)^4 = 2^16\`
- Hitung pangkatnya: \`2^(12 + 6 - 16) = 2^2 = 4\`.

**Soal 2:** Jika \`3^(2x - 1) = 27\`, tentukan nilai \`x\`.
- Ubah 27 menjadi \`3^3\`.
- Karena basis sama (3), samakan pangkatnya: \`2x - 1 = 3\` -> \`2x = 4\` -> \`x = 2\`.

## 4. Tips Cepat UTBK
- Hati-hati pada penjumlahan pangkat! \`2^5 + 2^5\` BUKAN \`2^10\`, melainkan \`2 * 2^5 = 2^6\`. Gunakan teknik **mengeluarkan pangkat terkecil** saat menjumlahkan eksponen (misal \`2^8 + 2^6 = 2^6(2^2 + 1) = 5 * 2^6\`).`,
  },

  // ===================== 5. LITERASI BAHASA INDONESIA =====================
  {
    subject: 'Literasi Bahasa Indonesia',
    title: 'Paragraf Deduktif, Induktif, dan Campuran',
    description: 'Menentukan letak kalimat utama, pola pengembangan paragraf, serta membedakan kalimat penjelas.',
    estimated_minutes: 18,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Literasi Bahasa Indonesia'],
    content: `## Tujuan Belajar
Mampu mengenali pola penalaran paragraf (deduktif, induktif, campuran) dan menemukan kalimat utama dengan cepat pada teks panjang Literasi Bahasa Indonesia.

## 1. Tiga Pola Utama Paragraf
1. **Paragraf Deduktif (Umum -> Khusus):**
   - Kalimat utama terletak di **awal paragraf** (kalimat ke-1).
   - Kalimat berikutnya berisi penjelasan, bukti, rincian, atau contoh yang mendukung kalimat pertama.
   - Ciri kalimat penjelas: sering memakai kata rujukan (*hal ini, tersebut, mereka, contohnya, misalnya*).
2. **Paragraf Induktif (Khusus -> Umum):**
   - Diawali fakta, data, atau rincian khusus, lalu diakhiri **simpulan di kalimat terakhir**.
   - Ciri khas kalimat utama di akhir: diawali penanda simpulan seperti *jadi, oleh karena itu, dengan demikian, akibatnya, maka dari itu*.
3. **Paragraf Campuran (Deduktif–Induktif):**
   - Kalimat utama ada di **awal** lalu ditegaskan kembali dengan redaksi berbeda di **akhir paragraf**.

## 2. Cara Membedakan Kalimat Utama vs Kalimat Penjelas
- **Kalimat Utama:** bersifat umum, berdiri sendiri secara makna (tidak bergantung pada kata rujukan dari kalimat sebelumnya), dan mencakup isi seluruh paragraf.
- **Kalimat Penjelas:** bersifat spesifik (angka, contoh, kutipan, uraian sebab-akibat) dan mengandung kata tunjuk (*ini, itu, tersebut*).

## 3. Contoh Soal & Pembahasan
**Paragraf:** "(1) Penggunaan transportasi umum di kota besar membawa banyak manfaat bagi lingkungan. (2) Satu bus kota dapat menggantikan puluhan mobil pribadi di jam sibuk. (3) Hal tersebut secara langsung menekan emisi karbon dioksida hingga 40 persen. (4) Selain itu, kemacetan di jalan protokol pun berkurang signifikan."
- Kalimat (2), (3), dan (4) semuanya menjelaskan dan memberi bukti atas pernyataan umum pada kalimat (1).
- Maka pola paragrafnya adalah **Deduktif** dengan kalimat utama di kalimat **(1)**.

## 4. Tips Cepat UTBK
- Untuk teks 4–5 paragraf, baca **kalimat pertama dan kalimat terakhir** setiap paragraf dulu (teknik skimming) untuk langsung memetakan struktur teks dalam 30 detik.`,
  },
  {
    subject: 'Literasi Bahasa Indonesia',
    title: 'Ide Pokok dan Simpulan',
    description: 'Langkah menemukan gagasan utama bacaan, meringkas simpulan menyeluruh, dan mengenali sikap penulis.',
    estimated_minutes: 18,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Literasi Bahasa Indonesia'],
    content: `## Tujuan Belajar
Membedakan ide pokok, topik, judul, dan simpulan bacaan, serta menghindari opsi pengecoh yang terlalu sempit atau terlalu luas.

## 1. Perbedaan Ide Pokok, Topik, dan Simpulan
- **Topik:** tema besar yang dibicarakan (berupa frasa singkat, misal: *pengelolaan sampah plastik*).
- **Ide Pokok (Gagasan Utama):** inti permasalahan yang dibahas dalam satu paragraf/teks (inti dari kalimat utama).
- **Simpulan:** pernyataan ringkas yang **merangkum keseluruhan isi teks** dari awal hingga akhir (bukan hanya potongan paragraf 1 saja).

## 2. Ciri Opsi Pengecoh yang Harus Dieliminasi
1. **Terlalu Sempit:** hanya mengambil detail atau contoh dari satu kalimat penjelas.
2. **Terlalu Luas:** membicarakan hal di luar ruang lingkup teks.
3. **Salah Fokus / Distorsi:** memakai kata-kata yang persis ada di teks, tetapi mengubah hubungan sebab-akibat atau menyisipkan opini yang tidak ditulis pengarang.

## 3. Mengidentifikasi Sikap / Tujuan Penulis
Perhatikan pilihan kata (diksi) penulis:
- **Objektif / Informatif:** banyak data, fakta, dan penjelasan netral (*menjelaskan, memaparkan*).
- **Kritis / Khawatir:** memakai kata bernada peringatan (*mengancam, mendesak, belum optimal*).
- **Persuasif / Mendorong:** mengajak pembaca bertindak (*perlu, sebaiknya, harus*).

## 4. Contoh Soal & Pembahasan
Jika Paragraf 1 membahas *tingginya konsumsi gula remaja*, Paragraf 2 membahas *risiko diabetes dini akibat gula berlebih*, dan Paragraf 3 membahas *pentingnya membaca label gizi kemasan*, maka:
- **Simpulan paling tepat:** *Tingginya konsumsi gula pada remaja meningkatkan risiko diabetes dini sehingga diperlukan kebiasaan membaca label gizi.* (Mencakup ketiga paragraf secara utuh!).

## 5. Tips Cepat UTBK
- Gunakan rumus **Cek Cakupan**: opsi simpulan yang benar harus bisa memayungi ide pokok paragraf awal, tengah, sekaligus akhir.`,
  },

  // ===================== 6. LITERASI BAHASA INGGRIS =====================
  {
    subject: 'Literasi Bahasa Inggris',
    title: 'Stated Main Idea',
    description: 'Skimming & scanning untuk menemukan main idea, author purpose, tone, dan inference pada teks bahasa Inggris.',
    estimated_minutes: 20,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Literasi Bahasa Inggris'],
    content: `## Tujuan Belajar
Menguasai strategi membaca cepat teks akademik berbahasa Inggris untuk menjawab soal Main Idea, Detail Information, Inference, dan Author's Tone.

## 1. Teknik Skimming untuk Main Idea
Pertanyaan seperti *"What is the main idea of the passage?"* atau *"What does paragraph 2 mainly discuss?"* tidak mengharuskan kamu menerjemahkan setiap kata.
1. Baca **kalimat pertama (topic sentence)** dan **kalimat terakhir** paragraf.
2. Cari **kata kunci yang paling sering diulang** (atau sinonimnya) di seluruh teks.
3. Eliminasi opsi yang terlalu spesifik (hanya menyebut contoh/angka tertentu) atau terlalu umum.

## 2. Membedakan Stated Detail vs Inference
- **Stated Detail** (*According to the passage..., Which of the following is TRUE?*): jawabannya tertulis jelas di teks, biasanya dalam bentuk **parafrase** (kata berbeda, makna sama).
- **Inference** (*It can be inferred that..., The author implies that...*): jawabannya tidak tertulis persis, tetapi merupakan **kesimpulan logis langsung** dari fakta di teks. Hindari asumsi liar!

## 3. Mengenali Author's Tone (Sikap Penulis)
Kosakata tone yang paling sering muncul di opsi UTBK:
- **Objective / Neutral / Informative:** menyampaikan fakta tanpa memihak.
- **Cautious / Concerned:** waspada atau khawatir terhadap suatu dampak.
- **Optimistic / Encouraging:** melihat peluang positif di masa depan.
- **Critical / Skeptical:** meragukan atau mengkritik suatu klaim/kebijakan.

## 4. Contoh Soal & Pembahasan
**Excerpt:** "While urban vertical farming dramatically cuts water usage by up to 90 percent, its high electricity demand for artificial lighting still limits large-scale adoption in developing cities."
- **Main Idea:** *Vertical farming saves water significantly, yet high energy costs still hinder its widespread use.* (Mencakup sisi positif DAN hambatannya — perhatikan kata kontras **"While"**!).

## 5. Tips Cepat UTBK
- Perhatikan kata penghubung kontras (**however, although, while, yet, despite**). Penulis hampir selalu menaruh pesan utamanya tepat setelah kata kontras tersebut!`,
  },
  {
    subject: 'Literasi Bahasa Inggris',
    title: 'Grammar Dasar',
    description: 'Tenses inti, Subject-Verb Agreement, Passive Voice, dan Reference/Pronoun untuk memahami teks UTBK.',
    estimated_minutes: 18,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Literasi Bahasa Inggris'],
    content: `## Tujuan Belajar
Memahami struktur tata bahasa inti bahasa Inggris agar tidak salah menangkap makna kalimat panjang, kalimat pasif, maupun rujukan kata ganti (pronoun reference).

## 1. Subject–Verb Agreement (Kesesuaian Subjek & Kata Kerja)
- **Subjek tunggal (He/She/It/Uncountable)** -> verb + \`-s/-es\` / \`is\` / \`has\` / \`was\`.
- **Subjek jamak (They/We/Plural)** -> verb dasar / \`are\` / \`have\` / \`were\`.
- **Jebakan Frasa Preposisi:** Kata setelah *of, in, with, along with* BUKAN subjek!
  - Contoh: *"The **number** of participants **is** increasing."* (Subjeknya *The number* = tunggal -> \`is\`).
  - Bandingkan: *"A **number** of students **are** joining."* (*A number of* = banyak -> \`are\`).

## 2. Passive Voice (Kalimat Pasif: \`be + V3\`)
Teks ilmiah UTBK sangat sering memakai kalimat pasif. Kenali polanya agar tidak terbalik pelaku & objeknya:
- Present Passive: \`is / are + V3\` (*Data is analyzed by researchers.*)
- Past Passive: \`was / were + V3\` (*The policy was introduced in 2020.*)
- Modal Passive: \`can / must / will + be + V3\` (*The error can be reduced.*)

## 3. Pronoun Reference (Rujukan Kata Ganti)
Soal *"The word 'they' / 'it' / 'this' in paragraph 2 refers to..."*:
- \`it / its\` -> merujuk benda/konsep **tunggal** di kalimat sebelumnya.
- \`they / them / their\` -> merujuk kata benda **jamak** di kalimat sebelumnya.
- \`this / that\` -> bisa merujuk **seluruh gagasan/klausa** pada kalimat tepat sebelumnya.

## 4. Contoh Soal & Pembahasan
**Sentence:** "Researchers tested three new batteries, and **they** found that the solid-state model lasted twice as long."
- Siapa yang menemukan (*found*)? **Researchers** (jamak), bukan *batteries*. Jadi **they** merujuk pada **researchers**.

## 5. Tips Cepat UTBK
- Pada kalimat bahasa Inggris yang sangat panjang (3–4 baris), cari dulu **Subjek utama + Verb utama**, lalu abaikan dulu anak kalimat di antara koma agar inti kalimat langsung terbaca.`,
  },

  // ===================== 7. PENALARAN MATEMATIKA =====================
  {
    subject: 'Penalaran Matematika',
    title: 'Bangun Datar',
    description: 'Rumus luas, keliling, sifat sudut, segitiga Pythagoras, lingkaran, dan aplikasi soal cerita kontekstual.',
    estimated_minutes: 20,
    sort_order: 1,
    image_url: SUBTEST_IMAGES['Penalaran Matematika'],
    content: `## Tujuan Belajar
Menguasai rumus keliling & luas bangun datar utama serta menerapkannya pada soal cerita Penalaran Matematika (denah lahan, biaya keramik, lintasan, dan rasio luas).

## 1. Ringkasan Rumus Wajib Kuasai
- **Persegi (sisi \`s\`):** Luas = \`s^2\`, Keliling = \`4s\`, Diagonal = \`s * akar(2)\`
- **Persegi Panjang (\`p, l\`):** Luas = \`p * l\`, Keliling = \`2(p + l)\`
- **Segitiga (\`a, t\`):** Luas = \`1/2 * a * t\`, jumlah sudut dalam = \`180 derajat\`
- **Trapesium (sisi sejajar \`a, b\`, tinggi \`t\`):** Luas = \`1/2 * (a + b) * t\`
- **Lingkaran (jari-jari \`r\`):** Luas = \`pi * r^2\`, Keliling = \`2 * pi * r\` (pakai \`pi = 22/7\` jika \`r\` kelipatan 7, atau \`3,14\`)

## 2. Tripel Pythagoras Cepat (Hemat Waktu!)
Hafalkan kelipatan dasar segitiga siku-siku ini agar tidak perlu menghitung kuadrat:
- **3 – 4 – 5** (kelipatannya: 6–8–10, 9–12–15, 12–16–20)
- **5 – 12 – 13** (kelipatannya: 10–24–26)
- **7 – 24 – 25**
- **8 – 15 – 17**

## 3. Contoh Soal Kontekstual & Pembahasan
**Soal:** Sebuah taman berbentuk persegi panjang berukuran \`20 m x 14 m\`. Di tengah taman dibuat kolam berbentuk lingkaran berdiameter \`14 m\`. Sisa lahan ditanami rumput dengan biaya Rp50.000 per m². Hitung total biaya rumput!
- Luas taman = \`20 * 14 = 280 m^2\`.
- Jari-jari kolam \`r = 14 / 2 = 7 m\`.
- Luas kolam = \`(22/7) * 7 * 7 = 154 m^2\`.
- Luas rumput = \`280 - 154 = 126 m^2\`.
- Total biaya = \`126 * Rp50.000 = Rp6.300.000\`.

## 4. Tips Cepat UTBK
- Selalu **cek satuan** (cm vs meter)! Ingat \`1 m^2 = 10.000 cm^2\` (bukan 100!).
- Jika diminta luas daerah yang diarsir, hampir selalu lebih cepat dihitung dengan cara: **Luas bangun besar dikurangi luas bangun kecil yang tidak diarsir**.`,
  },
  {
    subject: 'Penalaran Matematika',
    title: 'Matriks Dasar',
    description: 'Ordo matriks, operasi penjumlahan & perkalian matriks, determinan, invers 2x2, dan aplikasi tabel data.',
    estimated_minutes: 20,
    sort_order: 2,
    image_url: SUBTEST_IMAGES['Penalaran Matematika'],
    content: `## Tujuan Belajar
Memahami operasi dasar matriks, menghitung determinan & invers matriks 2x2, serta menerjemahkan soal cerita tabel harga/produksi ke bentuk perkalian matriks.

## 1. Konsep & Operasi Matriks
Matriks berordo \`m x n\` memiliki \`m\` baris dan \`n\` kolom.
- **Penjumlahan & Pengurangan:** hanya bisa dilakukan jika **ordonya sama**; jumlahkan/kurangkan elemen yang seletak.
- **Perkalian Skalar:** kalikan konstanta \`k\` ke **semua** elemen matriks.
- **Perkalian Dua Matriks \`A(m x p) * B(p x n)\`:** syaratnya jumlah kolom A = jumlah baris B, hasilnya berordo \`m x n\`. Caranya: **Baris dikali Kolom** lalu dijumlahkan.
- **Transpose (\`A^T\`):** menukar baris menjadi kolom.

## 2. Determinan & Invers Matriks 2x2
Untuk matriks \`A = [[a, b], [c, d]]\`:
- **Determinan:** \`det(A) = (a * d) - (b * c)\`
- **Matriks Singular (tidak punya invers):** terjadi jika \`det(A) = 0\`.
- **Invers Matriks (\`A^(-1)\`):**
  \`A^(-1) = (1 / det(A)) * [[d, -b], [-c, a]]\`
  *(Tukar posisi a & d, lalu ubah tanda b & c menjadi negatif).*

## 3. Sifat Penting Determinan
- \`det(A * B) = det(A) * det(B)\`
- \`det(A^T) = det(A)\`
- \`det(A^(-1)) = 1 / det(A)\`
- \`det(k * A) = k^2 * det(A)\` *(untuk matriks 2x2)*

## 4. Contoh Soal & Pembahasan
**Soal:** Diketahui \`A = [[4, 3], [2, 2]]\`. Tentukan determinan dan invers matriks A!
- \`det(A) = (4 * 2) - (3 * 2) = 8 - 6 = 2\`.
- \`A^(-1) = (1/2) * [[2, -3], [-2, 4]] = [[1, -1.5], [-1, 2]]\`.

**Aplikasi Soal Cerita:**
Toko menjual 3 buku & 2 pena seharga Rp26.000, serta 1 buku & 4 pena seharga Rp22.000. Dalam bentuk matriks:
\`[[3, 2], [1, 4]] * [[x], [y]] = [[26000], [22000]]\`
Dari sini bisa diselesaikan langsung dengan eliminasi atau invers matriks!

## 5. Tips Cepat UTBK
- Jika soal menanyakan \`det(A * B)\`, JANGAN mengalikan matriks A dan B dulu! Cukup hitung \`det(A)\` dan \`det(B)\` masing-masing lalu kalikan — jauh lebih cepat dan minim salah hitung.`,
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

module.exports = { materials, videos, SUBTEST_IMAGES };
