"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { useConfirmDialog } from "@/components/ui/app-feedback-provider";
import { request } from "@/lib/api/http";
import type { ColumnDef } from "@/components/ui/data-table/types";

export interface VideoItem {
  id: string;
  title: string;
  subject: string;
  url: string;
  description: string;
  durationMinutes: number;
  sortOrder: number;
  accessLevel: "free" | "premium";
  status: "published" | "draft" | "pending_review" | "rejected";
  authorName: string;
}

const SUBTESTS = [
  "Penalaran Umum",
  "Pengetahuan dan Pemahaman Umum",
  "Pemahaman Bacaan dan Menulis",
  "Pengetahuan Kuantitatif",
  "Literasi Bahasa Indonesia",
  "Literasi Bahasa Inggris",
  "Penalaran Matematika",
];

function mapVideo(raw: unknown): VideoItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawStatus = String(r.status || "").toLowerCase();
  const isPub = Boolean(r.isPublished) || rawStatus === "published";
  const isPrem = Boolean(r.isPremium) || String(r.accessLevel || "").toLowerCase() === "premium";
  let status: VideoItem["status"] = "draft";
  if (isPub) status = "published";
  else if (rawStatus === "pending_review" || rawStatus === "review" || rawStatus === "submitted") status = "pending_review";
  else if (rawStatus === "rejected") status = "rejected";
  return {
    id: String(r.id ?? ""),
    title: String(r.title ?? ""),
    subject: String(r.subject ?? SUBTESTS[0]),
    url: String(r.url ?? ""),
    description: typeof r.description === "string" ? r.description : "",
    durationMinutes: Number(r.durationMinutes ?? 0) || 0,
    sortOrder: Number(r.sortOrder ?? 0) || 0,
    accessLevel: isPrem ? "premium" : "free",
    status,
    authorName: String(r.authorName ?? "Admin"),
  };
}

