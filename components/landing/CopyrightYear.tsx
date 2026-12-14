import { cacheLife } from "next/cache";

/**
 * Tahun berjalan untuk hak cipta di footer.
 * Dengan Cache Components, akses waktu (new Date()) harus di-cache atau
 * ditunda ke request. Di sini hasilnya di-cache dan diperbarui harian.
 */
export default async function CopyrightYear() {
  "use cache";
  cacheLife("days");

  return <>{new Date().getFullYear()}</>;
}
