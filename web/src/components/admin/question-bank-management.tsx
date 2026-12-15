"use client";

import { useState, useEffect, type FormEvent } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import {
  ContentStatusBadge,
  contentStatusFilterOptions,
  contentStatusLabel,
} from "@/components/ui/data-table/content-status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { BatchQuestionModal } from "@/components/shared/batch-question-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { questionBankService } from "@/services";
import { MOCK_IDENTITIES } from "@/config/mock-identities";
import type { QuestionBankItem, QuestionDifficulty, ContentStatus } from "@/types";
import type { ColumnDef, FormField } from "@/components/ui/data-table/types";

const ADMIN_NAME = MOCK_IDENTITIES.admin.name;

export function AdminQuestionBankManagement() {
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Aksi terkunci per baris (id soal), galat/sukses tampil di atas tabel.
  const { run, isPending, notice, dismiss } = useActionRunner();

  // Modal Penolakan
  const [rejectItem, setRejectItem] = useState<QuestionBankItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  // Modal Detail Lengkap Soal (Teks, Opsi A-E, Pembahasan, Status Duplikasi)
  const [viewDetailItem, setViewDetailItem] = useState<QuestionBankItem | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    item: QuestionBankItem;
    action: "publish" | "deactivate";
  } | null>(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionBankItem | null>(null);

  const loadData = async () => {
    try {
      const data = await questionBankService.getAllQuestions();
      setQuestions(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Bank soal gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleApprove = (item: QuestionBankItem) =>
    run(
      item.id,
      async () => {
        await questionBankService.approveQuestion(item.id, ADMIN_NAME);
        await loadData();
      },
      { successMessage: `Soal ${item.code} disetujui.` }
    );

  const handlePublish = (item: QuestionBankItem) =>
    run(
      item.id,
      async () => {
        await questionBankService.publishQuestion(item.id, ADMIN_NAME);
        await loadData();
      },
      { successMessage: `Soal ${item.code} diterbitkan ke aplikasi.` }
    );

  const handleDeactivate = (item: QuestionBankItem) =>
    run(
      item.id,
      async () => {
        await questionBankService.deactivateQuestion(
          item.id,
          ADMIN_NAME,
          "Dinonaktifkan sementara dari Bank Soal aktif oleh Admin."
        );
        await loadData();
      },
      { successMessage: `Soal ${item.code} dinonaktifkan.` }
    );

  const openRejectModal = (item: QuestionBankItem) => {
    setRejectItem(item);
    setRejectionReason("");
    setRejectError(null);
  };

  const isRejecting = rejectItem ? isPending(rejectItem.id) : false;

  const closeRejectModal = () => {
    if (isRejecting) return;
    setRejectItem(null);
    setRejectError(null);
  };

  const handleConfirmReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectItem) return;

    const reason = rejectionReason.trim();
    if (!reason) {
      setRejectError("Alasan penolakan wajib diisi.");
      return;
    }

    const target = rejectItem;
    setRejectError(null);

    // Galat ditampilkan di dalam modal (report: "none"), bukan di balik overlay.
    const result = await run(
      target.id,
      async () => {
        await questionBankService.rejectQuestion(target.id, ADMIN_NAME, reason);
        await loadData();
      },
      {
        report: "none",
        successMessage: `Soal ${target.code} ditolak dan dikembalikan ke mentor.`,
      }
    );

    if (result.ok) {
      setRejectItem(null);
      setRejectionReason("");
    } else {
      setRejectError(result.error);
    }
  };

  const questionFormFields: FormField[] = [
    { name: "code", label: "Kode Butir Soal", type: "text", required: true, placeholder: "Contoh: SOAL-PK-011" },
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
      defaultValue: "Pengetahuan Kuantitatif (PK)",
    },
    { name: "topic", label: "Topik / Bab Materi", type: "text", required: true, placeholder: "Contoh: Fungsi Polinomial & Sisa Bagi" },
    {
      name: "difficulty",
      label: "Tingkat Kesulitan",
      type: "select",
      required: true,
      options: [
        { label: "Mudah", value: "Mudah" },
        { label: "Sedang", value: "Sedang" },
        { label: "Sulit", value: "Sulit" },
      ],
      defaultValue: "Sedang",
    },
    { name: "questionText", label: "Narasi Naskah Soal", type: "textarea", required: true, placeholder: "Tuliskan naskah butir soal secara lengkap..." },
    { name: "optA", label: "Pilihan Jawaban A", type: "text", required: true, placeholder: "Teks opsi A" },
    { name: "optB", label: "Pilihan Jawaban B", type: "text", required: true, placeholder: "Teks opsi B" },
    { name: "optC", label: "Pilihan Jawaban C", type: "text", required: true, placeholder: "Teks opsi C" },
    { name: "optD", label: "Pilihan Jawaban D", type: "text", required: true, placeholder: "Teks opsi D" },
    { name: "optE", label: "Pilihan Jawaban E", type: "text", required: true, placeholder: "Teks opsi E" },
    {
      name: "correctAnswer",
      label: "Kunci Jawaban Benar",
      type: "select",
      required: true,
      options: [
        { label: "A", value: "A" },
        { label: "B", value: "B" },
        { label: "C", value: "C" },
        { label: "D", value: "D" },
        { label: "E", value: "E" },
      ],
      defaultValue: "A",
    },
    { name: "explanation", label: "Pembahasan & Analisis Solusi", type: "textarea", required: true, placeholder: "Langkah penyelesaian lengkap..." },
    {
      name: "status",
      label: "Status Awal",
      type: "select",
      required: true,
      options: [
        { label: "Simpan sebagai Draf (DRAFT)", value: "DRAFT" },
        { label: "Masuk Antrean Verifikasi (SUBMITTED)", value: "SUBMITTED" },
      ],
      defaultValue: "DRAFT",
    },
  ];

  const handleCreateQuestion = async (newFields: Record<string, string | number>) => {
    await questionBankService.createQuestion(
      {
        code: String(newFields.code),
        subtest: String(newFields.subtest),
        topic: String(newFields.topic),
        difficulty: (newFields.difficulty as QuestionDifficulty) || "Sedang",
        questionText: String(newFields.questionText),
        options: [
          { key: "A", text: String(newFields.optA || "Opsi A") },
          { key: "B", text: String(newFields.optB || "Opsi B") },
          { key: "C", text: String(newFields.optC || "Opsi C") },
          { key: "D", text: String(newFields.optD || "Opsi D") },
          { key: "E", text: String(newFields.optE || "Opsi E") },
        ],
        correctAnswer: (newFields.correctAnswer as "A" | "B" | "C" | "D" | "E") || "A",
        explanation: String(newFields.explanation),
        authorId: MOCK_IDENTITIES.admin.id,
        authorName: ADMIN_NAME,
        status: (newFields.status as ContentStatus) || "DRAFT",
        isActive: true,
      },
      "admin"
    );
    await loadData();
  };

  const handleUpdateQuestion = async (id: string | number, values: Record<string, string | number>) => {
    await questionBankService.updateQuestionContent(
      String(id),
      {
        code: String(values.code),
        subtest: String(values.subtest),
        topic: String(values.topic),
        difficulty: (values.difficulty as QuestionDifficulty) || "Sedang",
        questionText: String(values.questionText),
        options: [
          { key: "A", text: String(values.optA || "Opsi A") },
          { key: "B", text: String(values.optB || "Opsi B") },
          { key: "C", text: String(values.optC || "Opsi C") },
          { key: "D", text: String(values.optD || "Opsi D") },
          { key: "E", text: String(values.optE || "Opsi E") },
        ],
        correctAnswer: (values.correctAnswer as "A" | "B" | "C" | "D" | "E") || "A",
        explanation: String(values.explanation),
        status: values.status as ContentStatus | undefined,
      },
      "admin"
    );
    await loadData();
  };

  const handleDeleteQuestion = async (id: string | number) => {
    await questionBankService.deleteQuestion(String(id), "admin");
    await loadData();
  };

  const columns: ColumnDef<QuestionBankItem>[] = [
    {
      key: "code",
      header: "Kode & Subtes",
      sortable: true,
      render: (row) => (
        <div>
          <span className="font-bold text-ink">{row.code}</span>
          <p className="text-xs text-brand-600 font-medium">{row.subtest}</p>
        </div>
      ),
    },
    {
      key: "topic",
      header: "Topik & Narasi Soal",
      sortable: true,
      render: (row) => (
        <div className="max-w-md">
          <p className="font-semibold text-ink line-clamp-1">{row.topic}</p>
          <p className="text-xs text-muted line-clamp-2 mt-0.5">{row.questionText}</p>
        </div>
      ),
    },
    {
      key: "difficulty",
      header: "Tingkat",
      sortable: true,
      render: (row) => (
        <span
          className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold ${
            row.difficulty === "Mudah"
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : row.difficulty === "Sedang"
              ? "bg-amber-50 text-amber-700 border border-amber-200"
              : "bg-rose-50 text-rose-700 border border-rose-200"
          }`}
        >
          {row.difficulty}
        </span>
      ),
    },
    {
      key: "authorName",
      header: "Penyusun",
      sortable: true,
      render: (row) => <span className="font-medium text-xs text-ink">{row.authorName}</span>,
    },
    {
      key: "duplicateFlag",
      header: "Cek Duplikasi",
      render: (row) => {
        if (!row.duplicateFlag) return <span className="text-muted text-xs">-</span>;
        if (row.duplicateFlag.isDuplicate) {
          return (
            <span
              title={row.duplicateFlag.reason}
              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200 animate-pulse"
            >
              ⚠️ {row.duplicateFlag.similarityScore}% Mirip
            </span>
          );
        }
        return (
          <span
            title={row.duplicateFlag.reason}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200"
          >
            ✓ Unik ({row.duplicateFlag.similarityScore}%)
          </span>
        );
      },
    },
    {
      key: "isPremium",
      header: "Paket",
      sortable: true,
      render: (row) => (
        <span
          className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold border ${
            row.isPremium
              ? "bg-amber-50 text-amber-700 border-amber-200"
              : "bg-sky-50 text-sky-700 border-sky-200"
          }`}
        >
          {row.isPremium ? "Premium" : "Gratis"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      exportValue: (row) => contentStatusLabel(row.status),
      render: (row) => <ContentStatusBadge status={row.status} />,
    },
  ];

  if (loadError) return <ErrorState message={loadError} onRetry={() => { setLoadError(null); void loadData(); }} />;
  if (loading) {
    return <div className="p-8 text-center text-sm text-muted">Memuat data Bank Soal...</div>;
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
            setEditingQuestion(null);
            setBatchModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-600 transition-colors cursor-pointer"
        >
          <Icon name="plus" className="size-4" />
          <span>Tambah Soal &amp; Gambar</span>
        </button>
      </div>

      <DataTable<QuestionBankItem>
        title="Repositori & Kurasi Bank Soal UTBK-SNBT"
        description="Periksa butir soal yang diajukan mentor, evaluasi kunci jawaban dan analisis duplikasi, setujui, terbitkan, atau tolak dengan catatan perbaikan."
        columns={columns}
        data={questions}
        onRefresh={loadData}
        searchPlaceholder="Cari kode soal, topik, subtes, atau narasi..."
        searchKeys={["code", "subtest", "topic", "questionText", "authorName"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: contentStatusFilterOptions([
              "PUBLISHED",
              "SUBMITTED",
              "APPROVED",
              "DRAFT",
              "REJECTED",
              "DEACTIVATED",
            ]),
          },
          {
            key: "difficulty",
            label: "Tingkat Kesulitan",
            options: [
              { label: "Mudah", value: "Mudah" },
              { label: "Sedang", value: "Sedang" },
              { label: "Sulit", value: "Sulit" },
            ],
          },
        ]}
        onDelete={handleDeleteQuestion}
        onItemDelete={handleDeleteQuestion}
        capabilities={{ create: false, edit: false, delete: true }}
        customRowActions={(item) => {
          const busy = isPending(item.id);
          return (
            <div className="flex items-center gap-1 mr-1">
              {/* Tombol Info Butir Soal */}
              <button
                type="button"
                onClick={() => setViewDetailItem(item)}
                title="Lihat Info & Kunci Soal"
                className="grid size-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50 transition-colors"
              >
                <Icon name="info" className="size-4" />
              </button>

              {/* Tombol Edit Soal & Status */}
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(item);
                  setBatchModalOpen(true);
                }}
                title="Edit Soal, Gambar & Status"
                className="grid size-8 place-items-center rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
              >
                <Icon name="edit" className="size-4" />
              </button>

              {item.status === "SUBMITTED" && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleApprove(item)}
                    disabled={busy}
                    aria-busy={busy || undefined}
                    title="Setujui Soal"
                    className="grid size-8 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon name="check" className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openRejectModal(item)}
                    disabled={busy}
                    aria-busy={busy || undefined}
                    title="Tolak Soal dengan Alasan"
                    className="grid size-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon name="close" className="size-4" />
                  </button>
                </>
              )}

              {(item.status === "APPROVED" || item.status === "DEACTIVATED" || item.status === "REJECTED") && (
                <button
                  type="button"
                  onClick={() => setStatusConfirm({ item, action: "publish" })}
                  disabled={busy}
                  aria-busy={busy || undefined}
                  title="Terbitkan ke Aplikasi"
                  className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-1 text-xs font-semibold border border-emerald-200 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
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
                  aria-busy={busy || undefined}
                  title="Nonaktifkan Soal (Tanpa Mengubah Naskah Asli)"
                  className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 px-2 py-1 text-xs font-semibold border border-line transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Icon name="trash" className="size-3" />
                  <span>Nonaktifkan</span>
                </button>
              )}
            </div>
          );
        }}
        exportFileName="bank-soal-admin"
      />

      <BatchQuestionModal
        isOpen={batchModalOpen}
        onClose={() => {
          setBatchModalOpen(false);
          setEditingQuestion(null);
        }}
        role="admin"
        editingQuestion={editingQuestion}
        onSaved={loadData}
      />

      {/* Modal Telaah Rinci Butir Soal */}
      <GlassModal
        isOpen={!!viewDetailItem}
        onClose={() => setViewDetailItem(null)}
        title={`Telaah Soal: ${viewDetailItem?.code || ""}`}
        subtitle={`${viewDetailItem?.subtest || ""} • Topik: ${viewDetailItem?.topic || ""}`}
        maxWidth="max-w-2xl"
      >
        {viewDetailItem && (
          <div className="space-y-4 text-xs sm:text-sm">
            {/* Peringatan Duplikasi Jika Ada */}
            {viewDetailItem.duplicateFlag?.isDuplicate && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-rose-900 leading-relaxed">
                <p className="font-bold flex items-center gap-1.5">
                  <Icon name="alert" className="size-4 text-rose-600" />
                  <span>Peringatan Deteksi Duplikasi Konten:</span>
                </p>
                <p className="mt-1">{viewDetailItem.duplicateFlag.reason}</p>
                <p className="mt-1 text-[11px] font-semibold text-rose-700">
                  Keputusan Verifikasi: Admin wajib meneliti apakah butir soal ini memiliki kebaruan materi atau sekadar duplikasi dari naskah sebelumnya.
                </p>
              </div>
            )}

            {/* Narasi Soal */}
            <div className="rounded-xl border border-line/80 bg-white/70 p-4">
              <p className="font-bold text-muted text-xs uppercase tracking-wider mb-2">Narasi Soal:</p>
              <p className="text-ink leading-relaxed whitespace-pre-wrap">{viewDetailItem.questionText}</p>
              {viewDetailItem.imageUrl && (
                <div className="mt-3">
                  <img
                    src={viewDetailItem.imageUrl}
                    alt="Gambar pendukung soal"
                    className="max-h-56 rounded-xl object-contain ring-1 ring-line bg-white"
                  />
                </div>
              )}
            </div>

            {/* Pilihan Jawaban A-E atau Kunci Esai / Isian Singkat */}
            <div className="rounded-xl border border-line/80 bg-white/70 p-4 space-y-2">
              {viewDetailItem.questionType === "short_answer" ? (
                <>
                  <p className="font-bold text-muted text-xs uppercase tracking-wider mb-1">
                    Kunci Jawaban Esai / Isian Singkat:
                  </p>
                  <div className="rounded-lg bg-emerald-50/80 border border-emerald-300 p-3 font-semibold text-emerald-950">
                    {viewDetailItem.shortAnswers && viewDetailItem.shortAnswers.length > 0
                      ? viewDetailItem.shortAnswers.join(" / ")
                      : "Belum ada kunci jawaban"}
                  </div>
                </>
              ) : (
                <>
                  <p className="font-bold text-muted text-xs uppercase tracking-wider mb-1">Pilihan Jawaban:</p>
                  {viewDetailItem.options.map((opt) => {
                    const isCorrect = opt.key === viewDetailItem.correctAnswer;
                    return (
                      <div
                        key={opt.key}
                        className={`flex items-start gap-2.5 rounded-lg p-2.5 transition-colors ${
                          isCorrect
                            ? "bg-emerald-50/80 border border-emerald-300 font-semibold text-emerald-950"
                            : "bg-white/60 border border-line/60 text-ink"
                        }`}
                      >
                        <span className="font-bold shrink-0">{opt.key}.</span>
                        <span className="flex-1">{opt.text}</span>
                        {isCorrect && (
                          <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            Kunci Jawaban
                          </span>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {/* Pembahasan */}
            <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-4 leading-relaxed text-brand-950">
              <p className="font-bold text-xs uppercase tracking-wider mb-1 text-brand-700">
                Pembahasan & Trik Cepat:
              </p>
              <p className="whitespace-pre-wrap">{viewDetailItem.explanation}</p>
            </div>

            <div className="flex items-center justify-between border-t border-line/60 pt-4 text-xs text-muted">
              <span>Penyusun: <strong className="text-ink">{viewDetailItem.authorName}</strong></span>
              <button
                type="button"
                onClick={() => setViewDetailItem(null)}
                className="rounded-xl bg-brand-500 hover:bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Modal Tolak Soal */}
      <GlassModal
        isOpen={!!rejectItem}
        onClose={closeRejectModal}
        title={`Tolak Soal: ${rejectItem?.code || ""}`}
        subtitle="Berikan instruksi revisi yang jelas agar mentor dapat memperbaiki soal ini."
        closeOnBackdrop={false}
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label htmlFor="alasan-tolak-soal" className="block text-xs font-semibold text-ink mb-1.5">
              Alasan Penolakan Soal <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="alasan-tolak-soal"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              required
              rows={4}
              disabled={isRejecting}
              aria-invalid={rejectError ? true : undefined}
              aria-describedby={rejectError ? "alasan-tolak-soal-error" : undefined}
              placeholder="Contoh: Kunci jawaban pada opsi C memiliki ambiguitas dengan opsi B, perbaiki pengecoh kalimat atau tambahkan pembatas premis..."
              className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs sm:text-sm text-ink backdrop-blur-xs transition-colors focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 disabled:opacity-60"
            />
          </div>

          {rejectError && (
            <p
              id="alasan-tolak-soal-error"
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {rejectError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-line/60 pt-4">
            <button
              type="button"
              onClick={closeRejectModal}
              disabled={isRejecting}
              className="rounded-xl border border-line bg-white/80 px-4 py-2 text-xs font-semibold text-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isRejecting}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 px-5 py-2 text-xs font-semibold text-white shadow-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRejecting ? "Mengirim..." : "Kirim Penolakan ke Mentor"}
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
            ? "Terbitkan Butir Soal?"
            : "Nonaktifkan Butir Soal?"
        }
        message={
          statusConfirm?.action === "publish"
            ? `Soal ${statusConfirm?.item.code || ""} akan diterbitkan dan aktif digunakan pada latihan/tryout siswa.`
            : `Soal ${statusConfirm?.item.code || ""} akan dinonaktifkan sementara dari bank soal aktif.`
        }
        confirmLabel={
          statusConfirm?.action === "publish" ? "Ya, Terbitkan" : "Ya, Nonaktifkan"
        }
        confirmVariant={statusConfirm?.action === "publish" ? "brand" : "warning"}
      />
    </>
  );
}
