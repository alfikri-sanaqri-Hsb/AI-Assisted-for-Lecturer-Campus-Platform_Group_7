# Inventaris Ikon

Aplikasi **tidak memakai `lucide-react`** atau library ikon lain. Semua ikon adalah SVG buatan sendiri di `src/components/ui/icon.tsx` (34 ikon), ditambah beberapa SVG inline di halaman login dan reset password.

Spesifikasi `Icon`: viewBox 24x24, `stroke="currentColor"`, stroke 1.75, ujung dan sambungan bulat, ukuran bawaan 20px.

Berkas SVG di `icons/` sudah siap pakai, tidak perlu diekspor lagi. Warnanya mengikuti `currentColor` bila SVG disisipkan inline; lewat `<img>` warnanya hitam.

Kolom "Dipakai di" menyebut nama berkas yang diaudit.

| Ikon (`icons/<nama>.svg`) | Dipakai di |
|---|---|
| dashboard | navigation |
| book | navigation, analytics, management-section, dashboard mentor |
| file | navigation, analytics, dashboard mentor |
| clipboard | navigation, analytics, dashboard, tryout-package-management, student-binaan |
| calendar | navigation, dashboard, schedule-management, schedule-view |
| users | navigation, analytics, dashboard, management-section, student-binaan |
| mentor | navigation, analytics, dashboard |
| review | navigation, analytics, material/question/tryout authoring, material-management |
| settings | navigation, mentor-management |
| profile | navigation |
| flashcard, chart | navigation |
| revise | analytics, management-section, dashboard mentor, tryout-authoring |
| search | data-table, header-tools |
| bell | header-tools |
| menu | app-shell |
| close | app-shell, modal, data-table, async-state, halaman pengelolaan |
| inbox | data-table, empty-panel |
| plus, edit | data-table, halaman pengelolaan dan authoring |
| trash | data-table, content-review-hub, halaman pengelolaan |
| eye, download | data-table |
| info | content-review-hub, halaman pengelolaan dan authoring |
| upload | account-profile-settings, material-form-modal, profile-view |
| image | batch-question-modal |
| chevron-down | data-table, table-modal |
| chevron-up, chevron-left | data-table |
| chevron-right | data-table, schedule-view |
| check | async-state, data-table, settings-hub, halaman pengelolaan |
| alert | async-state, modal, data-table, simulation-banner, halaman 404 |
| refresh | data-table, analytics widgets |
| filter | tidak ditemukan pemakaiannya di berkas yang diaudit |

## SVG inline (`icons/auth-*.svg`)

| Berkas | Dipakai di |
|---|---|
| auth-mail, auth-lock, auth-eye, auth-eye-off, auth-arrow-right, auth-alert-circle | login-form |
| auth-book, auth-shield-check | halaman login |
| auth-check | reset-password-form |

## Aset lain

| Berkas | Status |
|---|---|
| `logo-sahabat-alfary-monogram.svg` | **Rekonstruksi** dari markup sidebar ("SA"), bukan logo resmi. Teksnya bergantung pada font yang terpasang |
| `avatar-default-initials.svg` | **Contoh** avatar inisial berdasarkan kelas di session-identity; di aplikasi avatar dibuat dengan CSS |

Tidak disalin: `favicon.ico`, karena masih logo bawaan Next.js. Folder `public/` tidak ada dan tidak ditemukan file ilustrasi.
