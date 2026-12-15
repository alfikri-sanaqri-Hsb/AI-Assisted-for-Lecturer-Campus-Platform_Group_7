/** Agregasi murni untuk Analitik. Tidak ada angka buatan: semua dihitung dari baris backend. */
import type { Row } from "@/repositories/api/analytics-repository";
import { mapContentStatus } from "@/repositories/api/panel-dto";

export const PERIODS = [
  { days: 7, label: "7 hari terakhir" },
  { days: 30, label: "30 hari terakhir" },
  { days: 90, label: "3 bulan terakhir" },
  { days: 365, label: "12 bulan terakhir" },
] as const;
export type PeriodDays = (typeof PERIODS)[number]["days"];

export const CONTENT_STATUSES = [
  "Draft",
  "Menunggu Verifikasi",
  "Disetujui",
  "Terbit",
  "Ditolak / Perlu Revisi",
] as const;
export type StatusLabel = (typeof CONTENT_STATUSES)[number];
export type ContentKind = "Materi" | "Soal" | "Paket Tryout";

export type ContentRow = {
  id: string;
  kind: ContentKind;
  title: string;
  authorId: string;
  status: StatusLabel;
  note: string;
  createdAt: string;
  updatedAt: string;
};

const text = (value: unknown): string =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

export function statusLabel(row: Row): StatusLabel {
  const status = mapContentStatus(row.status, row.isPublished);
  const note = text(row.reviewNote ?? row.rejectionReason);
  // Materi yang ditolak kembali menjadi draft dengan catatan peninjau.
  if (status === "REJECTED" || (status === "DRAFT" && note)) return "Ditolak / Perlu Revisi";
  if (status === "SUBMITTED") return "Menunggu Verifikasi";
  if (status === "APPROVED") return "Disetujui";
  if (status === "PUBLISHED") return "Terbit";
  return "Draft";
}

export function toContentRows(rows: Row[] | null, kind: ContentKind): ContentRow[] {
  return (rows ?? []).map((row) => {
    const title = text(kind === "Soal" ? row.questionText : row.title).trim();
    return {
      id: `${kind}-${text(row.id)}`,
      kind,
      title: title.length > 90 ? `${title.slice(0, 90)}…` : title || "(tanpa judul)",
      authorId: text(row.authorId),
      status: statusLabel(row),
      note: text(row.reviewNote ?? row.rejectionReason),
      createdAt: text(row.createdAt),
      updatedAt: text(row.updatedAt ?? row.createdAt),
    };
  });
}

export type Bucket = { label: string; start: number; end: number };

const DAY = 86_400_000;
const dayLabel = (time: number) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(time);

/** 7/30 hari: per hari; 3 bulan: per minggu; 12 bulan: per bulan kalender. */
export function buildBuckets(days: PeriodDays, now: Date): Bucket[] {
  if (days === 365) {
    return Array.from({ length: 12 }, (_, i) => {
      const start = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - 10 + i, 1);
      const label = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit" }).format(start);
      return { label, start: start.getTime(), end: end.getTime() };
    });
  }
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const size = days === 90 ? 7 : 1;
  const count = Math.ceil(days / size);
  return Array.from({ length: count }, (_, i) => {
    const bucketEnd = end - (count - 1 - i) * size * DAY;
    const start = Math.max(bucketEnd - size * DAY, end - days * DAY);
    return { label: dayLabel(start), start, end: bucketEnd };
  });
}

export function countByBucket(dates: string[], buckets: Bucket[]): number[] {
  const times = dates.map((d) => Date.parse(d));
  return buckets.map((b) => times.filter((t) => t >= b.start && t < b.end).length);
}

/** Jumlah data baru pada periode ini dan periode sebelumnya dengan panjang yang sama. */
export function comparePeriods(dates: string[], buckets: Bucket[]) {
  const start = buckets[0].start;
  const end = buckets[buckets.length - 1].end;
  const previousStart = start - (end - start);
  const times = dates.map((d) => Date.parse(d));
  return {
    current: times.filter((t) => t >= start && t < end).length,
    previous: times.filter((t) => t >= previousStart && t < start).length,
  };
}

export const datesOf = (rows: Row[] | null, key: string): string[] =>
  (rows ?? []).map((row) => text(row[key]));

/** null bila sumber gagal dimuat, supaya tidak tampil sebagai 0. */
export function sumField(rows: Row[] | null, key: string): number | null {
  if (!rows) return null;
  return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
}

export type MentorPerformance = {
  id: string;
  name: string;
  materials: number;
  questions: number;
  tryouts: number;
  published: number | null;
  status: string;
};

export function mentorPerformance(
  mentors: Row[] | null,
  content: ContentRow[],
  contentComplete: boolean,
): MentorPerformance[] {
  return (mentors ?? []).map((m) => {
    const userId = text(m.userId);
    return {
      id: text(m.id),
      name: text(m.name),
      materials: Number(m.materialsCount) || 0,
      questions: Number(m.questionsCount) || 0,
      tryouts: Number(m.tryoutsCount) || 0,
      published:
        userId && contentComplete
          ? content.filter((c) => c.authorId === userId && c.status === "Terbit").length
          : null,
      status: text(m.status) || (Number(m.isActive) ? "Aktif" : "Nonaktif"),
    };
  });
}
