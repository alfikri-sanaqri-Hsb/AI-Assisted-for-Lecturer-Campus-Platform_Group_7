import { describe, expect, it } from "vitest";
import { formatDateTimeId, formatRating } from "./format";

describe("formatRating", () => {
  it("menampilkan angka dan angka dalam string dengan satu desimal", () => {
    expect(formatRating(4.86)).toBe("4.9");
    expect(formatRating("4.8")).toBe("4.8");
  });

  it("menandai rating kosong atau bukan angka tanpa melempar", () => {
    expect(formatRating(undefined)).toBe("—");
    expect(formatRating(null)).toBe("—");
    expect(formatRating("belum ada rating")).toBe("—");
  });
});

describe("formatDateTimeId", () => {
  it("formats ISO timestamps in WIB and preserves localized values", () => {
    expect(formatDateTimeId("2026-11-17T15:31:37.000Z")).toBe("17 Nov 2026, 22.31 WIB");
    expect(formatDateTimeId("2026-11-17")).toBe("17 Nov 2026");
    expect(formatDateTimeId("17 Nov 2026, 22:31 WIB")).toBe("17 Nov 2026, 22:31 WIB");
  });
});