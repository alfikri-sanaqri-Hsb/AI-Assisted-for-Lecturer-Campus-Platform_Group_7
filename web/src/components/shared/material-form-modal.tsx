"use client";

import { useState, useEffect } from "react";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { uploadFile } from "@/lib/api/upload";
import type { ContentStatus, LearningMaterial, MaterialFormat } from "@/types";

const SUBTESTS = [
  "Penalaran Umum (PU)",
  "Pengetahuan Kuantitatif (PK)",
  "Pemahaman Bacaan & Menulis (PBM)",
  "Pengetahuan & Pemahaman Umum (PPU)",
  "Literasi Bahasa Indonesia",
  "Literasi Bahasa Inggris",
  "Penalaran Matematika (PM)",
];

const FORMATS: MaterialFormat[] = [
  "Modul Ringkasan",
  "Paket Latihan Soal",
  "Pembahasan Video",
  "E-Book Teori",
];

export interface MaterialFormPayload {
  title: string;
  subtest: string;
  format: MaterialFormat;
  summary: string;
  content: string;
  imageUrl?: string;
  isPremium: boolean;
  status: ContentStatus;
}

export function MaterialFormModal({
  isOpen,
  onClose,
  role,
  editing,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  role: "admin" | "mentor";
  editing: LearningMaterial | null;
  onSubmit: (payload: MaterialFormPayload, editingId?: string) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [subtest, setSubtest] = useState(SUBTESTS[0]);
  const [format, setFormat] = useState<MaterialFormat>("Modul Ringkasan");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [status, setStatus] = useState<ContentStatus>("DRAFT");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      if (editing) {
        setTitle(editing.title || "");
        setSubtest(editing.subtest || SUBTESTS[0]);
        setFormat(editing.format || "Modul Ringkasan");
        setSummary(editing.summary || "");
        setContent(editing.content || "");
        setImageUrl(editing.imageUrl || "");
        setIsPremium(Boolean(editing.isPremium));
        setStatus(editing.status || "DRAFT");
      } else {
        setTitle("");
        setSubtest(SUBTESTS[0]);
        setFormat("Modul Ringkasan");
        setSummary("");
        setContent("");
        setImageUrl("");
        setIsPremium(false);
        setStatus(role === "admin" ? "PUBLISHED" : "DRAFT");
      }
      setError(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, editing]);

  const handleImageUpload = async (file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran file melebihi batas maksimal 10 MB.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadFile(file, "material");
      setImageUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah gambar materi.");
    } finally {
      setUploading(false);
    }
  };

  const handleRequestClose = () => {
    if (saving) return;
    onClose();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !content.trim()) {
      setError("Judul, ringkasan, dan isi materi wajib diisi.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(
        {
          title: title.trim(),
          subtest,
          format,
          summary: summary.trim(),
          content: content.trim(),
          imageUrl: imageUrl.trim() || undefined,
          isPremium,
          status,
        },
        editing?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan materi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={handleRequestClose}
      title={editing ? `Edit Materi: ${editing.title}` : "Tambah Materi Pembelajaran"}
      subtitle="Lengkapi informasi materi, naskah lengkap, dan unggah gambar pendukung (Cloudinary)."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 font-medium text-rose-800 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        <div>
          <label className="block font-semibold text-ink mb-1">Judul Materi *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Konsep Dasar Penalaran Deduktif"
            className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-semibold text-ink mb-1">Mata Uji Subtes *</label>
            <select
              value={subtest}
              onChange={(e) => setSubtest(e.target.value)}
              className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
            >
              {SUBTESTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-ink mb-1">Format Modul *</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as MaterialFormat)}
              className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">Ringkasan Singkat *</label>
          <textarea
            rows={2}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Deskripsi singkat cakupan materi..."
            className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
          />
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">Isi / Naskah Materi Lengkap *</label>
          <textarea
            rows={5}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tuliskan isi materi, bab, contoh soal, dan penjelasan..."
            className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
          />
        </div>

        {/* Upload Gambar ke Cloudinary */}
        <div className="rounded-xl bg-brand-50/50 p-3 ring-1 ring-brand-100/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-ink">Gambar Pendukung Materi (Opsional)</span>
              <p className="text-[11px] text-muted">Format: JPG, JPEG, PNG, WEBP · Maks. 10 MB</p>
            </div>
            <label className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 font-semibold text-white hover:bg-brand-600 cursor-pointer transition-colors">
              <Icon name="upload" className="size-3.5" />
              <span>{uploading ? "Mengunggah..." : "Pilih & Unggah Gambar"}</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleImageUpload(e.target.files?.[0])}
              />
            </label>
          </div>
          {imageUrl && (
            <div className="flex items-center gap-3 pt-1">
              <img
                src={imageUrl}
                alt="Preview Materi"
                className="h-16 w-24 rounded-lg object-cover ring-1 ring-line bg-white"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] text-emerald-700 font-medium">{imageUrl}</p>
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="mt-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Hapus Gambar
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-semibold text-ink mb-1">Kategori Akses *</label>
            <select
              value={isPremium ? "premium" : "free"}
              onChange={(e) => setIsPremium(e.target.value === "premium")}
              className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
            >
              <option value="free">Gratis (Free)</option>
              <option value="premium">Premium</option>
            </select>
          </div>
          {role === "admin" && (
            <div>
              <label className="block font-semibold text-ink mb-1">Status Materi</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="w-full rounded-xl bg-white/85 px-3 py-2 ring-1 ring-line/80"
              >
                <option value="DRAFT">Draf (DRAFT)</option>
                <option value="APPROVED">Disetujui (APPROVED)</option>
                <option value="PUBLISHED">Diterbitkan (PUBLISHED)</option>
                <option value="DEACTIVATED">Dinonaktifkan (DEACTIVATED)</option>
              </select>
            </div>
          )}
        </div>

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
            disabled={saving || uploading}
            className="rounded-xl bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-600 cursor-pointer disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Materi"}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
