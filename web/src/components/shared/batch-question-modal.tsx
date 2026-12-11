"use client";

import { useState } from "react";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { questionBankService } from "@/services";
import { uploadFile } from "@/lib/api/upload";
import { MOCK_IDENTITIES, ACTIVE_MOCK_MENTOR } from "@/config/mock-identities";
import type { ContentStatus, QuestionDifficulty } from "@/types";

interface DraftQuestionRow {
  uid: string;
  subtest: string;
  topic: string;
  difficulty: QuestionDifficulty;
  questionType: "multiple_choice" | "short_answer";
  questionText: string;
  imageUrl: string;
  optA: string;
  optB: string;
  optC: string;
  optD: string;
  optE: string;
  correctAnswer: "A" | "B" | "C" | "D" | "E";
  shortAnswer: string;
  explanation: string;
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

function createEmptyRow(index: number): DraftQuestionRow {
  return {
    uid: `q-${Date.now()}-${index}`,
    subtest: SUBTESTS[0],
    topic: "",
    difficulty: "Sedang",
    questionType: "multiple_choice",
    questionText: "",
    imageUrl: "",
    optA: "",
    optB: "",
    optC: "",
    optD: "",
    optE: "",
    correctAnswer: "A",
    shortAnswer: "",
    explanation: "",
  };
}

export function BatchQuestionModal({
  isOpen,
  onClose,
  role,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  role: "admin" | "mentor";
  onSaved: () => Promise<void> | void;
}) {
  const [rows, setRows] = useState<DraftQuestionRow[]>([createEmptyRow(1)]);
  const [saving, setSaving] = useState(false);
  const [uploadingUid, setUploadingUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initialStatus, setInitialStatus] = useState<ContentStatus>(
    role === "admin" ? "PUBLISHED" : "DRAFT",
  );

  const updateRow = (uid: string, patch: Partial<DraftQuestionRow>) => {
    setRows((prev) => prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  };

  const addRow = () => {
    setRows((prev) => [...prev, createEmptyRow(prev.length + 1)]);
  };

  const removeRow = (uid: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.uid !== uid));
  };

  const handleUploadImage = async (uid: string, file?: File) => {
    if (!file) return;
    setUploadingUid(uid);
    setError(null);
    try {
      const uploaded = await uploadFile(file, "question");
      updateRow(uid, { imageUrl: uploaded.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah gambar soal.");
    } finally {
      setUploadingUid(null);
    }
  };

  const handleSubmitAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.questionText.trim()) {
        setError(`Soal #${i + 1}: Narasi soal wajib diisi.`);
        return;
      }
      if (r.questionType === "multiple_choice" && (!r.optA.trim() || !r.optB.trim() || !r.optC.trim() || !r.optD.trim())) {
        setError(`Soal #${i + 1}: Opsi A, B, C, dan D wajib diisi.`);
        return;
      }
    }

    setSaving(true);
    try {
      const authorId = role === "admin" ? MOCK_IDENTITIES.admin.id : ACTIVE_MOCK_MENTOR.id;
      const authorName = role === "admin" ? MOCK_IDENTITIES.admin.name : ACTIVE_MOCK_MENTOR.name;

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        await questionBankService.createQuestion(
          {
            code: `SOAL-${Date.now().toString().slice(-4)}-${i + 1}`,
            subtest: r.subtest,
            topic: r.topic.trim() || r.subtest,
            difficulty: r.difficulty,
            questionText: r.questionText.trim(),
            imageUrl: r.imageUrl || undefined,
            options:
              r.questionType === "multiple_choice"
                ? [
                    { key: "A", text: r.optA.trim() },
                    { key: "B", text: r.optB.trim() },
                    { key: "C", text: r.optC.trim() },
                    { key: "D", text: r.optD.trim() },
                    ...(r.optE.trim() ? [{ key: "E" as const, text: r.optE.trim() }] : []),
                  ]
                : [
                    { key: "A", text: r.shortAnswer.trim() || "Isian Singkat" },
                    { key: "B", text: "-" },
                    { key: "C", text: "-" },
                    { key: "D", text: "-" },
                  ],
            correctAnswer: r.questionType === "multiple_choice" ? r.correctAnswer : "A",
            explanation: r.explanation.trim() || "-",
            authorId,
            authorName,
            status: initialStatus,
            isActive: initialStatus === "PUBLISHED",
          },
          role,
        );
      }

