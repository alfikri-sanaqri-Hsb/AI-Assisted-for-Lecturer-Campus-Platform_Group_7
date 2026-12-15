import type { Metadata } from "next";
import AdminDashboardClient from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard Admin | Sahabat Alfary",
  description: "Pusat kendali dan manajemen operasional platform persiapan UTBK-SNBT Sahabat Alfary.",
};

export const instant = false;

export default function AdminDashboardPage() {
  return <AdminDashboardClient />;
}
