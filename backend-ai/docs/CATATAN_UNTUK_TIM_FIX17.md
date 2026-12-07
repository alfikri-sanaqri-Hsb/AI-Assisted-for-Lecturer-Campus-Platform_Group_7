# Catatan untuk tim (fix17)

## Untuk Ryan (web)
- `PUT /api/admin/mentors/:id/profile` **sudah dihapus** (konsep rapat: admin hanya mengisi profil saat pendaftaran mentor lewat `POST /api/admin/mentors`). `GET /api/admin/mentors/:id/profile` tetap ada.
- Mentor mengubah profilnya sendiri lewat `GET/PUT /api/panel/mentor/profile` (bukan `/mentors/:id/profile`). Field: `name, title, subject, bio, availability_notes, phone`.
- Endpoint siswa binaan sudah tidak ada. Hapus kolom/UI siswa binaan. `total_students_assisted` selalu 0, sembunyikan dari tampilan.
- Mentor yang izinnya belum dinyalakan admin mendapat **403** dengan pesan "Anda belum diberi izin ... Hubungi admin." saat membuat/mengubah/mengajukan/menghapus **materi** (sama seperti soal dan tryout). Tampilkan pesan itu apa adanya. Izin diatur admin lewat `PATCH /api/admin/mentors/:id/permissions` (`canCreateMaterials`, `canCreateQuestions`, `canCreateTryouts`, `canDirectPublish`).
- Panel mentor lengkap: `/summary`, `/materials*`, `/questions*`, `/tryouts*` (buat, ubah, ajukan, hapus draft), `/schedules` (hanya baca), `/profile`.

## Untuk Alfikri (mobile)
- Tidak ada perubahan endpoint untuk siswa. Setelah backend di-deploy, ganti alamat API ke URL Railway (https) lalu build APK sekali.
