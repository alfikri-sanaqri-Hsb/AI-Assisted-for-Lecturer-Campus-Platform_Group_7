"use client";

import { useState, useEffect } from "react";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { questionBankService } from "@/services";
import { uploadFile } from "@/lib/api/upload";
import { MOCK_IDENTITIES, ACTIVE_MOCK_MENTOR } from "@/config/mock-identities";
import type { ContentStatus, QuestionBankItem, QuestionDifficulty } from "@/types";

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

function fromExistingQuestion(q: QuestionBankItem): DraftQuestionRow {
  const byKey = new Map(q.options.map((o) => [o.key.toUpperCase(), o.text]));
  const isShort =
    q.questionType === "short_answer" ||
    (Array.isArray(q.shortAnswers) && q.shortAnswers.length > 0) ||
    q.options.length === 0 ||
    (!byKey.get("B") && !byKey.get("C"));
  return {
    uid: `edit-${q.id}`,
    subtest: q.subtest || SUBTESTS[0],
    topic: q.topic || "",
    difficulty: q.difficulty || "Sedang",
    questionType: isShort ? "short_answer" : "multiple_choice",
    questionText: q.questionText || "",
    imageUrl: q.imageUrl || "",
    optA: byKey.get("A") || "",
    optB: byKey.get("B") || "",
    optC: byKey.get("C") || "",
    optD: byKey.get("D") || "",
    optE: byKey.get("E") || "",
    correctAnswer: q.correctAnswer || "A",
    shortAnswer: isShort
      ? (q.shortAnswers && q.shortAnswers.length > 0 ? q.shortAnswers.join(", ") : byKey.get("A") || "")
      : "",
    explanation: q.explanation || "",
  };
}

