// Bank soal latihan bagian 3: Algoritma (Penalaran Umum) dan Matriks (Penalaran Matematika). Tiap bank 10 soal.
// Format: pilihan ganda = [teks, A, B, C, D, E, kunci]; isian singkat = { t: teks, sa: [jawaban diterima] }.

module.exports = [
  {
    subtest: 'Penalaran Umum',
    judul: 'PU · Algoritma Dasar',
    items: [
      ['Diketahui x = 3. Langkah: x = x × 2, lalu x = x + 1. Nilai x akhir adalah...', '5', '6', '7', '8', '9', 'C'],
      ['Diketahui s = 0. Untuk i = 1 sampai 4, lakukan s = s + i. Nilai s akhir adalah...', '6', '8', '10', '12', '14', 'C'],
      ['Algoritma mencari nilai terbesar dari data 4, 9, dan 2. Hasilnya adalah...', '2', '4', '6', '9', '11', 'D'],
      ['Urutan langkah menghitung rata-rata: (1) bagi dengan banyak data, (2) jumlahkan semua data, (3) baca data. Urutan yang benar adalah...', '1-2-3', '2-1-3', '3-2-1', '3-1-2', '2-3-1', 'C'],
      ['Algoritma: jika x > 0 maka y = 1, selain itu y = −1. Jika x = −5, nilai y adalah...', '0', '1', '−1', '5', '−5', 'C'],
      ['Nilai p = 2 dan q = 5 ditukar dengan variabel bantu t. Nilai p setelah pertukaran adalah...', '2', '3', '5', '7', '10', 'C'],
      ['Perulangan: untuk i = 1 sampai 10, langkah 2 (i = i + 2). Banyak perulangan adalah...', '4', '5', '6', '9', '10', 'B'],
      { t: 'Diketahui n = 7. Selama n > 1, lakukan n = n − 2. Nilai n terakhir adalah...', sa: ['1', 'satu'] },
      { t: 'Sebuah algoritma memiliki 3 langkah, dan setiap langkah dilakukan 4 kali. Total langkah yang dijalankan adalah...', sa: ['12', 'dua belas'] },
      ['Dalam flowchart, simbol belah ketupat menyatakan...', 'proses', 'keputusan', 'mulai atau selesai', 'input', 'output', 'B'],
    ],
  },
  {
    subtest: 'Penalaran Matematika',
    judul: 'PM · Matriks Dasar',
    items: [
      ['Diketahui A = [[1,2],[3,4]] dan B = [[0,1],[1,0]]. Hasil A + B adalah...', '[[1,3],[4,4]]', '[[1,2],[3,4]]', '[[0,2],[4,0]]', '[[1,1],[1,1]]', '[[2,3],[4,5]]', 'A'],
      ['Transpose dari A = [[1,2],[3,4]] adalah...', '[[1,2],[3,4]]', '[[1,3],[2,4]]', '[[4,3],[2,1]]', '[[3,1],[4,2]]', '[[2,1],[4,3]]', 'B'],
      ['Matriks berordo 2×3 dikalikan matriks berordo 3×2. Ordo hasilnya adalah...', '2×3', '3×2', '2×2', '3×3', '1×1', 'C'],
      ['Diketahui A = [[1,2],[0,1]] dan B = [[2,0],[1,3]]. Hasil AB adalah...', '[[4,6],[1,3]]', '[[2,2],[1,3]]', '[[3,6],[1,3]]', '[[4,2],[1,4]]', '[[2,6],[1,3]]', 'A'],
      ['Determinan dari [[3,2],[1,4]] adalah...', '8', '10', '12', '14', '5', 'B'],
      ['Determinan dari [[2,4],[1,3]] adalah...', '0', '2', '4', '6', '10', 'B'],
      ['Jika I adalah matriks identitas 2×2 dan A adalah matriks 2×2, maka A × I sama dengan...', 'A', 'matriks nol', 'I', 'Aᵀ', '−A', 'A'],
      ['Invers dari [[2,1],[1,1]] adalah...', '[[1,−1],[−1,2]]', '[[1,1],[1,2]]', '[[2,−1],[−1,1]]', '[[−1,1],[1,−2]]', '[[1,−2],[−1,2]]', 'A'],
      { t: 'Jika determinan matriks 2×2 A adalah 5, berapakah determinan dari 2A?', sa: ['20', 'dua puluh'] },
      { t: 'Diketahui [[1,2],[3,4]] + [[5,6],[7,8]]. Tulis elemen pada baris 1 kolom 2 dari hasil penjumlahan tersebut.', sa: ['8', 'delapan'] },
    ],
  },
];
