import { describe, expect, it, vi } from "vitest";
import {
  SESSION_STORAGE_KEY,
  createSessionStore,
  decodeJwtPayload,
  isTokenExpired,
  type Session,
  type StorageLike,
} from "./session";
import { makeJwt } from "./jwt-fixture";

function memoryStorage() {
  const map = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
  return { storage, map };
}

const valid: Session = {
  token: makeJwt({ exp: 9_999_999_999 }),
  role: "admin",
  id: 3,
  email: "admin@lokal.test",
};

describe("createSessionStore", () => {
  it("set lalu get mengembalikan sesi yang sama", () => {
    const store = createSessionStore(memoryStorage().storage);
    expect(store.set(valid)).toBe(true);
    expect(store.get()).toEqual(valid);
  });

  it("mempertahankan nama profil yang telah disimpan pada sesi", () => {
    const store = createSessionStore(memoryStorage().storage);
    store.set({ ...valid, displayName: "Nama Mentor" });
    expect(store.get()?.displayName).toBe("Nama Mentor");
  });

  it("JSON rusak: get null dan storage dibersihkan", () => {
    const { storage, map } = memoryStorage();
    storage.setItem(SESSION_STORAGE_KEY, "{bukan json");
    expect(createSessionStore(storage).get()).toBeNull();
    expect(map.size).toBe(0);
  });

  it("role tidak dikenal (student): null", () => {
    const { storage } = memoryStorage();
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...valid, role: "student" }));
    expect(createSessionStore(storage).get()).toBeNull();
  });

  it("field wajib hilang (token): null", () => {
    const { storage } = memoryStorage();
    const tanpaToken = { role: valid.role, id: valid.id, email: valid.email };
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(tanpaToken));
    expect(createSessionStore(storage).get()).toBeNull();
  });

  it("JWT kedaluwarsa: null dan storage dibersihkan", () => {
    const { storage, map } = memoryStorage();
    const store = createSessionStore(storage);
    store.set({ ...valid, token: makeJwt({ exp: 1000 }) });
    expect(store.get(2_000_000)).toBeNull();
    expect(map.size).toBe(0);
  });

  it("storage null: get null dan set false", () => {
    const store = createSessionStore(null);
    expect(store.get()).toBeNull();
    expect(store.set(valid)).toBe(false);
  });

  it("setItem melempar (kuota atau diblokir): set false tanpa melempar", () => {
    const { storage } = memoryStorage();
    const store = createSessionStore({
      ...storage,
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(store.set(valid)).toBe(false);
  });

  it("getItem melempar (diblokir): get null tanpa melempar", () => {
    const { storage } = memoryStorage();
    const store = createSessionStore({
      ...storage,
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(store.get()).toBeNull();
  });

  it("clear menghapus sesi", () => {
    const { storage, map } = memoryStorage();
    const store = createSessionStore(storage);
    store.set(valid);
    store.clear();
    expect(map.size).toBe(0);
  });

  it("memberi tahu pelanggan saat session berubah", () => {
    const store = createSessionStore(memoryStorage().storage);
    const listener = vi.fn();
    store.subscribe(listener);
    store.set(valid);
    store.clear();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("isTokenExpired", () => {
  it("exp yang sudah lewat: true", () => {
    expect(isTokenExpired(makeJwt({ exp: 1000 }), 2_000_000)).toBe(true);
  });

  it("exp di masa depan: false", () => {
    expect(isTokenExpired(makeJwt({ exp: 9_999_999_999 }), 2_000_000)).toBe(false);
  });

  it("token tanpa klaim exp: false", () => {
    expect(isTokenExpired(makeJwt({ id: 1 }))).toBe(false);
  });

  it("token yang bukan JWT: false (server yang memutuskan)", () => {
    expect(isTokenExpired("bukan-jwt")).toBe(false);
  });
});

describe("decodeJwtPayload", () => {
  it("membaca klaim role", () => {
    expect(decodeJwtPayload(makeJwt({ role: "mentor" }))?.role).toBe("mentor");
  });

  it("bukan JWT: null", () => {
    expect(decodeJwtPayload("bukan-jwt")).toBeNull();
  });

  it("payload bukan JSON: null", () => {
    const rusak = `${Buffer.from("{}").toString("base64url")}.${Buffer.from("bukan json").toString("base64url")}.sig`;
    expect(decodeJwtPayload(rusak)).toBeNull();
  });
});
