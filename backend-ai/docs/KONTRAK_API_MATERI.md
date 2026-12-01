# Kontrak API materi (fix16) — untuk Ryan (web) dan Alfikri (mobile)

## Body materi (admin: POST /api/admin/materials, PUT /api/admin/materials/:id; mentor: POST /api/panel/mentor/materials, PUT .../:id) — Request Body
| Field | Wajib | Catatan |
|---|---|---|
| `subject`, `title` | ya | |
| `description` | tidak | ringkasan singkat, tampil di daftar |
| **`content`** | salah satu dengan `content_url` | **BARU.** isi materi teks, ≤100.000 karakter, paragraf dipisah baris kosong |
| `content_url` | salah satu dengan `content` | **BERUBAH:** tadinya wajib, sekarang opsional (link YouTube/Drive pendukung) |
| `image_url` | tidak | sampul, dari `POST /api/uploads?purpose=material` |
| `estimated_minutes`, `sort_order` | tidak | |
Saat PUT: `content` tidak dikirim = isi lama tetap; `content: ""` = dihapus.

## Response
- Admin/mentor `GET .../materials` (daftar): tambahan `has_content` (boolean), TANPA `content`.
- Admin `GET /api/admin/materials/:id`: tambahan `content`.
- Siswa `GET /api/materials` (daftar): tambahan `has_content`, tanpa `content`.
- Siswa `GET /api/materials/:id` (detail): tambahan `content` (bisa null bila materi hanya link).
Mobile: tampilkan `content` sebagai teks biasa (tanpa library) dan tombol "Buka link" bila `content_url` ada.
Alur status materi tidak berubah (draft → pending_review → approved → published; tolak wajib catatan).
