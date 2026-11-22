import { API_BASE_URL } from "@/config/data-source";
import { sessionStore } from "@/lib/auth/session";
import { toCamelCase, toSnakeCase } from "./case";
import { ApiRequestError } from "./errors";

/**
 * Klien HTTP untuk backend Sahabat Alfary.
 * - Body objek dikirim sebagai JSON snake_case; body string dikirim apa adanya.
 * - Respons dibuka dari amplop { success, message, data } dan diubah ke camelCase.
 * - Header Bearer dipasang dari token sesi (kecuali auth: false).
 */
export type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /** Bawaan true. Isi false untuk endpoint tanpa token (mis. login). */
  auth?: boolean;
};

export type HttpDeps = {
  fetchFn: typeof fetch;
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
};

type Envelope = {
  success?: unknown;
  message?: unknown;
  data?: unknown;
  code?: unknown;
  details?: unknown;
};

const NETWORK_ERROR_MESSAGE =
  "Tidak dapat terhubung ke server. Periksa koneksi atau pastikan backend berjalan.";

const genericMessage = (status: number) =>
  `Terjadi kesalahan pada server (status ${status}).`;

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
  async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { body, auth = true, headers: extraHeaders, ...init } = options;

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
        : typeof body === "string"
          ? body
          : JSON.stringify(toSnakeCase(body));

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
    if (response.status === 204 || parsed.value === undefined) return undefined as T;
    if (payload && "success" in payload) return toCamelCase<T>(payload.data);
    return toCamelCase<T>(parsed.value);
  }

  return { request };
}

let unauthorizedHandler: (() => void) | null = null;

/** Didaftarkan oleh AuthGuard agar 401 mengembalikan pengguna ke halaman login. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

const defaultClient = createHttpClient({
  fetchFn: (input, init) => fetch(input, init),
  baseUrl: API_BASE_URL,
  getToken: () => sessionStore.get()?.token ?? null,
  onUnauthorized: () => unauthorizedHandler?.(),
});

export const request = defaultClient.request;
