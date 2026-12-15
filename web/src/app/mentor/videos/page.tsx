import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { VideoManagement } from "@/components/shared/video-management";

export const metadata: Metadata = {
  title: "Video Pembelajaran | Panel Mentor",
  description: "Kelola video pembelajaran milik mentor untuk aplikasi mobile Sahabat Alfary.",
};

export const instant = false;

export default function MentorVideosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Video Pembelajaran"
        description="Unggah tautan video pembelajaran YouTube dan atur kategori akses Gratis atau Premium."
      />
      <VideoManagement role="mentor" />
    </div>
  );
}
