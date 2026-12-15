import type {
  AuditLog,
  ContentStatus,
  LearningMaterial,
  MaterialFormat,
  Mentor,
  MentorPermissions,
  MentorProfile,
  MentorStatus,
  QuestionBankItem,
  QuestionDifficulty,
  QuestionOption,
  ScheduleItem,
  ScheduleStatus,
  ScheduleType,
  TryoutPackage,
} from "@/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function optStr(value: unknown): string | undefined {
  const s = str(value).trim();
  return s ? s : undefined;
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function nullableNum(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function bool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  return fallback;
}

export function mapContentStatus(raw: unknown, fallbackIsPublished?: unknown): ContentStatus {
  const s = str(raw).trim().toLowerCase();
  if (s === "draft") return "DRAFT";
  if (s === "review" || s === "pending_review" || s === "submitted") return "SUBMITTED";
  if (s === "approved") return "APPROVED";
  if (s === "rejected") return "REJECTED";
  if (s === "published") return "PUBLISHED";
  if (s === "deactivated") return "DEACTIVATED";
  return bool(fallbackIsPublished) ? "PUBLISHED" : "DRAFT";
}

function parsePermissions(raw: unknown): MentorPermissions {
  let obj: unknown = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      obj = null;
    }
  }
  const rec = isRecord(obj) ? obj : {};
  return {
    canCreateMaterials: bool(rec.canCreateMaterials, false),
    canCreateQuestions: bool(rec.canCreateQuestions, false),
    canCreateTryouts: bool(rec.canCreateTryouts, false),
    canManageVideos: bool(rec.canManageVideos ?? rec.canCreateVideos, false),
    canDirectPublish: bool(rec.canDirectPublish, false),
  };
}

const VALID_MENTOR_STATUSES: readonly MentorStatus[] = [
  "Aktif",
  "Menunggu Verifikasi",
  "Cuti",
  "Nonaktif",
];

export function mapMentor(raw: unknown): Mentor {
  const r = isRecord(raw) ? raw : {};
  const rawStatus = str(r.status);
  const status: MentorStatus = VALID_MENTOR_STATUSES.includes(rawStatus as MentorStatus)
    ? (rawStatus as MentorStatus)
    : bool(r.isActive, true)
      ? "Aktif"
      : "Nonaktif";

  return {
    id: str(r.id),
    name: str(r.name, "Mentor"),
    email: str(r.mentorEmail ?? r.email),
    avatarUrl: optStr(r.avatarUrl ?? r.photoUrl),
    phone: str(r.mentorPhone ?? r.phone),
    subject: str(r.subjects ?? r.subject),
    status,
    assignedStudentsCount: nullableNum(r.assignedStudentsCount),
    materialsCount: nullableNum(r.materialsCount),
    questionsCount: nullableNum(r.questionsCount),
    tryoutsCount: nullableNum(r.tryoutsCount),
    rating: nullableNum(r.rating),
    joinedAt: str(r.createdAt ?? r.joinedAt),
    bio: optStr(r.bio),
    groupUrl: optStr(r.groupUrl),
    permissions: parsePermissions(r.permissions),
  };
}

export function mapMaterial(raw: unknown): LearningMaterial {
  const r = isRecord(raw) ? raw : {};
  const status = mapContentStatus(r.status, r.isPublished);
  return {
    id: str(r.id),
    title: str(r.title),
    subtest: str(r.subject ?? r.subtest),
    format: (optStr(r.format) as MaterialFormat | undefined) ?? "Modul Ringkasan",
    content: str(r.content ?? r.description ?? r.contentUrl),
    summary: str(r.description ?? r.summary),
    imageUrl: optStr(r.imageUrl),
    authorId: str(r.authorId),
    authorName: str(r.authorName, "Tim Akademik"),
    status,
    rejectionReason: optStr(r.reviewNote ?? r.rejectionReason),
    isActive: status === "PUBLISHED" || bool(r.isPublished),
    isPremium: bool(r.isPremium) || str(r.accessLevel).toLowerCase() === "premium",
    totalAccess: num(r.totalAccess),
    history: Array.isArray(r.history) ? r.history : [],
    createdAt: str(r.createdAt),
    updatedAt: str(r.updatedAt ?? r.createdAt),
  };
}

