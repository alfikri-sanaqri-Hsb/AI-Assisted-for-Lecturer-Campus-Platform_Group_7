import { afterEach, describe, expect, it, vi } from "vitest";

const { requestMock, requestWithMetaMock, authState } = vi.hoisted(() => ({
  requestMock: vi.fn(),
  requestWithMetaMock: vi.fn(),
  authState: { role: null as "admin" | "mentor" | null },
}));

vi.mock("@/lib/api/http", () => ({
  request: requestMock,
  requestWithMeta: requestWithMetaMock,
}));
vi.mock("@/lib/auth/session", () => ({
  sessionStore: {
    get: () =>
      authState.role
        ? { token: "test-token", role: authState.role, id: 7, email: "test@example.invalid" }
        : null,
  },
}));

import {
  ApiMaterialRepository,
  ApiMentorRepository,
  ApiQuestionBankRepository,
  ApiScheduleRepository,
  ApiSettingsRepository,
  ApiStudentRepository,
  ApiTryoutRepository,
} from "./api-adapter";
import { ApiRequestError } from "@/lib/api/errors";
import type { QuestionBankItem } from "@/types";

function useRole(role: "admin" | "mentor" | null): void {
  authState.role = role;
}

afterEach(() => {
  requestMock.mockReset();
  requestWithMetaMock.mockReset();
  authState.role = null;
});

