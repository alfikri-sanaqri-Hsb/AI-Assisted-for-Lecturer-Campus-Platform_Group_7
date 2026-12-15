"use client";

import { useState, useEffect, useCallback } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { request as fetchApi } from "@/lib/api/http";
import type { ColumnDef } from "@/components/ui/data-table/types";

export interface FlashcardItem {
  id: string;
  subject: string;
  front: string;
  back: string;
  sortOrder: number;
  status: "DRAFT" | "PUBLISHED";
  authorName: string;
  updatedAt: string;
}

const SUBTESTS = [
  "Penalaran Umum (PU)",
  "Pengetahuan Kuantitatif (PK)",
  "Pemahaman Bacaan & Menulis (PBM)",
  "Pengetahuan & Pemahaman Umum (PPU)",
  "Literasi Bahasa Indonesia",
  "Literasi Bahasa Inggris",
  "Penalaran Matematika (PM)",
];

function mapFlashcard(raw: unknown): FlashcardItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawSt = String(r.status || "").toLowerCase();
  return {
    id: String(r.id ?? ""),
    subject: String(r.subject ?? ""),
    front: String(r.front ?? ""),
    back: String(r.back ?? ""),
    sortOrder: Number(r.sortOrder ?? 0) || 0,
    status: rawSt === "draft" ? "DRAFT" : "PUBLISHED",
    authorName: String(r.authorName ?? "Admin"),
    updatedAt: String(r.updatedAt ?? r.createdAt ?? ""),
  };
}

