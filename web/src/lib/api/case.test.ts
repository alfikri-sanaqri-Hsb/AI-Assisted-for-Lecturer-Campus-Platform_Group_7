import { describe, expect, it } from "vitest";
import { toCamelCase, toSnakeCase } from "./case";

describe("toCamelCase", () => {
  it("mengubah kunci di semua kedalaman, termasuk array", () => {
    expect(toCamelCase({ full_name: "A", options: [{ is_correct: true }] })).toEqual({
      fullName: "A",
      options: [{ isCorrect: true }],
    });
  });

  it("tidak mengubah nilai string, null, angka", () => {
    expect(
      toCamelCase({ submitted_at: "2026-10-18T17:12:19.000Z", note: null, n: 1 }),
    ).toEqual({ submittedAt: "2026-10-18T17:12:19.000Z", note: null, n: 1 });
  });

  it("mengubah option_a menjadi optionA", () => {
    expect(toCamelCase({ option_a: "x" })).toEqual({ optionA: "x" });
  });

  it("mengembalikan primitif dan array kosong apa adanya", () => {
    expect(toCamelCase(5)).toBe(5);
    expect(toCamelCase(null)).toBeNull();
    expect(toCamelCase([])).toEqual([]);
  });
});

describe("toSnakeCase", () => {
  it("mengubah kunci camelCase menjadi snake_case", () => {
    expect(
      toSnakeCase({ fullName: "A", correctOption: "B", items: [{ sortOrder: 1 }] }),
    ).toEqual({ full_name: "A", correct_option: "B", items: [{ sort_order: 1 }] });
  });

  it("mengubah optionA menjadi option_a", () => {
    expect(toSnakeCase({ optionA: "x" })).toEqual({ option_a: "x" });
  });
});
