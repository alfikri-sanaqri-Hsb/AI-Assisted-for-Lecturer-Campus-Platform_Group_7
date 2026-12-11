import { describe, expect, it } from "vitest";
import { ApiRequestError } from "@/lib/api/errors";
import { mapStudentListItem } from "./student-list-dto";

describe("mapStudentListItem", () => {
  const expectInvalidStudent = (value: unknown) => {
    try {
      mapStudentListItem(value);
      throw new Error("Expected an invalid Student DTO to be rejected.");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiRequestError);
      expect(error).toMatchObject({
        status: 502,
        code: "INVALID_STUDENT_LIST_ITEM",
      });
    }
  };

  it("maps verified backend fields without inventing fields absent from the list DTO", () => {
    expect(
      mapStudentListItem({
        id: 8,
        name: "Rian Fikri",
        email: "rian@example.invalid",
        school: "Universitas Negeri",
        status: "active",
        joinedAt: "2025-01-02T03:04:05.000Z",
        tryoutCount: "3",
        avgScore: "712.50",
        targetMajor: "Kedokteran - Universitas Indonesia",
        isPremium: 1,
      }),
    ).toEqual({
      id: "8",
      name: "Rian Fikri",
      email: "rian@example.invalid",
      phone: undefined,
      school: "Universitas Negeri",
      university: "Universitas Negeri",
      targetMajor: "Kedokteran - Universitas Indonesia",
      targetLabel: "Kedokteran - Universitas Indonesia",
      status: "Aktif",
      tryoutCount: 3,
      avgScore: 712.5,
      joinedAt: "2025-01-02T03:04:05.000Z",
    });
  });

  it("preserves nullable profile, target, and average-score fields", () => {
    expect(
      mapStudentListItem({
        id: 9,
        name: "Student",
        email: "student@example.invalid",
        school: null,
        status: "inactive",
        joinedAt: "2025-02-01T00:00:00.000Z",
        tryoutCount: 0,
        avgScore: null,
        targetMajor: null,
      }),
    ).toMatchObject({
      university: null,
      targetLabel: null,
      status: "Nonaktif",
      tryoutCount: 0,
      avgScore: null,
    });
  });

  it.each([
    [{ name: "Missing ID" }],
    [{ id: 1, name: "Missing email", status: "active" }],
    [{
      id: 1,
      name: "Invalid status",
      email: "student@example.invalid",
      school: null,
      status: "pending",
      joinedAt: "2025-02-01",
      tryoutCount: 0,
      avgScore: null,
      targetMajor: null,
    }],
    [{
      id: 1,
      name: "Invalid count",
      email: "student@example.invalid",
      school: null,
      status: "active",
      joinedAt: "2025-02-01",
      tryoutCount: -1,
      avgScore: null,
      targetMajor: null,
    }],
    [{
      id: 1,
      name: "Invalid score",
      email: "student@example.invalid",
      school: null,
      status: "active",
      joinedAt: "2025-02-01",
      tryoutCount: 0,
      avgScore: "not-a-number",
      targetMajor: null,
    }],
    [null],
  ])("rejects missing or malformed DTO fields", (dto) => {
    expectInvalidStudent(dto);
  });
});
