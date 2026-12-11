import {
  studentRepository,
  mentorRepository,
  materialRepository,
  questionBankRepository,
  tryoutRepository,
  scheduleRepository,
  auditRepository,
} from "@/repositories";
import { DATA_SOURCE_MODE, isApiDomain, type ApiDomain } from "@/config/data-source";
import type { AuditLog, ScheduleItem } from "@/types";

export interface AdminDashboardData {
  totalStudents: number | null;
  activeStudents: number | null;
  inactiveStudents: number | null;
  totalMentors: number | null;
  activeMentors: number | null;
  pendingReviewsCount: number | null;
  pendingMaterialsCount: number | null;
  pendingQuestionsCount: number | null;
  pendingTryoutsCount: number | null;
  publishedContentCount: number | null;
  rejectedContentCount: number | null;
  totalTryouts: number | null;
  upcomingSchedules: ScheduleItem[] | null;
  recentActivities: AuditLog[] | null;
}

export interface MentorDashboardData {
  assignedStudentsCount: number | null;
  ownMaterialsCount: number | null;
  ownQuestionsCount: number | null;
  ownTryoutsCount: number | null;
  pendingReviewCount: number | null;
  publishedCount: number | null;
  needsRevisionCount: number | null;
  upcomingSchedules: ScheduleItem[] | null;
  recentActivities: AuditLog[] | null;
}

function domainCanSupplyDashboard(domain: ApiDomain): boolean {
  return DATA_SOURCE_MODE === "mock" || isApiDomain(domain);
}

async function readDomain<T>(domain: ApiDomain, read: () => Promise<T>): Promise<T | null> {
  if (!domainCanSupplyDashboard(domain)) return null;
  try {
    return await read();
  } catch {
    // Keep the rest of the dashboard useful; unavailable integrations are explicit nulls.
    return null;
  }
}

function summarizeContent(
  groups: Array<Array<{ status: string }> | null>,
): { pending: number; published: number; rejected: number } | null {
  if (groups.some((group) => group === null)) return null;
  const all = (groups as Array<Array<{ status: string }>>).flat();
  return {
    pending: all.filter((item) => item.status === "SUBMITTED").length,
    published: all.filter((item) => item.status === "PUBLISHED").length,
    rejected: all.filter((item) => item.status === "REJECTED").length,
  };
}

export class DashboardService {
  /** Ringkasan dihitung dari repository domain yang tersedia; domain lain tidak dianggap nol. */
  async getAdminDashboardMetrics(): Promise<AdminDashboardData> {
    const [students, mentors, materials, questions, tryouts, schedules, auditLogs] =
      await Promise.all([
        readDomain("students", () => studentRepository.getAll()),
        readDomain("mentors", () => mentorRepository.getAll()),
        readDomain("materials", () => materialRepository.getAll()),
        readDomain("questions", () => questionBankRepository.getAll()),
        readDomain("tryouts", () => tryoutRepository.getAll()),
        readDomain("schedules", () => scheduleRepository.getAll()),
        readDomain("audit", () => auditRepository.getAll()),
      ]);

    const content = summarizeContent([materials, questions, tryouts]);
    const isStudentActive = (student: { status?: string }) =>
      student.status === "Aktif" || String(student.status ?? "").toLowerCase() === "active";
    const activeStudents = students?.filter(isStudentActive).length ?? null;
    const inactiveStudents = students?.filter((student) => !isStudentActive(student)).length ?? null;
    const activeMentors = mentors?.filter((mentor) => mentor.status === "Aktif").length ?? null;
    const upcomingSchedules = schedules?.filter((schedule) => schedule.status === "Terjadwal").slice(0, 5) ?? null;

    return {
      totalStudents: students?.length ?? null,
      activeStudents,
      inactiveStudents,
      totalMentors: mentors?.length ?? null,
      activeMentors,
      pendingReviewsCount: content?.pending ?? null,
      pendingMaterialsCount: materials?.filter((m) => m.status === "SUBMITTED").length ?? null,
      pendingQuestionsCount: questions?.filter((q) => q.status === "SUBMITTED").length ?? null,
      pendingTryoutsCount: tryouts?.filter((t) => t.status === "SUBMITTED").length ?? null,
      publishedContentCount: content?.published ?? null,
      rejectedContentCount: content?.rejected ?? null,
      totalTryouts: tryouts?.length ?? null,
      upcomingSchedules,
      recentActivities: auditLogs?.slice(0, 8) ?? null,
    };
  }

  /** Ringkasan Mentor hanya menghitung domain yang benar-benar dipilih dan berhasil dibaca. */
  async getMentorDashboardMetrics(mentorId: string): Promise<MentorDashboardData> {
    const [materials, questions, tryouts, schedules, auditLogs] = await Promise.all([
      readDomain("materials", () => materialRepository.getByAuthorId(mentorId)),
      readDomain("questions", () => questionBankRepository.getByAuthorId(mentorId)),
      readDomain("tryouts", () => tryoutRepository.getByAuthorId(mentorId)),
      readDomain("schedules", () => scheduleRepository.getByMentorId(mentorId)),
      readDomain("audit", () => auditRepository.getAll()),
    ]);

    const content = summarizeContent([materials, questions, tryouts]);
    const allSchedules = schedules
      ? [...schedules].sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`))
      : null;

    return {
      // Siswa Binaan sudah dihapus dari cakupan dan backend tidak menyediakan assignment.
      assignedStudentsCount: null,
      ownMaterialsCount: materials?.length ?? null,
      ownQuestionsCount: questions?.length ?? null,
      ownTryoutsCount: tryouts?.length ?? null,
      pendingReviewCount: content?.pending ?? null,
      publishedCount: content?.published ?? null,
      needsRevisionCount: content?.rejected ?? null,
      upcomingSchedules: allSchedules,
      recentActivities: auditLogs?.slice(0, 6) ?? null,
    };
  }
}

export const dashboardService = new DashboardService();
