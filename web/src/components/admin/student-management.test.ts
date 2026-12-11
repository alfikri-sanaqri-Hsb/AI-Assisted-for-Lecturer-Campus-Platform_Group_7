import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { studentServiceMock } = vi.hoisted(() => ({
  studentServiceMock: {
    supportsStudentPagination: vi.fn(),
    getStudentPage: vi.fn(),
    getAllStudents: vi.fn(),
    createStudent: vi.fn(),
    updateStudent: vi.fn(),
    deleteStudent: vi.fn(),
  },
}));

vi.mock("@/services", () => ({ studentService: studentServiceMock }));

import { AdminStudentManagement } from "./student-management";

describe("AdminStudentManagement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the API loading view without exposing unsupported filters", () => {
    studentServiceMock.supportsStudentPagination.mockReturnValue(true);

    const html = renderToStaticMarkup(createElement(AdminStudentManagement));

    expect(html).toContain("Pencarian API mencakup nama, email, dan universitas");
    expect(html).toContain("Pendaftaran mandiri melalui Aplikasi Mobile");
    expect(html).toContain('aria-label="Cari nama, email, atau universitas..."');
    expect(html).not.toContain('aria-label="Filter Status"');
    expect(html).not.toContain('aria-label="Filter Jenjang"');
    expect(html).not.toContain("Tambah Data");
    expect(html).toContain("Memuat data...");
    expect(studentServiceMock.getStudentPage).not.toHaveBeenCalled();
  });

  it("keeps the existing mock loading view when pagination is unsupported", () => {
    studentServiceMock.supportsStudentPagination.mockReturnValue(false);

    const html = renderToStaticMarkup(createElement(AdminStudentManagement));

    expect(html).toContain("Memuat data siswa...");
    expect(html).not.toContain("Pencarian API mencakup");
    expect(studentServiceMock.getAllStudents).not.toHaveBeenCalled();
  });
});
