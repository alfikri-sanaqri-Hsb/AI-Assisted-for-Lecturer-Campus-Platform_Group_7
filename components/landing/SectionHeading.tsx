type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
};

/**
 * Judul section yang seragam di seluruh landing page:
 * lencana eyebrow, judul h2, dan deskripsi opsional.
 * `align="left"` dipakai pada tata letak dua kolom (teks di samping foto).
 */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: SectionHeadingProps) {
  const isLeft = align === "left";

  return (
    <div
      data-reveal
      className={isLeft ? "max-w-xl" : "mx-auto max-w-3xl text-center"}
    >
      <p className="inline-flex items-center gap-2 rounded-full border border-blue-100/80 bg-white/70 px-4 py-1.5 text-sm font-semibold text-brand shadow-sm backdrop-blur-md">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-brand"
        />
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem]">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}
