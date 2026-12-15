import { Suspense } from "react";
import type { Metadata } from "next";
import { ZoomMeetingClient } from "@/components/embed/zoom-meeting-client";

export const metadata: Metadata = {
  title: "Live Class Zoom | Sahabat Alfary",
  description: "Ruang kelas online Zoom tersemat untuk aplikasi mobile Sahabat Alfary.",
};

export const instant = false;

export default function ZoomEmbedPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950 text-xs text-slate-300">
          Menyiapkan ruang Live Class Zoom...
        </div>
      }
    >
      <ZoomMeetingClient />
    </Suspense>
  );
}
