import { ApiRequestError } from "@/lib/api/errors";
import { request, type RequestOptions } from "@/lib/api/http";
import type { Role } from "@/lib/roles";
import { decodeJwtPayload, sessionStore, type Session, type SessionStore } from "./session";

export type AuthDeps = {
  request: <T>(endpoint: string, options?: RequestOptions) => Promise<T>;
  store: Pick<SessionStore, "set" | "clear">;
};

type LoginResponse = {
  id?: unknown;
  email?: unknown;
  token?: unknown;
  role?: unknown;
  fullName?: unknown;
  profilePicture?: unknown;
};

const NO_ACCESS_MESSAGE = "Akun ini tidak memiliki akses ke dashboard Admin atau Mentor.";
const INCOMPLETE_MESSAGE = "Respons login dari server tidak lengkap.";
const STORAGE_MESSAGE =
  "Penyimpanan sesi browser tidak tersedia. Aktifkan penyimpanan situs lalu coba lagi.";

function toRole(value: unknown): Role | null {
  return value === "admin" || value === "mentor" ? value : null;
}

export function createAuthService(deps: AuthDeps) {
  async function login(email: string, password: string): Promise<Session> {
    const cleanEmail = email.trim();
    if (cleanEmail === "" || password === "") {
      throw new ApiRequestError("Email dan password wajib diisi.", 400);
    }

    const data = await deps.request<LoginResponse>("/auth/login", {
      method: "POST",
      body: { email: cleanEmail, password },
      auth: false,
    });

    const token = typeof data?.token === "string" ? data.token : "";
    if (token === "") throw new ApiRequestError(INCOMPLETE_MESSAGE, 502);

    // Klaim JWT hanya cadangan bila respons tidak memuat field-nya; backend tetap penentu akses.
    const claims = decodeJwtPayload(token) ?? {};
    const role = toRole(data.role ?? claims.role);
    if (!role) throw new ApiRequestError(NO_ACCESS_MESSAGE, 403);

    const id = typeof data.id === "number" ? data.id : claims.id;
    const sessionEmail = typeof data.email === "string" ? data.email : claims.email;
    if (typeof id !== "number" || typeof sessionEmail !== "string") {
      throw new ApiRequestError(INCOMPLETE_MESSAGE, 502);
    }

    const displayName =
      typeof data.fullName === "string" && data.fullName.trim() !== ""
        ? data.fullName.trim()
        : undefined;
    const avatarUrl =
      typeof data.profilePicture === "string" && data.profilePicture.trim() !== ""
        ? data.profilePicture.trim()
        : undefined;

    const session: Session = {
      token,
      role,
      id,
      email: sessionEmail,
      ...(displayName ? { displayName } : {}),
      ...(avatarUrl ? { avatarUrl } : {}),
    };
    if (!deps.store.set(session)) throw new ApiRequestError(STORAGE_MESSAGE, 0);
    return session;
  }

  function logout(): void {
    deps.store.clear();
  }

  return { login, logout };
}

export const authService = createAuthService({ request, store: sessionStore });