export function BatchQuestionModal({
  isOpen,
  onClose,
  role,
  editingQuestion,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  role: "admin" | "mentor";
  editingQuestion?: QuestionBankItem | null;
  onSaved: () => Promise<void> | void;
}) {
  const [rows, setRows] = useState<DraftQuestionRow[]>([createEmptyRow(1)]);
  const [saving, setSaving] = useState(false);
  const [uploadingUid, setUploadingUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ContentStatus>("DRAFT");
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      if (editingQuestion) {
        setRows([fromExistingQuestion(editingQuestion)]);
        setStatus(editingQuestion.status || "DRAFT");
        setIsPremium(Boolean(editingQuestion.isPremium));
      } else {
        setRows([createEmptyRow(1)]);
        setStatus(role === "admin" ? "PUBLISHED" : "DRAFT");
        setIsPremium(false);
      }
      setError(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingQuestion, role]);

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
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran gambar melebihi batas maksimal 10 MB.");
      return;
    }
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

  const handleRequestClose = () => {
    if (saving) return;
    onClose();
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
      if (
        r.questionType === "multiple_choice" &&
        (!r.optA.trim() || !r.optB.trim() || !r.optC.trim() || !r.optD.trim())
      ) {
        setError(`Soal #${i + 1}: Opsi A, B, C, dan D wajib diisi untuk Pilihan Ganda.`);
        return;
      }
      if (r.questionType === "short_answer" && !r.shortAnswer.trim()) {
        setError(`Soal #${i + 1}: Kunci jawaban esai / isian singkat wajib diisi.`);
        return;
      }
    }

    setSaving(true);
    try {
      const authorId = role === "admin" ? MOCK_IDENTITIES.admin.id : ACTIVE_MOCK_MENTOR.id;
      const authorName = role === "admin" ? MOCK_IDENTITIES.admin.name : ACTIVE_MOCK_MENTOR.name;

      if (editingQuestion) {
        const r = rows[0];
        const updatePayload: Partial<QuestionBankItem> & Record<string, unknown> = {
          subtest: r.subtest,
          topic: r.topic.trim() || r.subtest,
          difficulty: r.difficulty,
          questionText: r.questionText.trim(),
          imageUrl: r.imageUrl || undefined,
          explanation: r.explanation.trim() || "-",
          questionType: r.questionType,
          isPremium,
        };
        if (r.questionType === "multiple_choice") {
          updatePayload.options = [
            { key: "A", text: r.optA.trim() },
            { key: "B", text: r.optB.trim() },
            { key: "C", text: r.optC.trim() },
            { key: "D", text: r.optD.trim() },
            ...(r.optE.trim() ? [{ key: "E" as const, text: r.optE.trim() }] : []),
          ];
          updatePayload.correctAnswer = r.correctAnswer;
        } else {
          updatePayload.shortAnswers = r.shortAnswer
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }

        await questionBankService.updateQuestionContent(
          editingQuestion.id,
          updatePayload,
          role,
          role === "mentor" ? ACTIVE_MOCK_MENTOR.id : undefined,
        );

        if (role === "admin" && status !== editingQuestion.status) {
          if (status === "APPROVED") {
            await questionBankService.approveQuestion(editingQuestion.id, authorName);
          } else if (status === "PUBLISHED") {
            await questionBankService.publishQuestion(editingQuestion.id, authorName);
          } else if (status === "DEACTIVATED") {
            await questionBankService.deactivateQuestion(editingQuestion.id, authorName, "Dinonaktifkan Admin.");
          }
        }
      } else {
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          const createPayload: Omit<QuestionBankItem, "id" | "history" | "createdAt" | "updatedAt" | "duplicateFlag"> & Record<string, unknown> = {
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
                : [],
            correctAnswer: r.questionType === "multiple_choice" ? r.correctAnswer : "A",
            explanation: r.explanation.trim() || "-",
            authorId,
            authorName,
            status,
            isActive: status === "PUBLISHED",
            isPremium,
            questionType: r.questionType,
            ...(r.questionType === "short_answer"
              ? {
                  shortAnswers: r.shortAnswer
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }
              : {}),
          };
          await questionBankService.createQuestion(createPayload, role);
        }
      }

      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan soal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={handleRequestClose}
      title={editingQuestion ? `Edit Soal: ${editingQuestion.code}` : "Tambah Soal & Unggah Gambar"}
      subtitle="Mendukung Pilihan Ganda (A–E) maupun Esai / Isian Singkat, serta unggah gambar ke Cloudinary."
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmitAll} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50/60 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink">Status:</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-ink ring-1 ring-line focus:outline-none"
              >
                <option value="DRAFT">Draf (DRAFT)</option>
                {role === "admin" ? (
                  <>
                    <option value="APPROVED">Disetujui (APPROVED)</option>
                    <option value="PUBLISHED">Diterbitkan (PUBLISHED)</option>
                    {editingQuestion && <option value="DEACTIVATED">Dinonaktifkan (DEACTIVATED)</option>}
                  </>
                ) : (
                  <option value="SUBMITTED">Ajukan Verifikasi (SUBMITTED)</option>
                )}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink">Paket:</span>
              <select
                value={isPremium ? "premium" : "free"}
                onChange={(e) => setIsPremium(e.target.value === "premium")}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-ink ring-1 ring-line focus:outline-none"
              >
                <option value="free">Gratis (Free)</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>
          {!editingQuestion && (
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer"
            >
              <Icon name="plus" className="size-3.5" />
              <span>Tambah Baris Soal ({rows.length})</span>
            </button>
          )}
        </div>

        <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1 scrollbar-thin">
          {rows.map((row, idx) => (
            <div key={row.uid} className="rounded-2xl bg-white/75 p-4 ring-1 ring-line/60 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-brand-700">
                  {editingQuestion ? editingQuestion.code : `Soal #${idx + 1}`}
                </span>
                <div className="flex items-center gap-2">
                  {/* Toggle Pilihan Ganda vs Esai */}
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => updateRow(row.uid, { questionType: "multiple_choice" })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        row.questionType === "multiple_choice"
                          ? "bg-white text-brand-700 shadow-xs"
                          : "text-muted"
                      }`}
                    >
                      Pilihan Ganda (A–E)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateRow(row.uid, { questionType: "short_answer" })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        row.questionType === "short_answer"
                          ? "bg-white text-brand-700 shadow-xs"
                          : "text-muted"
                      }`}
                    >
                      Esai / Isian Singkat
                    </button>
                  </div>
                  {!editingQuestion && rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(row.uid)}
                      className="text-rose-600 hover:underline font-medium cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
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

              {/* Upload Gambar Soal (Cloudinary) */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer">
                    <Icon name="image" className="size-3.5" />
                    <span>{uploadingUid === row.uid ? "Mengunggah..." : "Unggah Gambar Soal (Opsional)"}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleUploadImage(row.uid, e.target.files?.[0])}
                    />
                  </label>
                  <span className="text-[11px] text-muted">
                    Format: JPG, JPEG, PNG, WEBP · Maks. 10 MB
                  </span>
                </div>
                {row.imageUrl && (
                  <div className="flex items-center gap-2 pt-1">
                    <img src={row.imageUrl} alt="Preview" className="h-12 w-16 rounded-lg object-cover ring-1 ring-line bg-white" />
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

              {/* Pilihan Ganda A-E vs Esai/Isian Singkat */}
              {row.questionType === "multiple_choice" ? (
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
              ) : (
                <div>
                  <label className="block font-semibold text-ink mb-1">
                    Kunci Jawaban Esai / Isian Singkat * (pisahkan koma jika lebih dari 1 variasi)
                  </label>
                  <input
                    type="text"
                    value={row.shortAnswer}
                    onChange={(e) => updateRow(row.uid, { shortAnswer: e.target.value })}
                    placeholder="Contoh: 42, empat puluh dua"
                    className="w-full rounded-xl bg-white px-3 py-2 ring-1 ring-line/80"
                  />
                </div>
              )}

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
            onClick={handleRequestClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-muted hover:bg-slate-100 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || !!uploadingUid}
            className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving
              ? "Menyimpan..."
              : editingQuestion
                ? "Simpan Perubahan"
                : `Simpan ${rows.length} Soal`}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
