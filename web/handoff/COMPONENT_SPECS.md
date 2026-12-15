# Component Specs: Web Admin & Mentor Sahabat Alfary

Path relatif terhadap `web/src/`.

## 1. Button

**Lokasi:** belum ada komponen `Button`. Kelas ditulis langsung di tiap komponen.

| Varian | Kelas acuan |
|---|---|
| Primary | `rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold shadow-xs shadow-brand-500/25` |
| Secondary | `rounded-xl border border-line bg-white/80 hover:bg-white text-ink font-semibold` |
| Danger | `rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold` |
| Icon | `grid size-8 place-items-center rounded-lg text-muted hover:bg-brand-50 hover:text-brand-600` |
| Login submit | `w-full rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-3 text-sm font-bold` |

| Ukuran | Kelas |
|---|---|
| Kecil (toolbar tabel) | `px-3.5 py-2 text-xs` |
| Sedang (modal) | `min-h-10 px-4 py-2 text-sm` |
| Penuh (login) | `px-4 py-3 text-sm` |

**Aturan:** satu aksi primary per area. Tombol ikon sebaiknya punya `aria-label`. Sertakan `type="button"` bila bukan submit.

```tsx
<button type="button" className="min-h-10 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60">
  Simpan
</button>
```

## 2. Status Badge

**Lokasi:** `components/ui/data-table/status-badge.tsx`, `content-status-badge.tsx`

| Varian | Otomatis bila teks mengandung |
|---|---|
| danger | nonaktif, revisi, tolak, batal |
| warning | tunggu, pending, proses, jadwal, belum |
| success | aktif, terbit, setuju, selesai, lulus |
| brand | tps, snbt, utbk, kuantitatif, penalaran |
| neutral | selain di atas |
| info, muted | hanya lewat prop `variant` |

Urutan pengecekan: dari atas ke bawah. Satu ukuran: `px-2.5 py-1 text-xs`, pill, titik 6px.

| Prop | Tipe | Keterangan |
|---|---|---|
| `status` | string, number, null | Kosong menjadi "Status belum tersedia" |
| `variant` | BadgeVariant? | Menimpa deteksi otomatis |
| `icon` | ReactNode? | Mengganti titik |

**Aturan:** untuk status Materi, Bank Soal, dan TryOut pakai `ContentStatusBadge` (label dari `CONTENT_STATUS_LABELS`). Jangan mengandalkan warna saja.

```tsx
<ContentStatusBadge status="SUBMITTED" />
<StatusBadge status="Aktif" />
```

## 3. KPI Card

Ada dua implementasi.

| | StatSection | KpiGrid |
|---|---|---|
| Lokasi | `components/dashboard/stat-section.tsx` | `components/analytics/widgets.tsx` |
| Props | `id`, `title`, `stats: {id,label,value,hint,icon}[]` | `items: {label,value,note,icon}[]` |
| Kolom | 1 / 2 / 4 | 1 / 2 / 3 |
| Ikon | 24px dalam kotak 48px | 20px tanpa kotak |
| Nilai `null` | "Belum tersedia" | "—" dan "Data belum tersedia" |
| Hover | naik 2px | tidak ada |

**Aturan:** kirim `null` bila data tidak ada, jangan 0. Angka diformat `id-ID`. Teks deskripsi di StatSection tertulis tetap di komponen.

```tsx
<KpiGrid items={[{ label: "Siswa", value: total, note: "Terdaftar", icon: "users" }]} />
```

## 4. Data Table

**Lokasi:** `components/ui/data-table/data-table.tsx`, tipe di `types.ts`

**Mode:** `local` (bawaan) atau `controlled` (`onCreate`, `onUpdate`, `onDelete`). Pagination server lewat `serverPagination`.

| Prop utama | Keterangan |
|---|---|
| `title`, `columns`, `data` | Wajib. Tiap baris punya `id` |
| `searchKeys`, `searchPlaceholder`, `filters` | Pencarian dan filter |
| `formFields` | Syarat munculnya Tambah/Ubah |
| `capabilities` | `create`, `edit`, `delete`, `bulkDelete`, `export` |
| `isLoading`, `errorMessage`, `onRetry`, `onRefresh` | State data |
| `canEditRow`, `canDeleteRow`, `customRowActions`, `renderCustomDetail` | Per baris |
| `initialPageSize` | Bawaan 5 |

**Bawaan:** create, edit, export aktif; **delete dan bulkDelete mati**. Komentar di `types.ts` berbeda dengan ini; yang berlaku adalah kode di `data-table.tsx`.

`ColumnDef`: `key`, `header`, `sortable`, `className`, `sortValue`, `exportValue`, `render`.

**Aturan:** isi `exportValue` bila tampilan berbeda dari data. Lebar minimum 720px; kolom Aksi menempel di kanan; teks sel maks 280px.

```tsx
<DataTable
  title="Siswa"
  columns={[{ key: "name", header: "Nama", sortable: true }]}
  data={students}
  searchKeys={["name"]}
/>
```

## 5. Analytics Chart

**Lokasi:** `components/analytics/widgets.tsx` (SVG/kanvas tidak dipakai; murni `div`)

