import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AdminAnalytics } from "@/components/analytics/admin-analytics";

export const metadata: Metadata = {
  title: "Analitik | Sahabat Alfary",
  description: "Analitik platform Sahabat Alfary untuk Admin.",
};

export const instant = false;

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Analitik Platform" description="Kondisi pengguna, konten, dan aktivitas belajar." />
      <AdminAnalytics />
    </div>
  );
}
