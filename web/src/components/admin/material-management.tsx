"use client";

import { useState, useEffect } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { MaterialFormModal, type MaterialFormPayload } from "@/components/shared/material-form-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState, LoadingState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { materialService } from "@/services";
import { formatDateTimeId } from "@/lib/format";
import { MOCK_IDENTITIES } from "@/config/mock-identities";
import type { ContentStatus, LearningMaterial, MaterialFormat } from "@/types";
import type { ColumnDef, FormField } from "@/components/ui/data-table/types";

const ADMIN_NAME = MOCK_IDENTITIES.admin.name;

export function AdminMaterialManagement() {
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { run, isPending, notice, dismiss } = useActionRunner();

  // Modal Penolakan / Revisi
  const [rejectItem, setRejectItem] = useState<LearningMaterial | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Modal Detail Isi Materi
  const [viewItem, setViewItem] = useState<LearningMaterial | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    item: LearningMaterial;
    action: "publish" | "deactivate";
  } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<LearningMaterial | null>(null);

  // Modal Riwayat Audit
  const [historyItem, setHistoryItem] = useState<LearningMaterial | null>(null);

  const loadData = async () => {
    try {
      const data = await materialService.getAllMaterials();
      setMaterials(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Materi gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleApprove = (item: LearningMaterial) =>
    run(
      item.id,
      async () => {
        await materialService.approveMaterial(item.id, ADMIN_NAME);
        await loadData();
      },
      { successMessage: `Materi "${item.title}" disetujui.` },
    );

  const handlePublish = (item: LearningMaterial) =>
    run(
      item.id,
      async () => {
        await materialService.publishMaterial(item.id, ADMIN_NAME);
        await loadData();
      },
      { successMessage: `Materi "${item.title}" diterbitkan ke siswa.` },
    );

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectItem || !rejectionReason.trim()) return;
    const target = rejectItem;
    const reason = rejectionReason.trim();
    const res = await run(
      target.id,
      async () => {
        await materialService.rejectMaterial(target.id, ADMIN_NAME, reason);
        await loadData();
      },
      { successMessage: `Materi "${target.title}" ditolak dan dikembalikan ke mentor.` },
    );
    if (res.ok) {
      setRejectItem(null);
      setRejectionReason("");
    }
  };

  const handleDeactivate = (item: LearningMaterial) =>
    run(
      item.id,
      async () => {
        await materialService.deactivateMaterial(
          item.id,
          ADMIN_NAME,
          "Dinonaktifkan sementara oleh Admin untuk peninjauan materi berkala.",
        );
        await loadData();
      },
      { successMessage: `Materi "${item.title}" dinonaktifkan.` },
    );

  const materialFormFields: FormField[] = [
    { name: "title", label: "Judul Materi", type: "text", required: true, placeholder: "Contoh: Konsep Dasar Penalaran Deduktif" },
    {
      name: "subtest",
      label: "Mata Uji Subtes",
      type: "select",
      required: true,
      options: [
        { label: "Penalaran Umum (PU)", value: "Penalaran Umum (PU)" },
        { label: "Pengetahuan Kuantitatif (PK)", value: "Pengetahuan Kuantitatif (PK)" },
        { label: "Pemahaman Bacaan & Menulis (PBM)", value: "Pemahaman Bacaan & Menulis (PBM)" },
        { label: "Pengetahuan & Pemahaman Umum (PPU)", value: "Pengetahuan & Pemahaman Umum (PPU)" },
        { label: "Literasi Bahasa Indonesia", value: "Literasi Bahasa Indonesia" },
        { label: "Literasi Bahasa Inggris", value: "Literasi Bahasa Inggris" },
        { label: "Penalaran Matematika (PM)", value: "Penalaran Matematika (PM)" },
      ],
      defaultValue: "Penalaran Umum (PU)",
    },
    {
      name: "format",
      label: "Format Modul",
      type: "select",
      required: true,
      options: [
        { label: "Modul Ringkasan", value: "Modul Ringkasan" },
        { label: "Paket Latihan Soal", value: "Paket Latihan Soal" },
        { label: "Pembahasan Video", value: "Pembahasan Video" },
        { label: "E-Book Teori", value: "E-Book Teori" },
      ],
      defaultValue: "Modul Ringkasan",
    },
    { name: "chapter", label: "Bab / Nomor Modul", type: "text", placeholder: "Contoh: Bab 1 - Penalaran Deduktif" },
    { name: "summary", label: "Ringkasan Singkat", type: "textarea", required: true, placeholder: "Deskripsi singkat cakupan materi..." },
    { name: "content", label: "Isi / Naskah Materi Lengkap", type: "textarea", required: true, placeholder: "Tuliskan isi materi, contoh soal, dan penjelasan lengkap..." },
    { name: "example", label: "Contoh Soal & Pembahasan (Opsional)", type: "textarea", placeholder: "Tambahkan contoh penerapan materi..." },
    { name: "imageUrl", label: "URL Gambar Pendukung (Opsional)", type: "text", placeholder: "https://res.cloudinary.com/... (opsional)" },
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

  const buildMaterialContent = (values: Record<string, string | number>) => {
    const parts: string[] = [];
    if (values.chapter && String(values.chapter).trim()) parts.push(`[${String(values.chapter).trim()}]`);
    parts.push(String(values.content || ""));
    if (values.example && String(values.example).trim()) parts.push(`\nContoh & Pembahasan:\n${String(values.example).trim()}`);
    if (values.imageUrl && String(values.imageUrl).trim()) parts.push(`\nGambar: ${String(values.imageUrl).trim()}`);
    return parts.join("\n").trim();
  };

  const handleCreateMaterial = async (values: Record<string, string | number>) => {
    await materialService.createMaterial(
      {
        title: String(values.title),
        subtest: String(values.subtest),
        format: (values.format as MaterialFormat) || "Modul Ringkasan",
        summary: String(values.summary),
        content: buildMaterialContent(values),
        authorId: MOCK_IDENTITIES.admin.id,
        authorName: ADMIN_NAME,
        status: (values.status as ContentStatus) || "DRAFT",
        isActive: values.status === "PUBLISHED",
        totalAccess: 0,
      },
      "admin",
    );
    await loadData();
  };

  const handleUpdateMaterial = async (id: string | number, values: Record<string, string | number>) => {
    await materialService.updateMaterialContent(
      String(id),
      {
        title: String(values.title),
        subtest: String(values.subtest),
        format: (values.format as MaterialFormat) || "Modul Ringkasan",
        summary: String(values.summary),
        content: buildMaterialContent(values),
        status: values.status as ContentStatus | undefined,
      },
      "admin",
    );
    await loadData();
  };

  const handleSaveMaterialModal = async (payload: MaterialFormPayload, editingId?: string) => {
    if (editingId) {
      await materialService.updateMaterialContent(
        editingId,
        {
          title: payload.title,
          subtest: payload.subtest,
          format: payload.format,
          summary: payload.summary,
          content: payload.content,
          imageUrl: payload.imageUrl,
          isPremium: payload.isPremium,
        },
        "admin",
      );
      if (editingMaterial && payload.status !== editingMaterial.status) {
        if (payload.status === "PUBLISHED") {
          await materialService.publishMaterial(editingId, ADMIN_NAME);
        } else if (payload.status === "APPROVED") {
          await materialService.approveMaterial(editingId, ADMIN_NAME);
        } else if (payload.status === "DEACTIVATED" || payload.status === "DRAFT") {
          await materialService.deactivateMaterial(editingId, ADMIN_NAME, "Diubah ke draf/nonaktif oleh Admin.");
        }
      }
    } else {
      await materialService.createMaterial(
        {
          title: payload.title,
          subtest: payload.subtest,
          format: payload.format,
          summary: payload.summary,
          content: payload.content,
          imageUrl: payload.imageUrl,
          isPremium: payload.isPremium,
          authorId: MOCK_IDENTITIES.admin.id,
          authorName: ADMIN_NAME,
          status: payload.status,
          isActive: payload.status === "PUBLISHED",
          totalAccess: 0,
        },
        "admin",
      );
    }
    await loadData();
  };

  const handleDeleteMaterial = async (id: string | number) => {
    await materialService.deleteMaterial(String(id), "admin");
    await loadData();
  };

  const columns: ColumnDef<LearningMaterial>[] = [
    {
      key: "title",
      header: "Judul Materi / Modul",
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-ink line-clamp-1">{row.title}</p>
          <p className="text-xs text-brand-600 font-medium">{row.subtest}</p>
        </div>
      ),
    },
    {
      key: "format",
      header: "Format",
      sortable: true,
      render: (row) => (
        <span className="font-medium text-xs text-muted bg-white/70 px-2 py-0.5 rounded-lg border border-line">
          {row.format}
        </span>
      ),
    },
    {
      key: "authorName",
      header: "Mentor Penyusun",
      sortable: true,
      render: (row) => <span className="font-medium text-ink">{row.authorName}</span>,
    },
    {
      key: "totalAccess",
      header: "Total Akses",
      sortable: true,
      className: "text-center",
      render: (row) => (
        <span className="font-semibold text-ink tabular-nums">{(row.totalAccess ?? 0).toLocaleString("id-ID")}x</span>
      ),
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
    {
      key: "updatedAt",
      header: "Diperbarui",
      sortable: true,
      render: (row) => <span className="text-muted text-xs">{formatDateTimeId(row.updatedAt)}</span>,
    },
  ];

  if (loadError) return <ErrorState message={loadError} onRetry={() => { setLoadError(null); void loadData(); }} />;
  if (loading) {
    return <LoadingState label="Memuat data materi..." />;
  }

  return (
    <>
      {notice && (
        <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} />
      )}
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setEditingMaterial(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-600 transition-colors cursor-pointer"
        >
          <Icon name="plus" className="size-4" />
          <span>Tambah Materi &amp; Gambar</span>
        </button>
      </div>
      <DataTable<LearningMaterial>
        title="Kurikulum Materi Pembelajaran Platform"
        description="Tinjau naskah yang diajukan Mentor/Tim Akademik, terbitkan materi yang lolos kurasi, atau nonaktifkan materi terbit."
        columns={columns}
        data={materials}
        onRefresh={loadData}
        searchPlaceholder="Cari judul materi, subtes, atau nama mentor..."
        searchKeys={["title", "subtest", "authorName", "format"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { label: "Diterbitkan (PUBLISHED)", value: "PUBLISHED" },
              { label: "Menunggu Verifikasi (SUBMITTED)", value: "SUBMITTED" },
              { label: "Disetujui (APPROVED)", value: "APPROVED" },
              { label: "Draf (DRAFT)", value: "DRAFT" },
              { label: "Ditolak (REJECTED)", value: "REJECTED" },
              { label: "Dinonaktifkan (DEACTIVATED)", value: "DEACTIVATED" },
            ],
          },
          {
            key: "format",
            label: "Format",
            options: [
              { label: "Modul Ringkasan", value: "Modul Ringkasan" },
              { label: "Paket Latihan Soal", value: "Paket Latihan Soal" },
              { label: "Pembahasan Video", value: "Pembahasan Video" },
            ],
          },
        ]}
        onDelete={handleDeleteMaterial}
        onItemDelete={handleDeleteMaterial}
        capabilities={{ create: false, edit: false, delete: true }}
        fieldLabels={{
          title: "Judul Materi",
          subtest: "Mata Uji Subtes",
          format: "Format Modul",
          summary: "Ringkasan Pembahasan",
          content: "Naskah Materi Lengkap",
          authorName: "Mentor Penyusun",
          status: "Status Publikasi",
          totalAccess: "Total Akses Siswa",
          rejectionReason: "Catatan / Alasan Penolakan",
          updatedAt: "Terakhir Diperbarui",
          createdAt: "Tanggal Dibuat",
        }}
        customRowActions={(item) => {
          const busy = isPending(item.id);
          return (
            <div className="flex items-center gap-1 mr-1">
              {/* Tombol Info & Lihat Isi Materi */}
              <button
                type="button"
                onClick={() => setViewItem(item)}
                title="Lihat Info & Isi Materi"
                className="grid size-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50 transition-colors"
              >
                <Icon name="info" className="size-4" />
              </button>

              {/* Tombol Edit Materi & Gambar */}
              <button
                type="button"
                onClick={async () => {
                  const full = await materialService.getMaterialById(item.id).catch(() => null);
                  setEditingMaterial(full || item);
                  setFormOpen(true);
                }}
                title="Edit Materi & Gambar"
                className="grid size-8 place-items-center rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
              >
                <Icon name="edit" className="size-4" />
              </button>

              {/* Tombol Lihat Riwayat Transisi Status */}
              <button
                type="button"
                onClick={() => setHistoryItem(item)}
                title="Lihat Riwayat Kurasi & Status"
                className="grid size-8 place-items-center rounded-lg text-muted hover:bg-slate-100 transition-colors"
              >
                <Icon name="review" className="size-4" />
              </button>

              {/* Aksi Verifikasi untuk Admin */}
              {item.status === "SUBMITTED" && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleApprove(item)}
                    disabled={busy}
                    title="Setujui Materi"
                    className="grid size-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50 transition-colors disabled:opacity-50"
                  >
                    <Icon name="check" className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectItem(item);
                      setRejectionReason("");
                    }}
                    disabled={busy}
                    title="Tolak dengan Alasan"
                    className="grid size-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                  >
                    <Icon name="close" className="size-4" />
                  </button>
                </>
              )}

              {(item.status === "APPROVED" || item.status === "DEACTIVATED") && (
                <button
                  type="button"
                  onClick={() => setStatusConfirm({ item, action: "publish" })}
                  disabled={busy}
                  title="Terbitkan ke Siswa"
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
                  title="Nonaktifkan Materi (Tanpa Mengubah Isi Asli)"
                  className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 px-2 py-1 text-xs font-semibold border border-line transition-colors disabled:opacity-50"
                >
                  <Icon name="trash" className="size-3" />
                  <span>Nonaktifkan</span>
                </button>
              )}
            </div>
          );
        }}
        exportFileName="materi-pembelajaran-admin"
      />

      <MaterialFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingMaterial(null);
        }}
        role="admin"
        editing={editingMaterial}
        onSubmit={handleSaveMaterialModal}
      />

      {/* Modal Detail Isi Materi */}
      <GlassModal
        isOpen={!!viewItem}
        onClose={() => setViewItem(null)}
        title={viewItem?.title || "Detail Materi"}
        subtitle={`${viewItem?.subtest || ""} • ${viewItem?.format || ""}`}
        maxWidth="max-w-2xl"
      >
        {viewItem && (
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="rounded-xl border border-line/70 bg-white/75 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-1">Ringkasan</p>
              <p className="text-ink leading-relaxed">{viewItem.summary || "-"}</p>
            </div>
            <div className="rounded-xl border border-line/70 bg-white/75 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-1">Isi Materi</p>
              <p className="text-ink leading-relaxed whitespace-pre-wrap">{viewItem.content || "-"}</p>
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

      {/* Modal Tolak Materi */}
      <GlassModal
        isOpen={!!rejectItem}
        onClose={() => setRejectItem(null)}
        title={`Tolak Materi: ${rejectItem?.title || ""}`}
        subtitle="Berikan umpan balik atau alasan jelas agar mentor dapat memperbaiki materi ini."
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label htmlFor="alasan-tolak-materi" className="block text-xs font-semibold text-ink mb-1.5">
              Alasan Penolakan / Catatan Perbaikan <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="alasan-tolak-materi"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              required
              rows={4}
              placeholder="Contoh: Pembahasan silogisme pada contoh 4 belum sesuai standar SNBT terbaru, perbaiki bagian kesimpulan kontraposisi..."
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

      {/* Modal Riwayat Audit Status Konten */}
      <GlassModal
        isOpen={!!historyItem}
        onClose={() => setHistoryItem(null)}
        title={`Riwayat Kurasi: ${historyItem?.title || ""}`}
        subtitle="Pencatatan riwayat setiap tindakan persetujuan, penolakan, publikasi, dan penonaktifan."
      >
        <div className="space-y-3">
          {(!historyItem?.history || historyItem.history.length === 0) ? (
            <p className="py-4 text-center text-xs text-muted">Belum ada riwayat tercatat untuk materi ini.</p>
          ) : (
            historyItem.history.map((h) => (
              <div key={h.id} className="rounded-xl border border-line/60 bg-white/70 p-3 text-xs leading-relaxed">
                <div className="flex items-center justify-between text-muted text-[11px]">
                  <span className="font-semibold text-brand-700">{h.actorName} ({h.actorRole})</span>
                  <span>{formatDateTimeId(h.timestamp)}</span>
                </div>
                <p className="font-bold text-ink mt-0.5">{h.action}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-muted">Status baru:</span>
                  <StatusBadge status={h.newStatus} />
                </div>
                {h.notes && (
                  <p className="mt-1.5 rounded-lg bg-slate-50 p-2 text-slate-700 border border-slate-200/60">
                    <strong>Catatan:</strong> {h.notes}
                  </p>
                )}
              </div>
            ))
          )}

          <div className="flex justify-end border-t border-line/60 pt-4">
            <button
              type="button"
              onClick={() => setHistoryItem(null)}
              className="rounded-xl bg-brand-500 hover:bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-xs"
            >
              Tutup
            </button>
          </div>
        </div>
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
            ? "Terbitkan Materi Pembelajaran?"
            : "Nonaktifkan Materi Pembelajaran?"
        }
        message={
          statusConfirm?.action === "publish"
            ? `Materi "${statusConfirm?.item.title || ""}" akan diterbitkan dan tampil di aplikasi siswa.`
            : `Materi "${statusConfirm?.item.title || ""}" akan dinonaktifkan sementara dari aplikasi siswa.`
        }
        confirmLabel={
          statusConfirm?.action === "publish" ? "Ya, Terbitkan" : "Ya, Nonaktifkan"
        }
        confirmVariant={statusConfirm?.action === "publish" ? "brand" : "warning"}
      />
    </>
  );
}
