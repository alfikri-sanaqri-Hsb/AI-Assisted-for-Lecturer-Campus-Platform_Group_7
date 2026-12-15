import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { FlashcardManagement } from "@/components/shared/flashcard-management";

export const metadata: Metadata = {
  title: "Flashcard | Sahabat Alfary",
  description: "Kelola kartu hafalan cepat UTBK-SNBT untuk aplikasi Sahabat Alfary.",
};

export const instant = false;

export default function AdminFlashcardsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Flashcard UTBK-SNBT"
        description="Buat, edit, dan publikasikan kartu hafalan cepat per subtes untuk siswa di aplikasi Mobile."
      />
      <FlashcardManagement role="admin" />
    </div>
  );
}
