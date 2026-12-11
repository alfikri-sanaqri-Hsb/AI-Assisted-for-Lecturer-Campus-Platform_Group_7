"use client";

import { useState, useEffect, useCallback } from "react";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { request as fetchApi } from "@/lib/api/http";
import { questionBankService } from "@/services";
import type { QuestionBankItem, TryoutPackage } from "@/types";

interface SubtestRow {
  id: number;
  name: string;
  durationMinutes: number;
  questionCount?: number;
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
  const [subtests, setSubtests] = useState<SubtestRow[]>([]);
  const [allQuestions, setAllQuestions] = useState<QuestionBankItem[]>([]);
  const [selectedSubtestId, setSelectedSubtestId] = useState<number | null>(null);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<number[]>([]);
  const [newName, setNewName] = useState("Penalaran Umum");
  const [newDuration, setNewDuration] = useState(30);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const loadSubtestsAndQuestions = useCallback(async () => {
    if (!tryout) return;
    setBusy(true);
    setMsg(null);
    try {
      const [subs, qs] = await Promise.all([
        fetchApi<SubtestRow[]>(`/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests`).catch(() => []),
        questionBankService.getAllQuestions(),
      ]);
      const list = Array.isArray(subs) ? subs : [];
      setSubtests(list);
      setAllQuestions(qs.filter((q) => q.status === "PUBLISHED"));
      if (list.length > 0 && selectedSubtestId === null) {
        setSelectedSubtestId(list[0].id);
      }
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Gagal memuat subtes." });
    } finally {
      setBusy(false);
    }
  }, [tryout, selectedSubtestId]);

  useEffect(() => {
    if (tryout) {
      void loadSubtestsAndQuestions();
    }
  }, [tryout, loadSubtestsAndQuestions]);

  const handleAddSubtest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tryout || !newName.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await fetchApi(`/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests`, {
        method: "POST",
        body: { name: newName.trim(), durationMinutes: Number(newDuration) || 30 },
      });
      setNewName("");
      await loadSubtestsAndQuestions();
      await onChanged();
      setMsg({ tone: "ok", text: "Subtes berhasil ditambahkan." });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Gagal menambah subtes." });
    } finally {
      setBusy(false);
    }
  };

  const toggleQuestion = (qid: number) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qid) ? prev.filter((id) => id !== qid) : [...prev, qid],
    );
  };

  const handleSaveQuestionsToSubtest = async () => {
    if (!tryout || !selectedSubtestId) return;
    setBusy(true);
    setMsg(null);
    try {
      await fetchApi(
        `/admin/tryouts/${encodeURIComponent(tryout.id)}/subtests/${selectedSubtestId}/questions`,
        {
          method: "PUT",
          body: { questionIds: selectedQuestionIds },
        },
      );
      await loadSubtestsAndQuestions();
      await onChanged();
      setMsg({ tone: "ok", text: "Susunan soal pada subtes berhasil disimpan. Paket siap diterbitkan!" });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Gagal menyimpan soal ke subtes." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassModal
      isOpen={!!tryout}
      onClose={onClose}
      title={`Kelola Subtes & Soal: ${tryout?.title || ""}`}
      subtitle="Tambahkan subtes dan masukkan soal berstatus Terbit (PUBLISHED) agar paket tryout dapat diterbitkan ke siswa."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        {msg && (
          <div
            className={`rounded-xl px-3 py-2 font-medium ${
              msg.tone === "ok"
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* Tambah Subtes Baru */}
        <form onSubmit={handleAddSubtest} className="flex flex-wrap items-end gap-2 rounded-xl bg-brand-50/60 p-3">
          <div className="flex-1 min-w-[180px]">
            <label className="block font-semibold text-ink mb-1">Nama Subtes</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contoh: Penalaran Umum"
              className="w-full rounded-lg bg-white px-3 py-1.5 ring-1 ring-line/80"
            />
          </div>
          <div className="w-28">
            <label className="block font-semibold text-ink mb-1">Durasi (mnt)</label>
            <input
              type="number"
              min={5}
              max={180}
              value={newDuration}
              onChange={(e) => setNewDuration(Number(e.target.value))}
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

        {/* Pilih Subtes */}
        {subtests.length > 0 && (
          <div className="space-y-2">
            <p className="font-bold text-ink">Pilih Subtes untuk Diisi Soal Terbit:</p>
            <div className="flex flex-wrap gap-2">
              {subtests.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSubtestId(s.id)}
                  className={`rounded-xl px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    selectedSubtestId === s.id
                      ? "bg-brand-500 text-white"
                      : "bg-white/80 text-ink ring-1 ring-line/80 hover:bg-brand-50"
                  }`}
                >
                  {s.name} ({s.durationMinutes} mnt)
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Daftar Soal PUBLISHED untuk Dipilih */}
        {selectedSubtestId !== null && (
          <div className="space-y-2">
            <p className="font-bold text-ink">
              Pilih Soal Terbit ({selectedQuestionIds.length} dipilih):
            </p>
            <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
              {allQuestions.length === 0 ? (
                <p className="text-muted py-4 text-center">
                  Belum ada soal berstatus Terbit (PUBLISHED) di Bank Soal. Terbitkan soal terlebih dahulu di menu Bank Soal.
                </p>
              ) : (
                allQuestions.map((q) => {
                  const qid = Number(q.id);
                  const checked = selectedQuestionIds.includes(qid);
                  return (
                    <label
                      key={q.id}
                      className={`flex items-start gap-2.5 rounded-xl p-2.5 cursor-pointer transition-colors ${
                        checked ? "bg-brand-50 ring-1 ring-brand-300" : "bg-white/70 ring-1 ring-line/60 hover:bg-white"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestion(qid)}
                        className="mt-0.5 rounded accent-brand-500"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate">
                          {q.code} · {q.subtest}
                        </p>
                        <p className="text-muted line-clamp-1">{q.questionText}</p>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={busy || allQuestions.length === 0}
                onClick={() => void handleSaveQuestionsToSubtest()}
                className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                Simpan Soal ke Subtes
              </button>
            </div>
          </div>
        )}
      </div>
    </GlassModal>
  );
}
