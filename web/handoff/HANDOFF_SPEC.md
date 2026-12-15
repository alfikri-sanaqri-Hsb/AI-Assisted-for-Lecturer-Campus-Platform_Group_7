# Handoff Spec: Web Admin & Mentor Sahabat Alfary

Nilai diambil dari kode di `web/` (Next.js 16, React 19, Tailwind CSS 4.3.3). Token: `design-tokens.json` / `design-tokens.css`. Detail komponen: `COMPONENT_SPECS.md`.

## 1. Fondasi visual

| Peran | Nilai |
|---|---|
| Primary (tombol, menu aktif) | brand-500 `#3975d7`, hover brand-600 `#2858bc` |
| Teks utama / sekunder | ink `#383b3f` / muted `#64748b` |
| Garis | line `#e2e8f0` |
| Surface (header tabel, hover ikon) | `#f2f4f7` |
| Latar halaman | `#f4f7fb` + 3 radial-gradient biru, `background-attachment: fixed` |
| Latar login | `#f4f8ff` |

Catatan: tombol submit **login** berbeda, yaitu brand-600 dengan hover brand-700.

### Tipografi
Stack: Plus Jakarta Sans, Poppins, Inter, lalu font sistem. `letter-spacing: -0.01em`, antialiased.

| Pemakaian | Ukuran / line-height | Weight |
|---|---|---|
| Judul halaman (PageHeader) | 20px, 24px mulai 640px | 600 |
| Judul banner | 24px, 30px mulai 640px | 700 |
| Judul seksi, panel, tabel | 18/28 | 700 |
| Angka KPI | 30/36, `tabular-nums` | 700 |
| Isi, menu, input | 14/20 | 400–600 |
| Sel tabel | 12px, 14px mulai 640px | 400–500 |
| Tombol kecil, badge, hint | 12/16 | 500–600 |
| Header kolom tabel | 11px, uppercase, 0.05em | 600 |
| Label sangat kecil (grafik) | 10px | 400–600 |

## 2. Layout desktop 1440px

1440px adalah **acuan desain**. Kode hanya memakai breakpoint Tailwind: sm 640, md 768, lg 1024, xl 1280.

```
|<- 288 ->|<------------------ 1152 ------------------>|
| Sidebar | Topbar 64 (sticky)                         |
| fixed   |--------------------------------------------|
|         | main: max 1280, padding 32                 |
|         |   isi efektif 1088                         |
```

| Area | Spesifikasi |
|---|---|
| Sidebar | lebar 288px, `fixed`, tinggi penuh, z 40, putih 68% + blur 40px |
| Header sidebar | tinggi 64px, padding x 20px |
| Topbar | tinggi 64px, `sticky top-0`, z 20, putih 62% + blur 24px, padding x 32px |
| Area kanan | `padding-left: 288px` mulai 1024px |
| Main | `max-width: 1280px`, tengah, padding 32px (atas-bawah dan kiri-kanan) |
| Pencarian menu topbar | 288px (md), 320px (lg ke atas) |

Lebar di 1440px belum dikurangi scrollbar vertikal (di Windows kira-kira 15px).

### Grid
Tidak ada grid 12 kolom. Grid dipakai per seksi, gap 16px.

| Seksi | Kolom | Lebar kartu di 1440 |
|---|---|---|
| StatSection | 1, 2 (sm), 4 (xl) | 260px |
| KpiGrid (Analitik) | 1, 2 (sm), 3 (xl) | 352px |

### Aturan scroll
- Halaman: scroll pada body. Sidebar dan topbar tetap.
- Sidebar: hanya daftar menu yang scroll (`flex-1 overflow-y-auto`).
- Tabel: scroll horizontal di pembungkus, `min-width: 720px`, kolom Aksi `sticky right-0`.
- Modal: body dikunci; hanya konten modal yang scroll, header dan footer tetap. Tinggi maks `min(90vh, 720px)`.

### Di bawah 1024px
Sidebar tersembunyi, dibuka lewat tombol menu (checkbox `#nav-toggle`), dengan overlay ink 30%. Padding main 16px (24px mulai 640px), atas-bawah 24px.

## 3. Aturan spacing

