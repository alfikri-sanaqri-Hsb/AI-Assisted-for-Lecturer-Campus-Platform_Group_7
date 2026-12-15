import { describe, expect, it, vi } from "vitest";
import { assertDocumentedBackendBaseUrl, assertDocumentedBackendRequest, createHttpClient } from "./http";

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

  it("menggabungkan base API dengan path domain tanpa menggandakan /api", async () => {
    const { client, sentUrl } = setup(json(200, { success: true, data: [] }));
    await client.request("/admin/students");
    expect(sentUrl()).toBe("http://x/api/admin/students");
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
    await client.request("/x", { method: "POST", body: { fullName: "A", options: [{ sortOrder: 1 }] } });
    expect(sentBody()).toBe('{"full_name":"A","options":[{"sort_order":1}]}');
    expect(sentHeaders()["Content-Type"]).toBe("application/json");
  });

  it("PUT dan PATCH menserialisasi object tepat satu kali", async () => {
    for (const method of ["PUT", "PATCH"] as const) {
      const { client, fetchFn, sentBody } = setup(json(200, { success: true, data: {} }));
      await client.request("/x", { method, body: { fullName: "A" } });
      expect(fetchFn.mock.calls[0][1]?.method).toBe(method);
      expect(sentBody()).toBe('{"full_name":"A"}');
    }
  });

  it("GET tidak menambahkan body atau Content-Type", async () => {
    const { client, sentBody, sentHeaders } = setup(json(200, { success: true, data: {} }));
    await client.request("/x");
    expect(sentBody()).toBeUndefined();
    expect(sentHeaders()["Content-Type"]).toBeUndefined();
  });

  it("DELETE tanpa body tetap tidak menambahkan body atau Content-Type", async () => {
    const { client, fetchFn, sentBody, sentHeaders } = setup(new Response(null, { status: 204 }));
    await client.request("/x", { method: "DELETE" });
    expect(fetchFn.mock.calls[0][1]?.method).toBe("DELETE");
    expect(sentBody()).toBeUndefined();
    expect(sentHeaders()["Content-Type"]).toBeUndefined();
  });

  it("mempertahankan field casing hanya untuk kontrak yang memerlukannya", async () => {
    const { client, sentBody } = setup(json(200, { success: true, data: {} }));
    await client.request("/x", {
      method: "PATCH",
      body: { canCreateMaterials: true },
      bodyCase: "preserve",
    });
    expect(sentBody()).toBe('{"canCreateMaterials":true}');
  });

  it("string body diserialisasi sebagai JSON, bukan dianggap sudah terserialisasi", async () => {
    const { client, sentBody } = setup(json(200, { success: true, data: {} }));
    await client.request("/x", { method: "POST", body: '{"a":1}' });
    expect(sentBody()).toBe('"{\\"a\\":1}"');
  });
});

describe("createHttpClient: respons sukses", () => {
  it("membuka amplop dan mengubah data ke camelCase", async () => {
    const { client } = setup(json(200, { success: true, data: { full_name: "B" } }));
    await expect(client.request<{ fullName: string }>("/x")).resolves.toEqual({
      fullName: "B",
    });
  });

  it("mempertahankan meta pagination dan mengubah key metadata ke camelCase", async () => {
    const { client } = setup(
      json(200, {
        success: true,
        data: [],
        meta: { halaman: 2, per_halaman: 5, total: 8, total_halaman: 2 },
      }),
    );

    await expect(client.requestWithMeta<unknown[]>("/x")).resolves.toEqual({
      data: [],
      meta: { halaman: 2, perHalaman: 5, total: 8, totalHalaman: 2 },
    });
  });

  it("menyatakan meta tidak tersedia bila envelope sukses tidak menyertakannya", async () => {
    const { client } = setup(json(200, { success: true, data: [] }));

    await expect(client.requestWithMeta<unknown[]>("/x")).resolves.toEqual({
      data: [],
      meta: undefined,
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

  it("respons 2xx malformed ditolak dengan status HTTP umum", async () => {
    const { client } = setup(new Response("<html>not json</html>", { status: 200 }));
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 200,
      message: "Terjadi kesalahan pada server (status 200).",
    });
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

  it("requestWithMeta tetap meneruskan error API", async () => {
    const { client } = setup(
      json(422, { success: false, message: "Halaman tidak valid", code: "VALIDATION" }),
    );

    await expect(client.requestWithMeta("/x")).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION",
      message: "Halaman tidak valid",
    });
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

  it("mempertahankan code dan details dari error envelope", async () => {
    const { client } = setup(
      json(422, {
        success: false,
        message: "Input tidak valid",
        code: "VALIDATION",
        details: { field: "email" },
      }),
    );
    await expect(client.request("/x")).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION",
      details: { field: "email" },
    });
  });

  it("2xx dengan success:false dianggap galat", async () => {
    const { client } = setup(json(200, { success: false, message: "Ditolak" }));
    await expect(client.request("/x")).rejects.toMatchObject({ message: "Ditolak" });
  });
});


describe("perlindungan base URL API", () => {
  it("menerima URL Backend lokal dan staging Railway yang terverifikasi", () => {
    expect(() => assertDocumentedBackendBaseUrl("http://localhost:5000/api")).not.toThrow();
    expect(() => assertDocumentedBackendBaseUrl("http://localhost:5000/api/")).not.toThrow();
    expect(() => assertDocumentedBackendBaseUrl("https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api")).not.toThrow();
    expect(() => assertDocumentedBackendBaseUrl("https://unverified.example/api")).toThrowError(
      expect.objectContaining({ code: "UNVERIFIED_API_BASE_URL" }),
    );
  });

  it("membolehkan pasangan endpoint/method terverifikasi dan menolak yang tidak dikenal", () => {
    expect(() => assertDocumentedBackendRequest("http://localhost:5000/api", "/auth/login", "POST")).not.toThrow();
    expect(() => assertDocumentedBackendRequest("http://localhost:5000/api", "/materials?subject=Penalaran", "GET")).not.toThrow();
    expect(() => assertDocumentedBackendRequest("https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api", "/admin/students", "GET")).not.toThrow();
    expect(() => assertDocumentedBackendRequest("https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api", "/panel/mentor/profile", "GET")).not.toThrow();
    expect(() => assertDocumentedBackendRequest("http://localhost:5000/api", "/admin/unknown-route", "GET"))
      .toThrowError(expect.objectContaining({ code: "UNVERIFIED_API_OPERATION" }));
    expect(() => assertDocumentedBackendRequest("http://localhost:5000/api", "/users/profile", "PATCH"))
      .toThrowError(expect.objectContaining({ code: "UNVERIFIED_API_OPERATION" }));
  });

  it("menghentikan request sebelum membaca token, body, atau memanggil fetch", async () => {
    const fetchFn = vi.fn<typeof fetch>();
    const getToken = vi.fn(() => "sensitive-token");
    const client = createHttpClient({
      fetchFn,
      baseUrl: "https://unverified.example/api",
      getToken,
      onUnauthorized: vi.fn(),
      assertDestination: () => assertDocumentedBackendBaseUrl("https://unverified.example/api"),
    });

    await expect(client.request("/auth/login", { method: "POST", auth: false, body: { password: "secret" } }))
      .rejects.toMatchObject({ code: "UNVERIFIED_API_BASE_URL" });
    expect(getToken).not.toHaveBeenCalled();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
