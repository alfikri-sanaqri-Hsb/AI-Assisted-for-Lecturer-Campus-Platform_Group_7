"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { BatchQuestionModal } from "@/components/shared/batch-question-modal";
import { usePopupNotice } from "@/components/ui/app-feedback-provider";
import { request as fetchApi } from "@/lib/api/http";
import { questionBankService } from "@/services";
import type { QuestionBankItem, TryoutPackage } from "@/types";

const OFFICIAL_UTBK_SUBTESTS = [
  "Penalaran Umum",
  "Pengetahuan dan Pemahaman Umum",
  "Pemahaman Bacaan dan Menulis",
  "Pengetahuan Kuantitatif",
  "Literasi dalam Bahasa Indonesia",
  "Literasi dalam Bahasa Inggris",
  "Penalaran Matematika",
] as const;

interface SubtestRow {
  id: number;
  name: string;
  durationMinutes: number;
  questionCount?: number;
  attachedQuestions?: number;
  publishedQuestions?: number;
}

interface RawQuestionWithSubtest {
  id: number | string;
  subtestId?: number | null;
  tryoutId?: number | null;
}

function pickNextUnusedSubtest(existing: SubtestRow[]): string {
  const used = new Set(existing.map((s) => s.name.trim().toLowerCase()));
  const next = OFFICIAL_UTBK_SUBTESTS.find((name) => !used.has(name.toLowerCase()));
  return next ?? OFFICIAL_UTBK_SUBTESTS[0];
}

function matchesSubtestName(questionSubtest: string | undefined, activeSubtestName: string): boolean {
  if (!questionSubtest || !activeSubtestName) return false;
  const a = questionSubtest.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim();
  const b = activeSubtestName.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim();
  return a === b || a.includes(b) || b.includes(a);
}