Basis 4px, dengan setengah langkah 2px (2, 6, 10, 14px) yang memang dipakai. Sistemnya bukan 8px murni.

| Konteks | Nilai |
|---|---|
| Margin halaman | 16 / 24 / 32px (mobile / sm / lg) |
| Jarak antarseksi | 24px; StatSection memakai `margin-top: 32px` |
| Padding kartu KPI | 20px |
| Padding kartu tabel / panel kosong | 20px, 24px mulai 640px |
| Padding banner | 24px, 32px mulai 640px |
| Padding modal | 16px, 24px mulai 640px (x); header atas 16/20px, bawah 12px |
| Sel tabel | 12px x 12px |
| Gap grid kartu | 16px |
| Gap antarkolom form (FormModal) | 16px |
| Label ke input | 6px |
| Gap antartombol | 8px |
| Ikon ke teks: menu sidebar | 12px |
| Ikon ke teks: tombol dan badge | 6px |
| Ikon ke teks: alert | 10px (ActionAlert), 12px (ErrorState) |
| Item menu | padding 10px x 12px, antaritem 4px, antargrup 24px |

Radius: kontrol 12px (dominan), tombol kecil 8px, kartu 20px, modal 16px, badge penuh.

## 4. State interaksi

| State | Aturan yang ada di kode |
|---|---|
| Default | Lihat tiap komponen |
| Hover | Primary: brand-500 ke brand-600. Sekunder: `white/80` ke `white`. Menu: latar brand-50 70%, teks brand-600. Ikon aksi: latar brand-50 (hapus: rose-50). Baris tabel: `white/80`. Kartu StatSection: naik 2px + shadow-md |
| Active (ditekan) | **Tidak didefinisikan** |
| Selected / current | Menu: latar brand-500, teks putih, `aria-current="page"`. Baris terpilih: brand-50 60% |
| Focus menu dan tautan | outline 2px brand-600, offset 2px |
| Focus input | border brand-500 + ring 2px brand-500 20% (login: ring 4px brand-100) |
| Focus login submit | ring 4px brand-200 |
| Disabled tombol modal | opacity 0.6, `cursor-not-allowed` |
| Disabled pagination | opacity 0.4 |
| Disabled menu | teks muted 60%, `title="Segera tersedia"` |
| Loading | Spinner `animate-spin`, border brand-200 dengan puncak brand-600. Tombol konfirmasi: "Memproses..." |
| Error input | border rose-400, ring rose-500 20%, pesan 12px rose-600 |
| Error halaman | `ErrorState` (rose, tombol "Coba lagi") |
| Hasil aksi | `ActionAlert` atau toast tabel |
| Kosong | ikon inbox + judul + penjelasan |

Transisi 150–300ms. `prefers-reduced-motion` dihormati di `globals.css`.

## 5. Temuan yang perlu ditindaklanjuti

Belum diubah; ini hanya catatan.

1. **Font tidak dimuat.** Tidak ada `next/font` atau nama "Plus Jakarta" di komponen yang diaudit, dan `globals.css` tidak mengimpor font. Tampilan bergantung pada font di komputer pengguna.
2. **Favicon masih bawaan Next.js** (`src/app/favicon.ico`).
3. **Belum ada logo resmi.** Logo berupa teks "SA".
4. **Kelas animasi toast tidak aktif.** `animate-in`, `fade-in`, `slide-in-from-bottom-5` butuh plugin yang tidak ada di `package-lock.json`.
5. **Token `--shadow-card` tidak dipakai** di komponen yang diaudit.
6. **Tiga warna latar berbeda:** surface, body, dan login.
7. **Menu Siswa Binaan tidak ada** di navigasi Mentor, padahal komponennya ada (`components/mentor/student-binaan-management.tsx`).
8. **Tinggi tombol belum seragam** (tombol tabel sekitar 32px, tombol modal minimal 40px).

## 6. Batas audit

Audit berdasarkan pembacaan kode, bukan pemeriksaan tampilan di browser. Sebagian besar kelas dihitung dari komponen di `src/components` dan dashboard; halaman `page.tsx` yang hanya membungkus komponen tidak diperiksa satu per satu.
