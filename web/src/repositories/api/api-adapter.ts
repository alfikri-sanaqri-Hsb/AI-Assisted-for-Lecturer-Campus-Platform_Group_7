/**
 * BACKEND API ADAPTER
 *
 * Menghubungkan Web Dashboard (Admin & Mentor) dengan Backend REST API
 * (`backend-ai/src/routes/admin.routes.js` dan `mentor.panel.routes.js`).
 */

import type {
  IStudentRepository,
  IMentorRepository,
  IMaterialRepository,
  IQuestionBankRepository,
  ITryoutRepository,
  IScheduleRepository,
  ISettingsRepository,
  IAuditRepository,
} from "../interfaces";
import type {
  Student,
  Mentor,
  MentorPermissions,
  LearningMaterial,
  QuestionBankItem,
  TryoutPackage,
  ScheduleItem,
  AdminSettings,
  MentorProfile,
  AuditLog,
  ContentStatus,
  PaginatedResult,
  PaginationMetadata,
  PaginationQuery,
  StudentListItem,
  StudentPageQuery,
} from "@/types";
import { request as fetchApi, requestWithMeta as fetchApiWithMeta } from "@/lib/api/http";
import { ApiRequestError } from "@/lib/api/errors";
import { sessionStore } from "@/lib/auth/session";
import type { Role } from "@/lib/roles";
import { mapStudentListItem } from "./student-list-dto";
import {
  mapAuditLog,
  mapMaterial,
  mapMentor,
  mapMentorProfile,
  mapQuestion,
  mapSchedule,
  mapTryout,
} from "./panel-dto";

export { ApiRequestError };

function requireRole(...allowedRoles: Role[]): Role {
  const role = sessionStore.get()?.role;
  if (!role) {
    throw new ApiRequestError("Sesi tidak tersedia untuk permintaan API.", 401, "SESSION_REQUIRED");
  }
  if (!allowedRoles.includes(role)) {
    throw new ApiRequestError("Peran tidak memiliki akses ke operasi API ini.", 403, "ROLE_FORBIDDEN");
  }
  return role;
}

function unsupportedContract(operation: string): never {
  throw new ApiRequestError(
    `Kontrak backend untuk operasi ${operation} belum dapat dipetakan dengan aman.`,
    501,
    "CONTRACT_NOT_IMPLEMENTED",
  );
}

function contentStatus(status: ContentStatus): string {
  const statuses: Partial<Record<ContentStatus, string>> = {
    DRAFT: "draft",
    SUBMITTED: "review",
    APPROVED: "approved",
    REJECTED: "rejected",
    PUBLISHED: "published",
  };
  const mapped = statuses[status];
  if (!mapped) {
    throw new ApiRequestError(
      `Status ${status} belum memiliki transisi backend yang terverifikasi.`,
      422,
      "UNSUPPORTED_STATUS",
    );
  }
  return mapped;
}

function mapStudentStatus(status: Student["status"]): "active" | "inactive" {
  if (status === "Aktif") return "active";
  if (status === "Nonaktif") return "inactive";
  throw new ApiRequestError("Status siswa ini belum didukung oleh backend.", 422, "UNSUPPORTED_STATUS");
}

function questionPayload(data: Partial<QuestionBankItem>): Record<string, unknown> {
  const fields = { ...data };
  const correctAnswer = fields.correctAnswer;
  // Owner identity is derived from the authenticated token by the backend.
  delete fields.authorId;
  delete fields.authorName;
  delete fields.id;
  delete fields.correctAnswer;
  return correctAnswer === undefined ? fields : { ...fields, correct_option: correctAnswer };
}

