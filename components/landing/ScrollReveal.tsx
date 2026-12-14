"use client";

import { useEffect } from "react";

/**
 * Mengatur animasi masuk saat scroll. Tidak merender apa pun.
 *
 * Dua jenis penanda:
 * - `data-reveal`: elemen yang muncul (fade + blur + geser) saat masuk layar.
 *   Elemen di bawah layar disiapkan tersembunyi sejak awal.
 * - `data-replay`: elemen Hero yang sudah beranimasi lewat CSS saat halaman
 *   dibuka. Setelah keluar dari atas layar, ia disiapkan ulang sehingga
 *   kembali blur-in saat pengguna menggulir ke atas lagi.
 *
 * Pemutaran ulang:
 * - Setelah pengguna pernah menggulir jauh lalu kembali ke dekat puncak,
 *   semua elemen `data-reveal` yang berada di bawah layar disiapkan ulang,
 *   jadi efek terulang saat digulir turun lagi.
 * - Elemen hanya disiapkan ulang saat berada di luar layar, sehingga tidak
 *   ada kedipan.
 *
 * Tanpa JavaScript, atau jika pengguna meminta gerakan dikurangi, semua
 * konten tetap terlihat dan tidak ada yang disembunyikan. Gaya transisi
 * ada di globals.css.
 */
export default function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const revealTargets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    const replayTargets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-replay]"),
    );
    const timers = new Map<HTMLElement, number>();

    const clearTimer = (element: HTMLElement) => {
      const timer = timers.get(element);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timers.delete(element);
      }
    };

    // Memulai ulang animasi CSS (misalnya bar progres pada ilustrasi Hero)
    const restartAnimation = (element: HTMLElement) => {
      element.style.animation = "none";
      void element.offsetWidth;
      element.style.animation = "";
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const element = entry.target as HTMLElement;

          observer.unobserve(element);
          element.dataset.revealState = "shown";

          if (element.hasAttribute("data-replay")) {
            element
              .querySelectorAll<HTMLElement>(".animate-grow")
              .forEach(restartAnimation);
          }

          // Setelah transisi selesai, lepas penanda agar gaya hover normal kembali
          clearTimer(element);
          timers.set(
            element,
            window.setTimeout(() => {
              delete element.dataset.revealState;
              timers.delete(element);
            }, 1100),
          );
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    // Siapkan elemen: sembunyikan lalu tunggu sampai masuk layar
    const arm = (element: HTMLElement) => {
      if (element.dataset.revealState === "hidden") return;
      clearTimer(element);
      // Animasi CSS bawaan (fill forwards) akan menimpa keadaan tersembunyi,
      // jadi dimatikan; transisi di globals.css yang mengambil alih.
      if (element.hasAttribute("data-replay")) {
        element.style.animation = "none";
      }
      element.dataset.revealState = "hidden";
      observer.observe(element);
    };

    // Kondisi awal: elemen di bawah lipatan layar disembunyikan
    revealTargets.forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight * 0.92) {
        arm(element);
      }
    });

    let wasFar = false;
    let frame = 0;

    const update = () => {
      frame = 0;
      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight;

      if (scrollY > viewportHeight * 1.5) wasFar = true;

      // Hero: siapkan ulang begitu seluruhnya sudah di atas layar
      replayTargets.forEach((element) => {
        if (
          element.dataset.revealState !== "hidden" &&
          element.getBoundingClientRect().bottom < 0
        ) {
          arm(element);
        }
      });

      // Kembali ke dekat puncak setelah menggulir jauh: siapkan ulang
      // semua elemen yang kini berada di bawah layar
      if (wasFar && scrollY < viewportHeight * 0.4) {
        wasFar = false;
        revealTargets.forEach((element) => {
          if (element.getBoundingClientRect().top > viewportHeight) {
            arm(element);
          }
        });
      }
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
      [...revealTargets, ...replayTargets].forEach((element) => {
        delete element.dataset.revealState;
      });
      replayTargets.forEach((element) => {
        element.style.removeProperty("animation");
      });
    };
  }, []);

  return null;
}
