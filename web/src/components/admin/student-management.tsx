"use client";

import { useState, useEffect } from "react";
import {
  DataTable,
  type DataTableServerPagination,
} from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { studentService } from "@/services";
import { DATA_SOURCE_MODE, isApiDomain } from "@/config/data-source";
import type {
  Student,
  StudentListItem,
  StudentPageQuery,
  StudentPageSort,
  StudentStatus,
} from "@/types";
import type { ColumnDef, FormField } from "@/components/ui/data-table/types";
import { normalizeEmail, validateEmail } from "@/lib/validation/email";
import { normalizePhone, validatePhone } from "@/lib/validation/phone";
import { ErrorState } from "@/components/ui/async-state";

type StudentListSortKey = "name" | "tryoutCount" | "avgScore";
type StudentListSort = { key: StudentListSortKey; direction: "asc" | "desc" } | null;

const STUDENT_SORT_FIELDS: Record<StudentListSortKey, StudentPageSort> = {
  name: "nama",
  tryoutCount: "tryout",
  avgScore: "skor",
};

function getTargetLabel(student: StudentListItem): string {
  if (student.targetLabel) return student.targetLabel;
  if (student.targetMajor && student.targetCampus) {
    return `${student.targetMajor} (${student.targetCampus})`;
  }
  return student.targetMajor || student.targetCampus || "—";
}

