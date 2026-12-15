import type { Metadata } from "next";
import MentorDashboardClient from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard Mentor | Sahabat Alfary",
  description: "Portal kerja dan pembinaan intensif persiapan UTBK-SNBT untuk mentor Sahabat Alfary.",
};

export default function MentorDashboardPage() {
  return <MentorDashboardClient />;
}
