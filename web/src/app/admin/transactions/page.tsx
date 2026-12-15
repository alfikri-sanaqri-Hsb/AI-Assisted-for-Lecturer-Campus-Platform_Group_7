import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AdminTransactionManagement } from "@/components/admin/transaction-management";

export const metadata: Metadata = {
  title: "Transaksi & Langganan | Sahabat Alfary",
  description: "Kelola riwayat transaksi Midtrans dan aktivasi manual paket langganan siswa.",
};

export const instant = false;

export default function AdminTransactionsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Transaksi & Langganan"
        description="Pantau riwayat pembayaran Midtrans siswa dan aktifkan langganan secara manual sebagai cadangan operasional saat webhook tertunda."
      />
      <AdminTransactionManagement />
    </div>
  );
}
