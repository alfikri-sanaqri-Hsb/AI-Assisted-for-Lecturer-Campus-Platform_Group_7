"use client";

import { useMemo, useState } from "react";
import { BarList, KpiGrid, Panel, SourceErrors, Toolbar, TrendChart, detailFrom, useAnalytics } from "./widgets";
import { LoadingState } from "@/components/ui/async-state";
import { DataTable } from "@/components/ui/data-table/data-table";
import type { ColumnDef } from "@/components/ui/data-table/types";
import { IS_MOCK_MODE } from "@/config/data-source";
import { formatDateTimeId } from "@/lib/format";
import { fetchAdminSources, type Row } from "@/repositories/api/analytics-repository";
import {
  CONTENT_STATUSES,
  buildBuckets,
  comparePeriods,
  datesOf,
  mentorPerformance,
  sumField,
  toContentRows,
  type MentorPerformance,
  type PeriodDays,
} from "@/services/analytics-service";

type Activity = {
  id: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  time: string;
};

const activityColumns: ColumnDef<Activity>[] = [
  { key: "actor", header: "Pengguna", sortable: true },
  { key: "role", header: "Role", sortable: true },
  { key: "action", header: "Aktivitas", sortable: true },
  { key: "target", header: "Keterangan" },
  {
    key: "time",
    header: "Waktu",
    sortable: true,
    render: (row) => formatDateTimeId(row.time),
    exportValue: (row) => formatDateTimeId(row.time),
  },
];

const mentorColumns: ColumnDef<MentorPerformance>[] = [
  { key: "name", header: "Mentor", sortable: true },
  { key: "materials", header: "Materi", sortable: true },
  { key: "questions", header: "Soal", sortable: true },
  { key: "tryouts", header: "Tryout", sortable: true },
  { key: "published", header: "Terbit", sortable: true, render: (row) => row.published ?? "—" },
  { key: "status", header: "Status", sortable: true },
];

const toActivity = (row: Row): Activity => ({
  id: String(row.id),
  actor: String(row.actorName ?? "-"),
  role: String(row.actorRole ?? "-"),
  action: String(row.action ?? "-"),
  target: String(row.targetTitle || row.details || "-"),
  time: String(row.createdAt ?? ""),
});

export function AdminAnalytics() {
  if (IS_MOCK_MODE) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Analitik hanya menampilkan data backend. Aktifkan NEXT_PUBLIC_API_DOMAINS untuk melihatnya.
      </p>
    );
  }
  return <AdminAnalyticsData />;
}

function AdminAnalyticsData() {
  const [period, setPeriod] = useState<PeriodDays>(30);
  const { result, loading, reload } = useAnalytics(fetchAdminSources);
  const data = result?.data;

  const view = useMemo(() => {
    if (!data) return null;
    const content = [
      ...toContentRows(data.materials.rows, "Materi"),
      ...toContentRows(data.questions.rows, "Soal"),
      ...toContentRows(data.tryouts.rows, "Paket Tryout"),
    ];
    const complete = !data.materials.error && !data.questions.error && !data.tryouts.error;
    return {
      content,
      complete,
      mentors: mentorPerformance(data.mentors.rows, content, complete),
      activity: (data.activity.rows ?? []).map(toActivity),
    };
  }, [data]);

  if (!result || !data || !view) return <LoadingState label="Menghitung analitik..." />;

  const buckets = buildBuckets(period, result.at);
  const studentDates = data.students.rows && datesOf(data.students.rows, "joinedAt");
  const mentorDates = data.mentors.rows && datesOf(data.mentors.rows, "createdAt");
  const newNote = (dates: string[] | null) => {
    if (!dates) return "";
    const { current, previous } = comparePeriods(dates, buckets);
    return `+${current} baru pada periode ini (sebelumnya ${previous})`;
  };
  const count = (rows: Row[] | null) => rows?.length ?? null;
  const pending = view.complete
    ? view.content.filter((c) => c.status === "Menunggu Verifikasi").length
    : null;

  return (
    <div className="space-y-6" aria-busy={loading}>
      <Toolbar period={period} onPeriod={setPeriod} at={result.at} onReload={reload} />
      <SourceErrors
        errors={[
          ["Data siswa", data.students.error],
          ["Data mentor", data.mentors.error],
          ["Data materi", data.materials.error],
          ["Data soal", data.questions.error],
          ["Data tryout", data.tryouts.error],
          ["Log aktivitas", data.activity.error],
        ]}
      />
      <KpiGrid
        items={[
          { label: "Total Siswa", value: count(data.students.rows), note: newNote(studentDates), icon: "users" },
          { label: "Total Mentor", value: count(data.mentors.rows), note: newNote(mentorDates), icon: "mentor" },
          { label: "Total Materi", value: count(data.materials.rows), note: "Semua status", icon: "book" },
          { label: "Total Soal", value: count(data.questions.rows), note: "Semua status", icon: "file" },
          { label: "Total Paket Tryout", value: count(data.tryouts.rows), note: "Semua status", icon: "clipboard" },
          { label: "Menunggu Verifikasi", value: pending, note: "Materi, soal, dan tryout", icon: "review" },
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Berapa pengguna baru yang mendaftar?" description="Berdasarkan tanggal akun dibuat; akun yang sudah dihapus tidak terhitung.">
          <TrendChart
            buckets={buckets}
            series={[
              { name: "Siswa", dates: studentDates },
              { name: "Mentor", dates: mentorDates },
            ]}
          />
        </Panel>
        <Panel title="Di tahap mana konten akademik?" description="Status saat ini, tidak dipengaruhi filter periode.">
          <BarList
            items={CONTENT_STATUSES.map((status) => ({
              label: status,
              value: view.content.filter((c) => c.status === status).length,
            }))}
          />
        </Panel>
      </div>
      <Panel
        title="Seberapa banyak siswa belajar?"
        description="Akumulasi sepanjang waktu. Backend belum menyediakan waktu aktivitas, sehingga tren per periode dan jumlah latihan soal belum dapat ditampilkan."
      >
        <BarList
          items={[
            { label: "Pengerjaan tryout", value: sumField(data.students.rows, "tryoutCount") },
            { label: "Materi ditandai selesai", value: sumField(data.materials.rows, "totalAccess") },
          ]}
        />
      </Panel>
      <DataTable
        title="Performa Mentor"
        description="Jumlah konten per mentor, sepanjang waktu."
        data={view.mentors}
        columns={mentorColumns}
        renderCustomDetail={detailFrom(mentorColumns)}
        searchKeys={["name", "status"]}
        searchPlaceholder="Cari mentor..."
        mode="controlled"
        capabilities={{ create: false, edit: false }}
        errorMessage={data.mentors.error}
        onRetry={reload}
        exportFileName="performa-mentor"
        fieldLabels={{ name: "Mentor", materials: "Materi", questions: "Soal", tryouts: "Tryout", published: "Terbit", status: "Status" }}
      />
      <DataTable
        title="Aktivitas Terbaru"
        description="Maksimal 100 catatan terbaru dari log audit admin dan mentor."
        data={view.activity}
        columns={activityColumns}
        renderCustomDetail={detailFrom(activityColumns)}
        searchKeys={["actor", "action", "target"]}
        searchPlaceholder="Cari aktivitas..."
        mode="controlled"
        capabilities={{ create: false, edit: false }}
        errorMessage={data.activity.error}
        onRetry={reload}
        initialPageSize={10}
        exportFileName="aktivitas-terbaru"
        fieldLabels={{ actor: "Pengguna", role: "Role", action: "Aktivitas", target: "Keterangan", time: "Waktu" }}
      />
    </div>
  );
}
