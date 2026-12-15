/**
 * Pemformat tampilan. Data disimpan dalam format mesin (ISO), lalu diubah
 * menjadi teks Indonesia hanya saat ditampilkan.
 */

const MONTHS_ID_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** Normalizes number values and numeric strings used by rating responses. */
export function formatRating(value: unknown): string {
  const rating = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : Number.NaN;
  return Number.isFinite(rating) ? rating.toFixed(1) : "—";
}

/**
 * "2026-11-20" -> "20 Nov 2026". Nama bulan ditulis tetap (bukan dari Intl)
 * agar hasilnya sama di semua browser dan server. Masukan yang bukan format
 * YYYY-MM-DD dikembalikan apa adanya.
 */
export function formatDateId(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const [, year, month, day] = match;
  const monthName = MONTHS_ID_SHORT[Number(month) - 1];
  return monthName ? `${day} ${monthName} ${year}` : iso;
}
/** Formats ISO timestamps consistently in Indonesia Western Time. */
export function formatDateTimeId(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDateId(value);
  if (!/^\d{4}-\d{2}-\d{2}[T ]/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
  const time = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(date);
  return `${day}, ${time} WIB`;
}
