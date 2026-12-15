import { describe, expect, it } from "vitest";
import { mapAdminDashboardMetrics } from "./admin-dashboard-contract";

function captureError(action: () => void): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe("mapAdminDashboardMetrics", () => {
  it("maps only the metrics returned by the Admin dashboard contract", () => {
    expect(
      mapAdminDashboardMetrics({
        totalStudents: 120,
        totalMentors: 7,
        totalTryouts: 4,
        totalMaterials: 18,
        pendingReview: 3,
        paidOrders: 25,
        totalAiInsights: 42,
        unrelatedField: 999,
      }),
    ).toEqual({
      registeredStudentCount: 120,
      activeMentorCount: 7,
      publishedTryoutCount: 4,
      materialCount: 18,
      pendingMaterialReviewCount: 3,
      paidOrderCount: 25,
      aiInsightCount: 42,
    });
  });

  it("rejects null, missing, and malformed counts instead of inventing metrics", () => {
    const complete = {
      totalStudents: 120,
      totalMentors: 7,
      totalTryouts: 4,
      totalMaterials: 18,
      pendingReview: 3,
      paidOrders: 25,
      totalAiInsights: 42,
    };

    expect(captureError(() => mapAdminDashboardMetrics(null))).toMatchObject({
      code: "INVALID_DASHBOARD_RESPONSE",
    });
    expect(
      captureError(() => mapAdminDashboardMetrics({ ...complete, paidOrders: null })),
    ).toMatchObject({ code: "INVALID_DASHBOARD_RESPONSE" });
    expect(
      captureError(() => mapAdminDashboardMetrics({ ...complete, totalMaterials: undefined })),
    ).toMatchObject({ code: "INVALID_DASHBOARD_RESPONSE" });
  });
});
