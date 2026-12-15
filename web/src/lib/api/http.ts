import { API_BASE_URL } from "@/config/data-source";
import { sessionStore } from "@/lib/auth/session";
import { toCamelCase, toSnakeCase } from "./case";
import { ApiRequestError } from "./errors";

/**
 * Klien HTTP untuk backend Sahabat Alfary.
 * - Body dikirim sebagai JSON snake_case dan diserialisasi tepat satu kali.
 * - Respons dibuka dari amplop { success, message, data } dan diubah ke camelCase.
 * - Header Bearer dipasang dari token sesi (kecuali auth: false).
 */
export type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  bodyCase?: "snake" | "preserve";
  /** Bawaan true. Isi false untuk endpoint tanpa token (mis. login). */
  auth?: boolean;
};

export type HttpDeps = {
  fetchFn: typeof fetch;
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
  assertDestination?: (endpoint: string, method: string) => void;
};

type Envelope = {
  success?: unknown;
  message?: unknown;
  data?: unknown;
  meta?: unknown;
  code?: unknown;
  details?: unknown;
};

export type HttpResult<T> = {
  data: T;
  meta?: unknown;
};

const NETWORK_ERROR_MESSAGE =
  "Tidak dapat terhubung ke server. Periksa koneksi atau pastikan backend berjalan.";

const genericMessage = (status: number) =>
  `Terjadi kesalahan pada server (status ${status}).`;

/** Alamat Backend Sahabat Alfary yang terverifikasi (dev lokal & staging Railway). */
export function assertDocumentedBackendBaseUrl(baseUrl: string): void {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new ApiRequestError("Alamat Backend Sahabat Alfary belum terverifikasi; permintaan dibatalkan.", 0, "UNVERIFIED_API_BASE_URL");
  }

  const isValidPath = url.pathname === "/api" || url.pathname === "/api/";
  const isLocal = url.protocol === "http:" && url.hostname === "localhost" && url.port === "5000";
  const isRailwayStaging =
    url.protocol === "https:" &&
    url.hostname === "ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app" &&
    !url.port;

  if ((!isLocal && !isRailwayStaging) || !isValidPath || url.username || url.password || url.search || url.hash) {
    throw new ApiRequestError("Alamat Backend Sahabat Alfary belum terverifikasi; permintaan dibatalkan.", 0, "UNVERIFIED_API_BASE_URL");
  }
}

