/**
 * Pengambilan data mentah untuk halaman Analitik (hanya baca).
 * Daftar backend dipaginasi (bawaan 10 baris), jadi semua halaman diambil
 * agar angka statistik tidak terpotong.
 */
import { requestWithMeta, request } from "@/lib/api/http";

export type Row = Record<string, unknown>;
export type Source = { rows: Row[] | null; error: string | null };

const PER_PAGE = 100;
const MAX_PAGES = 100;
const DETAIL_CONCURRENCY = 5;

async function fetchAll(endpoint: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data, meta } = await requestWithMeta<Row[]>(
      `${endpoint}?halaman=${page}&per_halaman=${PER_PAGE}`,
    );
    if (!Array.isArray(data)) throw new Error("Respons backend tidak berisi daftar.");
    rows.push(...data);
    const totalPages = (meta as { totalHalaman?: number } | undefined)?.totalHalaman;
    if (totalPages === undefined || page >= totalPages) return rows;
  }
  throw new Error("Data terlalu besar untuk dihitung di peramban. Diperlukan endpoint analitik.");
}

/** Daftar tryout admin tidak memuat status dan tanggal, jadi detail diambil per paket. */
async function fetchAdminTryouts(): Promise<Row[]> {
  const list = await fetchAll("/admin/tryouts");
  const details: Row[] = [];
  for (let i = 0; i < list.length; i += DETAIL_CONCURRENCY) {
    const batch = list.slice(i, i + DETAIL_CONCURRENCY);
    details.push(
      ...(await Promise.all(
        batch.map((t) => request<Row>(`/admin/tryouts/${encodeURIComponent(String(t.id))}`)),
      )),
    );
  }
  return details;
}

async function settle(load: Promise<Row[]>): Promise<Source> {
  try {
    return { rows: await load, error: null };
  } catch (error) {
    return { rows: null, error: error instanceof Error ? error.message : "Gagal memuat data." };
  }
}

export async function fetchAdminSources() {
  const [students, mentors, materials, questions, tryouts, activity] = await Promise.all([
    settle(fetchAll("/admin/students")),
    settle(fetchAll("/admin/mentors")),
    settle(fetchAll("/admin/materials")),
    settle(fetchAll("/admin/questions")),
    settle(fetchAdminTryouts()),
    // Cukup 100 aktivitas terbaru.
    settle(request<Row[]>("/admin/audit-logs?halaman=1&per_halaman=100")),
  ]);
  return { students, mentors, materials, questions, tryouts, activity };
}

/** Endpoint panel mentor sudah dibatasi backend ke konten milik akun yang login. */
export async function fetchMentorSources() {
  const [materials, questions, tryouts] = await Promise.all([
    settle(fetchAll("/panel/mentor/materials")),
    settle(fetchAll("/panel/mentor/questions")),
    settle(fetchAll("/panel/mentor/tryouts")),
  ]);
  return { materials, questions, tryouts };
}
