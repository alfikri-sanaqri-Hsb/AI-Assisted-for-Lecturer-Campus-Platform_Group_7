import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Sahabat Alfary | Platform Persiapan UTBK-SNBT",
  description: "Masuk ke dashboard Admin atau Mentor Sahabat Alfary.",
};

export default function RootHomePage() {
  redirect("/login");
}