function isVerifiedPanelRequest(path: string, verb: string): boolean {
  return (
    // Admin dashboard & summary
    (path === "/admin/dashboard" && verb === "GET") ||
    // Admin students
    (path === "/admin/students" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/students\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/admin\/students\/[^/]+\/status$/.test(path) && verb === "PUT") ||
    // Admin mentors
    (path === "/admin/mentors" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/mentors\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/admin\/mentors\/[^/]+\/(status|permissions)$/.test(path) && verb === "PATCH") ||
    (/^\/admin\/mentors\/[^/]+\/(profile|schedules)$/.test(path) && verb === "GET") ||
    // Admin materials & content review
    (path === "/admin/materials" && (verb === "GET" || verb === "POST")) ||
    (path === "/admin/content-review" && verb === "GET") ||
    (/^\/admin\/materials\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/admin\/materials\/[^/]+\/status$/.test(path) && verb === "PATCH") ||
    (/^\/admin\/materials\/[^/]+\/(review|publish|unpublish)$/.test(path) && verb === "POST") ||
    // Admin questions
    (path === "/admin/questions" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/questions\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/admin\/questions\/[^/]+\/status$/.test(path) && verb === "PATCH") ||
    // Admin tryouts
    (path === "/admin/tryouts" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/tryouts\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/admin\/tryouts\/[^/]+\/status$/.test(path) && verb === "PATCH") ||
    (/^\/admin\/tryouts\/[^/]+\/request-withdrawal$/.test(path) && verb === "POST") ||
    (/^\/admin\/tryouts\/[^/]+\/subtests$/.test(path) && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/tryouts\/[^/]+\/subtests\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    (/^\/admin\/tryouts\/[^/]+\/subtests\/[^/]+\/questions$/.test(path) && verb === "PUT") ||
    // Admin schedules
    (path === "/admin/schedules/check-conflicts" && verb === "GET") ||
    (path === "/admin/schedules" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/schedules\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    // Admin settings & audit logs
    (path === "/admin/settings" && (verb === "GET" || verb === "PUT")) ||
    (path === "/admin/audit-logs" && (verb === "GET" || verb === "POST")) ||
    // Admin flashcards
    (path === "/admin/flashcards" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/flashcards\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    // Admin orders / transactions
    (path === "/admin/orders" && verb === "GET") ||
    (/^\/admin\/orders\/[^/]+\/activate$/.test(path) && verb === "POST") ||
    // Admin banners
    (path === "/admin/banners" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/banners\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    // Admin testimonials
    (path === "/admin/testimonials" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/testimonials\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    // Admin videos
    (path === "/admin/videos" && (verb === "GET" || verb === "POST")) ||
    (/^\/admin\/videos\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    // Admin analytics
    (path === "/admin/analytics" && verb === "GET") ||
    // Mentor panel
    (path === "/panel/mentor/videos" && (verb === "GET" || verb === "POST")) ||
    (/^\/panel\/mentor\/videos\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    (path === "/panel/mentor/summary" && verb === "GET") ||
    (path === "/panel/mentor/materials" && (verb === "GET" || verb === "POST")) ||
    (/^\/panel\/mentor\/materials\/[^/]+$/.test(path) && (verb === "PUT" || verb === "DELETE")) ||
    (/^\/panel\/mentor\/materials\/[^/]+\/submit$/.test(path) && verb === "POST") ||
    (path === "/panel/mentor/questions" && (verb === "GET" || verb === "POST")) ||
    (/^\/panel\/mentor\/questions\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/panel\/mentor\/questions\/[^/]+\/(submit|publish)$/.test(path) && verb === "POST") ||
    (path === "/panel/mentor/tryouts" && (verb === "GET" || verb === "POST")) ||
    (/^\/panel\/mentor\/tryouts\/[^/]+$/.test(path) && (verb === "GET" || verb === "PUT" || verb === "DELETE")) ||
    (/^\/panel\/mentor\/tryouts\/[^/]+\/submit$/.test(path) && verb === "POST") ||
    (path === "/panel/mentor/schedules" && verb === "GET") ||
    (path === "/panel/mentor/profile" && (verb === "GET" || verb === "PUT"))
  );
}

/** Tolak path/method yang tidak tercantum pada kontrak Backend yang diperiksa. */
export function assertDocumentedBackendRequest(
  baseUrl: string,
  endpoint: string,
  method = "GET",
): void {
  assertDocumentedBackendBaseUrl(baseUrl);
  let url: URL;
  try {
    url = new URL(endpoint, "http://localhost");
  } catch {
    throw new ApiRequestError("Operasi API belum memiliki kontrak Backend terverifikasi.", 0, "UNVERIFIED_API_OPERATION");
  }

  const verb = method.toUpperCase();
  const path = url.pathname;
  const known =
    (path === "/auth/login" && verb === "POST") ||
    (path === "/auth/password-reset/request" && verb === "POST") ||
    (path === "/auth/password-reset/verify" && verb === "POST") ||
    (path === "/auth/password-reset/confirm" && verb === "POST") ||
    (path === "/users/dashboard" && verb === "GET") ||
    (path === "/users/profile" && verb === "PUT") ||
    (path === "/users/password" && verb === "PUT") ||
    (path === "/materials" && verb === "GET") ||
    (/^\/materials\/\d+$/.test(path) && verb === "GET") ||
    (/^\/materials\/\d+\/complete$/.test(path) && verb === "POST") ||
    (path === "/tryouts" && verb === "GET") ||
    (/^\/tryouts\/\d+\/questions$/.test(path) && verb === "GET") ||
    (/^\/tryouts\/\d+\/submit$/.test(path) && verb === "POST") ||
    (/^\/tryouts\/attempts\/\d+$/.test(path) && verb === "GET") ||
    (path === "/progress/summary" && verb === "GET") ||
    isVerifiedPanelRequest(path, verb);

  if (url.origin !== "http://localhost" || !known || url.hash) {
    throw new ApiRequestError("Operasi API belum memiliki kontrak Backend terverifikasi.", 0, "UNVERIFIED_API_OPERATION");
  }
}

function joinUrl(baseUrl: string, endpoint: string): string {
  return `${baseUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;
}

async function parseBody(
  response: Response,
): Promise<{ ok: true; value: unknown } | { ok: false }> {
  let text: string;
  try {
    text = await response.text();
  } catch {
    return { ok: false };
  }
  if (text === "") return { ok: true, value: undefined };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export function createHttpClient(deps: HttpDeps) {
  async function requestWithMeta<T>(
    endpoint: string,
    options: RequestOptions = {},
  ): Promise<HttpResult<T>> {
    const { body, bodyCase = "snake", auth = true, headers: extraHeaders, ...init } = options;
    deps.assertDestination?.(endpoint, String(init.method ?? "GET"));

    const headers: Record<string, string> = {};
    if (extraHeaders) {
      new Headers(extraHeaders).forEach((value, key) => {
        headers[key] = value;
      });
    }
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) {
      const token = deps.getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const encodedBody =
      body === undefined
        ? undefined
        : JSON.stringify(bodyCase === "snake" ? toSnakeCase(body) : body);

    let response: Response;
    try {
      response = await deps.fetchFn(joinUrl(deps.baseUrl, endpoint), {
        ...init,
        headers,
        body: encodedBody,
      });
    } catch {
      throw new ApiRequestError(NETWORK_ERROR_MESSAGE, 0);
    }

    const parsed = await parseBody(response);
    const payload =
      parsed.ok && typeof parsed.value === "object" && parsed.value !== null
        ? (parsed.value as Envelope)
        : undefined;

    if (!response.ok || payload?.success === false) {
      if (response.status === 401 && auth) deps.onUnauthorized();
      const message =
        typeof payload?.message === "string" && payload.message !== ""
          ? payload.message
          : genericMessage(response.status);
      throw new ApiRequestError(
        message,
        response.status,
        typeof payload?.code === "string" ? payload.code : undefined,
        payload?.details,
      );
    }

    if (!parsed.ok) throw new ApiRequestError(genericMessage(response.status), response.status);
    if (response.status === 204 || parsed.value === undefined) {
      return { data: undefined as T };
    }
    if (payload && "success" in payload) {
      return {
        data: toCamelCase<T>(payload.data),
        meta: payload.meta === undefined ? undefined : toCamelCase(payload.meta),
      };
    }
    return { data: toCamelCase<T>(parsed.value) };
  }

  async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    return (await requestWithMeta<T>(endpoint, options)).data;
  }

  return { request, requestWithMeta };
}

let unauthorizedHandler: (() => void) | null = null;

/** Didaftarkan oleh AuthGuard agar 401 mengembalikan pengguna ke halaman login. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

const defaultClient = createHttpClient({
  fetchFn: (input, init) => fetch(input, init),
  baseUrl: API_BASE_URL,
  assertDestination: (endpoint, method) =>
    assertDocumentedBackendRequest(API_BASE_URL, endpoint, method),
  getToken: () => sessionStore.get()?.token ?? null,
  onUnauthorized: () => unauthorizedHandler?.(),
});

export const request = defaultClient.request;
export const requestWithMeta = defaultClient.requestWithMeta;