export function AdminStudentManagement() {
  const isServerPaginated = studentService.supportsStudentPagination();
  const studentDataIsDemo = DATA_SOURCE_MODE === "api" && !isApiDomain("students");
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, perPage: 10 });
  const [pageTotals, setPageTotals] = useState({ total: 0, totalPages: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<StudentListSort>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await studentService.getAllStudents();
      setStudents(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Data siswa gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isServerPaginated) return;
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, [isServerPaginated]);

  useEffect(() => {
    if (!isServerPaginated) return;

    let cancelled = false;

    const timer = window.setTimeout(() => {
      const query: StudentPageQuery = {
        page: pagination.page,
        perPage: pagination.perPage,
      };
      if (searchQuery.trim()) query.search = searchQuery;
      if (sortConfig) {
        query.sort = STUDENT_SORT_FIELDS[sortConfig.key];
        query.direction = sortConfig.direction;
      }

      void studentService
        .getStudentPage(query)
        .then((result) => {
          if (!result) {
            throw new Error("Pagination daftar siswa tidak tersedia.");
          }
          if (cancelled) return;
          setStudents(result.items);
          setPageTotals({ total: result.total, totalPages: result.totalPages });
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setLoadError(error instanceof Error ? error.message : "Data siswa gagal dimuat.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, searchQuery.trim() ? 250 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    isServerPaginated,
    pagination.page,
    pagination.perPage,
    searchQuery,
    sortConfig,
    reloadKey,
  ]);

  const columns: ColumnDef<StudentListItem>[] = [
    {
      key: "name",
      header: "Siswa",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-100 text-xs font-bold text-brand-700 ring-1 ring-brand-500/20">
            {row.name.slice(0, 2).toUpperCase()}
          </span>
          <div className="leading-tight">
            <p className="font-semibold text-ink">{row.name}</p>
            <p className="text-xs text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "school",
      header: isServerPaginated ? "Universitas" : "Sekolah & Kelas",
      sortable: !isServerPaginated,
      exportValue: (row) =>
        isServerPaginated ? row.university : row.school,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">
            {(isServerPaginated ? row.university : row.school) || "—"}
          </p>
          {!isServerPaginated && row.grade && (
            <p className="text-xs text-muted">{row.grade}</p>
          )}
        </div>
      ),
    },
    {
      key: "phone",
      header: "No. Telepon",
      render: (row) => <span className="text-xs text-ink">{row.phone || "—"}</span>,
    },
    {
      key: "targetMajor",
      header: "Target Jurusan & PTN",
      sortable: !isServerPaginated,
      exportValue: getTargetLabel,
      render: (row) => (
        <span className="inline-flex rounded-lg bg-white/70 px-2.5 py-1 text-xs font-semibold text-brand-700 border border-brand-100">
          {getTargetLabel(row)}
        </span>
      ),
    },
    {
      key: "tryoutCount",
      header: "Tryout",
      sortable: true,
      className: "text-center",
      render: (row) => <span className="font-semibold text-ink tabular-nums">{row.tryoutCount}x</span>,
    },
    {
      key: "avgScore",
      header: "Rata-rata Skor",
      sortable: true,
      render: (row) => (
        <span className="font-bold text-brand-600 tabular-nums">
          {row.avgScore ?? "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: !isServerPaginated,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const formFields: FormField[] = [
    { name: "name", label: "Nama Lengkap Siswa", type: "text", required: true, placeholder: "Contoh: Budi Pratama" },
    {
      name: "email",
      label: "Email Siswa",
      type: "email",
      required: true,
      placeholder: "nama@gmail.com",
      helpText: "Gunakan email aktif milik siswa.",
      normalize: normalizeEmail,
      validate: validateEmail,
    },
    {
      name: "phone",
      label: "Nomor WhatsApp / Telepon",
      type: "tel",
      required: true,
      placeholder: "0812-3456-7890",
      helpText: "Diawali 08, 10–13 digit. Spasi dan tanda hubung dibuang otomatis.",
      normalize: normalizePhone,
      validate: validatePhone,
    },
    {
      name: "grade",
      label: "Jenjang / Kelas",
      type: "select",
      required: true,
      options: [
        { label: "Kelas 12 SMA", value: "Kelas 12 SMA" },
        { label: "Gap Year", value: "Gap Year" },
        { label: "Alumni", value: "Alumni" },
      ],
      defaultValue: "Kelas 12 SMA",
    },
    { name: "school", label: "Asal Sekolah", type: "text", required: true, placeholder: "Contoh: SMAN 8 Jakarta" },
    { name: "targetMajor", label: "Target Program Studi", type: "text", required: true, placeholder: "Contoh: Kedokteran" },
    { name: "targetCampus", label: "Universitas / PTN Tujuan", type: "text", required: true, placeholder: "Contoh: Universitas Indonesia" },
    {
      name: "status",
      label: "Status Akun",
      type: "select",
      required: true,
      options: [
        { label: "Aktif", value: "Aktif" },
        { label: "Menunggu Aktivasi", value: "Menunggu Aktivasi" },
        { label: "Nonaktif", value: "Nonaktif" },
      ],
      defaultValue: "Aktif",
    },
    { name: "avgScore", label: "Nilai Simulasi Awal", type: "number", defaultValue: 650 },
    { name: "notes", label: "Catatan Pembinaan", type: "textarea", placeholder: "Catatan khusus bimbingan akademik..." },
  ];

  const handleCreate = async (newFields: Record<string, string | number>) => {
    await studentService.createStudent(
      {
        name: String(newFields.name),
        email: String(newFields.email),
        phone: String(newFields.phone || "-"),
        grade: String(newFields.grade || "Kelas 12 SMA"),
        school: String(newFields.school),
        targetMajor: String(newFields.targetMajor),
        targetCampus: String(newFields.targetCampus || "PTN"),
        status: (newFields.status as StudentStatus) || "Aktif",
        tryoutCount: 0,
        avgScore: Number(newFields.avgScore || 650),
        notes: String(newFields.notes || ""),
      },
      "admin"
    );
    reloadData();
  };

  const handleUpdate = async (id: string | number, updated: Record<string, string | number>) => {
    await studentService.updateStudent(String(id), updated as Partial<Student>, "admin");
    reloadData();
  };

  const handleDelete = async (id: string | number) => {
    await studentService.deleteStudent(String(id), "admin");
    reloadData();
  };

  const reloadData = () => {
    if (isServerPaginated) {
      setLoading(true);
      setLoadError(null);
      setReloadKey((key) => key + 1);
    } else {
      void loadData();
    }
  };

  const serverPagination: DataTableServerPagination | undefined = isServerPaginated
    ? {
        page: pagination.page,
        perPage: pagination.perPage,
        total: pageTotals.total,
        totalPages: pageTotals.totalPages,
        search: searchQuery,
        sort: sortConfig,
        onPageChange: (page) => {
          setLoading(true);
          setLoadError(null);
          setPagination((current) => ({ ...current, page }));
        },
        onPerPageChange: (perPage) => {
          setLoading(true);
          setLoadError(null);
          setPagination({ page: 1, perPage });
        },
        onSearchChange: (search) => {
          setSearchQuery(search.slice(0, 100));
          setLoading(true);
          setLoadError(null);
          setPagination((current) => ({ ...current, page: 1 }));
        },
        onSortChange: (sort) => {
          let nextSort: StudentListSort;
          if (!sort) {
            nextSort = null;
          } else {
            switch (sort.key) {
              case "name":
                nextSort = { key: "name", direction: sort.direction };
                break;
              case "tryoutCount":
                nextSort = { key: "tryoutCount", direction: sort.direction };
                break;
              case "avgScore":
                nextSort = { key: "avgScore", direction: sort.direction };
                break;
              default:
                return;
            }
          }
          setSortConfig(nextSort);
          setLoading(true);
          setLoadError(null);
          setPagination((current) => ({ ...current, page: 1 }));
        },
      }
    : undefined;

  if (!isServerPaginated && loadError) {
    return <ErrorState message={loadError} onRetry={reloadData} />;
  }
  if (!isServerPaginated && loading) {
    return <div className="p-8 text-center text-sm text-muted">Memuat data siswa...</div>;
  }

  return (
    <>
      {studentDataIsDemo && <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Data siswa di halaman ini masih berupa demo. Backend yang dirujuk belum menyediakan kontrak siswa; tambah, edit, dan hapus dinonaktifkan.</p>}
      {isServerPaginated && (
        <p className="mb-3 text-xs text-muted">
          Pencarian API mencakup nama, email, dan universitas. Filter status dan jenjang belum tersedia pada kontrak backend.
        </p>
      )}
      <DataTable<StudentListItem>
        title="Manajemen Siswa UTBK-SNBT"
        description="Kelola akun siswa terdaftar, pantau target jurusan PTN impian, dan data profil secara lengkap."
        columns={columns}
        data={students}
        mode={isServerPaginated ? "controlled" : "local"}
        serverPagination={serverPagination}
        isLoading={isServerPaginated && loading}
        errorMessage={isServerPaginated ? loadError : null}
        onRetry={reloadData}
        onRefresh={reloadData}
        searchPlaceholder={
          isServerPaginated
            ? "Cari nama, email, atau universitas..."
            : "Cari siswa, email, sekolah, atau jurusan..."
        }
        searchKeys={[
          "name",
          "email",
          "school",
          "university",
          "targetMajor",
          "targetCampus",
        ]}
        filters={
          isServerPaginated
            ? []
            : [
                {
                  key: "status",
                  label: "Status",
                  options: [
                    { label: "Aktif", value: "Aktif" },
                    { label: "Menunggu Aktivasi", value: "Menunggu Aktivasi" },
                    { label: "Nonaktif", value: "Nonaktif" },
                  ],
                },
                {
                  key: "grade",
                  label: "Jenjang",
                  options: [
                    { label: "Kelas 12 SMA", value: "Kelas 12 SMA" },
                    { label: "Gap Year", value: "Gap Year" },
                  ],
                },
              ]
        }
        formFields={formFields}
        onItemCreate={handleCreate}
        onItemUpdate={handleUpdate}
        onItemDelete={handleDelete}
        capabilities={
          isServerPaginated || studentDataIsDemo
            ? { create: false, edit: false, delete: false, export: false }
            : { delete: true }
        }
        fieldLabels={{
          name: "Nama Lengkap",
          email: "Email Resmi",
          phone: "No. Telepon / WhatsApp",
          grade: "Jenjang / Kelas",
          school: "Asal Sekolah",
          university: "Universitas",
          targetMajor: "Target Jurusan",
          targetCampus: "PTN Tujuan",
          targetLabel: "Target Jurusan & PTN",
          tryoutCount: "Jumlah Partisipasi Tryout",
          avgScore: "Rata-rata Skor SNBT",
          status: "Status Akun",
          joinedAt: "Tanggal Registrasi",
          assignedMentorName: "Mentor Pembimbing",
          lastActive: "Aktivitas Terakhir",
          notes: "Catatan Bimbingan",
        }}
        exportFileName="data-siswa-sahabat-alfary"
      />
    </>
  );
}
