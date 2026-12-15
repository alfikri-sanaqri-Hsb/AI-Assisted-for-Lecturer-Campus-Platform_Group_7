import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { MentorAnalytics } from "@/components/analytics/mentor-analytics";

export const metadata: Metadata = {
  title: "Analitik | Sahabat Alfary",
  description: "Analitik konten milik Mentor Sahabat Alfary.",
};

export const instant = false;

export default function MentorAnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Analitik Konten Saya" description="Produktivitas dan status konten yang Anda buat." />
      <MentorAnalytics />
    </div>
  );
}
