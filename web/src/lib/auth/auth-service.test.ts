import { describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/api/errors";
import { createAuthService, type AuthDeps } from "./auth-service";
import { makeJwt } from "./jwt-fixture";

const adminResponse = {
  id: 3,
  email: "admin@lokal.test",
  token: makeJwt({ role: "admin" }),
  role: "admin",
};

function setup(result: unknown | Error, stored = true) {
  const request = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return result;
  });
  const store = { set: vi.fn(() => stored), clear: vi.fn() };
  const service = createAuthService({
    request: request as unknown as AuthDeps["request"],
    store,
  });
  return { request, store, service };
}

describe("authService.login", () => {
  it("admin berhasil: sesi disimpan dan dikembalikan", async () => {
    const { service, store, request } = setup(adminResponse);
    await expect(service.login(" admin@lokal.test ", "rahasia")).resolves.toEqual({
      token: adminResponse.token,
      role: "admin",
      id: 3,
      email: "admin@lokal.test",
    });
    expect(store.set).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      "/auth/login",
      expect.objectContaining({
        method: "POST",
        auth: false,
        body: { email: "admin@lokal.test", password: "rahasia" },
      }),
    );
  });

  it("role tidak ada di respons: diambil dari klaim JWT", async () => {
    const { service } = setup({
      id: 5,
      email: "mentor@lokal.test",
      token: makeJwt({ role: "mentor" }),
    });
    await expect(service.login("mentor@lokal.test", "x")).resolves.toMatchObject({
      role: "mentor",
    });
  });

  it("role student ditolak 403 dan tidak menyimpan sesi", async () => {
    const { service, store } = setup({ ...adminResponse, role: "student" });
    await expect(service.login("a@b.c", "x")).rejects.toMatchObject({
      status: 403,
      message: "Akun ini tidak memiliki akses ke dashboard Admin atau Mentor.",
    });
    expect(store.set).not.toHaveBeenCalled();
  });

  it("role tidak dikenal di mana pun: ditolak 403", async () => {
    const { service, store } = setup({
      id: 1,
      email: "a@b.c",
      token: makeJwt({ id: 1 }),
    });
    await expect(service.login("a@b.c", "x")).rejects.toMatchObject({ status: 403 });
    expect(store.set).not.toHaveBeenCalled();
  });

  it("401 dari server diteruskan dan tidak menyimpan sesi", async () => {
    const { service, store } = setup(new ApiRequestError("Email atau password salah", 401));
    await expect(service.login("a@b.c", "x")).rejects.toMatchObject({
      status: 401,
      message: "Email atau password salah",
    });
    expect(store.set).not.toHaveBeenCalled();
  });

  it("403 'Akun tidak aktif' dari server diteruskan", async () => {
    const { service } = setup(new ApiRequestError("Akun tidak aktif", 403));
    await expect(service.login("a@b.c", "x")).rejects.toMatchObject({
      status: 403,
      message: "Akun tidak aktif",
    });
  });

  it("email kosong: ditolak 400 tanpa memanggil request", async () => {
    const { service, request } = setup(adminResponse);
    await expect(service.login("   ", "x")).rejects.toMatchObject({ status: 400 });
    expect(request).not.toHaveBeenCalled();
  });

  it("password kosong: ditolak 400 tanpa memanggil request", async () => {
    const { service, request } = setup(adminResponse);
    await expect(service.login("a@b.c", "")).rejects.toMatchObject({ status: 400 });
    expect(request).not.toHaveBeenCalled();
  });

  it("respons tanpa token: ditolak dengan pesan respons tidak lengkap", async () => {
    const { service, store } = setup({ id: 3, email: "a@b.c", role: "admin" });
    await expect(service.login("a@b.c", "x")).rejects.toThrow("Respons login dari server tidak lengkap.");
    expect(store.set).not.toHaveBeenCalled();
  });

  it("penyimpanan sesi gagal: melempar pesan penyimpanan", async () => {
    const { service } = setup(adminResponse, false);
    await expect(service.login("a@b.c", "x")).rejects.toThrow(
      "Penyimpanan sesi browser tidak tersedia",
    );
  });
});

describe("authService.logout", () => {
  it("membersihkan sesi", () => {
    const { service, store } = setup(adminResponse);
    service.logout();
    expect(store.clear).toHaveBeenCalledTimes(1);
  });
});
