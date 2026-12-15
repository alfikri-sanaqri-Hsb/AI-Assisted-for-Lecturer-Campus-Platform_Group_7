import type { ScheduleItem, ScheduleStatus } from "@/types";

function parseWibTimestamp(date: string, time: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}/.test(time)) {
    return null;
  }
  const hhmm = time.slice(0, 5);
  const ms = Date.parse(`${date}T${hhmm}:00+07:00`);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Menghitung status jadwal secara real-time berdasarkan waktu saat ini (WIB).
 * Status "Dibatalkan" selalu dipertahankan.
 */
export function resolveRealtimeScheduleStatus(
  item: Pick<ScheduleItem, "date" | "startTime" | "endTime" | "status">,
  nowMs: number = Date.now(),
): ScheduleStatus {
  if (item.status === "Dibatalkan") return "Dibatalkan";
  const startMs = parseWibTimestamp(item.date, item.startTime);
  const endMs = parseWibTimestamp(item.date, item.endTime);
  if (startMs === null || endMs === null) return item.status;
  if (nowMs < startMs) return "Terjadwal";
  if (nowMs <= endMs) return "Berlangsung";
  return "Selesai";
}
