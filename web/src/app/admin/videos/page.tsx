import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { VideoManagement } from "@/components/shared/video-management";

export const metadata: Metadata = {
  title: "Video Pembelajaran | Sahabat Alfary",
  description: "Kelola video pembelajaran YouTube (Gratis/Premium) untuk aplikasi mobile Sahabat Alfary.",
};

export const instant = false;

export default function AdminVideosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Video Pembelajaran"
        description="Tambah, edit, dan atur kategori akses (Gratis / Premium) video pembelajaran untuk siswa di aplikasi mobile."
      />
      <VideoManagement role="admin" />
    </div>
  );
}
