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
const CONFIGURED_API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

function isDocumentedBackendBaseUrl(baseUrl: string): boolean {
  try {
    const url = new URL(baseUrl);
    if (url.username || url.password || url.search || url.hash) return false;
    if (url.pathname !== "/api" && url.pathname !== "/api/") return false;
    const isLocal = url.protocol === "http:" && url.hostname === "localhost" && url.port === "5000";
    const isRailwayStaging =
      url.protocol === "https:" &&
      url.hostname === "ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app" &&
      !url.port;
    return isLocal || isRailwayStaging;
  } catch {
    return false;
  }
}

// Only domains stated as available in LAPORAN_BACKEND_1 may select API adapters.
// Students, mentor directory, Admin settings, Mentor profile, and audit stay on
// mock until their contracts and ownership rules are confirmed.
export const CONTRACT_REVIEWED_API_DOMAINS: ReadonlySet<ApiDomain> = new Set([
  "auth",
  "materials",
  "questions",
  "tryouts",
  "schedules",
]);

export function selectContractReviewedDomains(raw: string | undefined): ReadonlySet<ApiDomain> {
  return new Set(
    [...parseApiDomains(raw)].filter((domain) => CONTRACT_REVIEWED_API_DOMAINS.has(domain)),
  );
}

// Do not enable API domains for an undocumented host.
const API_DOMAINS = isDocumentedBackendBaseUrl(CONFIGURED_API_BASE_URL)
  ? selectContractReviewedDomains(process.env.NEXT_PUBLIC_API_DOMAINS)
  : new Set<ApiDomain>();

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

export const API_BASE_URL = CONFIGURED_API_BASE_URL;

export const IS_MOCK_MODE = DATA_SOURCE_MODE === "mock";
