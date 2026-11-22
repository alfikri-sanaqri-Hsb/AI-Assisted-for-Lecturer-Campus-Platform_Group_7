import { describe, expect, it, vi } from "vitest";
import { createHttpClient } from "./http";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function setup(response: Response | Error, token: string | null = "tok") {
  const fetchFn = vi.fn<typeof fetch>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  const onUnauthorized = vi.fn();
  const client = createHttpClient({
    fetchFn,
    baseUrl: "http://x/api/",
    getToken: () => token,
    onUnauthorized,
  });
  const sentUrl = () => fetchFn.mock.calls[0][0] as string;
  const sentHeaders = () =>
    (fetchFn.mock.calls[0][1]?.headers ?? {}) as Record<string, string>;
  const sentBody = () => fetchFn.mock.calls[0][1]?.body;
  return { fetchFn, onUnauthorized, client, sentUrl, sentHeaders, sentBody };
}

describe("createHttpClient: permintaan", () => {
  it("menggabungkan baseUrl berakhiran / dengan endpoint berawalan /", async () => {
    const { client, sentUrl } = setup(json(200, { success: true, data: {} }));
    await client.request("/auth/login");
    expect(sentUrl()).toBe("http://x/api/auth/login");
  });

  it("mengirim header Bearer bila token ada", async () => {
    const { client, sentHeaders } = setup(json(200, { success: true, data: {} }));
    await client.request("/x");
    expect(sentHeaders().Authorization).toBe("Bearer tok");
  });

  it("tidak mengirim Authorization bila auth:false", async () => {
    const { client, sentHeaders } = setup(json(200, { success: true, data: {} }));
    await client.request("/auth/login", { auth: false });
    expect(sentHeaders().Authorization).toBeUndefined();
  });

  it("tidak mengirim Authorization bila token tidak ada", async () => {
    const { client, sentHeaders } = setup(json(200, { success: true, data: {} }), null);
    await client.request("/x");
    expect(sentHeaders().Authorization).toBeUndefined();
  });

  it("body diubah ke snake_case dan dikirim sebagai JSON", async () => {
    const { client, sentBody, sentHeaders } = setup(json(200, { success: true, data: {} }));
    await client.request("/x", { method: "POST", body: { fullName: "A" } });
    expect(sentBody()).toBe('{"full_name":"A"}');
    expect(sentHeaders()["Content-Type"]).toBe("application/json");
  });

  it("body string dikirim apa adanya (tidak di-stringify ulang)", async () => {
    const { client, sentBody } = setup(json(200, { success: true, data: {} }));
    await client.request("/x", { method: "POST", body: '{"a":1}' });
    expect(sentBody()).toBe('{"a":1}');
  });
});

describe("createHttpClient: respons sukses", () => {
  it("membuka amplop dan mengubah data ke camelCase", async () => {
    const { client } = setup(json(200, { success: true, data: { full_name: "B" } }));
    await expect(client.request<{ fullName: string }>("/x")).resolves.toEqual({
      fullName: "B",
    });
  });

  it("2xx tanpa amplop dikembalikan apa adanya dalam camelCase", async () => {
    const { client } = setup(json(200, { full_name: "A" }));
    await expect(client.request("/x")).resolves.toEqual({ fullName: "A" });
  });

  it("204 mengembalikan undefined", async () => {
    const { client } = setup(new Response(null, { status: 204 }));
    await expect(client.request("/x", { method: "DELETE" })).resolves.toBeUndefined();
  });
});

describe("createHttpClient: galat", () => {
  it("401 memanggil onUnauthorized dan melempar status 401 dengan pesan server", async () => {
    const { client, onUnauthorized } = setup(
      json(401, { success: false, message: "Token tidak valid" }),
    );
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 401,
      message: "Token tidak valid",
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("401 dengan auth:false (login) tidak memanggil onUnauthorized", async () => {
    const { client, onUnauthorized } = setup(
      json(401, { success: false, message: "Email atau password salah" }),
      null,
    );
    await expect(
      client.request("/auth/login", { method: "POST", auth: false }),
    ).rejects.toMatchObject({ status: 401, message: "Email atau password salah" });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("403 mempertahankan pesan server dan tidak memanggil onUnauthorized", async () => {
    const { client, onUnauthorized } = setup(
      json(403, { success: false, message: "Akun tidak aktif" }),
    );
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 403,
      message: "Akun tidak aktif",
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("fetch melempar: ApiRequestError status 0 berpesan Indonesia", async () => {
    const { client } = setup(new TypeError("Failed to fetch"));
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 0,
      message: "Tidak dapat terhubung ke server. Periksa koneksi atau pastikan backend berjalan.",
    });
  });

  it("galat non-JSON memakai pesan umum berisi status", async () => {
    const { client } = setup(new Response("<html>Bad Gateway</html>", { status: 502 }));
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 502,
      message: "Terjadi kesalahan pada server (status 502).",
    });
  });

  it("galat JSON tanpa field message memakai pesan umum", async () => {
    const { client } = setup(json(500, { success: false }));
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 500,
      message: "Terjadi kesalahan pada server (status 500).",
    });
  });

  it("2xx dengan success:false dianggap galat", async () => {
    const { client } = setup(json(200, { success: false, message: "Ditolak" }));
    await expect(client.request("/x")).rejects.toMatchObject({ message: "Ditolak" });
  });
});
