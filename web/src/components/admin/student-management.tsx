"use client";

import { useState, useEffect, useMemo } from "react";
import {
  DataTable,
  type DataTableServerPagination,
} from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { studentService } from "@/services";
import { DATA_SOURCE_MODE, isApiDomain } from "@/config/data-source";
import { formatDateTimeId } from "@/lib/format";
import type {
  Student,
  StudentListItem,
  StudentPageQuery,
  StudentPageSort,
  StudentStatus,
} from "@/types";
import type { ColumnDef } from "@/components/ui/data-table/types";

type StudentListSortKey = "name" | "tryoutCount" | "avgScore";
type StudentListSort = { key: StudentListSortKey; direction: "asc" | "desc" } | null;
type StatusFilterValue = "ALL" | "Aktif" | "Nonaktif";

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
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("ALL");
  const [sortConfig, setSortConfig] = useState<StudentListSort>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const { run, isPending, notice, dismiss } = useActionRunner();

  // Modal Detail & Progres Belajar Siswa
  const [selectedRow, setSelectedRow] = useState<StudentListItem | null>(null);
  const [detailData, setDetailData] = useState<Student | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentListItem | null>(null);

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

  const reloadData = () => {
    if (isServerPaginated) {
      setLoading(true);
      setLoadError(null);
      setReloadKey((key) => key + 1);
    } else {
      void loadData();
    }
  };

  const openProgressDetail = async (item: StudentListItem) => {
    setSelectedRow(item);
    setDetailData(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const detail = await studentService.getStudentById(item.id, "admin");
      setDetailData(detail);
    } catch (error) {
      setDetailError(
        error instanceof Error
          ? error.message
          : "Detail progres belajar siswa gagal dimuat.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = (item: StudentListItem, nextStatus: StudentStatus) =>
    run(
      item.id,
      async () => {
        await studentService.updateStudentStatus(item.id, nextStatus, "admin");
        reloadData();
        if (selectedRow?.id === item.id) {
          setSelectedRow({ ...item, status: nextStatus });
          setDetailData((prev) => (prev ? { ...prev, status: nextStatus } : prev));
        }
      },
      {
        successMessage:
          nextStatus === "Aktif"
            ? `Akun siswa "${item.name}" berhasil diverifikasi dan diaktifkan.`
            : `Akun siswa "${item.name}" berhasil dinonaktifkan.`,
      },
    );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const res = await run(
      target.id,
      async () => {
        await studentService.deleteStudent(target.id, "admin");
        reloadData();
        if (selectedRow?.id === target.id) {
          setSelectedRow(null);
          setDetailData(null);
        }
      },
      { successMessage: `Akun siswa "${target.name}" berhasil dihapus permanen.` },
    );
    if (res.ok) setDeleteTarget(null);
  };

  const visibleStudents = useMemo(() => {
    if (!isServerPaginated || statusFilter === "ALL") return students;
    return students.filter((s) => s.status === statusFilter);
  }, [students, isServerPaginated, statusFilter]);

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
      header: "Asal Sekolah",
      sortable: !isServerPaginated,
      exportValue: (row) => row.school || row.university || "",
      render: (row) => (
        <p className="font-medium text-ink">
          {row.school || row.university || "—"}
        </p>
      ),
    },
    {
      key: "phone",
      header: "No. Telepon",
      render: (row) => <span className="text-xs text-ink">{row.phone || "—"}</span>,
    },
    {
      key: "targetCampus",
      header: "Target PTN",
      sortable: !isServerPaginated,
      exportValue: (row) => row.targetCampus || row.university || "",
      render: (row) => (
        <span className="inline-flex rounded-lg bg-white/70 px-2.5 py-1 text-xs font-semibold text-brand-700 border border-brand-100">
          {row.targetCampus || row.university || "—"}
        </span>
      ),
    },
    {
      key: "targetMajor",
      header: "Target Jurusan",
      sortable: !isServerPaginated,
      exportValue: (row) => row.targetMajor || row.targetLabel || "",
      render: (row) => (
        <span className="text-xs font-medium text-ink">
          {row.targetMajor || row.targetLabel || "—"}
        </span>
      ),
    },
    {
      key: "tryoutCount",
      header: "Progres TryOut",
      sortable: true,
      className: "text-center",
      render: (row) => (
        <span className="font-semibold text-ink tabular-nums">
          {row.tryoutCount}x
        </span>
      ),
    },
    {
      key: "avgScore",
      header: "Rata-rata Skor",
      sortable: true,
      className: "text-center",
      render: (row) => (
        <span className="font-bold text-brand-600 tabular-nums">
          {row.avgScore !== null && row.tryoutCount > 0 ? row.avgScore : "—"}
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
    return <ErrorState message={loadError} onRetry={() => { setLoadError(null); void loadData(); }} />;
  }
  if (!isServerPaginated && loading) {
    return <div className="p-8 text-center text-sm text-muted">Memuat data siswa...</div>;
  }

  const modalTryoutCount = detailData?.tryoutCount ?? selectedRow?.tryoutCount ?? 0;
  const modalAvgScore =
    selectedRow?.avgScore !== null && selectedRow?.avgScore !== undefined
      ? selectedRow.avgScore
      : detailData && detailData.tryoutCount > 0
        ? detailData.avgScore
        : null;
  const modalStatus = detailData?.status ?? selectedRow?.status ?? "Aktif";

  return (
    <>
      {notice && (
        <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} />
      )}

      {studentDataIsDemo && (
        <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Data siswa di halaman ini masih berupa demo. Backend yang dirujuk belum menyediakan kontrak siswa; aksi verifikasi dan penonaktifan dinonaktifkan.
        </p>
      )}

      <div className="mb-3 glass-container flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
        <div className="flex items-start gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100/80">
            <Icon name="info" className="size-4" />
          </span>
          <p className="text-muted leading-relaxed">
            <span className="font-semibold text-ink">Pendaftaran mandiri melalui Aplikasi Mobile:</span>{" "}
            Siswa mendaftar akun langsung dari aplikasi Sahabat Alfary dan otomatis muncul di tabel ini. Admin mengelola verifikasi, penonaktifan akun, serta memantau progres belajar siswa.
          </p>
        </div>

        {isServerPaginated && (
          <div role="group" aria-label="Filter status akun" className="flex items-center gap-1.5">
            {(["ALL", "Aktif", "Nonaktif"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-brand-500 text-white shadow-xs"
                    : "bg-white/75 text-muted hover:bg-white hover:text-ink ring-1 ring-line/60"
                }`}
              >
                {st === "ALL" ? "Semua Status" : st}
              </button>
            ))}
          </div>
        )}
      </div>

      {isServerPaginated && (
        <p className="mb-3 text-xs text-muted">
          Pencarian API mencakup nama, email, dan universitas. Filter status akun diterapkan pada daftar siswa yang dimuat.
        </p>
      )}

      <DataTable<StudentListItem>
        title="Manajemen Siswa UTBK-SNBT"
        description="Kelola verifikasi dan status akun siswa yang terdaftar dari aplikasi Mobile serta pantau progres belajar akademiknya."
        columns={columns}
        data={visibleStudents}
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
        capabilities={{
          create: false,
          edit: false,
          delete: false,
          export: !isServerPaginated && !studentDataIsDemo,
        }}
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
          joinedAt: "Tanggal Bergabung",
          notes: "Catatan Pembinaan",
        }}
        customRowActions={(item) => {
          const busy = isPending(item.id);
          return (
            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => void openProgressDetail(item)}
                title="Lihat Detail & Progres Belajar Siswa"
                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 ring-1 ring-brand-200/70 transition-colors cursor-pointer"
              >
                <Icon name="info" className="size-3.5" />
                <span>Progres</span>
              </button>

              {!studentDataIsDemo && item.status !== "Aktif" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleStatus(item, "Aktif")}
                  title="Verifikasi & Aktifkan Akun Siswa"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 ring-1 ring-emerald-200/70 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Icon name="check" className="size-3.5" />
                  <span>Verifikasi</span>
                </button>
              )}

              {!studentDataIsDemo && item.status === "Aktif" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleStatus(item, "Nonaktif")}
                  title="Nonaktifkan Akun Siswa"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 ring-1 ring-line/70 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Icon name="close" className="size-3.5" />
                  <span>Nonaktifkan</span>
                </button>
              )}

              {!studentDataIsDemo && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDeleteTarget(item)}
                  title="Hapus Akun Siswa"
                  className="grid size-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Icon name="trash" className="size-4" />
                </button>
              )}
            </div>
          );
        }}
        exportFileName="daftar-siswa-sahabat-alfary"
      />

      {/* Modal Detail Informasi & Progres Belajar Siswa */}
      <GlassModal
        isOpen={!!selectedRow}
        onClose={() => {
          setSelectedRow(null);
          setDetailData(null);
          setDetailError(null);
        }}
        title={`Detail & Progres Belajar: ${detailData?.name || selectedRow?.name || ""}`}
        subtitle={`Email: ${detailData?.email || selectedRow?.email || "-"}`}
        maxWidth="max-w-2xl"
      >
        {selectedRow && (
          <div className="space-y-4 text-xs sm:text-sm">
            {detailLoading && (
              <p className="text-center text-xs text-muted py-2">
                Memuat data progres terbaru dari server...
              </p>
            )}

            {detailError && (
              <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">
                Menampilkan ringkasan daftar siswa (detail tambahan belum termuat: {detailError}).
              </div>
            )}

            {/* Ringkasan Progres Akademik dari Backend */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-brand-50/70 p-3.5 ring-1 ring-brand-100/80">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                  Partisipasi TryOut
                </p>
                <p className="mt-1 text-xl font-bold text-ink tabular-nums">
                  {modalTryoutCount}x
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {modalTryoutCount > 0
                    ? "Tercatat dari aplikasi Mobile"
                    : "Belum mengerjakan tryout"}
                </p>
              </div>

              <div className="rounded-2xl bg-white/80 p-3.5 ring-1 ring-line/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Rata-rata Skor SNBT
                </p>
                <p className="mt-1 text-xl font-bold text-brand-600 tabular-nums">
                  {modalAvgScore !== null && modalTryoutCount > 0 ? modalAvgScore : "Belum tersedia"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Hasil rata-rata attempt tryout
                </p>
              </div>

              <div className="rounded-2xl bg-white/80 p-3.5 ring-1 ring-line/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Status Akun
                </p>
                <div className="mt-1.5">
                  <StatusBadge status={modalStatus} />
                </div>
                <p className="mt-1 text-[11px] text-muted">
                  {modalTryoutCount > 0 ? "Aktif berlatih di Mobile" : "Terdaftar via Mobile"}
                </p>
              </div>
            </div>

            {/* Grafik Progres Skor UTBK dari Data TryOut Siswa */}
            <div className="rounded-2xl bg-white/75 p-4 ring-1 ring-line/60 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-ink text-sm">Grafik Progres Skor UTBK</p>
                <span className="text-[11px] text-muted">
                  {detailData?.attempts?.length ?? 0} riwayat tryout
                </span>
              </div>
              {detailData?.attempts && detailData.attempts.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-end gap-2 h-36 pt-4 px-2 rounded-xl bg-brand-50/40">
                    {detailData.attempts.map((att, idx) => {
                      const pct = Math.max(8, Math.min(100, Math.round((att.score / 1000) * 100)));
                      return (
                        <div key={att.id || idx} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                          <span className="text-[10px] font-bold text-brand-700 tabular-nums">
                            {att.score}
                          </span>
                          <div
                            title={`${att.tryoutTitle}: ${att.score}`}
                            style={{ height: `${pct}%` }}
                            className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-brand-600 to-brand-400 transition-all"
                          />
                          <span className="w-full truncate text-center text-[10px] text-muted">
                            TO {idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid gap-1.5 max-h-28 overflow-y-auto scrollbar-thin text-[11px]">
                    {detailData.attempts.map((att, idx) => (
                      <div key={att.id || idx} className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1 ring-1 ring-line/40">
                        <span className="truncate font-medium text-ink">
                          {idx + 1}. {att.tryoutTitle}
                        </span>
                        <span className="shrink-0 font-bold text-brand-700 tabular-nums ml-2">
                          Skor {att.score}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="py-4 text-center text-xs text-muted">
                  Siswa belum memiliki riwayat pengerjaan tryout pada aplikasi Mobile.
                </p>
              )}
            </div>

            {/* Rincian Identitas & Target PTN (Dipisah Jelas) */}
            <div className="rounded-2xl bg-white/75 p-4 ring-1 ring-line/60 space-y-2.5 text-xs">
              <p className="font-bold text-ink text-sm">Informasi Akun &amp; Target Akademik</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <span className="text-muted">No. Telepon / WhatsApp:</span>
                  <p className="font-semibold text-ink">
                    {detailData?.phone && detailData.phone !== "-"
                      ? detailData.phone
                      : selectedRow.phone || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Asal Sekolah:</span>
                  <p className="font-semibold text-ink">
                    {detailData?.school || selectedRow.school || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Target PTN:</span>
                  <p className="font-semibold text-brand-700">
                    {detailData?.targetCampus || selectedRow.targetCampus || selectedRow.university || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Target Jurusan:</span>
                  <p className="font-semibold text-brand-700">
                    {detailData?.targetMajor || selectedRow.targetMajor || selectedRow.targetLabel || "—"}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-muted">Tanggal Pendaftaran (Mobile):</span>
                  <p className="font-semibold text-ink">
                    {formatDateTimeId(detailData?.joinedAt || selectedRow.joinedAt || "") || "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Aksi Kelola Status & Hapus Akun */}
            {!studentDataIsDemo && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={isPending(selectedRow.id)}
                  onClick={() => setDeleteTarget(selectedRow)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Icon name="trash" className="size-4" />
                  <span>Hapus Akun Siswa</span>
                </button>

                {modalStatus !== "Aktif" ? (
                  <button
                    type="button"
                    disabled={isPending(selectedRow.id)}
                    onClick={() => void handleToggleStatus(selectedRow, "Aktif")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Icon name="check" className="size-4" />
                    <span>Verifikasi &amp; Aktifkan Akun</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isPending(selectedRow.id)}
                    onClick={() => void handleToggleStatus(selectedRow, "Nonaktif")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Icon name="close" className="size-4" />
                    <span>Nonaktifkan Akun</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </GlassModal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Hapus Akun Siswa?"
        message={`Akun siswa "${deleteTarget?.name || ""}" beserta seluruh riwayat tryout dan progresnya akan dihapus permanen. Lanjutkan?`}
        confirmLabel="Ya, Hapus Permanen"
        confirmVariant="danger"
      />
    </>
  );
}
