import { API_BASE_URL } from "@/config/data-source";
import { sessionStore } from "@/lib/auth/session";
import { ApiRequestError } from "./errors";

export type UploadPurpose = "profile" | "material" | "question" | "banner";

export interface UploadedFileResult {
  url: string;
  publicId?: string;
}

/**
 * Mengunggah gambar/dokumen ke endpoint backend POST /api/uploads (Cloudinary).
 */
export async function uploadFile(
  file: File,
  purpose: UploadPurpose,
): Promise<UploadedFileResult> {
  const token = sessionStore.get()?.token;
  if (!token) {
    throw new ApiRequestError("Sesi login diperlukan untuk mengunggah file.", 401, "SESSION_REQUIRED");
  }

  const formData = new FormData();
  formData.append("file", file);

  const endpoint = `${API_BASE_URL.replace(/\/$/, "")}/uploads?purpose=${encodeURIComponent(purpose)}`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
  } catch {
    throw new ApiRequestError("Gagal terhubung ke server saat mengunggah file.", 0);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    throw new ApiRequestError(
      payload?.message || "Gagal mengunggah file.",
      response.status,
    );
  }

  const url = payload?.data?.url;
  if (typeof url !== "string" || !url) {
    throw new ApiRequestError("Respons unggahan tidak menyertakan URL file.", 502);
  }

  return {
    url,
    publicId: typeof payload?.data?.public_id === "string" ? payload.data.public_id : undefined,
  };
}
