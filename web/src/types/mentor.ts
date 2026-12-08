export type MentorStatus = "Aktif" | "Menunggu Verifikasi" | "Cuti" | "Nonaktif";

export interface MentorPermissions {
  canCreateMaterials: boolean;
  canCreateQuestions: boolean;
  canCreateTryouts: boolean;
  canDirectPublish: boolean; // default false, must go through Admin verification
}

export interface Mentor {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  status: MentorStatus;
  assignedStudentsCount: number | null;
  materialsCount: number | null;
  questionsCount: number | null;
  tryoutsCount: number | null;
  rating: number | null;
  joinedAt: string;
  bio?: string;
  permissions: MentorPermissions;
}