function paginationEndpoint(endpoint: string, query: PaginationQuery = {}): string {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("halaman", String(query.page));
  if (query.perPage !== undefined) params.set("per_halaman", String(query.perPage));
  if (query.search !== undefined) params.set("cari", query.search);
  if (query.sort !== undefined) params.set("urut", query.sort);
  if (query.direction !== undefined) params.set("arah", query.direction);
  const search = params.toString();
  return search ? `${endpoint}?${search}` : endpoint;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mapPaginationMeta(meta: unknown): PaginationMetadata {
  if (!isRecord(meta)) {
    throw new ApiRequestError("Metadata pagination backend tidak tersedia.", 502, "INVALID_PAGINATION_META");
  }

  const { halaman, perHalaman, total, totalHalaman } = meta;
  if (
    typeof halaman !== "number" ||
    !Number.isInteger(halaman) ||
    halaman < 1 ||
    typeof perHalaman !== "number" ||
    !Number.isInteger(perHalaman) ||
    perHalaman < 1 ||
    perHalaman > 100 ||
    typeof total !== "number" ||
    !Number.isInteger(total) ||
    total < 0 ||
    typeof totalHalaman !== "number" ||
    !Number.isInteger(totalHalaman) ||
    totalHalaman < 0 ||
    totalHalaman !== Math.ceil(total / perHalaman)
  ) {
    throw new ApiRequestError("Metadata pagination backend tidak lengkap atau tidak valid.", 502, "INVALID_PAGINATION_META");
  }

  return { page: halaman, perPage: perHalaman, total, totalPages: totalHalaman };
}

async function fetchPageApi<T>(
  endpoint: string,
  query: PaginationQuery = {},
): Promise<PaginatedResult<T>> {
  const response = await fetchApiWithMeta<T[]>(paginationEndpoint(endpoint, query));
  if (!Array.isArray(response.data)) {
    throw new ApiRequestError("Response pagination backend tidak berisi daftar.", 502, "INVALID_PAGINATION_DATA");
  }
  return {
    items: response.data,
    ...mapPaginationMeta(response.meta),
  };
}

export class ApiStudentRepository implements IStudentRepository {
  async getAll(): Promise<Student[]> {
    requireRole("admin");
    return fetchApi<Student[]>("/admin/students");
  }

  async getPage(query?: StudentPageQuery): Promise<PaginatedResult<StudentListItem>> {
    requireRole("admin");
    const page = await fetchPageApi<unknown>("/admin/students", query);
    return { ...page, items: page.items.map(mapStudentListItem) };
  }

  async getById(id: string): Promise<Student | null> {
    requireRole("admin");
    const raw = await fetchApi<Record<string, unknown>>(`/admin/students/${encodeURIComponent(id)}`);
    if (!raw || !isRecord(raw)) return null;
    const rawStatus = typeof raw.status === "string" ? raw.status.toLowerCase() : "";
    const status: Student["status"] =
      rawStatus === "active" || rawStatus === "aktif"
        ? "Aktif"
        : rawStatus === "inactive" || rawStatus === "nonaktif"
          ? "Nonaktif"
          : "Menunggu Aktivasi";
    const tryoutCount = Number(raw.tryoutCount ?? 0);
    const avgScoreRaw = raw.avgScore;
    const avgScore =
      avgScoreRaw === null || avgScoreRaw === undefined || avgScoreRaw === ""
        ? 0
        : Number(avgScoreRaw);
    const attempts = Array.isArray(raw.attempts)
      ? raw.attempts.map((item) => {
          const a = isRecord(item) ? item : {};
          return {
            id: String(a.id ?? ""),
            tryoutTitle: String(a.tryoutTitle ?? "TryOut"),
            score: Number(a.score ?? 0),
            createdAt: typeof a.createdAt === "string" ? a.createdAt : "",
          };
        })
      : [];
    return {
      id: String(raw.id ?? id),
      name: String(raw.name ?? ""),
      email: String(raw.email ?? ""),
      phone: typeof raw.phone === "string" && raw.phone.trim() ? raw.phone : "-",
      grade: typeof raw.grade === "string" ? raw.grade : "",
      school: typeof raw.school === "string" ? raw.school : "",
      targetMajor: typeof raw.targetMajor === "string" ? raw.targetMajor : "",
      targetCampus: typeof raw.targetCampus === "string" ? raw.targetCampus : "",
      status,
      tryoutCount: Number.isFinite(tryoutCount) ? tryoutCount : 0,
      avgScore: Number.isFinite(avgScore) ? avgScore : 0,
      joinedAt: typeof raw.joinedAt === "string" ? raw.joinedAt : "",
      lastActive: typeof raw.lastActive === "string" ? raw.lastActive : undefined,
      notes: typeof raw.notes === "string" ? raw.notes : undefined,
      attempts,
    };
  }

  async getByMentorId(mentorId: string): Promise<Student[]> {
    requireRole("admin");
    return fetchApi<Student[]>(`/admin/mentors/${encodeURIComponent(mentorId)}/students`);
  }

  async create(data: Omit<Student, "id" | "joinedAt">): Promise<Student> {
    requireRole("admin");
    return fetchApi<Student>("/admin/students", {
      method: "POST",
      body: {
        email: data.email,
        fullName: data.name,
        university: data.school || data.targetCampus,
        major: data.targetMajor,
        phoneNumber: data.phone,
      },
    });
  }

  async update(id: string, data: Partial<Student>): Promise<Student> {
    requireRole("admin");
    if (Object.keys(data).length === 1 && data.status) {
      return fetchApi<Student>(`/admin/students/${encodeURIComponent(id)}/status`, {
        method: "PUT",
        body: { status: mapStudentStatus(data.status) },
      });
    }

    const body: Record<string, unknown> = {};
    if (data.name !== undefined) body.fullName = data.name;
    if (data.phone !== undefined) body.phoneNumber = data.phone;
    if (data.school !== undefined) body.university = data.school;
    else if (data.targetCampus !== undefined) body.university = data.targetCampus;
    if (data.targetMajor !== undefined) body.major = data.targetMajor;
    if (data.status !== undefined) body.status = mapStudentStatus(data.status);

    return fetchApi<Student>(`/admin/students/${encodeURIComponent(id)}`, {
      method: "PUT",
      body,
    });
  }

  async delete(id: string): Promise<boolean> {
    requireRole("admin");
    await fetchApi(`/admin/students/${encodeURIComponent(id)}`, { method: "DELETE" });
    return true;
  }
}

export class ApiMentorRepository implements IMentorRepository {
  async getAll(): Promise<Mentor[]> {
    requireRole("admin");
    const rows = await fetchApi<unknown[]>("/admin/mentors");
    return Array.isArray(rows) ? rows.map(mapMentor) : [];
  }

  async getPage(query?: PaginationQuery): Promise<PaginatedResult<Mentor>> {
    requireRole("admin");
    const page = await fetchPageApi<unknown>("/admin/mentors", query);
    return { ...page, items: page.items.map(mapMentor) };
  }

  async getById(id: string): Promise<Mentor | null> {
    requireRole("admin");
    const raw = await fetchApi<unknown>(`/admin/mentors/${encodeURIComponent(id)}`);
    return raw ? mapMentor(raw) : null;
  }

  async create(data: Omit<Mentor, "id" | "joinedAt"> & { password?: string }): Promise<Mentor> {
    requireRole("admin");
    const raw = await fetchApi<unknown>("/admin/mentors", {
      method: "POST",
      body: {
        name: data.name,
        email: data.email || undefined,
        phone: data.phone || undefined,
        groupUrl: data.groupUrl || undefined,
        password: data.password || undefined,
        subjects: data.subject,
        bio: data.bio,
        isActive: data.status !== "Nonaktif",
      },
    });
    return mapMentor(raw);
  }

  async update(id: string, data: Partial<Mentor>): Promise<Mentor> {
    requireRole("admin");
    if (
      data.status !== undefined &&
      Object.keys(data).every((key) => key === "status" || key === "rating")
    ) {
      const raw = await fetchApi<unknown>(`/admin/mentors/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: { status: data.status, rating: data.rating },
      });
      return mapMentor(raw);
    }
    const raw = await fetchApi<unknown>(`/admin/mentors/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: {
        name: data.name,
        email: data.email || undefined,
        phone: data.phone || undefined,
        groupUrl: data.groupUrl || undefined,
        subjects: data.subject,
        bio: data.bio,
        isActive: data.status !== undefined ? data.status !== "Nonaktif" : undefined,
      },
    });
    return mapMentor(raw);
  }

  async delete(id: string): Promise<boolean> {
    requireRole("admin");
    await fetchApi(`/admin/mentors/${encodeURIComponent(id)}`, { method: "DELETE" });
    return true;
  }

  async updatePermissions(id: string, permissions: MentorPermissions): Promise<Mentor> {
    requireRole("admin");
    const raw = await fetchApi<unknown>(`/admin/mentors/${encodeURIComponent(id)}/permissions`, {
      method: "PATCH",
      body: permissions,
      bodyCase: "preserve",
    });
    return mapMentor(raw);
  }
}

export class ApiMaterialRepository implements IMaterialRepository {
  async getAll(): Promise<LearningMaterial[]> {
    const role = requireRole("admin", "mentor");
    const rows = await fetchApi<unknown[]>(
      role === "admin" ? "/admin/materials" : "/panel/mentor/materials",
    );
    return Array.isArray(rows) ? rows.map(mapMaterial) : [];
  }

  async getPage(query?: PaginationQuery): Promise<PaginatedResult<LearningMaterial>> {
    const role = requireRole("admin", "mentor");
    const page = await fetchPageApi<unknown>(
      role === "admin" ? "/admin/materials" : "/panel/mentor/materials",
      query,
    );
    return { ...page, items: page.items.map(mapMaterial) };
  }

  async getById(id: string): Promise<LearningMaterial | null> {
    const role = requireRole("admin", "mentor");
    if (role === "mentor") {
      const rows = await fetchApi<unknown[]>("/panel/mentor/materials");
      const list = Array.isArray(rows) ? rows.map(mapMaterial) : [];
      return list.find((item) => String(item.id) === String(id)) ?? null;
    }
    const raw = await fetchApi<unknown>(`/admin/materials/${encodeURIComponent(id)}`);
    return raw ? mapMaterial(raw) : null;
  }

  async getByAuthorId(authorId: string): Promise<LearningMaterial[]> {
    requireRole("mentor");
    void authorId;
    const rows = await fetchApi<unknown[]>("/panel/mentor/materials");
    return Array.isArray(rows) ? rows.map(mapMaterial) : [];
  }

  async create(data: Omit<LearningMaterial, "id" | "history" | "createdAt" | "updatedAt">): Promise<LearningMaterial> {
    const role = requireRole("admin", "mentor");
    const endpoint = role === "admin" ? "/admin/materials" : "/panel/mentor/materials";
    const raw = await fetchApi<unknown>(endpoint, {
      method: "POST",
      body: {
        subject: data.subtest,
        title: data.title,
        description: data.summary,
        content: data.content,
        imageUrl: data.imageUrl || undefined,
        isPremium: data.isPremium ?? false,
        status: role === "admin" && data.status === "PUBLISHED" ? "published" : undefined,
      },
    });
    return mapMaterial(raw);
  }

  async update(id: string, data: Partial<LearningMaterial>): Promise<LearningMaterial> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/materials" : "/panel/mentor/materials";
    const raw = await fetchApi<unknown>(`${prefix}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: {
        subject: data.subtest,
        title: data.title,
        description: data.summary,
        content: data.content,
        imageUrl: data.imageUrl || undefined,
        ...(data.isPremium !== undefined ? { isPremium: data.isPremium } : {}),
      },
    });
    return mapMaterial(raw);
  }

  async delete(id: string): Promise<boolean> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/materials" : "/panel/mentor/materials";
    await fetchApi(`${prefix}/${encodeURIComponent(id)}`, { method: "DELETE" });
    return true;
  }

  async updateStatus(
    id: string,
    status: ContentStatus,
    _actor: { role: "ADMIN" | "MENTOR"; name: string },
    reason?: string
  ): Promise<LearningMaterial> {
    const role = requireRole("admin", "mentor");
    if (role === "mentor") {
      if (status !== "SUBMITTED") {
        return unsupportedContract(`transisi status materi Mentor ${status}`);
      }
      const raw = await fetchApi<unknown>(
        `/panel/mentor/materials/${encodeURIComponent(id)}/submit`,
        { method: "POST" },
      );
      return mapMaterial(raw);
    }

    const raw = await fetchApi<unknown>(`/admin/materials/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { status: status === "DEACTIVATED" ? "draft" : contentStatus(status), reason },
    });
    return mapMaterial(raw);
  }
}

