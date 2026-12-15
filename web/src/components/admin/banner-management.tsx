"use client";

import { useState, useEffect, useCallback, type ChangeEvent, type FormEvent } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { request } from "@/lib/api/http";
import { uploadFile } from "@/lib/api/upload";
import type { ColumnDef } from "@/components/ui/data-table/types";

export interface PromoBannerItem {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt: string;
}

function mapBanner(raw: unknown): PromoBannerItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: String(r.id ?? ""),
    title: String(r.title ?? ""),
    imageUrl: String(r.imageUrl ?? ""),
    linkUrl: typeof r.linkUrl === "string" ? r.linkUrl : "",
    sortOrder: Number(r.sortOrder ?? 1) || 1,
    isActive: r.isActive === undefined ? true : Boolean(r.isActive),
    updatedAt: String(r.updatedAt ?? r.createdAt ?? ""),
  };
}

export function AdminBannerManagement() {
  const [banners, setBanners] = useState<PromoBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { run, notice, dismiss } = useActionRunner();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PromoBannerItem | null>(null);
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromoBannerItem | null>(null);
  const [toggleTarget, setToggleTarget] = useState<PromoBannerItem | null>(null);

  const loadBanners = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const rows = await request<unknown[]>("/admin/banners");
      setBanners(Array.isArray(rows) ? rows.map(mapBanner) : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Daftar banner gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBanners();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadBanners]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setImageUrl("");
    setLinkUrl("");
    setSortOrder(banners.length + 1);
    setIsActive(true);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: PromoBannerItem) => {
    setEditing(item);
    setTitle(item.title);
    setImageUrl(item.imageUrl);
    setLinkUrl(item.linkUrl);
    setSortOrder(item.sortOrder);
    setIsActive(item.isActive);
    setFormError(null);
    setFormOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploading(true);
    try {
      const uploaded = await uploadFile(file, "banner");
      setImageUrl(uploaded.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal mengunggah gambar banner.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError("Judul promo wajib diisi.");
      return;
    }
    if (!imageUrl.trim()) {
      setFormError("Gambar banner wajib diunggah atau diisi URL-nya.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        imageUrl: imageUrl.trim(),
        linkUrl: linkUrl.trim() || null,
        sortOrder: Number(sortOrder) || 1,
        isActive,
      };
      if (editing) {
        const res = await run(
          `save-${editing.id}`,
          async () => {
            await request(`/admin/banners/${editing.id}`, { method: "PUT", body: payload });
            await loadBanners();
            setFormOpen(false);
          },
          { successMessage: "Banner promo berhasil diperbarui.", report: "none" },
        );
        if (!res.ok) setFormError(res.error);
      } else {
        const res = await run(
          "create-banner",
          async () => {
            await request("/admin/banners", { method: "POST", body: payload });
            await loadBanners();
            setFormOpen(false);
          },
          { successMessage: "Banner promo baru berhasil ditambahkan.", report: "none" },
        );
        if (!res.ok) setFormError(res.error);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan banner.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: PromoBannerItem) => {
    await run(
      `toggle-${item.id}`,
      async () => {
        await request(`/admin/banners/${item.id}`, {
          method: "PUT",
          body: { isActive: !item.isActive },
        });
        await loadBanners();
      },
      { successMessage: `Banner "${item.title}" ${item.isActive ? "dinonaktifkan" : "diaktifkan"}.` },
    );
  };

  const handleDelete = async (item: PromoBannerItem) => {
    await run(
      `delete-${item.id}`,
      async () => {
        await request(`/admin/banners/${item.id}`, { method: "DELETE" });
        await loadBanners();
      },
      { successMessage: `Banner "${item.title}" dihapus.` },
    );
  };

  const columns: ColumnDef<PromoBannerItem>[] = [
    {
      key: "sortOrder",
      header: "Urutan",
      sortable: true,
      render: (row) => (
        <span className="inline-flex size-7 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
          {row.sortOrder}
        </span>
      ),
    },
    {
      key: "title",
      header: "Banner",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-12 w-24 shrink-0 overflow-hidden rounded-lg border border-line/50 bg-slate-100">
            {row.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.imageUrl}
                alt={row.title}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{row.title}</p>
            {row.linkUrl ? (
              <a
                href={row.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block max-w-xs truncate text-xs text-brand-600 hover:underline"
              >
                {row.linkUrl}
              </a>
            ) : (
              <p className="text-xs text-muted">Tanpa link tujuan</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      sortable: true,
      render: (row) => (
        <StatusBadge
          status={row.isActive ? "Aktif" : "Nonaktif"}
          variant={row.isActive ? "success" : "danger"}
        />
      ),
    },
  ];

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadBanners()} />;
  }

  return (
    <div className="space-y-5">
      {notice ? <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Banner berstatus <span className="font-semibold text-emerald-700">Aktif</span> otomatis dikirim ke Home aplikasi mobile melalui endpoint{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-ink">GET /api/banners</code>.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Icon name="plus" className="size-4" />
          Tambah Banner Promo
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-muted">Memuat banner promo...</div>
      ) : (
        <DataTable<PromoBannerItem>
          title="Daftar Banner Promo Home Mobile"
          description="Kelola gambar, tautan opsional, urutan tampil, dan status aktif banner yang muncul di aplikasi mobile."
          data={banners}
          columns={columns}
          onRefresh={loadBanners}
          searchPlaceholder="Cari judul banner promo..."
          searchKeys={["title", "linkUrl"]}
          capabilities={{ create: false, edit: false, delete: false }}
          fieldLabels={{
            title: "Judul Promo",
            imageUrl: "URL Gambar",
            linkUrl: "Link Tujuan",
            sortOrder: "Urutan Tampil",
            isActive: "Status Aktif",
          }}
          customRowActions={(row) => (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setToggleTarget(row)}
                className="cursor-pointer rounded-lg border border-line/60 bg-white/70 px-2.5 py-1 text-xs font-semibold text-ink transition hover:bg-white"
              >
                {row.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
              <button
                type="button"
                onClick={() => openEdit(row)}
                title="Edit banner"
                className="cursor-pointer rounded-lg border border-line/60 bg-white/70 p-1.5 text-muted transition hover:bg-white hover:text-brand-600"
              >
                <Icon name="edit" className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                title="Hapus banner"
                className="cursor-pointer rounded-lg border border-line/60 bg-white/70 p-1.5 text-muted transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Icon name="trash" className="size-3.5" />
              </button>
            </div>
          )}
          exportFileName="banner-promo-sahabat-alfary"
        />
      )}

      <GlassModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Banner Promo" : "Tambah Banner Promo"}
        subtitle="Atur gambar, judul, urutan tampil, dan status aktif banner untuk Home aplikasi mobile."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Judul Promo *</label>
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Promo Tryout Akbar UTBK Diskon 50%"
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">Gambar Banner *</label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100">
                <Icon name="upload" className="size-3.5" />
                {uploading ? "Mengunggah..." : "Unggah Gambar"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleImageUpload(e)}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-muted">JPG / PNG / WebP (maks. 5 MB) atau tempel URL langsung di bawah</span>
            </div>
            <input
              type="url"
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
            {imageUrl ? (
              <div className="overflow-hidden rounded-xl border border-line/60 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="Pratinjau banner" className="max-h-40 w-full object-cover" />
              </div>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Link Tujuan (Opsional)</label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Urutan Tampil</label>
              <input
                type="number"
                min={0}
                max={10000}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="size-4 rounded border-line text-brand-600 focus:ring-brand-500"
                />
                Tampilkan aktif di Home Mobile
              </label>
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
              disabled={saving || uploading}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Banner"}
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
        title="Hapus Banner Promo?"
        message={`Banner "${deleteTarget?.title || ""}" akan dihapus permanen dari Home aplikasi mobile.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
      />

      <ConfirmModal
        isOpen={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={async () => {
          if (!toggleTarget) return;
          await handleToggleActive(toggleTarget);
          setToggleTarget(null);
        }}
        title={toggleTarget?.isActive ? "Nonaktifkan Banner Promo?" : "Aktifkan Banner Promo?"}
        message={
          toggleTarget?.isActive
            ? `Banner "${toggleTarget?.title || ""}" akan disembunyikan dari Home aplikasi mobile.`
            : `Banner "${toggleTarget?.title || ""}" akan ditampilkan aktif di Home aplikasi mobile.`
        }
        confirmLabel={toggleTarget?.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
        confirmVariant={toggleTarget?.isActive ? "warning" : "brand"}
      />
    </div>
  );
}
