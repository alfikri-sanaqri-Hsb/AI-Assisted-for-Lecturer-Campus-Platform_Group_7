"use client";

import { useState, useEffect } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { TryoutSubtestModal } from "@/components/admin/tryout-subtest-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { tryoutService } from "@/services";
import { MOCK_IDENTITIES } from "@/config/mock-identities";
import type { ContentStatus, TryoutPackage } from "@/types";
import type { ColumnDef, FormField } from "@/components/ui/data-table/types";

const ADMIN_NAME = MOCK_IDENTITIES.admin.name;

export function AdminTryoutManagement() {
  const [tryouts, setTryouts] = useState<TryoutPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { run, isPending, notice, dismiss } = useActionRunner();

  // Modal Penolakan
  const [rejectItem, setRejectItem] = useState<TryoutPackage | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Modal Rincian Subtes
  const [viewItem, setViewItem] = useState<TryoutPackage | null>(null);
  const [subtestTarget, setSubtestTarget] = useState<TryoutPackage | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    item: TryoutPackage;
    action: "publish" | "deactivate";
  } | null>(null);

  const loadData = async () => {
    try {
      const data = await tryoutService.getAllTryouts();
      setTryouts(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Paket tryout gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleApprove = (item: TryoutPackage) =>
    run(
      item.id,
      async () => {
        await tryoutService.approveTryout(item.id, ADMIN_NAME);
        await loadData();
      },
      { successMessage: `Paket "${item.title}" disetujui.` },
    );

  const handlePublish = (item: TryoutPackage) =>
    run(
      item.id,
      async () => {
        await tryoutService.publishTryout(item.id, ADMIN_NAME);
        await loadData();
      },
      { successMessage: `Paket "${item.title}" diterbitkan ke jadwal siswa.` },
    );

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectItem || !rejectionReason.trim()) return;
    const target = rejectItem;
    const reason = rejectionReason.trim();
    const res = await run(
      target.id,
      async () => {
        await tryoutService.rejectTryout(target.id, ADMIN_NAME, reason);
        await loadData();
      },
      { successMessage: `Paket "${target.title}" ditolak dan dikembalikan ke mentor.` },
    );
    if (res.ok) {
      setRejectItem(null);
      setRejectionReason("");
    }
  };

  const handleDeactivate = (item: TryoutPackage) =>
    run(
      item.id,
      async () => {
        await tryoutService.deactivateTryout(
          item.id,
          ADMIN_NAME,
          "Paket tryout dinonaktifkan sementara dari jadwal aktif simulasi.",
        );
        await loadData();
      },
      { successMessage: `Paket "${item.title}" dinonaktifkan.` },
    );

  const tryoutFormFields: FormField[] = [
    { name: "title", label: "Judul Paket TryOut", type: "text", required: true, placeholder: "Contoh: TryOut Akbar SNBT Gelombang 1" },
    { name: "targetBatch", label: "Target Batch / Gelombang", type: "text", required: true, placeholder: "Contoh: SNBT 2026" },
    { name: "description", label: "Deskripsi Paket", type: "textarea", required: true, placeholder: "Ringkasan cakupan dan tujuan paket tryout..." },
    { name: "durationMinutes", label: "Total Durasi (menit)", type: "number", required: true, min: 15, max: 300, defaultValue: 195 },
    { name: "totalQuestions", label: "Total Butir Soal", type: "number", required: true, min: 1, max: 300, defaultValue: 155 },
    {
      name: "accessLevel",
      label: "Kategori Paket",
      type: "select",
      required: true,
      options: [
        { label: "Gratis (Free)", value: "free" },
        { label: "Premium", value: "premium" },
      ],
      defaultValue: "free",
    },
    {
      name: "status",
      label: "Status Awal",
      type: "select",
      required: true,
      options: [
        { label: "Simpan sebagai Draf (DRAFT)", value: "DRAFT" },
        { label: "Langsung Terbitkan (PUBLISHED)", value: "PUBLISHED" },
      ],
      defaultValue: "DRAFT",
    },
  ];

  const handleCreateTryout = async (values: Record<string, string | number>) => {
    await tryoutService.createTryoutPackage(
      {
        title: String(values.title),
        targetBatch: String(values.targetBatch || "SNBT 2026"),
        description: String(values.description || ""),
        durationMinutes: Number(values.durationMinutes) || 195,
        totalQuestions: Number(values.totalQuestions) || 155,
        isPremium: String(values.accessLevel || "free") === "premium",
        subtests: [],
        questionIds: [],
        authorId: MOCK_IDENTITIES.admin.id,
        authorName: ADMIN_NAME,
        status: (values.status as ContentStatus) || "DRAFT",
        isActive: values.status === "PUBLISHED",
      },
      "admin",
    );
    await loadData();
  };

  const handleUpdateTryout = async (id: string | number, values: Record<string, string | number>) => {
    const existing = tryouts.find((t) => t.id === String(id));
    await tryoutService.updateTryoutContent(
      String(id),
      {
        title: String(values.title),
        targetBatch: String(values.targetBatch || "SNBT 2026"),
        description: String(values.description || ""),
        durationMinutes: Number(values.durationMinutes) || 195,
        totalQuestions: Number(values.totalQuestions) || 155,
        isPremium: String(values.accessLevel || (existing?.isPremium ? "premium" : "free")) === "premium",
      },
      "admin",
    );
    const nextStatus = values.status as ContentStatus | undefined;
    if (nextStatus && existing && nextStatus !== existing.status) {
      try {
        if (nextStatus === "PUBLISHED") {
          await tryoutService.publishTryout(String(id), ADMIN_NAME);
        } else if (nextStatus === "APPROVED") {
          await tryoutService.approveTryout(String(id), ADMIN_NAME);
        } else if (nextStatus === "DEACTIVATED" || nextStatus === "DRAFT") {
          await tryoutService.deactivateTryout(String(id), ADMIN_NAME, "Diubah ke nonaktif/draf oleh Admin.");
        }
      } catch (err) {
        await loadData();
        throw err;
      }
    }
    await loadData();
  };

  const handleDeleteTryout = async (id: string | number) => {
    await tryoutService.deleteTryout(String(id), "admin");
    await loadData();
  };

  const columns: ColumnDef<TryoutPackage>[] = [
    {
      key: "title",
      header: "Judul Paket TryOut",
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-ink line-clamp-1">{row.title}</p>
          <p className="text-xs text-brand-600 font-medium">{row.targetBatch}</p>
        </div>
      ),
    },
    {
      key: "durationMinutes",
      header: "Durasi Waktu",
      sortable: true,
      className: "text-center",
      render: (row) => <span className="font-semibold text-ink tabular-nums">{row.durationMinutes} menit</span>,
    },
    {
      key: "totalQuestions",
      header: "Jumlah Butir Soal",
      sortable: true,
      className: "text-center",
      render: (row) => <span className="font-semibold text-ink tabular-nums">{row.totalQuestions} soal</span>,
    },
    {
      key: "authorName",
      header: "Mentor Penanggung Jawab",
      sortable: true,
      render: (row) => <span className="font-medium text-xs text-ink">{row.authorName}</span>,
    },
    {
      key: "withdrawalRequested",
      header: "Permohonan Tarik",
      render: (row) => {
        if (!row.withdrawalRequested) return <span className="text-muted text-xs">-</span>;
        return (
          <span
            title={row.withdrawalReason}
            className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200 animate-pulse"
          >
            ⚠️ Tarik Diajukan
          </span>
        );
      },
    },
    {
      key: "isPremium",
      header: "Paket",
      sortable: true,
      render: (row) => (
        <StatusBadge
          status={row.isPremium ? "Premium" : "Gratis"}
          variant={row.isPremium ? "warning" : "info"}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  if (loadError) return <ErrorState message={loadError} onRetry={() => { setLoadError(null); void loadData(); }} />;
  if (loading) {
    return <div className="p-8 text-center text-sm text-muted">Memuat data paket tryout...</div>;
  }

  return (
    <>
      {notice && (
        <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} />
      )}
      <DataTable<TryoutPackage>
        title="Pengelolaan & Publikasi Paket TryOut SNBT"
        description="Periksa komposisi paket simulasi, bobot subtes, setujui permohonan penerbitan, atau tangani permohonan penarikan paket dari mentor."
        columns={columns}
        data={tryouts}
        mode="controlled"
        onRefresh={loadData}
        searchPlaceholder="Cari judul tryout, target batch, atau mentor..."
        searchKeys={["title", "targetBatch", "authorName", "description"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { label: "Diterbitkan (PUBLISHED)", value: "PUBLISHED" },
              { label: "Menunggu Verifikasi (SUBMITTED)", value: "SUBMITTED" },
              { label: "Disetujui (APPROVED)", value: "APPROVED" },
              { label: "Ditolak (REJECTED)", value: "REJECTED" },
              { label: "Dinonaktifkan (DEACTIVATED)", value: "DEACTIVATED" },
            ],
          },
        ]}
        formFields={tryoutFormFields}
        onCreate={handleCreateTryout}
        onUpdate={handleUpdateTryout}
        onDelete={handleDeleteTryout}
        onItemCreate={handleCreateTryout}
        onItemUpdate={handleUpdateTryout}
        onItemDelete={handleDeleteTryout}
        capabilities={{ create: true, edit: true, delete: true }}
        customRowActions={(item) => {
          const busy = isPending(item.id);
          return (
            <div className="flex items-center gap-1 mr-1">
              {/* Tombol Info Komposisi Subtes */}
              <button
                type="button"
                onClick={() => setViewItem(item)}
                title="Lihat Info Komposisi Subtes & Rincian"
                className="grid size-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50 transition-colors"
              >
                <Icon name="info" className="size-4" />
              </button>

              {/* Tombol Kelola Subtes & Susun Soal */}
              <button
                type="button"
                onClick={() => setSubtestTarget(item)}
                title="Kelola Subtes & Masukkan Soal Terbit"
                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 px-2 py-1 text-xs font-semibold ring-1 ring-brand-200/70 transition-colors"
              >
                <Icon name="clipboard" className="size-3.5" />
                <span>Subtes</span>
              </button>

              {/* Aksi Revisi / Tolak dengan Alasan (tersedia untuk SUBMITTED, DRAFT, APPROVED) */}
              {(item.status === "SUBMITTED" || item.status === "DRAFT" || item.status === "APPROVED") && (
                <button
                  type="button"
                  onClick={() => {
                    setRejectItem(item);
                    setRejectionReason("");
                  }}
                  disabled={busy}
                  title="Revisi / Tolak Paket dengan Alasan"
                  className="grid size-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                >
                  <Icon name="close" className="size-4" />
                </button>
              )}

              {/* Aksi Setujui untuk SUBMITTED */}
              {item.status === "SUBMITTED" && (
                <button
                  type="button"
                  onClick={() => void handleApprove(item)}
                  disabled={busy}
                  title="Setujui Paket"
                  className="grid size-8 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-50"
                >
                  <Icon name="check" className="size-4" />
                </button>
              )}

              {(item.status === "APPROVED" || item.status === "DEACTIVATED") && (
                <button
                  type="button"
                  onClick={() => setStatusConfirm({ item, action: "publish" })}
                  disabled={busy}
                  title="Terbitkan ke Jadwal Siswa"
                  className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-1 text-xs font-semibold border border-emerald-200 transition-colors disabled:opacity-50"
                >
                  <Icon name="check" className="size-3.5" />
                  <span>Terbitkan</span>
                </button>
              )}

              {item.status === "PUBLISHED" && (
                <button
                  type="button"
                  onClick={() => setStatusConfirm({ item, action: "deactivate" })}
                  disabled={busy}
                  title="Nonaktifkan Paket (Tanpa Mengubah Isi Asli)"
                  className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 px-2 py-1 text-xs font-semibold border border-line transition-colors disabled:opacity-50"
                >
                  <Icon name="trash" className="size-3" />
                  <span>Nonaktifkan</span>
                </button>
              )}
            </div>
          );
        }}
        exportFileName="paket-tryout-admin"
      />

      <TryoutSubtestModal
        tryout={subtestTarget}
        onClose={() => setSubtestTarget(null)}
        onChanged={loadData}
      />

      {/* Modal Komposisi Subtes Paket Tryout */}
      <GlassModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={`Komposisi: ${viewItem?.title || ""}`}
        subtitle={`Target: ${viewItem?.targetBatch || ""} • Durasi Total: ${viewItem?.durationMinutes || 0} Menit`}
        maxWidth="max-w-xl"
      >
        {viewItem && (
          <div className="space-y-4 text-xs sm:text-sm">
            {viewItem.withdrawalRequested && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-amber-900 leading-relaxed">
                <p className="font-bold">Permohonan Penarikan dari Mentor:</p>
                <p className="mt-1">{viewItem.withdrawalReason}</p>
                <button
                  type="button"
                  onClick={() => {
                    void handleDeactivate(viewItem);
                    setViewItem(null);
                  }}
                  className="mt-2 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1 font-semibold text-white transition-colors"
                >
                  Setujui Penarikan & Nonaktifkan Paket
                </button>
              </div>
            )}

            <div className="rounded-xl border border-line/80 bg-white/70 p-4">
              <p className="font-bold text-muted text-xs uppercase tracking-wider mb-1">Deskripsi Paket:</p>
              <p className="text-ink leading-relaxed">{viewItem.description}</p>
            </div>

            <div className="rounded-xl border border-line/80 bg-white/70 p-4 space-y-2">
              <p className="font-bold text-muted text-xs uppercase tracking-wider mb-2">Rincian Alokasi Subtes:</p>
              {viewItem.subtests.map((sub, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg bg-white/60 p-2.5 border border-line/60">
                  <span className="font-semibold text-ink">{sub.name}</span>
                  <div className="flex items-center gap-3 text-xs text-muted">
                    <span>{sub.questionCount} Butir</span>
                    <span className="rounded bg-brand-50 px-2 py-0.5 font-bold text-brand-700 border border-brand-100">
                      {sub.durationMinutes} mnt
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end border-t border-line/60 pt-4">
              <button
                type="button"
                onClick={() => setViewItem(null)}
                className="rounded-xl bg-brand-500 hover:bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Modal Tolak Paket Tryout */}
      <GlassModal
        isOpen={!!rejectItem}
        onClose={() => setRejectItem(null)}
        title={`Tolak Paket: ${rejectItem?.title || ""}`}
        subtitle="Berikan instruksi revisi yang jelas agar mentor dapat memperbaiki komposisi paket ini."
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label htmlFor="alasan-tolak-paket" className="block text-xs font-semibold text-ink mb-1.5">
              Alasan Penolakan Paket TryOut <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="alasan-tolak-paket"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              required
              rows={4}
              placeholder="Contoh: Durasi waktu subtes Penalaran Matematika belum proporsional dengan 20 butir soal, sesuaikan alokasi waktu menjadi minimal 40 menit..."
              className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs sm:text-sm text-ink backdrop-blur-xs transition-colors focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line/60 pt-4">
            <button
              type="button"
              onClick={() => setRejectItem(null)}
              className="rounded-xl border border-line bg-white/80 px-4 py-2 text-xs font-semibold text-ink hover:bg-white"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 hover:bg-rose-700 px-5 py-2 text-xs font-semibold text-white shadow-xs"
            >
              Kirim Penolakan ke Mentor
            </button>
          </div>
        </form>
      </GlassModal>

      <ConfirmModal
        isOpen={!!statusConfirm}
        onClose={() => setStatusConfirm(null)}
        onConfirm={async () => {
          if (!statusConfirm) return;
          const res =
            statusConfirm.action === "publish"
              ? await handlePublish(statusConfirm.item)
              : await handleDeactivate(statusConfirm.item);
          if (res.ok) setStatusConfirm(null);
          return res;
        }}
        title={
          statusConfirm?.action === "publish"
            ? "Terbitkan Paket TryOut?"
            : "Nonaktifkan Paket TryOut?"
        }
        message={
          statusConfirm?.action === "publish"
            ? `Paket "${statusConfirm?.item.title || ""}" akan diterbitkan dan tampil di aplikasi siswa.`
            : `Paket "${statusConfirm?.item.title || ""}" akan dinonaktifkan sementara dari jadwal aktif simulasi siswa.`
        }
        confirmLabel={
          statusConfirm?.action === "publish" ? "Ya, Terbitkan" : "Ya, Nonaktifkan"
        }
        confirmVariant={statusConfirm?.action === "publish" ? "brand" : "warning"}
      />
    </>
  );
}
