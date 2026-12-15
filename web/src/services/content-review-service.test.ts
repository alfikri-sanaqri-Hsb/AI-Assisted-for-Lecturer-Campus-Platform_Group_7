import { describe, expect, it } from "vitest";
import { materialReviewSummary } from "./content-review-service";

describe("materialReviewSummary", () => {
  it("memakai ringkasan yang tersedia", () => {
    expect(materialReviewSummary("Ringkasan", "Isi materi")).toBe("Ringkasan");
  });

  it("mengambil potongan konten jika ringkasan kosong", () => {
    expect(materialReviewSummary("", "Isi materi")).toBe("Isi materi");
  });

  it("menangani content dan summary yang hilang atau salah tipe", () => {
    expect(materialReviewSummary(undefined, undefined)).toBe("Ringkasan materi belum tersedia.");
    expect(materialReviewSummary(42, { text: "Isi" })).toBe("Ringkasan materi belum tersedia.");
  });
});
