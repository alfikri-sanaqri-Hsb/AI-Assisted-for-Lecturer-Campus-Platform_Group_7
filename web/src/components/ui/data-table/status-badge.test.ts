import { describe, expect, it } from "vitest";
import { normalizeStatusLabel } from "./status-badge";

describe("normalizeStatusLabel", () => {
  it("mempertahankan status string dan angka", () => {
    expect(normalizeStatusLabel("PUBLISHED")).toBe("PUBLISHED");
    expect(normalizeStatusLabel(2)).toBe("2");
  });

  it("mengganti status nullish atau tipe tidak valid dengan label netral", () => {
    expect(normalizeStatusLabel(undefined)).toBe("Status belum tersedia");
    expect(normalizeStatusLabel(null)).toBe("Status belum tersedia");
    expect(normalizeStatusLabel({ status: "PUBLISHED" })).toBe("Status belum tersedia");
  });
});