describe("API repository paths and role boundaries", () => {
  it("uses the verified Admin student path and refuses a request without session", async () => {
    const repository = new ApiStudentRepository();
    requestMock.mockResolvedValue([]);

    await expect(repository.getAll()).rejects.toMatchObject({
      status: 401,
      code: "SESSION_REQUIRED",
    });
    expect(requestMock).not.toHaveBeenCalled();

    useRole("admin");
    await expect(repository.getAll()).resolves.toEqual([]);
    expect(requestMock).toHaveBeenCalledWith("/admin/students");
  });

  it("maps standard backend pagination fields and preserves an empty page", async () => {
    useRole("admin");
    requestWithMetaMock.mockResolvedValue({
      data: [],
      meta: { halaman: 2, perHalaman: 10, total: 0, totalHalaman: 0 },
    });

    await expect(
      new ApiStudentRepository().getPage({ page: 2, perPage: 10, search: "Rian", sort: "nama", direction: "asc" }),
    ).resolves.toEqual({
      items: [],
      page: 2,
      perPage: 10,
      total: 0,
      totalPages: 0,
    });
    expect(requestWithMetaMock).toHaveBeenCalledWith(
      "/admin/students?halaman=2&per_halaman=10&cari=Rian&urut=nama&arah=asc",
    );
  });

  it("maps Student page DTO fields and preserves nullable aggregate values", async () => {
    useRole("admin");
    requestWithMetaMock.mockResolvedValue({
      data: [
        {
          id: 7,
          name: "Rian",
          email: "rian@example.invalid",
          school: null,
          status: "inactive",
          joinedAt: "2025-03-04T00:00:00.000Z",
          tryoutCount: "0",
          avgScore: null,
          targetMajor: null,
        },
      ],
      meta: { halaman: 1, perHalaman: 10, total: 1, totalHalaman: 1 },
    });

    await expect(new ApiStudentRepository().getPage()).resolves.toMatchObject({
      items: [
        {
          id: "7",
          name: "Rian",
          email: "rian@example.invalid",
          university: null,
          status: "Nonaktif",
          tryoutCount: 0,
          avgScore: null,
          targetLabel: null,
        },
      ],
      total: 1,
    });
  });

  it("rejects incomplete pagination metadata and keeps backend request errors", async () => {
    useRole("admin");
    requestWithMetaMock.mockResolvedValue({ data: [], meta: undefined });
    await expect(new ApiStudentRepository().getPage()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_PAGINATION_META",
    });

    requestWithMetaMock.mockRejectedValue(
      new ApiRequestError("Parameter halaman tidak valid", 400, "VALIDATION"),
    );
    await expect(new ApiStudentRepository().getPage()).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects successful responses that do not contain a list", async () => {
    useRole("admin");
    requestWithMetaMock.mockResolvedValue({
      data: { id: 1 },
      meta: { halaman: 1, perHalaman: 10, total: 1, totalHalaman: 1 },
    });

    await expect(new ApiStudentRepository().getPage()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_PAGINATION_DATA",
    });
  });

  it("selects the paginated material and question route from the authenticated role", async () => {
    requestWithMetaMock.mockResolvedValue({
      data: [],
      meta: { halaman: 1, perHalaman: 10, total: 0, totalHalaman: 0 },
    });

    useRole("admin");
    await new ApiMaterialRepository().getPage();
    expect(requestWithMetaMock).toHaveBeenLastCalledWith("/admin/materials");

    useRole("mentor");
    await new ApiQuestionBankRepository().getPage({ page: 3 });
    expect(requestWithMetaMock).toHaveBeenLastCalledWith(
      "/panel/mentor/questions?halaman=3",
    );
  });

  it("maps student status-only updates to the dedicated status contract", async () => {
    useRole("admin");
    requestMock.mockResolvedValue({ id: 8, status: "active" });

    await new ApiStudentRepository().update("8", { status: "Aktif" });

    expect(requestMock).toHaveBeenCalledWith("/admin/students/8/status", {
      method: "PUT",
      body: { status: "active" },
    });
  });

  it("keeps Mentor permission field casing required by the backend controller", async () => {
    useRole("admin");
    requestMock.mockResolvedValue({});
    const permissions = {
      canCreateMaterials: true,
      canCreateQuestions: false,
      canCreateTryouts: true,
      canDirectPublish: false,
    };

    await new ApiMentorRepository().updatePermissions("12", permissions);

    expect(requestMock).toHaveBeenCalledWith("/admin/mentors/12/permissions", {
      method: "PATCH",
      body: permissions,
      bodyCase: "preserve",
    });
  });

  it("selects Admin or Mentor material list paths from the authenticated role", async () => {
    const repository = new ApiMaterialRepository();
    requestMock.mockResolvedValue([]);

    useRole("admin");
    await repository.getAll();
    expect(requestMock).toHaveBeenLastCalledWith("/admin/materials");

    useRole("mentor");
    await repository.getAll();
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/materials");
  });

  it("derives Mentor material ownership from the session, not a supplied mock ID", async () => {
    useRole("mentor");
    requestMock.mockResolvedValue([]);

    await new ApiMaterialRepository().getByAuthorId("mock-mentor-id");

    expect(requestMock).toHaveBeenCalledWith("/panel/mentor/materials");
  });

  it("maps Admin material workflow to its status endpoint and Mentor submission route", async () => {
    const repository = new ApiMaterialRepository();
    requestMock.mockResolvedValue({});
    const actor = { role: "ADMIN" as const, name: "Admin" };

    useRole("admin");
    await repository.updateStatus("15", "REJECTED", actor, "Perlu revisi");
    expect(requestMock).toHaveBeenLastCalledWith("/admin/materials/15/status", {
      method: "PATCH",
      body: { status: "rejected", reason: "Perlu revisi" },
    });

    useRole("mentor");
    await repository.updateStatus("15", "SUBMITTED", { role: "MENTOR", name: "Mentor" });
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/materials/15/submit", {
      method: "POST",
    });
  });

  it("does not call an unverified material detail route for Mentor", async () => {
    useRole("mentor");

    await expect(new ApiMaterialRepository().getById("15")).rejects.toMatchObject({
      status: 403,
      code: "ROLE_FORBIDDEN",
    });
    expect(requestMock).not.toHaveBeenCalled();
  });

  it("maps Mentor question listing to the verified role-specific route", async () => {
    useRole("mentor");
    requestMock.mockResolvedValue([]);

    await new ApiQuestionBankRepository().getAll();

    expect(requestMock).toHaveBeenCalledWith("/panel/mentor/questions");
  });

  it("maps question creation with a structured frontend body", async () => {
    useRole("mentor");
    requestMock.mockResolvedValue({});
    const question: Omit<QuestionBankItem, "id" | "history" | "createdAt" | "updatedAt"> = {
      code: "Q-1",
      subtest: "TPS",
      topic: "Penalaran",
      difficulty: "Mudah",
      questionText: "Contoh pertanyaan?",
      options: [
        { key: "A", text: "Jawaban A" },
        { key: "B", text: "Jawaban B" },
        { key: "C", text: "Jawaban C" },
        { key: "D", text: "Jawaban D" },
      ],
      correctAnswer: "A",
      explanation: "",
      authorId: "mock-id",
      authorName: "Mock",
      status: "DRAFT",
      isActive: true,
    };

    await new ApiQuestionBankRepository().create(question);
    const payload: Record<string, unknown> = { ...question };
    payload.correct_option = payload.correctAnswer;
    delete payload.authorId;
    delete payload.authorName;
    delete payload.id;
    delete payload.correctAnswer;

    expect(requestMock).toHaveBeenCalledWith("/panel/mentor/questions", {
      method: "POST",
      body: payload,
    });
  });

  it("maps Mentor submission and Admin status changes to distinct contracts", async () => {
    const repository = new ApiQuestionBankRepository();
    requestMock.mockResolvedValue({ id: 3, status: "review" });

    useRole("mentor");
    await repository.updateStatus("3", "SUBMITTED", { role: "MENTOR", name: "Mentor" });
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/questions/3/submit", {
      method: "POST",
    });

    useRole("admin");
    await repository.updateStatus("3", "APPROVED", { role: "ADMIN", name: "Admin" });
    expect(requestMock).toHaveBeenLastCalledWith("/admin/questions/3/status", {
      method: "PATCH",
      body: { status: "approved", reason: undefined },
    });
  });

  it("routes Admin question updates to the admin questions endpoint", async () => {
    useRole("admin");
    requestMock.mockResolvedValue({ id: 3 });

    await new ApiQuestionBankRepository().update("3", { explanation: "Pembahasan baru" });
    expect(requestMock).toHaveBeenCalledWith("/admin/questions/3", {
      method: "PUT",
      body: { explanation: "Pembahasan baru" },
    });
  });

  it("maps Mentor tryout and schedule queries to verified panel endpoints", async () => {
    useRole("mentor");
    requestMock.mockResolvedValue([]);

    await new ApiTryoutRepository().getByAuthorId("mock-id");
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/tryouts");

    await new ApiScheduleRepository().getByMentorId("mock-id");
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/schedules");
  });

  it("maps Mentor profile self-service to /panel/mentor/profile", async () => {
    useRole("mentor");
    requestMock.mockResolvedValue({ id: 3, name: "Nama Baru", rating: "4.5" });
    const repository = new ApiSettingsRepository();

    await expect(repository.getMentorProfile("3")).resolves.toMatchObject({
      id: "3",
      name: "Nama Baru",
      rating: 4.5,
    });
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/profile");

    await repository.updateMentorProfile("3", { name: "Nama Baru" });
    expect(requestMock).toHaveBeenLastCalledWith("/panel/mentor/profile", {
      method: "PUT",
      body: {
        name: "Nama Baru",
        phone: undefined,
        title: undefined,
        subject: undefined,
        bio: undefined,
        availabilityNotes: undefined,
      },
    });
  });

  it("maps Admin settings updates and conflict-check query to the verified endpoints", async () => {
    useRole("admin");
    requestMock.mockResolvedValue({});
    const settings = { platformName: "Sahabat Alfary" };

    await new ApiSettingsRepository().updateSettings(settings);
    expect(requestMock).toHaveBeenLastCalledWith("/admin/settings", {
      method: "PUT",
      body: settings,
    });

    await new ApiScheduleRepository().checkConflicts("2026-12-01", "09:00", "10:00", "7", "2");
    expect(requestMock).toHaveBeenLastCalledWith(
      "/admin/schedules/check-conflicts?date=2026-12-01&start_time=09%3A00&end_time=10%3A00&mentor_id=7&exclude_id=2",
    );
  });

  it("maps Admin schedule creation to POST /admin/schedules", async () => {
    useRole("admin");
    requestMock.mockResolvedValue({
      id: 9,
      title: "Sesi uji",
      type: "Sesi Mentoring",
      startsAt: "2026-12-01T09:00:00",
      endsAt: "2026-12-01T10:00:00",
      mentorId: 7,
      platform: "Zoom",
      status: "Terjadwal",
    });

    const created = await new ApiScheduleRepository().create({
      title: "Sesi uji",
      type: "Sesi Mentoring",
      date: "2026-12-01",
      startTime: "09:00",
      endTime: "10:00",
      mentorId: "7",
      mentorName: "Mentor",
      platform: "Zoom",
      status: "Terjadwal",
      managedByAdmin: true,
    });

    expect(created).toMatchObject({
      id: "9",
      date: "2026-12-01",
      startTime: "09:00",
      endTime: "10:00",
    });
    expect(requestMock).toHaveBeenLastCalledWith("/admin/schedules", {
      method: "POST",
      body: expect.objectContaining({
        title: "Sesi uji",
        date: "2026-12-01",
        startTime: "09:00",
        endTime: "10:00",
        mentorId: 7,
      }),
    });
  });
});