      await onSaved();
      setRows([createEmptyRow(1)]);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan daftar soal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Tambah Banyak Soal & Unggah Gambar"
      subtitle="Susun satu atau beberapa butir soal sekaligus lengkap dengan opsi jawaban, pembahasan, dan gambar pendukung."
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmitAll} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50/60 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">Status Penyimpanan:</span>
            <select
              value={initialStatus}
              onChange={(e) => setInitialStatus(e.target.value as ContentStatus)}
              className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-ink ring-1 ring-line focus:outline-none"
            >
              <option value="DRAFT">Simpan sebagai Draf (DRAFT)</option>
              {role === "admin" ? (
                <option value="PUBLISHED">Langsung Terbitkan (PUBLISHED)</option>
              ) : (
                <option value="SUBMITTED">Ajukan Verifikasi (SUBMITTED)</option>
              )}
            </select>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer"
          >
            <Icon name="plus" className="size-3.5" />
            <span>Tambah Baris Soal ({rows.length})</span>
          </button>
        </div>

        <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1 scrollbar-thin">
          {rows.map((row, idx) => (
            <div key={row.uid} className="rounded-2xl bg-white/75 p-4 ring-1 ring-line/60 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-brand-700">Soal #{idx + 1}</span>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRow(row.uid)}
                    className="text-rose-600 hover:underline font-medium cursor-pointer"
                  >
                    Hapus Soal
                  </button>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <select
                  value={row.subtest}
                  onChange={(e) => updateRow(row.uid, { subtest: e.target.value })}
                  className="rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
                >
                  {SUBTESTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={row.topic}
                  onChange={(e) => updateRow(row.uid, { topic: e.target.value })}
                  placeholder="Topik / Bab soal"
                  className="rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
                />
                <select
                  value={row.difficulty}
                  onChange={(e) => updateRow(row.uid, { difficulty: e.target.value as QuestionDifficulty })}
                  className="rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
                >
                  <option value="Mudah">Mudah</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Sulit">Sulit</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={row.questionText}
                onChange={(e) => updateRow(row.uid, { questionText: e.target.value })}
                placeholder="Tuliskan narasi soal lengkap di sini..."
                className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
              />

              {/* Upload Gambar Soal (Opsional) */}
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer">
                  <Icon name="image" className="size-3.5" />
                  <span>{uploadingUid === row.uid ? "Mengunggah..." : "Unggah Gambar Soal (Opsional)"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleUploadImage(row.uid, e.target.files?.[0])}
                  />
                </label>
                {row.imageUrl && (
                  <div className="flex items-center gap-2">
                    <img src={row.imageUrl} alt="Preview" className="h-10 w-14 rounded-lg object-cover ring-1 ring-line" />
                    <button
                      type="button"
                      onClick={() => updateRow(row.uid, { imageUrl: "" })}
                      className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <input type="text" value={row.optA} onChange={(e) => updateRow(row.uid, { optA: e.target.value })} placeholder="Opsi A *" className="rounded-xl bg-white px-3 py-1.5 ring-1 ring-line/80" />
                <input type="text" value={row.optB} onChange={(e) => updateRow(row.uid, { optB: e.target.value })} placeholder="Opsi B *" className="rounded-xl bg-white px-3 py-1.5 ring-1 ring-line/80" />
                <input type="text" value={row.optC} onChange={(e) => updateRow(row.uid, { optC: e.target.value })} placeholder="Opsi C *" className="rounded-xl bg-white px-3 py-1.5 ring-1 ring-line/80" />
                <input type="text" value={row.optD} onChange={(e) => updateRow(row.uid, { optD: e.target.value })} placeholder="Opsi D *" className="rounded-xl bg-white px-3 py-1.5 ring-1 ring-line/80" />
                <input type="text" value={row.optE} onChange={(e) => updateRow(row.uid, { optE: e.target.value })} placeholder="Opsi E (Opsional)" className="rounded-xl bg-white px-3 py-1.5 ring-1 ring-line/80" />
                <select
                  value={row.correctAnswer}
                  onChange={(e) => updateRow(row.uid, { correctAnswer: e.target.value as DraftQuestionRow["correctAnswer"] })}
                  className="rounded-xl bg-white px-3 py-1.5 font-semibold ring-1 ring-line/80"
                >
                  <option value="A">Kunci Jawaban: A</option>
                  <option value="B">Kunci Jawaban: B</option>
                  <option value="C">Kunci Jawaban: C</option>
                  <option value="D">Kunci Jawaban: D</option>
                  <option value="E">Kunci Jawaban: E</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={row.explanation}
                onChange={(e) => updateRow(row.uid, { explanation: e.target.value })}
                placeholder="Pembahasan & langkah penyelesaian..."
                className="w-full rounded-xl bg-white px-3 py-1.5 ring-1 ring-line/80"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-muted hover:bg-slate-100 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : `Simpan ${rows.length} Soal`}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
