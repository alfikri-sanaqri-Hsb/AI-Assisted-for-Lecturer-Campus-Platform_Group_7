"use client";

import { useState } from "react";

interface FloatingCatItem {
  id: number;
  src: string;
  x: number; // %
  y: number; // %
  size: number; // px (56 - 84)
  rotate: number; // deg
  duration: number; // s
  delay: number; // s
  bouncing?: boolean;
}

const CAT_IMAGES = [
  "/images/mascot-cat-1.png",
  "/images/mascot-cat-2.png",
  "/images/mascot-cat-3.png",
  "/images/mascot-cat-4.png",
  "/images/mascot-cat-5.png",
  "/images/mascot-cat-6.png",
];

const MAX_CATS = 40;

// 5 kucing awal ditempatkan di tepi luar kartu login agar tidak menutupi form
const INITIAL_CATS: FloatingCatItem[] = [
  { id: 1, src: "/images/mascot-cat-6.png", x: 5, y: 12, size: 78, rotate: -10, duration: 6.4, delay: 0 },
  { id: 2, src: "/images/mascot-cat-1.png", x: 89, y: 14, size: 74, rotate: 9, duration: 5.8, delay: 0.7 },
  { id: 3, src: "/images/mascot-cat-4.png", x: 6, y: 74, size: 76, rotate: 8, duration: 6.8, delay: 1.1 },
  { id: 4, src: "/images/mascot-cat-5.png", x: 88, y: 72, size: 80, rotate: -8, duration: 6.1, delay: 0.4 },
  { id: 5, src: "/images/mascot-cat-2.png", x: 48, y: 4, size: 64, rotate: -5, duration: 5.6, delay: 1.4 },
];

export function InteractiveStudyBg() {
  const [cats, setCats] = useState<FloatingCatItem[]>(INITIAL_CATS);
  const [nextId, setNextId] = useState(INITIAL_CATS.length + 1);

  const handleClickCat = (clickedId: number) => {
    setCats((prev) => {
      const bounced = prev.map((it) =>
        it.id === clickedId ? { ...it, bouncing: true } : it,
      );
      if (prev.length >= MAX_CATS) return bounced;

      const spawnCount = Math.min(
        MAX_CATS - prev.length,
        Math.random() > 0.45 ? 3 : 2,
      );
      const spawned: FloatingCatItem[] = [];
      for (let i = 0; i < spawnCount; i++) {
        spawned.push({
          id: nextId + i,
          src: CAT_IMAGES[Math.floor(Math.random() * CAT_IMAGES.length)],
          x: 4 + Math.floor(Math.random() * 88),
          y: 5 + Math.floor(Math.random() * 84),
          size: 56 + Math.floor(Math.random() * 26),
          rotate: Math.floor(Math.random() * 32) - 16,
          duration: 4.8 + Math.random() * 3.2,
          delay: Math.random() * 1.4,
        });
      }
      return [...bounced, ...spawned];
    });
    setNextId((n) => n + 3);

    window.setTimeout(() => {
      setCats((prev) =>
        prev.map((it) => (it.id === clickedId ? { ...it, bouncing: false } : it)),
      );
    }, 320);
  };

  const handleReset = () => {
    setCats(INITIAL_CATS);
    setNextId(INITIAL_CATS.length + 1);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {cats.map((item) => (
          <button
            key={item.id}
            type="button"
            tabIndex={-1}
            onClick={() => handleClickCat(item.id)}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              width: `${item.size}px`,
              height: `${item.size}px`,
              animationDuration: `${item.duration}s`,
              animationDelay: `${item.delay}s`,
            }}
            className="animate-floatSlow pointer-events-auto absolute cursor-pointer select-none transition-transform duration-200 hover:scale-115 focus:outline-none"
            title="Klik kucing!"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.src}
              alt=""
              draggable={false}
              style={{
                transform: `rotate(${item.rotate}deg) scale(${item.bouncing ? 1.32 : 1})`,
              }}
              className="size-full object-contain drop-shadow-md transition-transform duration-200"
            />
          </button>
        ))}
      </div>

      {cats.length > 10 ? (
        <button
          type="button"
          onClick={handleReset}
          className="animate-scaleIn fixed bottom-4 right-4 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#0F2A5A] shadow-lg shadow-[#0F2A5A]/10 backdrop-blur-md transition hover:bg-sky-50"
        >
          <span>🐾 {cats.length} kucing</span>
          <span className="text-slate-300">&middot;</span>
          <span className="text-[#0095FF]">Reset</span>
        </button>
      ) : null}
    </>
  );
}
