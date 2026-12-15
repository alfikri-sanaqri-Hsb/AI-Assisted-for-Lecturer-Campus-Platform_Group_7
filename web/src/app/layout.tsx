import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppFeedbackProvider } from "@/components/ui/app-feedback-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sahabat Alfary | Platform Persiapan UTBK-SNBT",
  description:
    "Platform terpadu bimbingan belajar, bank soal, dan paket tryout UTBK-SNBT Sahabat Alfary.",
  icons: {
    icon: "/images/logo-icon.png",
    shortcut: "/images/logo-icon.png",
    apple: "/images/logo-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased" suppressHydrationWarning>
      <body
        className="min-h-full flex flex-col font-sans bg-surface text-ink"
        suppressHydrationWarning
      >
        <AppFeedbackProvider>{children}</AppFeedbackProvider>
      </body>
    </html>
  );
}
