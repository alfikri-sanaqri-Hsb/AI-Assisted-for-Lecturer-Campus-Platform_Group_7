"use client";

import { useState } from "react";

export function UserAvatar({
  name,
  src,
  className = "size-9 rounded-xl",
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = typeof src === "string" ? src.trim() : "";
  const showImage = Boolean(cleanSrc) && failedSrc !== cleanSrc;
  const initials = (name || "U").trim().slice(0, 2).toUpperCase();

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanSrc}
        alt={name}
        onError={() => setFailedSrc(cleanSrc)}
        className={`${className} shrink-0 object-cover border border-line/60 bg-slate-100 shadow-xs`}
      />
    );
  }

  return (
    <span
      className={`${className} grid shrink-0 place-items-center bg-brand-500 text-xs font-bold text-white shadow-xs`}
    >
      {initials}
    </span>
  );
}
