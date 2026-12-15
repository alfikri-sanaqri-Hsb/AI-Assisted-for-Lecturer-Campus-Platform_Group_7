import { describe, expect, it } from "vitest";
import {
  buildBuckets,
  comparePeriods,
  countByBucket,
  mentorPerformance,
  statusLabel,
  sumField,
  toContentRows,
} from "./analytics-service";

const now = new Date(2026, 11, 13, 12);
const at = (month: number, day: number) => new Date(2026, month, day, 10).toISOString();

describe("analytics-service", () => {
  it("memetakan materi ditolak (draft bercatatan) dan status review", () => {
    expect(statusLabel({ status: "draft", reviewNote: "perbaiki" })).toBe("Ditolak / Perlu Revisi");
    expect(statusLabel({ status: "draft" })).toBe("Draft");
    expect(statusLabel({ status: "pending_review" })).toBe("Menunggu Verifikasi");
    expect(statusLabel({ status: "published" })).toBe("Terbit");
  });

  it("membentuk bucket sesuai periode", () => {
    expect(buildBuckets(7, now)).toHaveLength(7);
    expect(buildBuckets(30, now)).toHaveLength(30);
    expect(buildBuckets(90, now)).toHaveLength(13);
    expect(buildBuckets(365, now)).toHaveLength(12);
  });

  it("menghitung data dalam periode dan periode sebelumnya", () => {
    const buckets = buildBuckets(7, now);
    const dates = [at(11, 13), at(11, 7), at(11, 6), "tidak-valid"];
    expect(countByBucket(dates, buckets).reduce((a, b) => a + b, 0)).toBe(2);
    expect(comparePeriods(dates, buckets)).toEqual({ current: 2, previous: 1 });
  });

  it("tidak menganggap sumber gagal sebagai nol", () => {
    expect(sumField(null, "tryoutCount")).toBeNull();
    expect(sumField([{ tryoutCount: 2 }, { tryoutCount: "3" }], "tryoutCount")).toBe(5);
  });

  it("menghitung konten terbit hanya milik mentor terkait", () => {
    const content = toContentRows(
      [
        { id: 1, title: "A", authorId: 7, status: "published" },
        { id: 2, title: "B", authorId: 8, status: "published" },
      ],
      "Materi",
    );
    const [mentor] = mentorPerformance([{ id: 1, userId: 7, name: "M" }], content, true);
    expect(mentor.published).toBe(1);
    expect(mentorPerformance([{ id: 1, userId: 7 }], content, false)[0].published).toBeNull();
  });
});