function buildOptionsFromFlat(r: Record<string, unknown>): QuestionOption[] {
  const keys = ["A", "B", "C", "D", "E"] as const;
  const flatKeys = ["optionA", "optionB", "optionC", "optionD", "optionE"] as const;
  const options: QuestionOption[] = [];
  keys.forEach((key, index) => {
    const text = optStr(r[flatKeys[index]]);
    if (text !== undefined || index < 4) {
      options.push({ key, text: text ?? "" });
    }
  });
  return options;
}

function mapDifficulty(raw: unknown): QuestionDifficulty {
  const s = str(raw).trim().toLowerCase();
  if (s === "mudah") return "Mudah";
  if (s === "sulit") return "Sulit";
  return "Sedang";
}

export function mapQuestion(raw: unknown): QuestionBankItem {
  const r = isRecord(raw) ? raw : {};
  const status = mapContentStatus(r.status);
  const options: QuestionOption[] = Array.isArray(r.options)
    ? r.options.map((opt) => {
        const o = isRecord(opt) ? opt : {};
        return {
          key: (str(o.key, "A").toUpperCase() as QuestionOption["key"]),
          text: str(o.text),
          imageUrl: optStr(o.imageUrl),
        };
      })
    : buildOptionsFromFlat(r);

  let shortAnswers: string[] | undefined;
  if (Array.isArray(r.shortAnswers)) {
    shortAnswers = r.shortAnswers.map((s) => str(s)).filter(Boolean);
  } else if (typeof r.shortAnswers === "string" && r.shortAnswers.trim()) {
    try {
      const parsed = JSON.parse(r.shortAnswers);
      if (Array.isArray(parsed)) {
        shortAnswers = parsed.map((s) => str(s)).filter(Boolean);
      }
    } catch {
      shortAnswers = [r.shortAnswers.trim()];
    }
  }
  const questionType: "multiple_choice" | "short_answer" =
    str(r.questionType).toLowerCase() === "short_answer" ||
    (shortAnswers && shortAnswers.length > 0)
      ? "short_answer"
      : "multiple_choice";

  return {
    id: str(r.id),
    code: str(r.code, r.id !== undefined ? `SOAL-${str(r.id)}` : "SOAL"),
    subtest: str(r.subject ?? r.subtest),
    topic: str(r.topic ?? r.subject),
    difficulty: mapDifficulty(r.difficulty),
    questionText: str(r.questionText),
    imageUrl: optStr(r.imageUrl),
    questionType,
    shortAnswers,
    options,
    correctAnswer: (str(r.correctAnswer ?? r.correctOption, "A").toUpperCase() as QuestionBankItem["correctAnswer"]),
    explanation: str(r.explanation),
    authorId: str(r.authorId),
    authorName: str(r.authorName, "Mentor"),
    status,
    rejectionReason: optStr(r.reviewNote ?? r.rejectionReason),
    isActive: status === "PUBLISHED" || bool(r.isActive),
    isPremium: bool(r.isPremium) || str(r.accessLevel).toLowerCase() === "premium",
    history: Array.isArray(r.history) ? r.history : [],
    createdAt: str(r.createdAt),
    updatedAt: str(r.updatedAt ?? r.createdAt),
  };
}

