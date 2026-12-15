import type { Role } from "@/lib/roles";

/**
 * Sesi login dashboard. Disimpan di sessionStorage (hilang saat tab ditutup).
 * Penjagaan di web hanya untuk tampilan; otorisasi sungguhan ada di backend.
 */
export type Session = {
  token: string;
  role: Role;
  id: number;
  email: string;
  displayName?: string;
  avatarUrl?: string;
};

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type SessionStore = {
  get(nowMs?: number): Session | null;
  set(session: Session): boolean;
  clear(): void;
  subscribe(listener: () => void): () => void;
};

export const SESSION_STORAGE_KEY = "alfary.session";

const VALID_ROLES: readonly string[] = ["admin", "mentor"];

/** Membaca klaim JWT tanpa memverifikasi tanda tangan (verifikasi tugas backend). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Token tanpa klaim `exp`, atau yang tidak bisa diurai, dianggap belum kedaluwarsa:
 * server yang memutuskan lewat 401.
 */
export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  const exp = decodeJwtPayload(token)?.exp;
  if (typeof exp !== "number") return false;
  return exp * 1000 <= nowMs;
}

function parseSession(raw: string): Session | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { token, role, id, email, displayName, avatarUrl } = value as Record<string, unknown>;
    if (
      typeof token !== "string" ||
      token === "" ||
      typeof role !== "string" ||
      !VALID_ROLES.includes(role) ||
      typeof id !== "number" ||
      typeof email !== "string"
    ) {
      return null;
    }
    return {
      token,
      role: role as Role,
      id,
      email,
      ...(typeof displayName === "string" && displayName.trim() !== ""
        ? { displayName }
        : {}),
      ...(typeof avatarUrl === "string" && avatarUrl.trim() !== ""
        ? { avatarUrl }
        : {}),
    };
  } catch {
    return null;
  }
}

export function createSessionStore(storage: StorageLike | null): SessionStore {
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  function clear(): void {
    try {
      storage?.removeItem(SESSION_STORAGE_KEY);
    } catch {
      /* storage diblokir: tidak ada yang bisa dibersihkan */
    }
    notify();
  }

  function get(nowMs: number = Date.now()): Session | null {
    if (!storage) return null;
    let raw: string | null;
    try {
      raw = storage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
    if (raw === null) return null;
    const session = parseSession(raw);
    if (!session || isTokenExpired(session.token, nowMs)) {
      try {
        storage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        /* storage diblokir; sesi tetap dianggap tidak valid */
      }
      return null;
    }
    return session;
  }

  function set(session: Session): boolean {
    if (!storage) return false;
    try {
      storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      notify();
      return true;
    } catch {
      return false;
    }
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return { get, set, clear, subscribe };
}

function browserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export const sessionStore: SessionStore = createSessionStore(browserStorage());