| Komponen | Props | Spesifikasi |
|---|---|---|
| `TrendChart` | `buckets`, `series: {name, dates}[]` | Batang berkelompok, tinggi 176px, lebar batang maks 16px. Warna: brand-700, brand-300, amber-500 |
| `BarList` | `items: {label, value}[]` | Batang horizontal 10px, latar brand-50, isi brand-500 |
| `Panel` | `title`, `description`, `children` | Wadah grafik |
| `Toolbar` | `period`, `onPeriod`, `at`, `onReload` | Periode dan muat ulang |

**Aturan:** maksimal 3 seri (hanya ada 3 warna). `TrendChart` menyediakan "Lihat sebagai tabel". Sumbu mulai dari 0.

```tsx
<Panel title="Tren" description="Per periode">
  <TrendChart buckets={buckets} series={[{ name: "Soal", dates }]} />
</Panel>
```

## 6. Modal Verifikasi

**Lokasi:** dasar `components/ui/data-table/table-modal.tsx`; alur verifikasi `components/admin/content-review-hub.tsx` (`AdminContentReviewHub`)

| Komponen | Lebar | Props utama |
|---|---|---|
| `GlassModal` | bawaan `max-w-lg` (512px) | `isOpen`, `onClose`, `title`, `subtitle`, `footer`, `maxWidth`, `closeOnBackdrop` |
| `ConfirmModal` | 448px | `onConfirm`, `message`, `confirmLabel` ("Hapus"), `confirmVariant` (`danger`/`brand`) |
| `FormModal` | 512px | `fields`, `onSubmit`, `initialData`, `submitLabel` ("Simpan") |
| `DetailModal` | - | `data`, `labels`, `renderCustom` |
| Telaah konten | 672px | isi konten, metadata, riwayat audit |
| Tolak konten | - | alasan penolakan wajib |

**Perilaku GlassModal:** fokus masuk ke isian pertama, Tab terperangkap, Escape menutup, fokus kembali ke pemicu, scroll body dikunci. `FormModal` tidak tertutup saat klik latar. `ConfirmModal` tetap terbuka bila `onConfirm` mengembalikan `{ ok: false }`.

```tsx
<ConfirmModal isOpen={open} onClose={close} onConfirm={approve}
  title="Setujui konten?" message="Konten akan diterbitkan."
  confirmLabel="Setujui" confirmVariant="brand" />
```

## 7. Input dan Search

**Lokasi:** `table-modal.tsx` (`INPUT_BASE`), `data-table.tsx`, `components/layout/header-tools.tsx`, `components/auth/login-form.tsx`

| Varian | Ukuran | Catatan |
|---|---|---|
| Form | `rounded-xl px-3.5 py-2.5 text-sm` | Error: border rose-400 |
| Cari tabel | `pl-9 pr-8 py-2 text-xs`, 14px mulai 640px, maks 448px | Ikon cari 16px, tombol hapus 14px |
| Cari menu | `h-10 pl-9 pr-3 text-sm` | Lebar 288/320px, tampil mulai 768px |
| Login | `py-3 pl-11 pr-12 text-sm` | Ikon 18px, ring 4px |
| Filter select | `text-xs font-medium pl-3 pr-8 py-2` | Ikon chevron 14px |

`FormField`: `name`, `label`, `type` (text, number, select, textarea, email, tel, date, time), `required`, `options`, `helpText`, `min`, `max`, `minValue`, `maxValue`, `step`, `normalize`, `validate`.

**Aturan:** tiap input punya label. `minValue`/`maxValue` hanya membatasi pemilih; aturan wajib ditulis di `validate`.

```tsx
const fields: FormField[] = [{ name: "email", label: "Email", type: "email", required: true }];
```

## 8. Sidebar Navigation

**Lokasi:** `components/layout/app-shell.tsx`, `nav-link.tsx`, data menu di `lib/navigation.ts`

| Komponen | Props |
|---|---|
| `AppShell` | `role: "admin" \| "mentor"`, `children` |
| `NavLink` | `href`, `children` |

| Peran | Menu |
|---|---|
| Admin | Utama: Dashboard, Analitik. Pengguna: Siswa, Daftar Mentor. Akademik: Materi Pembelajaran, Flashcard, Bank Soal, Paket TryOut, Jadwal. Konten: Peninjauan Konten. Pengaturan |
| Mentor | Utama: Dashboard, Analitik. Akademik: Materi Pembelajaran, Bank Soal, Paket TryOut, Jadwal. Akun: Profil |

**State:** default teks ink; hover brand-50 + brand-600; aktif brand-500 + putih (termasuk sub-rute); tanpa `href` tampil nonaktif.

**Aturan:** tambah menu lewat `NAV_BY_ROLE`, bukan di `AppShell`. Kartu "Mode Peran" menonaktifkan pratinjau lintas peran saat login sungguhan. Menyembunyikan menu bukan pengamanan; hak akses dijaga backend.

```tsx
<AppShell role="admin">{children}</AppShell>
```

## Pelengkap

| Komponen | Lokasi |
|---|---|
| `LoadingState`, `ErrorState`, `ActionAlert` | `components/ui/async-state.tsx` |
| `PageHeader` | `components/layout/page-header.tsx` |
| `EmptyPanel`, `WelcomeBanner`, `SimulationBanner` | `components/dashboard/` |
| `Icon` | `components/ui/icon.tsx` |