export class ApiQuestionBankRepository implements IQuestionBankRepository {
  async getAll(): Promise<QuestionBankItem[]> {
    const role = requireRole("admin", "mentor");
    const rows = await fetchApi<unknown[]>(
      role === "admin" ? "/admin/questions" : "/panel/mentor/questions",
    );
    return Array.isArray(rows) ? rows.map(mapQuestion) : [];
  }

  async getPage(query?: PaginationQuery): Promise<PaginatedResult<QuestionBankItem>> {
    const role = requireRole("admin", "mentor");
    const page = await fetchPageApi<unknown>(
      role === "admin" ? "/admin/questions" : "/panel/mentor/questions",
      query,
    );
    return { ...page, items: page.items.map(mapQuestion) };
  }

  async getById(id: string): Promise<QuestionBankItem | null> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/questions" : "/panel/mentor/questions";
    const raw = await fetchApi<unknown>(`${prefix}/${encodeURIComponent(id)}`);
    return raw ? mapQuestion(raw) : null;
  }

  async getByAuthorId(authorId: string): Promise<QuestionBankItem[]> {
    const role = requireRole("admin", "mentor");
    if (role === "mentor") {
      const rows = await fetchApi<unknown[]>("/panel/mentor/questions");
      return Array.isArray(rows) ? rows.map(mapQuestion) : [];
    }
    const params = new URLSearchParams({ author_id: authorId });
    const rows = await fetchApi<unknown[]>(`/admin/questions?${params.toString()}`);
    return Array.isArray(rows) ? rows.map(mapQuestion) : [];
  }

  async create(data: Omit<QuestionBankItem, "id" | "history" | "createdAt" | "updatedAt">): Promise<QuestionBankItem> {
    const role = requireRole("admin", "mentor");
    const raw = await fetchApi<unknown>(
      role === "admin" ? "/admin/questions" : "/panel/mentor/questions",
      {
        method: "POST",
        body: questionPayload(data),
      },
    );
    return mapQuestion(raw);
  }

  async update(id: string, data: Partial<QuestionBankItem>): Promise<QuestionBankItem> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/questions" : "/panel/mentor/questions";
    const raw = await fetchApi<unknown>(`${prefix}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: questionPayload(data),
    });
    return mapQuestion(raw);
  }

  async delete(id: string): Promise<boolean> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/questions" : "/panel/mentor/questions";
    await fetchApi(`${prefix}/${encodeURIComponent(id)}`, { method: "DELETE" });
    return true;
  }

  async updateStatus(
    id: string,
    status: ContentStatus,
    _actor: { role: "ADMIN" | "MENTOR"; name: string },
    reason?: string
  ): Promise<QuestionBankItem> {
    const role = requireRole("admin", "mentor");
    if (role === "mentor") {
      if (status === "SUBMITTED") {
        const raw = await fetchApi<unknown>(
          `/panel/mentor/questions/${encodeURIComponent(id)}/submit`,
          { method: "POST" },
        );
        return mapQuestion(raw);
      }
      if (status === "PUBLISHED") {
        const raw = await fetchApi<unknown>(
          `/panel/mentor/questions/${encodeURIComponent(id)}/publish`,
          { method: "POST" },
        );
        return mapQuestion(raw);
      }
      return unsupportedContract(`transisi status soal Mentor ${status}`);
    }

    const raw = await fetchApi<unknown>(`/admin/questions/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { status: status === "DEACTIVATED" ? "draft" : contentStatus(status), reason },
    });
    return mapQuestion(raw);
  }
}

