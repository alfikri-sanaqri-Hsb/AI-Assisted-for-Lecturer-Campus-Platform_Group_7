/**
 * Sakelar sumber data per domain.
 *
 * NEXT_PUBLIC_API_DOMAINS berisi daftar domain yang memakai backend sungguhan,
 * dipisah koma, mis. "auth" atau "auth,students". Kosong berarti semua mock.
 * Jangan masukkan domain data (students, mentors, ...) sebelum adapternya
 * disesuaikan dengan kontrak backend (M6.2 dan seterusnya).
 */
export type ApiDomain =
  | "auth"
  | "students"
  | "mentors"
  | "materials"
  | "questions"
  | "tryouts"
  | "schedules"
  | "settings"
  | "audit";

const KNOWN_DOMAINS: readonly ApiDomain[] = [
  "auth",
  "students",
  "mentors",
  "materials",
  "questions",
  "tryouts",
  "schedules",
  "settings",
  "audit",
];

export function parseApiDomains(raw: string | undefined): ReadonlySet<ApiDomain> {
  const result = new Set<ApiDomain>();
  for (const part of (raw ?? "").split(",")) {
    const name = part.trim().toLowerCase();
    const known = KNOWN_DOMAINS.find((domain) => domain === name);
    if (known) result.add(known);
  }
  return result;
}

// Akses literal agar Next.js menanam nilainya saat build.
const API_DOMAINS = parseApiDomains(process.env.NEXT_PUBLIC_API_DOMAINS);

export function isApiDomain(domain: ApiDomain): boolean {
  return API_DOMAINS.has(domain);
}

export type DataSourceMode = "mock" | "api";

/** "api" hanya bila ada domain DATA yang memakai backend; domain "auth" tidak dihitung. */
export const DATA_SOURCE_MODE: DataSourceMode = [...API_DOMAINS].some(
  (domain) => domain !== "auth",
)
  ? "api"
  : "mock";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

export const IS_MOCK_MODE = DATA_SOURCE_MODE === "mock";
