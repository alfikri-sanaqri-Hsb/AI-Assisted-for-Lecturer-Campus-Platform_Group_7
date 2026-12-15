"use client";

import { useState, useEffect, useCallback } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { ActionAlert, ErrorState } from "@/components/ui/async-state";
import { useActionRunner } from "@/components/ui/use-action-runner";
import { request, requestWithMeta } from "@/lib/api/http";
import type { ColumnDef } from "@/components/ui/data-table/types";

export interface SubscriptionOrderItem {
  id: string;
  orderCode: string;
  userId: string;
  studentName: string;
  email: string;
  planName: string;
  durationMonths: number;
  amount: number;
  paymentMethod: string;
  status: "pending" | "paid" | "failed";
  paidAt: string | null;
  createdAt: string;
}

interface OrderSummaryMeta {
  paidCount: number;
  paidAmount: number;
  total: number;
}

const STATUS_FILTERS: Array<{ value: "" | "pending" | "paid" | "failed"; label: string }> = [
  { value: "", label: "Semua Status" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Lunas (Paid)" },
  { value: "failed", label: "Gagal / Kedaluwarsa" },
];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function mapOrder(raw: unknown): SubscriptionOrderItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = String(r.id ?? "");
  const rawStatus = String(r.status || "pending").toLowerCase();
  const status: "pending" | "paid" | "failed" =
    rawStatus === "paid" ? "paid" : rawStatus === "failed" ? "failed" : "pending";
  return {
    id,
    orderCode: `SA-SUB-${id}`,
    userId: String(r.userId ?? ""),
    studentName: String(r.studentName ?? r.email ?? "Siswa"),
    email: String(r.email ?? ""),
    planName: String(r.planName ?? "Paket Langganan"),
    durationMonths: Number(r.durationMonths ?? 1) || 1,
    amount: Number(r.amount ?? 0) || 0,
    paymentMethod: String(r.paymentMethod ?? "midtrans").toUpperCase(),
    status,
    paidAt: typeof r.paidAt === "string" ? r.paidAt : null,
    createdAt: String(r.createdAt ?? ""),
  };
}