export class ApiTryoutRepository implements ITryoutRepository {
  async getAll(): Promise<TryoutPackage[]> {
    const role = requireRole("admin", "mentor");
    const rows = await fetchApi<unknown[]>(
      role === "admin" ? "/admin/tryouts" : "/panel/mentor/tryouts",
    );
    return Array.isArray(rows) ? rows.map(mapTryout) : [];
  }

  async getById(id: string): Promise<TryoutPackage | null> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/tryouts" : "/panel/mentor/tryouts";
    const raw = await fetchApi<unknown>(`${prefix}/${encodeURIComponent(id)}`);
    return raw ? mapTryout(raw) : null;
  }

  async getByAuthorId(authorId: string): Promise<TryoutPackage[]> {
    requireRole("mentor");
    void authorId;
    const rows = await fetchApi<unknown[]>("/panel/mentor/tryouts");
    return Array.isArray(rows) ? rows.map(mapTryout) : [];
  }

  async create(data: Omit<TryoutPackage, "id" | "history" | "createdAt" | "updatedAt">): Promise<TryoutPackage> {
    const role = requireRole("admin", "mentor");
    const endpoint = role === "admin" ? "/admin/tryouts" : "/panel/mentor/tryouts";
    const raw = await fetchApi<unknown>(endpoint, {
      method: "POST",
      body: {
        title: data.title,
        description: data.description,
        durationMinutes: data.durationMinutes,
        isPremium: data.isPremium ?? false,
      },
    });
    return mapTryout(raw);
  }

  async update(id: string, data: Partial<TryoutPackage>): Promise<TryoutPackage> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/tryouts" : "/panel/mentor/tryouts";
    const raw = await fetchApi<unknown>(`${prefix}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: {
        title: data.title,
        description: data.description,
        durationMinutes: data.durationMinutes,
        ...(data.isPremium !== undefined ? { isPremium: data.isPremium } : {}),
      },
    });
    return mapTryout(raw);
  }

  async delete(id: string): Promise<boolean> {
    const role = requireRole("admin", "mentor");
    const prefix = role === "admin" ? "/admin/tryouts" : "/panel/mentor/tryouts";
    await fetchApi(`${prefix}/${encodeURIComponent(id)}`, { method: "DELETE" });
    return true;
  }

  async updateStatus(
    id: string,
    status: ContentStatus,
    _actor: { role: "ADMIN" | "MENTOR"; name: string },
    reason?: string
  ): Promise<TryoutPackage> {
    const role = requireRole("admin", "mentor");
    if (role === "mentor") {
      if (status !== "SUBMITTED") {
        return unsupportedContract(`transisi status tryout Mentor ${status}`);
      }
      const raw = await fetchApi<unknown>(
        `/panel/mentor/tryouts/${encodeURIComponent(id)}/submit`,
        { method: "POST" },
      );
      return mapTryout(raw);
    }
    const raw = await fetchApi<unknown>(`/admin/tryouts/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { status: status === "DEACTIVATED" ? "draft" : contentStatus(status), reason },
    });
    return mapTryout(raw);
  }

  async requestWithdrawal(id: string, reason: string): Promise<TryoutPackage> {
    requireRole("admin");
    const raw = await fetchApi<unknown>(`/admin/tryouts/${encodeURIComponent(id)}/request-withdrawal`, {
      method: "POST",
      body: { reason },
    });
    return mapTryout(raw);
  }
}

