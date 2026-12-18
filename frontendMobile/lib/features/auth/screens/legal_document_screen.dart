import 'package:flutter/material.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../../core/widgets/app_section_card.dart';

enum LegalDocumentType { terms, privacy }

class LegalDocumentScreen extends StatelessWidget {
  const LegalDocumentScreen({super.key, required this.type});

  final LegalDocumentType type;

  bool get _isTerms => type == LegalDocumentType.terms;

  @override
  Widget build(BuildContext context) {
    final sections = _isTerms ? _termsSections : _privacySections;
    return AppHeaderScaffold(
      title: _isTerms ? 'Ketentuan Layanan' : 'Kebijakan Privasi',
      subtitle: _isTerms
          ? 'Panduan penggunaan Sahabat Alfary secara aman dan bertanggung jawab.'
          : 'Cara Sahabat Alfary menggunakan dan melindungi data akunmu.',
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: DS.primarySoft,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Text(
            _isTerms
                ? 'Dengan menggunakan aplikasi, kamu menyetujui ketentuan berikut. Baca dengan saksama sebelum menggunakan layanan.'
                : 'Kami menggunakan data seperlunya untuk menyediakan akun, pengalaman belajar, keamanan, dan notifikasi.',
            style: DS.body.copyWith(color: DS.primary),
          ),
        ),
        for (final section in sections)
          AppSectionCard(
            title: section.$1,
            children: [
              for (final paragraph in section.$2)
                Text(paragraph, style: DS.body),
            ],
          ),
        Text(
          'Jika ada pertanyaan atau permintaan terkait ketentuan dan privasi, hubungi tim kami melalui menu Bantuan dan Saran di aplikasi.',
          style: DS.caption,
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
}

const _termsSections = <(String, List<String>)>[
  (
    '1. Tentang layanan',
    [
      'Sahabat Alfary menyediakan materi, latihan soal, tryout, informasi kelas live, dan ringkasan progres untuk membantu persiapan belajar. Fitur dan konten dapat berubah seiring pengembangan aplikasi.',
      'Hasil latihan dan analisis merupakan alat bantu belajar, bukan jaminan kelulusan, skor tertentu, atau penerimaan di perguruan tinggi.',
    ],
  ),
  (
    '2. Akun dan keamanan',
    [
      'Kamu bertanggung jawab menjaga kerahasiaan kredensial, memastikan informasi akun tetap akurat, dan segera memberi tahu tim kami jika menduga akun digunakan tanpa izin.',
      'Gunakan akun secara pribadi. Jangan mengunggah konten yang melanggar hukum, hak orang lain, atau mengganggu keamanan dan ketersediaan layanan.',
    ],
  ),
  (
    '3. Tryout dan kelas live',
    [
      'Tryout dapat menggunakan kamera untuk pemeriksaan integritas selama sesi ujian. Izin kamera akan diminta sebelum fitur tersebut digunakan.',
      'Jadwal kelas live, ketersediaan mentor, dan tautan pertemuan bergantung pada informasi yang tersedia dari penyelenggara.',
    ],
  ),
  (
    '4. Membership dan pembayaran',
    [
      'Harga, masa aktif, dan manfaat paket ditampilkan sebelum pesanan dibuat. Pembayaran diproses melalui penyedia pembayaran yang ditampilkan pada alur checkout.',
      'Akses premium aktif setelah status pembayaran dikonfirmasi oleh sistem. Simpan bukti transaksi dan hubungi bantuan jika status belum diperbarui.',
    ],
  ),
  (
    '5. Ketersediaan dan perubahan',
    [
      'Kami berupaya menjaga layanan tetap tersedia, tetapi pemeliharaan, gangguan jaringan, atau kendala penyedia layanan dapat menyebabkan fitur tidak dapat diakses sementara.',
      'Ketentuan ini dapat diperbarui. Versi terbaru akan tersedia di aplikasi; penggunaan layanan setelah pembaruan berarti kamu menerima ketentuan yang berlaku.',
    ],
  ),
];

const _privacySections = <(String, List<String>)>[
  (
    '1. Data yang digunakan',
    [
      'Data akun seperti nama, email, universitas, dan informasi profil yang kamu berikan digunakan untuk mengelola akun dan menampilkan profil.',
      'Aktivitas belajar, jawaban latihan, hasil tryout, dan streak digunakan untuk menyajikan progres dan rekomendasi belajar.',
      'Token perangkat digunakan untuk mendaftarkan perangkat agar dapat menerima notifikasi. Foto profil dan izin kamera hanya dipakai untuk fitur yang kamu pilih.',
    ],
  ),
  (
    '2. Tujuan pemrosesan',
    [
      'Data diproses untuk menjalankan fitur aplikasi, menyimpan progres, menjaga keamanan akun dan sesi ujian, menanggapi permintaan bantuan, serta mengirim notifikasi sesuai preferensimu.',
      'Informasi transaksi digunakan untuk membuat pesanan dan memeriksa status pembayaran. Informasi pembayaran sensitif diproses oleh penyedia pembayaran dan tidak diminta melalui kolom pesan bantuan.',
    ],
  ),
  (
    '3. Layanan pihak ketiga',
    [
      'Sebagian fungsi dapat menggunakan penyedia layanan seperti Firebase untuk notifikasi dan penyedia pembayaran yang ditampilkan saat checkout. Data yang diperlukan dibagikan sebatas untuk menjalankan fungsi tersebut dan tunduk pada kebijakan penyedia terkait.',
    ],
  ),
  (
    '4. Penyimpanan dan perlindungan',
    [
      'Kami menerapkan langkah teknis dan operasional yang wajar untuk melindungi data. Tidak ada layanan digital yang dapat menjamin keamanan mutlak; gunakan kata sandi yang kuat dan jangan membagikan kode verifikasi.',
      'Data disimpan selama diperlukan untuk menyediakan layanan, memenuhi kewajiban operasional, dan menyelesaikan masalah akun atau transaksi.',
    ],
  ),
  (
    '5. Pilihan dan permintaan pengguna',
    [
      'Kamu dapat memperbarui sebagian informasi melalui Edit Profil dan mengatur kategori notifikasi pada Pengaturan. Untuk koreksi atau permintaan terkait data akun, hubungi tim melalui Bantuan dan Saran.',
    ],
  ),
];
