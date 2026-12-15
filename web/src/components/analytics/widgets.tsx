"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { ActionAlert } from "@/components/ui/async-state";
import type { ColumnDef } from "@/components/ui/data-table/types";
import { formatDateTimeId } from "@/lib/format";
import { PERIODS, countByBucket, type Bucket, type PeriodDays } from "@/services/analytics-service";

/** Memuat data sekali, dan memuat ulang saat reload dipanggil. */
export function useAnalytics<T>(load: () => Promise<T>) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ version: number; data: T; at: Date } | null>(null);

  useEffect(() => {
    let active = true;
    // Kegagalan per sumber sudah ditangani di repository.
    void load().then((data) => {
      if (active) setResult({ version, data, at: new Date() });
    });
    return () => {
      active = false;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { result, loading: result?.version !== version, reload };
}

export function Toolbar({
  period,
  onPeriod,
  at,
  onReload,
}: {
  period: PeriodDays;
  onPeriod: (days: PeriodDays) => void;
  at: Date;
  onReload: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        Periode
        <select
          value={period}
          onChange={(e) => onPeriod(Number(e.target.value) as PeriodDays)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-brand-500"
        >
          {PERIODS.map((p) => (
            <option key={p.days} value={p.days}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-2 text-xs text-muted">
        Data per {formatDateTimeId(at.toISOString())}
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 font-semibold text-ink"
        >
          <Icon name="refresh" className="size-4" /> Muat ulang
        </button>
      </div>
    </div>
  );
}

export function SourceErrors({ errors }: { errors: [string, string | null][] }) {
  return (
    <>
      {errors.map(([name, message]) =>
        message ? (
          <ActionAlert key={name} tone="error" message={`${name} gagal dimuat: ${message}`} />
        ) : null,
      )}
    </>
  );
}

export function KpiGrid({
  items,
}: {
  items: { label: string; value: number | null; note: string; icon: IconName }[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="glass-container rounded-card p-5">
          <div className="flex items-center justify-between text-sm text-muted">
            <span>{item.label}</span>
            <Icon name={item.icon} className="size-5 text-brand-500" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums">
            {item.value === null ? "—" : item.value.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs text-muted">
            {item.value === null ? "Data belum tersedia" : item.note}
          </p>
        </div>
      ))}
    </div>
  );
}

export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="glass-container min-w-0 rounded-card p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mb-4 mt-1 text-xs text-muted">{description}</p>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
      {children}
    </p>
  );
}

/** Isi modal detail memakai label dan format yang sama dengan kolom tabel. */
export function detailFrom<T>(columns: ColumnDef<T>[]) {
  return function Detail(row: T) {
    return (
      <dl className="space-y-3 text-sm">
        {columns.map((column) => (
          <div key={column.key}>
            <dt className="text-xs font-semibold text-muted">{column.header}</dt>
            <dd className="break-words">
              {column.render ? column.render(row) : String(row[column.key as keyof T] ?? "-")}
            </dd>
          </div>
        ))}
      </dl>
    );
  };
}

const COLORS = ["bg-brand-700", "bg-brand-300", "bg-amber-500"];

/** Grafik batang berkelompok; sumbu mulai dari 0 dan datanya tersedia sebagai tabel. */
export function TrendChart({
  buckets,
  series,
}: {
  buckets: Bucket[];
  series: { name: string; dates: string[] | null }[];
}) {
  const shown = series
    .filter((s): s is { name: string; dates: string[] } => s.dates !== null)
    .map((s) => ({ name: s.name, counts: countByBucket(s.dates, buckets) }));
  const max = Math.max(0, ...shown.flatMap((s) => s.counts));
  if (!shown.length) return <Empty>Data belum tersedia.</Empty>;
  if (!max) return <Empty>Belum ada data pada periode ini. Coba pilih periode yang lebih panjang.</Empty>;
  const labelEvery = Math.ceil(buckets.length / 6);

  return (
    <>
      <div className="flex gap-2">
        <div className="flex h-44 flex-col justify-between text-right text-[10px] text-muted">
          <span>{max}</span>
          <span>0</span>
        </div>
        <div className="flex min-w-0 flex-1 gap-0.5" aria-hidden="true">
          {buckets.map((bucket, i) => (
            <div key={bucket.start} className="min-w-0 flex-1">
              <div className="flex h-44 items-end justify-center border-b border-line">
                {shown.map((s, n) => (
                  <div
                    key={s.name}
                    title={`${bucket.label}: ${s.counts[i]} ${s.name}`}
                    className={`w-full max-w-4 ${COLORS[n]}`}
                    style={{ height: `${(s.counts[i] / max) * 100}%` }}
                  />
                ))}
              </div>
              <div className="mt-1 h-4 whitespace-nowrap text-[10px] text-muted">
                {i % labelEvery === 0 ? bucket.label : ""}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-4 text-xs">
        {shown.map((s, n) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className={`size-3 rounded-sm ${COLORS[n]}`} />
            {s.name}: {s.counts.reduce((a, b) => a + b, 0)}
          </span>
        ))}
      </div>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer font-semibold text-brand-600">Lihat sebagai tabel</summary>
        <div className="mt-2 max-h-60 overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th>Mulai</th>
                {shown.map((s) => (
                  <th key={s.name}>{s.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buckets.map((bucket, i) => (
                <tr key={bucket.start} className="border-t border-line">
                  <td className="py-1">{bucket.label}</td>
                  {shown.map((s) => (
                    <td key={s.name}>{s.counts[i]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

/** Batang horizontal berlabel angka, untuk perbandingan beberapa kelompok. */
export function BarList({ items }: { items: { label: string; value: number | null }[] }) {
  const max = Math.max(0, ...items.map((i) => i.value ?? 0));
  if (!max) return <Empty>Belum ada data untuk ditampilkan.</Empty>;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex justify-between text-xs font-medium">
            <span>{item.label}</span>
            <span className="tabular-nums">{item.value?.toLocaleString("id-ID") ?? "—"}</span>
          </div>
          <div className="mt-1 h-2.5 rounded-full bg-brand-50">
            <div
              className="h-full rounded-full bg-brand-500"
              style={{ width: `${((item.value ?? 0) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