export class ApiScheduleRepository implements IScheduleRepository {
  async getAll(): Promise<ScheduleItem[]> {
    const role = requireRole("admin", "mentor");
    const rows = await fetchApi<unknown[]>(
      role === "admin" ? "/admin/schedules" : "/panel/mentor/schedules",
    );
    return Array.isArray(rows) ? rows.map(mapSchedule) : [];
  }

  async getPage(query?: PaginationQuery): Promise<PaginatedResult<ScheduleItem>> {
    const role = requireRole("admin", "mentor");
    const page = await fetchPageApi<unknown>(
      role === "admin" ? "/admin/schedules" : "/panel/mentor/schedules",
      query,
    );
    return { ...page, items: page.items.map(mapSchedule) };
  }

  async getById(id: string): Promise<ScheduleItem | null> {
    requireRole("admin");
    const raw = await fetchApi<unknown>(`/admin/schedules/${encodeURIComponent(id)}`);
    return raw ? mapSchedule(raw) : null;
  }

  async getByMentorId(mentorId: string): Promise<ScheduleItem[]> {
    const role = requireRole("admin", "mentor");
    const endpoint =
      role === "mentor"
        ? "/panel/mentor/schedules"
        : `/admin/mentors/${encodeURIComponent(mentorId)}/schedules`;
    const rows = await fetchApi<unknown[]>(endpoint);
    return Array.isArray(rows) ? rows.map(mapSchedule) : [];
  }