export function TryoutSubtestModal({
  tryout,
  onClose,
  onChanged,
}: {
  tryout: TryoutPackage | null;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
}) {
  const notify = usePopupNotice();
  const [subtests, setSubtests] = useState<SubtestRow[]>([]);
  const [allQuestions, setAllQuestions] = useState<QuestionBankItem[]>([]);
  const [questionSubtestMap, setQuestionSubtestMap] = useState<Record<number, number | null>>({});
  const [questionTryoutMap, setQuestionTryoutMap] = useState<Record<number, number | null>>({});
  const [selectedSubtestId, setSelectedSubtestId] = useState<number | null>(null);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<number[]>([]);
  const [newName, setNewName] = useState<string>(OFFICIAL_UTBK_SUBTESTS[0]);
  const [newDuration, setNewDuration] = useState("30");
  const [editingSubtestId, setEditingSubtestId] = useState<number | null>(null);
  const [editName, setEditName] = useState<string>(OFFICIAL_UTBK_SUBTESTS[0]);
  const [editDuration, setEditDuration] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [showAllBank, setShowAllBank] = useState(false);

  // Modal Tambah / Edit Soal langsung dari Kelola Subtes
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionBankItem | null>(null);

  const currentTryoutNumericId = tryout ? Number(tryout.id) : null;

  const loadSubtestsAndQuestions = useCallback(
    async (preferredSubtestId?: number | null) => {
      if (!tryout) return;
      setBusy(true);
      try {
        const [subs, qs, rawQs] = await Promise.all([
          fetchApi<SubtestRow[]>(`/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests`).catch(() => []),
          questionBankService.getAllQuestions(),
          fetchApi<RawQuestionWithSubtest[]>("/admin/questions?per_halaman=500").catch(() => []),
        ]);
        const list = Array.isArray(subs) ? subs : [];
        setSubtests(list);
        setAllQuestions(qs.filter((q) => q.status === "PUBLISHED"));
        setNewName(pickNextUnusedSubtest(list));

        const subMap: Record<number, number | null> = {};
        const toMap: Record<number, number | null> = {};
        if (Array.isArray(rawQs)) {
          for (const rq of rawQs) {
            const id = Number(rq.id);
            if (Number.isFinite(id)) {
              subMap[id] = rq.subtestId ? Number(rq.subtestId) : null;
              toMap[id] = rq.tryoutId ? Number(rq.tryoutId) : null;
            }
          }
        }
        setQuestionSubtestMap(subMap);
        setQuestionTryoutMap(toMap);

        const targetId =
          preferredSubtestId !== undefined
            ? preferredSubtestId
            : selectedSubtestId !== null && list.some((s) => s.id === selectedSubtestId)
              ? selectedSubtestId
              : list.length > 0
                ? list[0].id
                : null;

        setSelectedSubtestId(targetId);
        if (targetId !== null) {
          const attached = Object.entries(subMap)
            .filter(([, sid]) => sid === targetId)
            .map(([qid]) => Number(qid));
          setSelectedQuestionIds(Array.from(new Set(attached)));
        } else {
          setSelectedQuestionIds([]);
        }
      } catch (err) {
        const text = err instanceof Error ? err.message : "Gagal memuat subtes.";
        setMsg({ tone: "err", text });
        notify(text, "error");
      } finally {
        setBusy(false);
      }
    },
    [tryout, selectedSubtestId, notify],
  );

  useEffect(() => {
    if (!tryout) return;
    setMsg(null);
    setEditingSubtestId(null);
    setShowAllBank(false);
    const timer = window.setTimeout(() => {
      void loadSubtestsAndQuestions();
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tryout?.id]);

  const activeSubtest = useMemo(
    () => subtests.find((s) => s.id === selectedSubtestId) ?? null,
    [subtests, selectedSubtestId],
  );

  const handleSelectSubtest = (subId: number) => {
    setSelectedSubtestId(subId);
    const attached = Object.entries(questionSubtestMap)
      .filter(([, sid]) => sid === subId)
      .map(([qid]) => Number(qid));
    setSelectedQuestionIds(Array.from(new Set(attached)));
  };

  const handleAddSubtest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tryout || !newName) return;
    setBusy(true);
    setMsg(null);
    try {
      const created = await fetchApi<SubtestRow>(
        `/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests`,
        {
          method: "POST",
          body: { name: newName, durationMinutes: Math.round(Number(newDuration)) || 30 },
        },
      );
      const createdId = created && Number.isFinite(Number(created.id)) ? Number(created.id) : null;
      setNewDuration("30");
      setEditingSubtestId(null);
      // Auto-select subtes yang baru ditambahkan agar daftar soal langsung tampil
      await loadSubtestsAndQuestions(createdId ?? undefined);
      await onChanged();
      const text = `Subtes "${newName}" ditambahkan dan otomatis dipilih. Silakan centang soal di bawah lalu simpan.`;
      setMsg({ tone: "ok", text });
      notify(text, "success");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Gagal menambah subtes.";
      setMsg({ tone: "err", text });
      notify(text, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSubtest = async (subId: number) => {
    if (!tryout || !editName) return;
    setBusy(true);
    setMsg(null);
    try {
      await fetchApi(`/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests/${subId}`, {
        method: "PUT",
        body: { name: editName, durationMinutes: Math.round(Number(editDuration)) || 30 },
      });
      setEditingSubtestId(null);
      await loadSubtestsAndQuestions(subId);
      await onChanged();
      setMsg({ tone: "ok", text: "Subtes berhasil diperbarui." });
      notify(`Subtes "${editName}" berhasil diperbarui.`, "success");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Gagal memperbarui subtes.";
      setMsg({ tone: "err", text });
      notify(text, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSubtest = async (subId: number) => {
    if (!tryout) return;
    setBusy(true);
    setMsg(null);
    try {
      await fetchApi(`/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests/${subId}`, {
        method: "DELETE",
      });
      if (editingSubtestId === subId) setEditingSubtestId(null);
      const nextPreferred = selectedSubtestId === subId ? null : selectedSubtestId;
      await loadSubtestsAndQuestions(nextPreferred ?? undefined);
      await onChanged();
      setMsg({ tone: "ok", text: "Subtes berhasil dihapus." });
      notify("Subtes berhasil dihapus dari paket tryout.", "success");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Gagal menghapus subtes.";
      setMsg({ tone: "err", text });
      notify(text, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuestion = async (q: QuestionBankItem) => {
    setBusy(true);
    setMsg(null);
    try {
      await questionBankService.deleteQuestion(q.id, "admin");
      await loadSubtestsAndQuestions(selectedSubtestId);
      await onChanged();
      setMsg({ tone: "ok", text: `Soal ${q.code} berhasil dihapus.` });
      notify(`Soal ${q.code} berhasil dihapus.`, "success");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Gagal menghapus soal.";
      setMsg({ tone: "err", text });
      notify(text, "error");
    } finally {
      setBusy(false);
    }
  };

  const toggleQuestion = (qid: number) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qid) ? prev.filter((id) => id !== qid) : Array.from(new Set([...prev, qid])),
    );
  };

  const handleSaveQuestionsToSubtest = async () => {
    if (!tryout || !selectedSubtestId) return;
    setBusy(true);
    setMsg(null);
    try {
      // Pastikan daftar questionIds unik dan bebas dari soal milik tryout lain
      const uniqueIds = Array.from(new Set(selectedQuestionIds)).filter((qid) => {
        const ownerTryout = questionTryoutMap[qid];
        return ownerTryout === null || ownerTryout === undefined || ownerTryout === currentTryoutNumericId;
      });
      await fetchApi(
        `/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests/${selectedSubtestId}/questions`,
        {
          method: "PUT",
          body: { questionIds: uniqueIds },
        },
      );
      setEditingSubtestId(null);
      setNewDuration("30");
      await loadSubtestsAndQuestions(selectedSubtestId);
      await onChanged();
      const text = `Susunan ${uniqueIds.length} soal pada subtes "${activeSubtest?.name || ""}" berhasil disimpan! Anda dapat menambah subtes berikutnya atau klik Selesai.`;
      setMsg({ tone: "ok", text });
      notify(text, "success");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Gagal menyimpan soal ke subtes.";
      setMsg({ tone: "err", text });
      notify(text, "error");
    } finally {
      setBusy(false);
    }
  };

  // Urutkan soal: 1) sudah terpasang/tercentang di subtes aktif paling atas, 2) sesuai subtes aktif, 3) lainnya
  const displayedQuestions = useMemo(() => {
    const activeName = activeSubtest?.name || "";
    const list = allQuestions.filter((q) => {
      const qid = Number(q.id);
      if (selectedQuestionIds.includes(qid)) return true;
      if (showAllBank || !activeName) return true;
      return matchesSubtestName(q.subtest, activeName);
    });

    return [...list].sort((a, b) => {
      const aId = Number(a.id);
      const bId = Number(b.id);
      const aChecked = selectedQuestionIds.includes(aId) ? 0 : 1;
      const bChecked = selectedQuestionIds.includes(bId) ? 0 : 1;
      if (aChecked !== bChecked) return aChecked - bChecked;

      const aOtherTryout =
        questionTryoutMap[aId] !== null &&
        questionTryoutMap[aId] !== undefined &&
        questionTryoutMap[aId] !== currentTryoutNumericId
          ? 1
          : 0;
      const bOtherTryout =
        questionTryoutMap[bId] !== null &&
        questionTryoutMap[bId] !== undefined &&
        questionTryoutMap[bId] !== currentTryoutNumericId
          ? 1
          : 0;
      if (aOtherTryout !== bOtherTryout) return aOtherTryout - bOtherTryout;

      const aMatch = matchesSubtestName(a.subtest, activeName) ? 0 : 1;
      const bMatch = matchesSubtestName(b.subtest, activeName) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;

      return bId - aId;
    });
  }, [allQuestions, activeSubtest, selectedQuestionIds, showAllBank, questionTryoutMap, currentTryoutNumericId]);

  const attachedCountInActive = selectedQuestionIds.length;

  return (
    <>
      <GlassModal
        isOpen={!!tryout}
        onClose={onClose}
        title={`Kelola Subtes & Soal: ${tryout?.title || ""}`}
        subtitle="Pilih 7 subtes resmi UTBK-SNBT, atur durasi, serta tambah, edit, hapus, dan susun soal terbit."
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4 text-xs">
          {msg && (
            <div
              className={`rounded-xl px-3.5 py-2.5 font-medium ${
                msg.tone === "ok"
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                  : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
              }`}
            >
              {msg.text}
            </div>
          )}

          {/* Tambah Subtes Baru (Pilihan Tetap 7 Subtes Resmi UTBK) */}
          <form onSubmit={handleAddSubtest} className="flex flex-wrap items-end gap-2 rounded-xl bg-brand-50/60 p-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block font-semibold text-ink mb-1">Pilih Subtes Resmi UTBK-SNBT (7 Subtes)</label>
              <select
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg bg-white px-3 py-1.5 ring-1 ring-line/80"
              >
                {OFFICIAL_UTBK_SUBTESTS.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
            <div className="w-28">
              <label className="block font-semibold text-ink mb-1">Durasi (mnt)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                className="w-full rounded-lg bg-white px-3 py-1.5 ring-1 ring-line/80"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 font-semibold text-white hover:bg-brand-600 cursor-pointer disabled:opacity-50"
            >
              <Icon name="plus" className="size-3.5" />
              <span>Tambah Subtes</span>
            </button>
          </form>

          {/* Daftar Subtes (CRUD: Pilih, Edit, Hapus) */}
          <div className="space-y-2">
            <p className="font-bold text-ink">Daftar Subtes ({subtests.length}):</p>
            {subtests.length === 0 ? (
              <p className="text-muted py-3 text-center">Belum ada subtes pada paket tryout ini. Tambahkan subtes di atas.</p>
            ) : (
              <div className="space-y-1.5">
                {subtests.map((s) => (
                  <div
                    key={s.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors ${
                      selectedSubtestId === s.id
                        ? "bg-brand-50 ring-1 ring-brand-300"
                        : "bg-white/80 ring-1 ring-line/60"
                    }`}
                  >
                    {editingSubtestId === s.id ? (
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <select
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 min-w-[160px] rounded-lg bg-white px-2.5 py-1 ring-1 ring-line"
                        >
                          {OFFICIAL_UTBK_SUBTESTS.map((sub) => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={5}
                          max={180}
                          value={editDuration}
                          onChange={(e) => setEditDuration(e.target.value)}
                          className="w-20 rounded-lg bg-white px-2 py-1 ring-1 ring-line"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateSubtest(s.id)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSubtestId(null)}
                          className="rounded-lg px-2 py-1 text-muted hover:bg-slate-100 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSelectSubtest(s.id)}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <p className="font-semibold text-ink">
                            {s.name}{" "}
                            <span className="font-normal text-muted">({s.durationMinutes} mnt)</span>
                          </p>
                          <p className="text-[11px] text-brand-700">
                            {s.publishedQuestions ?? s.attachedQuestions ?? 0} soal terpasang
                          </p>
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              // Pilih subtes ini juga agar panel daftar soal langsung muncul saat mode Edit
                              handleSelectSubtest(s.id);
                              setEditingSubtestId(s.id);
                              setEditName(s.name);
                              setEditDuration(String(s.durationMinutes));
                            }}
                            title="Edit Subtes & Kelola Soalnya"
                            className="grid size-7 place-items-center rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                          >
                            <Icon name="edit" className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteSubtest(s.id)}
                            title="Hapus Subtes"
                            className="grid size-7 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                          >
                            <Icon name="trash" className="size-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Daftar Soal PUBLISHED untuk Subtes Terpilih */}
          {selectedSubtestId !== null && (
            <div className="space-y-2.5 border-t border-line/60 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-ink">
                    Soal Subtes {activeSubtest?.name || "Terpilih"}
                  </p>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {attachedCountInActive} soal terpasang
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAllBank((prev) => !prev)}
                    className="rounded-lg border border-line/80 bg-white px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    {showAllBank ? "Filter Sesuai Subtes" : "Tampilkan Semua Bank Soal"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(null);
                      setQuestionModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100 cursor-pointer"
                  >
                    <Icon name="plus" className="size-3.5" />
                    <span>Buat Soal Baru</span>
                  </button>
                </div>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
                {displayedQuestions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line bg-slate-50/80 px-4 py-6 text-center space-y-2.5">
                    <p className="text-muted">
                      Belum ada soal terbit di Bank Soal untuk subtes <strong>{activeSubtest?.name}</strong>.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestion(null);
                          setQuestionModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 cursor-pointer"
                      >
                        <Icon name="plus" className="size-3.5" />
                        <span>Buat Soal Baru</span>
                      </button>
                      {!showAllBank && allQuestions.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setShowAllBank(true)}
                          className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50 cursor-pointer"
                        >
                          Lihat Semua Soal ({allQuestions.length})
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  displayedQuestions.map((q) => {
                    const qid = Number(q.id);
                    const checked = selectedQuestionIds.includes(qid);
                    const ownerTryout = questionTryoutMap[qid];
                    const usedByOtherTryout =
                      ownerTryout !== null &&
                      ownerTryout !== undefined &&
                      ownerTryout !== currentTryoutNumericId;
                    const assignedElsewhereInSameTryout =
                      !usedByOtherTryout &&
                      questionSubtestMap[qid] !== null &&
                      questionSubtestMap[qid] !== undefined &&
                      questionSubtestMap[qid] !== selectedSubtestId;
                    const isShort = q.questionType === "short_answer";
                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl p-3 transition-colors space-y-1.5 ${
                          checked
                            ? "bg-brand-50/90 ring-1 ring-brand-300"
                            : usedByOtherTryout
                              ? "bg-slate-50/80 opacity-65 ring-1 ring-line/50"
                              : "bg-white/80 ring-1 ring-line/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label
                            className={`flex items-start gap-2.5 flex-1 min-w-0 ${
                              usedByOtherTryout ? "cursor-not-allowed" : "cursor-pointer"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={usedByOtherTryout}
                              onChange={() => toggleQuestion(qid)}
                              className="mt-0.5 rounded accent-brand-500 disabled:cursor-not-allowed"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-ink">{q.code}</span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {isShort ? "Esai / Isian" : "Pilihan Ganda"}
                                </span>
                                {q.subtest ? (
                                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                                    {q.subtest}
                                  </span>
                                ) : null}
                                {checked && (
                                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                    Terpasang
                                  </span>
                                )}
                                {usedByOtherTryout && (
                                  <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                    Dipakai Tryout Lain
                                  </span>
                                )}
                                {assignedElsewhereInSameTryout && !checked && (
                                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                    Di subtes lain
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-ink leading-snug">{q.questionText}</p>
                              {isShort ? (
                                <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                                  Kunci Isian: {q.shortAnswers?.join(" / ") || "—"}
                                </p>
                              ) : (
                                <div className="mt-1 space-y-0.5 text-[11px] text-muted">
                                  <p className="line-clamp-2">
                                    {q.options.map((o) => `${o.key}. ${o.text}`).join(" · ")}
                                  </p>
                                  <p className="font-semibold text-emerald-700">
                                    Kunci Jawaban: {q.correctAnswer}
                                  </p>
                                </div>
                              )}
                            </div>
                          </label>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuestion(q);
                                setQuestionModalOpen(true);
                              }}
                              title="Edit Soal"
                              className="grid size-7 place-items-center rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                            >
                              <Icon name="edit" className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteQuestion(q)}
                              title="Hapus Soal"
                              className="grid size-7 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            >
                              <Icon name="trash" className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-line bg-white px-4 py-2 font-semibold text-ink hover:bg-slate-50 cursor-pointer"
                >
                  Selesai
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSaveQuestionsToSubtest()}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white shadow-xs hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                >
                  {busy ? "Menyimpan..." : "Simpan Susunan Soal Subtes"}
                </button>
              </div>
            </div>
          )}
        </div>
      </GlassModal>

      <BatchQuestionModal
        isOpen={questionModalOpen}
        onClose={() => {
          setQuestionModalOpen(false);
          setEditingQuestion(null);
        }}
        role="admin"
        editingQuestion={editingQuestion}
        onSaved={() => void loadSubtestsAndQuestions(selectedSubtestId)}
      />
    </>
  );
}
