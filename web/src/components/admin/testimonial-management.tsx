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

export interface TestimonialItem {
  id: string;
  name: string;
  university: string;
  major: string;
  graduationYear: string;
  quote: string;
  avatarUrl: string;
  isActive: boolean;
  sortOrder: number;
}

function mapTestimonial(raw: unknown): TestimonialItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const active = r.isActive !== undefined ? Boolean(r.isActive) : Boolean(r.isPublished ?? true);
  return {
    id: String(r.id ?? ""),
    name: String(r.name ?? ""),
    university: typeof r.university === "string" ? r.university : "",
    major: typeof r.major === "string" ? r.major : "",
    graduationYear: r.graduationYear ? String(r.graduationYear) : "",
    quote: String(r.quote ?? r.message ?? ""),
    avatarUrl: typeof r.avatarUrl === "string" ? r.avatarUrl : "",
    isActive: active,
    sortOrder: Number(r.sortOrder ?? 0) || 0,
  };
}

export function AdminTestimonialManagement() {
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { run, notice, dismiss } = useActionRunner();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialItem | null>(null);
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [major, setMajor] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [quote, setQuote] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TestimonialItem | null>(null);
  const [toggleTarget, setToggleTarget] = useState<TestimonialItem | null>(null);

  const loadData = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const rows = await request<unknown[]>("/admin/testimonials");
      setItems(Array.isArray(rows) ? rows.map(mapTestimonial) : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Daftar testimoni gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setUniversity("");
    setMajor("");
    setGraduationYear("");
    setQuote("");
    setAvatarUrl("");
    setIsActive(true);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: TestimonialItem) => {
    setEditing(item);
    setName(item.name);
    setUniversity(item.university);
    setMajor(item.major);
    setGraduationYear(item.graduationYear);
    setQuote(item.quote);
    setAvatarUrl(item.avatarUrl);
    setIsActive(item.isActive);
    setFormError(null);
    setFormOpen(true);
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploading(true);
    try {
      const uploaded = await uploadFile(file, "banner");
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal mengunggah foto alumni.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !quote.trim()) {
      setFormError("Nama alumni dan isi testimoni wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        university: university.trim() || null,
        major: major.trim() || null,
        graduationYear: graduationYear.trim() ? Number(graduationYear.trim()) : null,
        message: quote.trim(),
        quote: quote.trim(),
        avatarUrl: avatarUrl.trim() || null,
        isPublished: isActive,
        isActive,
        sortOrder: editing ? editing.sortOrder : items.length + 1,
      };
      const res = await run(
        editing ? `update-testi-${editing.id}` : "create-testi",
        async () => {
          if (editing) {
            await request(`/admin/testimonials/${editing.id}`, { method: "PUT", body: payload });
          } else {
            await request("/admin/testimonials", { method: "POST", body: payload });
          }
          await loadData();
          setFormOpen(false);
        },
        {
          successMessage: editing ? "Testimoni alumni diperbarui." : "Testimoni alumni ditambahkan.",
          report: "none",
        },
      );
      if (!res.ok) setFormError(res.error);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: TestimonialItem) => {
    await run(
      `toggle-testi-${item.id}`,
      async () => {
        await request(`/admin/testimonials/${item.id}`, {
          method: "PUT",
          body: {
            name: item.name,
            university: item.university || null,
            major: item.major || null,
            graduationYear: item.graduationYear ? Number(item.graduationYear) : null,
            message: item.quote,
            avatarUrl: item.avatarUrl || null,
            isPublished: !item.isActive,
            isActive: !item.isActive,
            sortOrder: item.sortOrder,
          },
        });
        await loadData();
      },
      { successMessage: `Testimoni "${item.name}" ${item.isActive ? "dinonaktifkan" : "diaktifkan"}.` },
    );
  };

  const handleDelete = async (item: TestimonialItem) => {
    await run(
      `delete-testi-${item.id}`,
      async () => {
        await request(`/admin/testimonials/${item.id}`, { method: "DELETE" });
        await loadData();
      },
      { successMessage: `Testimoni "${item.name}" dihapus.` },
    );
  };

  const columns: ColumnDef<TestimonialItem>[] = [
    {
      key: "name",
      header: "Alumni",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.avatarUrl} alt={row.name} className="size-9 shrink-0 rounded-full object-cover border border-line/60" />
          ) : (
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white">
              {row.name.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div className="leading-tight">
            <p className="font-semibold text-ink">{row.name}</p>
            <p className="text-xs text-muted">
              {[row.university, row.major, row.graduationYear ? `Angkatan ${row.graduationYear}` : ""].filter(Boolean).join(" • ") || "-"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "quote",
      header: "Isi Testimoni",
      render: (row) => <p className="max-w-md text-xs text-ink line-clamp-2">&ldquo;{row.quote}&rdquo;</p>,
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
    return <ErrorState message={loadError} onRetry={() => void loadData()} />;
  }

  return (
    <div className="space-y-5">
      {notice ? <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Testimoni berstatus <span className="font-semibold text-emerald-700">Aktif</span> langsung tampil di bagian <strong>Apa Kata Mereka?</strong> di aplikasi mobile (<code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-ink">GET /api/testimonials</code>).
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Icon name="plus" className="size-4" />
          Tambah Testimoni
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-muted">Memuat testimoni alumni...</div>
      ) : (
        <DataTable<TestimonialItem>
          title="Testimoni / Apa Kata Alumni"
          description="Kelola cerita sukses alumni yang diterima di PTN impian untuk tampil di Home aplikasi mobile."
          data={items}
          columns={columns}
          onRefresh={loadData}
          searchPlaceholder="Cari nama alumni, PTN, jurusan, atau isi testimoni..."
          searchKeys={["name", "university", "major", "quote"]}
          capabilities={{ create: false, edit: false, delete: false }}
          fieldLabels={{
            name: "Nama Alumni",
            university: "PTN Diterima",
            major: "Jurusan",
            graduationYear: "Tahun Lulus",
            quote: "Isi Testimoni",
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
                title="Edit testimoni"
                className="cursor-pointer rounded-lg border border-line/60 bg-white/70 p-1.5 text-muted transition hover:bg-white hover:text-brand-600"
              >
                <Icon name="edit" className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                title="Hapus testimoni"
                className="cursor-pointer rounded-lg border border-line/60 bg-white/70 p-1.5 text-muted transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Icon name="trash" className="size-3.5" />
              </button>
            </div>
          )}
          exportFileName="testimoni-alumni-sahabat-alfary"
        />
      )}

      <GlassModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Testimoni Alumni" : "Tambah Testimoni Alumni"}
        subtitle="Isi data alumni, PTN tujuan, jurusan, dan kutipan testimoni."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Nama Alumni *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Rina Oktavia"
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">PTN Diterima</label>
              <input
                type="text"
                maxLength={150}
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="Contoh: Universitas Indonesia"
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Jurusan</label>
              <input
                type="text"
                maxLength={150}
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder="Contoh: Ilmu Komputer"
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Tahun Lulus (Opsional)</label>
              <input
                type="number"
                min={2000}
                max={2100}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="Contoh: 2026"
                className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Isi Testimoni (Quote) *</label>
            <textarea
              required
              rows={3}
              maxLength={1000}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Berkat Sahabat Alfary, saya bisa tembus UI di percobaan pertama!"
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-ink">Foto / Avatar Alumni (Opsional)</label>
            <div className="flex flex-wrap items-center gap-3">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={name || "Pratinjau foto alumni"}
                  className="size-14 shrink-0 rounded-full object-cover border-2 border-brand-200 bg-white shadow-xs"
                />
              ) : (
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700 border border-brand-200/80">
                  {(name.trim() || "AL").slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100">
                    <Icon name="upload" className="size-3.5" />
                    {uploading ? "Mengunggah..." : avatarUrl ? "Ganti Foto" : "Unggah Foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleAvatarUpload(e)}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                  {avatarUrl ? (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl("")}
                      className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Hapus Foto
                    </button>
                  ) : null}
                </div>
                <span className="text-[11px] text-muted">
                  Format: JPG, PNG, WEBP (maks. 10 MB) atau tempel URL foto di bawah
                </span>
              </div>
            </div>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full rounded-xl border border-line/70 bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-4 rounded border-line text-brand-600 focus:ring-brand-500"
            />
            Tampilkan aktif di aplikasi Mobile
          </label>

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
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Testimoni"}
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
        title="Hapus Testimoni Alumni?"
        message={`Testimoni dari "${deleteTarget?.name || ""}" akan dihapus permanen dari daftar dan tidak lagi muncul di aplikasi mobile.`}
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
        title={toggleTarget?.isActive ? "Nonaktifkan Testimoni?" : "Aktifkan Testimoni?"}
        message={
          toggleTarget?.isActive
            ? `Testimoni dari "${toggleTarget?.name || ""}" akan disembunyikan dari aplikasi mobile.`
            : `Testimoni dari "${toggleTarget?.name || ""}" akan ditampilkan aktif di aplikasi mobile.`
        }
        confirmLabel={toggleTarget?.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
        confirmVariant={toggleTarget?.isActive ? "warning" : "brand"}
      />
    </div>
  );
}