export function mapTryout(raw: unknown): TryoutPackage {
  const r = isRecord(raw) ? raw : {};
  const status = mapContentStatus(r.status, r.isPublished);
  const subtests = Array.isArray(r.subtests)
    ? r.subtests.map((sub) => {
        const s = isRecord(sub) ? sub : {};
        return {
          name: str(s.name),
          questionCount: num(s.questionCount),
          durationMinutes: num(s.durationMinutes),
        };
      })
    : [];

  return {
    id: str(r.id),
    title: str(r.title),
    description: str(r.description),
    targetBatch: str(r.targetBatch, "SNBT 2026"),
    durationMinutes: num(r.durationMinutes),
    totalQuestions: num(r.questionCount ?? r.totalQuestions),
    subtests,
    questionIds: Array.isArray(r.questionIds) ? r.questionIds.map((id) => str(id)) : [],
    authorId: str(r.authorId),
    authorName: str(r.authorName, "Admin"),
    status,
    rejectionReason: optStr(r.reviewNote ?? r.rejectionReason),
    isActive: status === "PUBLISHED" || bool(r.isPublished),
    isPremium: bool(r.isPremium) || str(r.accessLevel).toLowerCase() === "premium",
    withdrawalRequested: bool(r.withdrawalRequested),
    withdrawalReason: optStr(r.withdrawalReason),
    history: Array.isArray(r.history) ? r.history : [],
    createdAt: str(r.createdAt),
    updatedAt: str(r.updatedAt ?? r.createdAt),
  };
}

function splitDateTime(value: unknown): { date: string; time: string } {
  const raw = str(value);
  if (!raw) return { date: "", time: "" };
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  if (match) return { date: match[1], time: match[2] };
  return { date: "", time: "" };
}

export function mapSchedule(raw: unknown): ScheduleItem {
  const r = isRecord(raw) ? raw : {};
  const start = splitDateTime(r.startsAt);
  const end = splitDateTime(r.endsAt);
  return {
    id: str(r.id),
    title: str(r.title),
    type: (optStr(r.type) as ScheduleType | undefined) ?? "Sesi Mentoring",
    date: str(r.date, start.date),
    startTime: str(r.startTime, start.time),
    endTime: str(r.endTime, end.time),
    mentorId: str(r.mentorId),
    mentorName: str(r.mentorName, "Mentor"),
    studentIds: Array.isArray(r.studentIds) ? r.studentIds.map((id) => str(id)) : [],
    studentNames: Array.isArray(r.studentNames) ? r.studentNames.map((name) => str(name)) : [],
    platform: (optStr(r.platform) as ScheduleItem["platform"] | undefined) ?? "Zoom",
    meetUrl: optStr(r.meetUrl),
    recordingUrl: optStr(r.recordingUrl),
    status: (optStr(r.status) as ScheduleStatus | undefined) ?? "Terjadwal",
    notes: optStr(r.notes),
    managedByAdmin: r.managedByAdmin !== undefined ? bool(r.managedByAdmin) : true,
    createdAt: str(r.createdAt),
  };
}

export function mapMentorProfile(raw: unknown): MentorProfile {
  const r = isRecord(raw) ? raw : {};
  return {
    id: str(r.id),
    name: str(r.name),
    email: str(r.email),
    phone: str(r.phone),
    photoUrl: optStr(r.photoUrl ?? r.profilePicture),
    title: str(r.title),
    subject: str(r.subject),
    bio: str(r.bio),
    availabilityNotes: str(r.availabilityNotes),
    rating: nullableNum(r.rating),
    totalStudentsAssisted: num(r.totalStudentsAssisted),
    permissions: r.permissions ? parsePermissions(r.permissions) : undefined,
  };
}

export function mapAuditLog(raw: unknown): AuditLog {
  const r = isRecord(raw) ? raw : {};
  return {
    id: str(r.id),
    timestamp: str(r.createdAt ?? r.timestamp),
    actorRole: (str(r.actorRole, "ADMIN").toUpperCase() as AuditLog["actorRole"]),
    actorName: str(r.actorName, "Admin"),
    action: str(r.action),
    targetType: (str(r.targetType, "SETTINGS").toUpperCase() as AuditLog["targetType"]),
    targetId: str(r.targetId),
    targetTitle: str(r.targetTitle),
    details: str(r.details),
  };
}
