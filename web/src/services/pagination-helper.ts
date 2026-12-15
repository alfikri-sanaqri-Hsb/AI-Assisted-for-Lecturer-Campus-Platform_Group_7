import type { PaginatedResult, PaginationQuery } from "@/types";

interface PageableRepo<T> {
  getAll(): Promise<T[]>;
  getPage?(query?: PaginationQuery): Promise<PaginatedResult<T>>;
}

/**
 * Mengambil seluruh halaman data dari repository yang mendukung server-side pagination
 * (perPage = 100) agar data database tidak terpotong di default 10 baris.
 */
export async function fetchAllRepositoryPages<T>(repo: PageableRepo<T>): Promise<T[]> {
  if (!repo.getPage) {
    return repo.getAll();
  }
  const first = await repo.getPage({ page: 1, perPage: 100 });
  const items = [...first.items];
  const totalPages = Math.max(1, first.totalPages || 1);
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, idx) =>
        repo.getPage!({ page: idx + 2, perPage: 100 })
          .then((res) => res.items)
          .catch(() => [] as T[]),
      ),
    );
    for (const chunk of rest) {
      items.push(...chunk);
    }
  }
  return items;
}
