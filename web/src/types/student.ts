import type { PaginationQuery } from "./pagination";

export type StudentStatus = "Aktif" | "Nonaktif" | "Menunggu Aktivasi";

export interface StudentAttemptPoint {
  id: string;
  tryoutTitle: string;
  score: number;
  createdAt: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  phone: string;
  grade: string;
  school: string;
  targetMajor: string;
  targetCampus: string;
  status: StudentStatus;
  tryoutCount: number;
  avgScore: number;
  joinedAt: string;
  assignedMentorId?: string;
  assignedMentorName?: string;
  lastActive?: string;
  notes?: string;
  attempts?: StudentAttemptPoint[];
}

export type StudentPageSort = "terbaru" | "nama" | "email" | "tryout" | "skor";

export type StudentPageQuery = Omit<PaginationQuery, "sort"> & {
  sort?: StudentPageSort;
};

export interface StudentListItem {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  phone?: string | null;
  grade?: string | null;
  school?: string | null;
  university?: string | null;
  targetMajor?: string | null;
  targetCampus?: string | null;
  targetLabel?: string | null;
  status: StudentStatus;
  tryoutCount: number;
  avgScore: number | null;
  joinedAt: string;
  assignedMentorId?: string;
  assignedMentorName?: string;
  lastActive?: string;
  notes?: string;
}
