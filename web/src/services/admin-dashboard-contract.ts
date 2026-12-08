import { ApiRequestError } from "@/lib/api/errors";

export interface AdminDashboardApiPayload {
  totalStudents: number;
  totalMentors: number;
  totalTryouts: number;
  totalMaterials: number;
  pendingReview: number;
  paidOrders: number;
  totalAiInsights: number;
}

export interface AdminDashboardMetrics {
  registeredStudentCount: number;
  activeMentorCount: number;
  publishedTryoutCount: number;
  materialCount: number;
  pendingMaterialReviewCount: number;
  paidOrderCount: number;
  aiInsightCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCount(payload: Record<string, unknown>, key: keyof AdminDashboardApiPayload): number {
  const value = payload[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new ApiRequestError(
      `Response dashboard backend memiliki nilai ${key} yang tidak valid.`,
      502,
      "INVALID_DASHBOARD_RESPONSE",
    );
  }
  return value;
}

export function mapAdminDashboardMetrics(payload: unknown): AdminDashboardMetrics {
  if (!isRecord(payload)) {
    throw new ApiRequestError(
      "Response dashboard backend tidak berbentuk objek.",
      502,
      "INVALID_DASHBOARD_RESPONSE",
    );
  }

  return {
    registeredStudentCount: readCount(payload, "totalStudents"),
    activeMentorCount: readCount(payload, "totalMentors"),
    publishedTryoutCount: readCount(payload, "totalTryouts"),
    materialCount: readCount(payload, "totalMaterials"),
    pendingMaterialReviewCount: readCount(payload, "pendingReview"),
    paidOrderCount: readCount(payload, "paidOrders"),
    aiInsightCount: readCount(payload, "totalAiInsights"),
  };
}