export function VideoManagement({ role }: { role: "admin" | "mentor" }) {
  const basePath = role === "admin" ? "/admin/videos" : "/panel/mentor/videos";
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { run, notice, dismiss } = useActionRunner();
  const confirm = useConfirmDialog();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VideoItem | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(SUBTESTS[0]);
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [accessLevel, setAccessLevel] = useState<"free" | "premium">("free");
  const [status, setStatus] = useState<"published" | "draft">("published");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VideoItem | null>(null);

  const loadVideos = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const rows = await request<unknown[]>(`${basePath}?per_halaman=100`);
      setVideos(Array.isArray(rows) ? rows.map(mapVideo) : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Daftar video gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [basePath]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadVideos();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadVideos]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setSubject(SUBTESTS[0]);
    setUrl("");
    setDescription("");
    setDurationMinutes(10);
    setAccessLevel("free");
    setStatus(role === "mentor" ? "draft" : "published");
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: VideoItem) => {
    setEditing(item);
    setTitle(item.title);
    setSubject(item.subject || SUBTESTS[0]);
    setUrl(item.url);
    setDescription(item.description);
    setDurationMinutes(item.durationMinutes);
    setAccessLevel(item.accessLevel);
    setStatus(item.status === "published" ? "published" : "draft");
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !url.trim()) {
      setFormError("Judul dan URL video wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subject,
        url: url.trim(),
        description: description.trim(),
        durationMinutes: Number(durationMinutes) || 0,
        sortOrder: editing ? editing.sortOrder : videos.length + 1,
        isPremium: accessLevel === "premium",
        accessLevel,
        status,
        isPublished: status === "published",
      };
      const res = await run(
        editing ? `update-video-${editing.id}` : "create-video",
        async () => {
          if (editing) {
            await request(`${basePath}/${editing.id}`, { method: "PUT", body: payload });
          } else {
            await request(basePath, { method: "POST", body: payload });
          }
          await loadVideos();
          setFormOpen(false);
        },
        {
          successMessage: editing ? "Video berhasil diperbarui." : "Video baru berhasil ditambahkan.",
          report: "none",
        },
      );
      if (!res.ok) setFormError(res.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: VideoItem) => {
    await run(
      `delete-video-${item.id}`,
      async () => {
        await request(`${basePath}/${item.id}`, { method: "DELETE" });
        await loadVideos();
      },
      { successMessage: `Video "${item.title}" dihapus.` },
    );
  };

  const handleSubmitForReview = async (item: VideoItem) => {
    const ok = await confirm({
      title: "Ajukan Video untuk Peninjauan?",
      message: `Video "${item.title}" akan dikirim ke Administrator untuk ditinjau sebelum diterbitkan ke siswa.`,
      confirmLabel: "Ya, Ajukan",
      variant: "brand",
    });
    if (!ok) return;
    await run(
      `submit-video-${item.id}`,
      async () => {
        await request(`${basePath}/${item.id}/submit`, { method: "POST" });
        await loadVideos();
      },
      { successMessage: `Video "${item.title}" berhasil diajukan ke Admin untuk peninjauan.` },
    );
  };

  const columns: ColumnDef<VideoItem>[] = [
    {
      key: "title",
      header: "Judul Video",
      sortable: true,
      render: (row) => (
        <div className="max-w-xs">
          <p className="font-semibold text-ink">{row.title}</p>
          {row.description ? <p className="truncate text-xs text-muted">{row.description}</p> : null}
          <a
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-[11px] text-brand-600 hover:underline"
          >
            {row.url}
          </a>
        </div>
      ),
    },
    {
      key: "subject",
      header: "Subtes",
      sortable: true,
      render: (row) => (
        <span className="rounded-lg border border-line bg-white/60 px-2.5 py-1 text-xs font-medium text-ink">
          {row.subject}
        </span>
      ),
    },
    {
      key: "accessLevel",
      header: "Kategori Akses",
      sortable: true,
      render: (row) => (
        <StatusBadge
          status={row.accessLevel === "premium" ? "Premium" : "Gratis (Free)"}
          variant={row.accessLevel === "premium" ? "warning" : "info"}
        />
      ),
    },
    {
      key: "durationMinutes",
      header: "Durasi",
      sortable: true,
      render: (row) => <span className="text-xs font-medium text-ink">{row.durationMinutes} menit</span>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => (
        <StatusBadge
          status={
            row.status === "published"
              ? "Aktif"
              : row.status === "pending_review"
                ? "Menunggu Peninjauan"
                : row.status === "rejected"
                  ? "Ditolak"
                  : "Draft"
          }
          variant={
            row.status === "published"
              ? "success"
              : row.status === "pending_review"
                ? "warning"
                : row.status === "rejected"
                  ? "danger"
                  : "muted"
          }
        />
      ),
    },
  ];

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadVideos()} />;
  }

  return (
    <div className="space-y-5">
      {notice ? <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Video berstatus <span className="font-semibold text-emerald-700">Aktif</span> langsung tampil di aplikasi mobile dengan pemutar YouTube tersemat.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Icon name="plus" className="size-4" />
          Tambah Video
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-muted">Memuat daftar video...</div>
      ) : (
        <DataTable<VideoItem>
          title="Daftar Video Pembelajaran"
          description="Kelola tautan video YouTube, subtes, kategori akses Gratis/Premium, dan status tampil di aplikasi mobile."
          data={videos}
          columns={columns}
          onRefresh={loadVideos}
          searchPlaceholder="Cari judul, subtes, atau deskripsi video..."
          searchKeys={["title", "subject", "description", "url"]}
          capabilities={{ create: false, edit: false, delete: false }}
          fieldLabels={{
            title: "Judul Video",
            subject: "Subtes",
            url: "URL Video",
            description: "Deskripsi",
            durationMinutes: "Durasi (Menit)",
            accessLevel: "Kategori Akses",
            status: "Status",
          }}
          customRowActions={(row) => (
            <div className="flex items-center gap-1.5">
              {role === "mentor" && (row.status === "draft" || row.status === "rejected") ? (
                <button
                  type="button"
                  onClick={() => void handleSubmitForReview(row)}
                  title="Ajukan video ke Admin untuk ditinjau"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand-500 px-2.5 py-1 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-600"
                >
                  <Icon name="review" className="size-3.5" />
                  <span>Ajukan</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => openEdit(row)}
                title="Edit video"
                className="rounded-lg border border-line/60 bg-white/70 p-1.5 text-muted transition hover:bg-white hover:text-brand-600"
              >
                <Icon name="edit" className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                title="Hapus video"
                className="cursor-pointer rounded-lg border border-line/60 bg-white/70 p-1.5 text-muted transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Icon name="trash" className="size-3.5" />
              </button>
            </div>
          )}
          exportFileName="video-pembelajaran-sahabat-alfary"
        />
      )}

      <GlassModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Video Pembelajaran" : "Tambah Video Pembelajaran"}
        subtitle="Isi judul, subtes, tautan YouTube, kategori akses Gratis/Premium, dan status tayang."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Judul Video *</label>
            <input
              type="text"
              required
              maxLength={255}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pembahasan Cepat Silogisme UTBK"
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Subtes *</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              >
                {SUBTESTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Durasi (Menit)</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">URL Video (YouTube / Link) *</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtu.be/... atau https://www.youtube.com/watch?v=..."
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Deskripsi</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan materi yang dibahas dalam video..."
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Kategori Akses *</label>
              <select
                value={accessLevel}
                onChange={(e) => setAccessLevel(e.target.value === "premium" ? "premium" : "free")}
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              >
                <option value="free">Gratis (Free)</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value === "draft" ? "draft" : "published")}
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              >
                <option value="published">Aktif (Tayang di Mobile)</option>
                <option value="draft">Draft (Disembunyikan)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-line/70 px-4 py-2 text-xs font-semibold text-muted hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Video"}
            </button>
          </div>
        </form>
      </GlassModal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await handleDelete(deleteTarget);
          setDeleteTarget(null);
        }}
        title="Hapus Video Pembelajaran?"
        message={`Video "${deleteTarget?.title || ""}" akan dihapus permanen dan tidak lagi tersedia di aplikasi mobile.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
      />
    </div>
  );
}
