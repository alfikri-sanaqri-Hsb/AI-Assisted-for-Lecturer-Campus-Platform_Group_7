type SectionGlowProps = {
  side?: "left" | "right";
};

/**
 * Aurora gradient di latar section: pendar biru, cyan, dan periwinkle yang
 * lembut dan melayang sangat pelan. Dua susunan (kiri/kanan) saling
 * dicerminkan agar setiap section terasa berbeda.
 *
 * Lapisan ini memudar ke transparan di tepi atas dan bawah (mask), sehingga
 * menyatu dengan gradasi putih ke biru lembut milik section dan tidak
 * membentuk garis batas antar section.
 * Induk section harus `relative isolate overflow-hidden`.
 */
export default function SectionGlow({ side = "right" }: SectionGlowProps) {
  const arrangement = side === "right" ? "aurora-a" : "aurora-b";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)]"
    >
      <div className={`animate-aurora absolute -inset-[10%] ${arrangement}`} />
    </div>
  );
}