export function FlashcardManagement({ role }: { role: "admin" | "mentor" }) {
  const basePath = role === "admin" ? "/admin/flashcards" : "/panel/mentor/flashcards";
  const [items, setItems] = useState<FlashcardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { run, notice, dismiss } = useActionRunner();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FlashcardItem | null>(null);
  const [previewItem, setPreviewItem] = useState<FlashcardItem | null>(null);
  const [flipped, setFlipped] = useState(false);

  const [subject, setSubject] = useState(SUBTESTS[0]);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [status, setStatus] = useState<"draft" | "published">(role === "admin" ? "published" : "draft");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const rows = await fetchApi<unknown[]>(basePath);
      setItems(Array.isArray(rows) ? rows.map(mapFlashcard) : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Flashcard gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [basePath]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setSubject(SUBTESTS[0]);
    setFront("");
    setBack("");
    setSortOrder(items.length + 1);
    setStatus(role === "admin" ? "published" : "draft");
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: FlashcardItem) => {
    setEditing(item);
    setSubject(item.subject || SUBTESTS[0]);
    setFront(item.front);
    setBack(item.back);
    setSortOrder(item.sortOrder);
    setStatus(item.status === "DRAFT" ? "draft" : "published");
    setFormError(null);
    setFormOpen(true);
  };

  const handleToggleFlashcardStatus = async (item: FlashcardItem, nextStatus: "draft" | "published") => {
    await run(
      item.id,
      async () => {
        await fetchApi(`${basePath}/${encodeURIComponent(item.id)}`, {
          method: "PUT",
          body: {
            subject: item.subject,
            front: item.front,
            back: item.back,
            sortOrder: item.sortOrder,
            status: nextStatus,
          },
        });
        await loadData();
      },
      {
        successMessage:
          nextStatus === "published"
            ? "Flashcard berhasil diterbitkan dan diaktifkan."
            : "Flashcard berhasil dinonaktifkan (kembali ke Draf).",
      },
    );
  };

  const handleRequestClose = () => {
    if (saving) return;
    setFormOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) {
      setFormError("Sisi depan (pertanyaan/istilah) dan sisi belakang (jawaban) wajib diisi.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const body = {
        subject,
        front: front.trim(),
        back: back.trim(),
        sortOrder: Number(sortOrder) || 0,
        status: role === "admin" ? status : "draft",
      };
      if (editing) {
        await fetchApi(`${basePath}/${encodeURIComponent(editing.id)}`, {
          method: "PUT",
          body,
        });
      } else {
        await fetchApi(basePath, { method: "POST", body });
      }
      await loadData();
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan flashcard.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    await run(
      String(id),
      async () => {
        await fetchApi(`${basePath}/${encodeURIComponent(String(id))}`, { method: "DELETE" });
        await loadData();
      },
      { successMessage: "Flashcard berhasil dihapus." },
    );
  };

  const columns: ColumnDef<FlashcardItem>[] = [
    {
      key: "subject",
      header: "Subtes",
      sortable: true,
      render: (row) => (
        <span className="inline-flex rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
          {row.subject}
        </span>
      ),
    },
    {
      key: "front",
      header: "Sisi Depan (Pertanyaan / Konsep)",
      sortable: true,
      render: (row) => <p className="font-semibold text-ink line-clamp-2 max-w-sm">{row.front}</p>,
    },
    {
      key: "back",
      header: "Sisi Belakang (Jawaban / Ringkasan)",
      render: (row) => <p className="text-xs text-muted line-clamp-2 max-w-sm">{row.back}</p>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  if (loadError) return <ErrorState message={loadError} onRetry={() => void loadData()} />;
  if (loading) return <div className="p-8 text-center text-sm text-muted">Memuat flashcard...</div>;

  return (
    <>
      {notice && <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} />}

      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-600 transition-colors cursor-pointer"
        >
          <Icon name="plus" className="size-4" />
          <span>Tambah Flashcard</span>
        </button>
      </div>

      <DataTable<FlashcardItem>
        title={role === "admin" ? "Manajemen Flashcard UTBK-SNBT" : "Flashcard Pembelajaran Saya"}
        description="Kelola kartu hafalan cepat (depan-belakang) per subtes yang tampil di aplikasi Mobile siswa."
        columns={columns}
        data={items}
        onRefresh={loadData}
        onDelete={handleDelete}
        onItemDelete={handleDelete}
        searchPlaceholder="Cari subtes, konsep, atau jawaban..."
        searchKeys={["subject", "front", "back", "authorName"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { label: "Diterbitkan (PUBLISHED)", value: "PUBLISHED" },
              { label: "Draf (DRAFT)", value: "DRAFT" },
            ],
          },
        ]}
        capabilities={{ create: false, edit: false, delete: true }}
        customRowActions={(item) => (
          <div className="flex items-center gap-1 mr-1">
            <button
              type="button"
              onClick={() => {
                setPreviewItem(item);
                setFlipped(false);
              }}
              title="Pratinjau Flip Flashcard"
              className="grid size-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50 transition-colors cursor-pointer"
            >
              <Icon name="info" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => openEdit(item)}
              title="Edit Flashcard"
              className="grid size-8 place-items-center rounded-lg text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
            >
              <Icon name="edit" className="size-4" />
            </button>
            {role === "admin" && item.status === "DRAFT" && (
              <button
                type="button"
                onClick={() => void handleToggleFlashcardStatus(item, "published")}
                title="Terbitkan & Aktifkan Flashcard"
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 ring-1 ring-emerald-200 cursor-pointer"
              >
                <Icon name="check" className="size-3.5" />
                <span>Terbitkan</span>
              </button>
            )}
            {role === "admin" && item.status === "PUBLISHED" && (
              <button
                type="button"
                onClick={() => void handleToggleFlashcardStatus(item, "draft")}
                title="Nonaktifkan Flashcard"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 ring-1 ring-line cursor-pointer"
              >
                <Icon name="close" className="size-3.5" />
                <span>Nonaktifkan</span>
              </button>
            )}
          </div>
        )}
        exportFileName="flashcards-sahabat-alfary"
      />

      {/* Modal Form Tambah / Edit Flashcard */}
      <GlassModal
        isOpen={formOpen}
        onClose={handleRequestClose}
        title={editing ? "Edit Flashcard" : "Tambah Flashcard Baru"}
        subtitle="Isi sisi depan (konsep/pertanyaan) dan sisi belakang (jawaban/penjelasan ringkas)."
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {formError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 font-medium text-rose-800 ring-1 ring-rose-200">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-ink mb-1">Subtes *</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
              >
                {SUBTESTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink mb-1">Urutan Tampil</label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Sisi Depan (Pertanyaan / Istilah) *</label>
            <textarea
              rows={3}
              required
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="Contoh: Apa rumus suku ke-n barisan aritmetika?"
              className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">Sisi Belakang (Jawaban / Penjelasan) *</label>
            <textarea
              rows={3}
              required
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Contoh: Un = a + (n - 1)b"
              className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
            />
          </div>

          {role === "admin" && (
            <div>
              <label className="block font-semibold text-ink mb-1">Status Publikasi</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
              >
                <option value="published">Diterbitkan (PUBLISHED)</option>
                <option value="draft">Draf (DRAFT)</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleRequestClose}
              className="rounded-xl px-4 py-2 font-semibold text-muted hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600 cursor-pointer disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Flashcard"}
            </button>
          </div>
        </form>
      </GlassModal>

      {/* Modal Pratinjau Flip Flashcard */}
      <GlassModal
        isOpen={!!previewItem}
        onClose={() => setPreviewItem(null)}
        title={`Pratinjau Flashcard: ${previewItem?.subject || ""}`}
        subtitle="Klik kartu di bawah untuk membalik sisi depan dan sisi belakang."
      >
        {previewItem && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="w-full min-h-44 rounded-2xl bg-gradient-to-br from-brand-50 to-white p-6 text-center shadow-sm ring-1 ring-brand-200/70 transition-all hover:shadow-md cursor-pointer"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                {flipped ? "Sisi Belakang (Jawaban)" : "Sisi Depan (Pertanyaan / Konsep)"}
              </p>
              <p className="mt-3 text-sm sm:text-base font-semibold text-ink whitespace-pre-wrap">
                {flipped ? previewItem.back : previewItem.front}
              </p>
              <p className="mt-4 text-[11px] text-muted">Klik kartu untuk membalik</p>
            </button>
          </div>
        )}
      </GlassModal>
    </>
  );
}
