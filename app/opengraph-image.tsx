import { ImageResponse } from "next/og";

export const alt =
  "Sahabat Alfary — Teman Belajar dan Pendamping Persiapan Masa Depan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#2563eb",
          color: "#ffffff",
          padding: "72px 80px",
        }}
      >
        {/* Logo & nama merek */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 72,
              height: 72,
              borderRadius: 20,
              background: "#ffffff",
            }}
          >
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2563eb"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
          <div
            style={{
              display: "flex",
              marginLeft: 24,
              fontSize: 44,
              fontWeight: 700,
            }}
          >
            Sahabat Alfary
          </div>
        </div>

        {/* Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.15,
          }}
        >
          <div style={{ display: "flex" }}>Belajar Lebih Terarah,</div>
          <div style={{ display: "flex" }}>
            Raih Masa Depan yang Lebih Cerah.
          </div>
        </div>

        {/* Deskripsi singkat */}
        <div style={{ display: "flex", fontSize: 32, color: "#dbeafe" }}>
          Persiapan UTBK-SNBT dengan materi, latihan soal, evaluasi progres, dan
          mentor.
        </div>
      </div>
    ),
    { ...size },
  );
}
