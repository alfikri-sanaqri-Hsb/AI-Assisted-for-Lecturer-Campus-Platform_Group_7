import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  DataTable,
  type DataTableProps,
  type DataTableServerPagination,
} from "./data-table";
import type { ColumnDef } from "./types";

interface Row {
  id: string;
  name: string;
}

const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Siswa", sortable: true },
];

function serverPagination(
  overrides: Partial<DataTableServerPagination> = {},
): DataTableServerPagination {
  return {
    page: 2,
    perPage: 5,
    total: 8,
    totalPages: 2,
    search: "Rian",
    sort: { key: "name", direction: "asc" },
    onPageChange: vi.fn(),
    onPerPageChange: vi.fn(),
    onSearchChange: vi.fn(),
    onSortChange: vi.fn(),
    ...overrides,
  };
}

function renderTable(props: Partial<DataTableProps<Row>> = {}): string {
  return renderToStaticMarkup(
    createElement(DataTable<Row>, {
      title: "Daftar Siswa",
      columns,
      data: [],
      mode: "controlled",
      capabilities: { create: false, edit: false, delete: false },
      ...props,
    }),
  );
}

describe("DataTable server pagination", () => {
  it("renders the supplied server page without slicing it locally", () => {
    const data = [
      { id: "11", name: "Page 2 student one" },
      { id: "12", name: "Page 2 student two" },
      { id: "13", name: "Page 2 student three" },
    ];

    const html = renderTable({
      data,
      serverPagination: serverPagination(),
    });

    expect(html).toContain("Page 2 student one");
    expect(html).toContain("Page 2 student three");
    expect(html.indexOf("Page 2 student one")).toBeLessThan(
      html.indexOf("Page 2 student two"),
    );
    expect(html.indexOf("Page 2 student two")).toBeLessThan(
      html.indexOf("Page 2 student three"),
    );
    expect(html).toContain('value="Rian"');
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("8</strong> data");
    expect(html).toContain("6–8");
  });

  it("keeps local mock pagination unchanged when server pagination is absent", () => {
    const data = Array.from({ length: 6 }, (_, index) => ({
      id: String(index + 1),
      name: `Mock student ${index + 1}`,
    }));

    const html = renderTable({
      data,
      mode: "local",
      initialPageSize: 5,
    });

    expect(html).toContain("Mock student 1");
    expect(html).toContain("Mock student 5");
    expect(html).not.toContain("Mock student 6");
    expect(html).toContain("6</strong> data");
  });

  it("shows loading, errors, and empty search results in server mode", () => {
    const noDataHtml = renderTable({
      serverPagination: serverPagination({
        total: 0,
        totalPages: 0,
        search: "",
        sort: null,
      }),
    });
    const pagination = serverPagination({
      total: 0,
      totalPages: 0,
      search: "missing",
      sort: null,
    });
    const emptyHtml = renderTable({ serverPagination: pagination });
    const loadingHtml = renderTable({
      serverPagination: pagination,
      isLoading: true,
    });
    const errorHtml = renderTable({
      serverPagination: pagination,
      errorMessage: "Gagal memuat siswa",
    });

    expect(noDataHtml).toContain("Belum ada data");
    expect(emptyHtml).toContain("Tidak ada data ditemukan");
    expect(loadingHtml).toContain("Memuat data...");
    expect(errorHtml).toContain("Gagal memuat siswa");
    expect(errorHtml).toContain('role="alert"');
  });

  it("keeps page controls bounded for large backend totals", () => {
    const html = renderTable({
      data: [{ id: "1", name: "Student" }],
      serverPagination: serverPagination({
        page: 500_000,
        perPage: 10,
        total: 10_000_000,
        totalPages: 1_000_000,
        search: "",
        sort: null,
      }),
    });

    expect(html.match(/aria-label="Halaman \d+"/g)?.length).toBeLessThanOrEqual(7);
  });
});
