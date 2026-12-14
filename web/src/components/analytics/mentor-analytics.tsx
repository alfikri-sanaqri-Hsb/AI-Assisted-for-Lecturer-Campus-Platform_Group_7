"use client";

import { useMemo, useState } from "react";
import { BarList, KpiGrid, Panel, SourceErrors, Toolbar, TrendChart, detailFrom, useAnalytics } from "./widgets";
import { LoadingState } from "@/components/ui/async-state";
import { DataTable } from "@/components/ui/data-table/data-table";
import type { ColumnDef } from "@/components/ui/data-table/types";
import { IS_MOCK_MODE } from "@/config/data-source";
import { formatDateTimeId } from "@/lib/format";
import { fetchMentorSources } from "@/repositories/api/analytics-repository";
import {
  CONTENT_STATUSES,
  buildBuckets,
  comparePeriods,
  sumField,
  toContentRows,
  type ContentKind,
  type ContentRow,
  type PeriodDays,
} from "@/services/analytics-service";

const KINDS: ContentKind[] = ["Materi", "Soal", "Paket Tryout"];

const columns: ColumnDef<ContentRow>[] = [
  { key: "title", header: "Nama Konten", sortable: true },
  { key: "kind", header: "Jenis", sortable: true },
  {
    key: "createdAt",
    header: "Dibuat",
    sortable: true,
    render: (row) => formatDateTimeId(row.createdAt),
    exportValue: (row) => formatDateTimeId(row.createdAt),
  },
  { key: "status", header: "Status", sortable: true },
  {
    key: "updatedAt",
    header: "Diperbarui",
    sortable: true,
    render: (row) => formatDateTimeId(row.updatedAt),
    exportValue: (row) => formatDateTimeId(row.updatedAt),
  },
  { key: "note", header: "Keterangan", render: (row) => row.note || "-" },
];

export function MentorAnalytics() {
  if (IS_MOCK_MODE) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Analitik hanya menampilkan data backend. Aktifkan NEXT_PUBLIC_API_DOMAINS untuk melihatnya.
      </p>
    );
  }
  return <MentorAnalyticsData />;
}

function MentorAnalyticsData() {
  const [period, setPeriod] = useState<PeriodDays>(30);
  const { result, loading, reload } = useAnalytics(fetchMentorSources);
  const data = result?.data;

  const content = useMemo(
    () =>
      data
        ? [
            ...toContentRows(data.materials.rows, "Materi"),
            ...toContentRows(data.questions.rows, "Soal"),
            ...toContentRows(data.tryouts.rows, "Paket Tryout"),
          ]
        : [],
    [data],
  );

  if (!result || !data) return <LoadingState label="Menghitung analitik..." />;

  const sources = { Materi: data.materials, Soal: data.questions, "Paket Tryout": data.tryouts };
  const complete = KINDS.every((kind) => !sources[kind].error);
  const buckets = buildBuckets(period, result.at);
  const datesFor = (kind: ContentKind) =>
    sources[kind].rows ? content.filter((c) => c.kind === kind).map((c) => c.createdAt) : null;
  const total = (kind: ContentKind) => sources[kind].rows?.length ?? null;
  const newNote = (kind: ContentKind) => {
    const dates = datesFor(kind);
    if (!dates) return "";
    const { current, previous } = comparePeriods(dates, buckets);
    return `+${current} dibuat pada periode ini (sebelumnya ${previous})`;
  };
  const withStatus = (status: ContentRow["status"]) =>
    complete ? content.filter((c) => c.status === status).length : null;

  return (
    <div className="space-y-6" aria-busy={loading}>
      <Toolbar period={period} onPeriod={setPeriod} at={result.at} onReload={reload} />
      <SourceErrors
        errors={[
          ["Data materi", data.materials.error],
          ["Data soal", data.questions.error],
          ["Data tryout", data.tryouts.error],
        ]}
      />
      <KpiGrid
        items={[
          { label: "Materi Dibuat", value: total("Materi"), note: newNote("Materi"), icon: "book" },
          { label: "Soal Dibuat", value: total("Soal"), note: newNote("Soal"), icon: "file" },
          { label: "Paket Tryout Dibuat", value: total("Paket Tryout"), note: newNote("Paket Tryout"), icon: "clipboard" },
          { label: "Menunggu Verifikasi", value: withStatus("Menunggu Verifikasi"), note: "Saat ini", icon: "review" },
          { label: "Sudah Terbit", value: withStatus("Terbit"), note: "Saat ini", icon: "check" },
          { label: "Ditolak / Perlu Revisi", value: withStatus("Ditolak / Perlu Revisi"), note: "Saat ini", icon: "revise" },
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Berapa konten yang saya buat?" description="Berdasarkan tanggal dibuat pada periode terpilih.">
          <TrendChart
            buckets={buckets}
            series={KINDS.map((kind) => ({ name: kind, dates: datesFor(kind) }))}
          />
        </Panel>
        <Panel title="Bagaimana status pengajuan saya?" description="Status saat ini, tidak dipengaruhi filter periode.">
          <BarList
            items={CONTENT_STATUSES.map((status) => ({
              label: status,
              value: content.filter((c) => c.status === status).length,
            }))}
          />
        </Panel>
      </div>
      <Panel
        title="Bagaimana konten saya digunakan?"
        description="Akumulasi sepanjang waktu. Pengerjaan soal, percobaan tryout, dan nilai rata-rata per konten belum disediakan backend."
      >
        <BarList
          items={[{ label: "Materi ditandai selesai", value: sumField(data.materials.rows, "totalAccess") }]}
        />
      </Panel>
      <DataTable
        title="Riwayat Konten"
        description="Seluruh materi, soal, dan paket tryout milik Anda."
        data={content}
        columns={columns}
        renderCustomDetail={detailFrom(columns)}
        searchKeys={["title", "note"]}
        searchPlaceholder="Cari konten..."
        filters={[
          { key: "kind", label: "Jenis", options: KINDS.map((v) => ({ label: v, value: v })) },
          { key: "status", label: "Status", options: CONTENT_STATUSES.map((v) => ({ label: v, value: v })) },
        ]}
        mode="controlled"
        capabilities={{ create: false, edit: false }}
        errorMessage={!complete && content.length === 0 ? "Konten gagal dimuat." : null}
        onRetry={reload}
        initialPageSize={10}
        exportFileName="riwayat-konten-mentor"
        fieldLabels={{ title: "Nama Konten", kind: "Jenis", status: "Status", note: "Keterangan", createdAt: "Dibuat", updatedAt: "Diperbarui", authorId: "ID Penulis" }}
      />
    </div>
  );
}