export function AdminTransactionManagement() {
  const [orders, setOrders] = useState<SubscriptionOrderItem[]>([]);
  const [summary, setSummary] = useState<OrderSummaryMeta>({ paidCount: 0, paidAmount: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState<"" | "pending" | "paid" | "failed">("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [activateTarget, setActivateTarget] = useState<SubscriptionOrderItem | null>(null);
  const { run, notice, dismiss } = useActionRunner();

  const loadOrders = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({ per_halaman: "100" });
      if (statusFilter) qs.set("status", statusFilter);
      const res = await requestWithMeta<unknown[]>(`/admin/orders?${qs.toString()}`);
      const rows = Array.isArray(res.data) ? res.data.map(mapOrder) : [];
      setOrders(rows);
      const m = (res.meta && typeof res.meta === "object" ? res.meta : {}) as Record<string, unknown>;
      setSummary({
        paidCount: Number(m.paidCount ?? 0) || 0,
        paidAmount: Number(m.paidAmount ?? 0) || 0,
        total: Number(m.total ?? rows.length) || rows.length,
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Riwayat transaksi gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const handleManualActivate = async (order: SubscriptionOrderItem) => {
    setActivatingId(order.id);
    try {
      await run(
        `activate-${order.id}`,
        async () => {
          await request(`/admin/orders/${order.id}/activate`, { method: "POST" });
          await loadOrders();
        },
        {
          successMessage: `Transaksi ${order.orderCode} (${order.studentName}) ditandai lunas & akses Premium aktif.`,
        },
      );
    } finally {
      setActivatingId(null);
    }
  };

  const pendingCount = orders.filter((o) => o.status === "pending").length;

  const columns: ColumnDef<SubscriptionOrderItem>[] = [
    {
      key: "orderCode",
      header: "Order ID",
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-mono text-xs font-semibold text-ink">{row.orderCode}</p>
          <p className="text-[11px] text-muted">{row.paymentMethod}</p>
        </div>
      ),
    },
    {
      key: "studentName",
      header: "Siswa",
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.studentName}</p>
          <p className="text-xs text-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: "planName",
      header: "Paket",
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.planName}</p>
          <p className="text-xs text-muted">{row.durationMonths} bulan</p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Nominal",
      sortable: true,
      render: (row) => <span className="font-semibold text-ink tabular-nums">{formatRupiah(row.amount)}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => {
        if (row.status === "paid") {
          return <StatusBadge status="Lunas" variant="success" />;
        }
        if (row.status === "failed") {
          return <StatusBadge status="Gagal / Expired" variant="danger" />;
        }
        return <StatusBadge status="Pending" variant="warning" />;
      },
    },
    {
      key: "createdAt",
      header: "Tanggal",
      sortable: true,
      render: (row) => (
        <div className="text-xs text-muted">
          <p>{formatDateTime(row.createdAt)}</p>
          {row.paidAt ? <p className="text-[11px] text-emerald-700">Lunas: {formatDateTime(row.paidAt)}</p> : null}
        </div>
      ),
    },
  ];

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadOrders()} />;
  }

  return (
    <div className="space-y-5">
      {notice ? <ActionAlert tone={notice.tone} message={notice.message} onDismiss={dismiss} /> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-surface rounded-2xl p-4">
          <p className="text-xs font-medium text-muted">Total Transaksi</p>
          <p className="mt-1 text-2xl font-bold text-ink tabular-nums">{summary.total}</p>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <p className="text-xs font-medium text-muted">Transaksi Lunas</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{summary.paidCount}</p>
          <p className="mt-0.5 text-xs text-muted">{formatRupiah(summary.paidAmount)}</p>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <p className="text-xs font-medium text-muted">Menunggu Pembayaran (Tampil)</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">{pendingCount}</p>
          <p className="mt-0.5 text-[11px] text-muted">Bisa diaktifkan manual jika webhook tertunda</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value || "all"}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "glass-surface text-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadOrders()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line/60 bg-white/70 px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-white disabled:opacity-50"
        >
          <Icon name="refresh" className="size-3.5" />
          Muat Ulang
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-muted">Memuat riwayat transaksi...</div>
      ) : (
        <DataTable<SubscriptionOrderItem>
          title="Riwayat Transaksi Midtrans"
          description="Daftar pesanan paket langganan siswa. Gunakan tombol Tandai Lunas pada transaksi pending untuk aktivasi manual."
          data={orders}
          columns={columns}
          onRefresh={loadOrders}
          searchPlaceholder="Cari nama siswa, email, Order ID, atau paket..."
          searchKeys={["studentName", "email", "planName", "orderCode"]}
          capabilities={{ create: false, edit: false, delete: false }}
          fieldLabels={{
            orderCode: "Order ID",
            studentName: "Nama Siswa",
            email: "Email Siswa",
            planName: "Paket Langganan",
            durationMonths: "Durasi (Bulan)",
            amount: "Nominal (Rp)",
            paymentMethod: "Metode Pembayaran",
            status: "Status",
            createdAt: "Dibuat Pada",
            paidAt: "Dibayar Pada",
          }}
          customRowActions={(row) =>
            row.status === "pending" ? (
              <button
                type="button"
                disabled={activatingId === row.id}
                onClick={() => setActivateTarget(row)}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <Icon name="check" className="size-3.5" />
                {activatingId === row.id ? "Memproses..." : "Tandai Lunas"}
              </button>
            ) : null
          }
          exportFileName="transaksi-langganan-sahabat-alfary"
        />
      )}

      <ConfirmModal
        isOpen={!!activateTarget}
        onClose={() => setActivateTarget(null)}
        onConfirm={async () => {
          if (!activateTarget) return;
          await handleManualActivate(activateTarget);
          setActivateTarget(null);
        }}
        title="Aktivasi Manual Transaksi?"
        message={`Tandai pesanan ${activateTarget?.orderCode || ""} milik "${activateTarget?.studentName || ""}" (${formatRupiah(activateTarget?.amount || 0)}) sebagai LUNAS dan aktifkan akses Premium siswa?`}
        confirmLabel="Ya, Tandai Lunas"
        confirmVariant="brand"
      />
    </div>
  );
}
