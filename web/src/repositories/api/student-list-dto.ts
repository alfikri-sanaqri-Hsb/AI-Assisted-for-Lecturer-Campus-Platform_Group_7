import { ApiRequestError } from "@/lib/api/errors";
import type { StudentListItem, StudentStatus } from "@/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidStudentListItem(): never {
  throw new ApiRequestError(
    "Data siswa dari backend tidak valid.",
    502,
    "INVALID_STUDENT_LIST_ITEM",
  );
}

function nullableText(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value === "string") return value;
  return invalidStudentListItem();
}

function databaseNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return invalidStudentListItem();
}

function mapStatus(value: unknown): StudentStatus {
  if (value === "active") return "Aktif";
  if (value === "inactive") return "Nonaktif";
  return invalidStudentListItem();
}

export function mapStudentListItem(value: unknown): StudentListItem {
  if (!isRecord(value)) return invalidStudentListItem();

  const { id, name, email, school, status, joinedAt, tryoutCount, avgScore, targetMajor } = value;
  if (
    typeof id !== "number" ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    typeof name !== "string" ||
    name.trim() === "" ||
    typeof email !== "string" ||
    email.trim() === "" ||
    typeof joinedAt !== "string" ||
    joinedAt.trim() === ""
  ) {
    return invalidStudentListItem();
  }

  const mappedTryoutCount = databaseNumber(tryoutCount);
  if (!Number.isSafeInteger(mappedTryoutCount) || mappedTryoutCount < 0) {
    return invalidStudentListItem();
  }

  const schoolText = nullableText(school);
  const majorText = nullableText(targetMajor);
  const phoneText = typeof value.phone === "string" && value.phone.trim() !== "" ? value.phone : undefined;
  const avatarText =
    typeof value.avatarUrl === "string" && value.avatarUrl.trim() !== ""
      ? value.avatarUrl.trim()
      : typeof value.photoUrl === "string" && value.photoUrl.trim() !== ""
        ? value.photoUrl.trim()
        : undefined;

  return {
    id: String(id),
    name,
    email,
    avatarUrl: avatarText,
    phone: phoneText,
    school: schoolText ?? undefined,
    university: schoolText,
    targetMajor: majorText ?? undefined,
    targetLabel: majorText,
    status: mapStatus(status),
    tryoutCount: mappedTryoutCount,
    avgScore: avgScore === null ? null : databaseNumber(avgScore),
    joinedAt,
  };
}