  async create(data: Omit<ScheduleItem, "id" | "createdAt">): Promise<ScheduleItem> {
    requireRole("admin");
    const raw = await fetchApi<unknown>("/admin/schedules", {
      method: "POST",
      body: {
        title: data.title,
        type: data.type,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        mentorId: data.mentorId ? Number(data.mentorId) : undefined,
        platform: data.platform,
        meetUrl: data.meetUrl,
        recordingUrl: data.recordingUrl || undefined,
        status: data.status,
        studentIds: data.studentIds?.map(Number).filter(Number.isFinite) ?? [],
        notes: data.notes,
      },
    });
    return mapSchedule(raw);
  }

  async update(id: string, data: Partial<ScheduleItem>): Promise<ScheduleItem> {
    requireRole("admin");
    const raw = await fetchApi<unknown>(`/admin/schedules/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: {
        title: data.title,
        type: data.type,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        mentorId: data.mentorId ? Number(data.mentorId) : undefined,
        platform: data.platform,
        meetUrl: data.meetUrl,
        recordingUrl: data.recordingUrl || undefined,
        status: data.status,
        studentIds: data.studentIds?.map(Number).filter(Number.isFinite),
        notes: data.notes,
      },
    });
    return mapSchedule(raw);
  }

  async delete(id: string): Promise<boolean> {
    requireRole("admin");
    await fetchApi(`/admin/schedules/${encodeURIComponent(id)}`, { method: "DELETE" });
    return true;
  }

  async checkConflicts(
    date: string,
    startTime: string,
    endTime: string,
    mentorId: string,
    excludeId?: string
  ): Promise<ScheduleItem[]> {
    requireRole("admin");
    const params = new URLSearchParams({
      date,
      start_time: startTime,
      end_time: endTime,
      mentor_id: mentorId,
    });
    if (excludeId) params.append("exclude_id", excludeId);
    const rows = await fetchApi<unknown[]>(`/admin/schedules/check-conflicts?${params.toString()}`);
    return Array.isArray(rows) ? rows.map(mapSchedule) : [];
  }
}

export class ApiSettingsRepository implements ISettingsRepository {
  async getSettings(): Promise<AdminSettings> {
    requireRole("admin");
    return fetchApi<AdminSettings>("/admin/settings");
  }

  async updateSettings(data: Partial<AdminSettings>): Promise<AdminSettings> {
    requireRole("admin");
    return fetchApi<AdminSettings>("/admin/settings", {
      method: "PUT",
      body: data,
    });
  }

  async getMentorProfile(mentorId: string): Promise<MentorProfile> {
    const role = requireRole("admin", "mentor");
    const endpoint =
      role === "mentor"
        ? "/panel/mentor/profile"
        : `/admin/mentors/${encodeURIComponent(mentorId)}/profile`;
    const raw = await fetchApi<unknown>(endpoint);
    return mapMentorProfile(raw);
  }

  async updateMentorProfile(mentorId: string, data: Partial<MentorProfile>): Promise<MentorProfile> {
    requireRole("mentor");
    void mentorId;
    const raw = await fetchApi<unknown>("/panel/mentor/profile", {
      method: "PUT",
      body: {
        name: data.name,
        phone: data.phone,
        title: data.title,
        subject: data.subject,
        bio: data.bio,
        availabilityNotes: data.availabilityNotes,
      },
    });
    return mapMentorProfile(raw);
  }
}

export class ApiAuditRepository implements IAuditRepository {
  async getAll(): Promise<AuditLog[]> {
    requireRole("admin");
    const rows = await fetchApi<unknown[]>("/admin/audit-logs");
    return Array.isArray(rows) ? rows.map(mapAuditLog) : [];
  }

  async getPage(query?: PaginationQuery): Promise<PaginatedResult<AuditLog>> {
    requireRole("admin");
    const page = await fetchPageApi<unknown>("/admin/audit-logs", query);
    return { ...page, items: page.items.map(mapAuditLog) };
  }

  async log(entry: Omit<AuditLog, "id" | "timestamp">): Promise<AuditLog> {
    requireRole("admin");
    const raw = await fetchApi<unknown>("/admin/audit-logs", {
      method: "POST",
      body: entry,
    });
    return mapAuditLog(raw);
  }
}
