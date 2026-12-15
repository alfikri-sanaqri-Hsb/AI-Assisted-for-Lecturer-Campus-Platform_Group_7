import {
  MockStudentRepository,
  MockMentorRepository,
  MockMaterialRepository,
  MockQuestionBankRepository,
  MockTryoutRepository,
  MockScheduleRepository,
  MockSettingsRepository,
  MockAuditRepository,
} from "./mock/repositories";
import {
  ApiStudentRepository,
  ApiMentorRepository,
  ApiMaterialRepository,
  ApiQuestionBankRepository,
  ApiTryoutRepository,
  ApiScheduleRepository,
  ApiSettingsRepository,
  ApiAuditRepository,
} from "./api/api-adapter";
import type {
  IStudentRepository,
  IMentorRepository,
  IMaterialRepository,
  IQuestionBankRepository,
  ITryoutRepository,
  IScheduleRepository,
  ISettingsRepository,
  IAuditRepository,
} from "./interfaces";
import { isApiDomain } from "@/config/data-source";

// Kelas Api* masih kerangka sampai M6.2; jangan aktifkan domain datanya dulu
// lewat NEXT_PUBLIC_API_DOMAINS (hanya "auth" yang siap di M6.1).

export const studentRepository: IStudentRepository = isApiDomain("students")
  ? new ApiStudentRepository()
  : new MockStudentRepository();

export const mentorRepository: IMentorRepository = isApiDomain("mentors")
  ? new ApiMentorRepository()
  : new MockMentorRepository();

export const materialRepository: IMaterialRepository = isApiDomain("materials")
  ? new ApiMaterialRepository()
  : new MockMaterialRepository();

export const questionBankRepository: IQuestionBankRepository = isApiDomain("questions")
  ? new ApiQuestionBankRepository()
  : new MockQuestionBankRepository();

export const tryoutRepository: ITryoutRepository = isApiDomain("tryouts")
  ? new ApiTryoutRepository()
  : new MockTryoutRepository();

export const scheduleRepository: IScheduleRepository = isApiDomain("schedules")
  ? new ApiScheduleRepository()
  : new MockScheduleRepository();

export const settingsRepository: ISettingsRepository = isApiDomain("settings")
  ? new ApiSettingsRepository()
  : new MockSettingsRepository();

export const auditRepository: IAuditRepository = isApiDomain("audit")
  ? new ApiAuditRepository()
  : new MockAuditRepository();

export * from "./interfaces";
export { simulatedDb } from "./mock/storage";
