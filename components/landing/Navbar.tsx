"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Menu, X } from "lucide-react";
import { navLinks, siteConfig } from "@/lib/site";

const sectionIds = navLinks.map((link) => link.href.slice(1));

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("beranda");

  const headerRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  // Fokus dikembalikan ke tombol menu, kecuali saat menutup lewat pilihan tautan
  const restoreFocusRef = useRef(true);

  const closeDrawer = (restoreFocus = true) => {
    restoreFocusRef.current = restoreFocus;
    setOpen(false);
  };

  // Tandai menu sesuai bagian halaman yang sedang dibaca
  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Garis progres baca dan bayangan header saat halaman digulir
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;

      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }
      if (headerRef.current) {
        headerRef.current.dataset.scrolled = String(window.scrollY > 8);
      }
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Perilaku drawer: latar dikunci, fokus terjebak di dalam, Escape menutup
  useEffect(() => {
    if (!open) return;

    const backgroundRegions = [
      headerRef.current,
      document.getElementById("konten"),
      document.querySelector<HTMLElement>("footer"),
    ].filter((el): el is HTMLElement => el !== null);

    backgroundRegions.forEach((el) => el.setAttribute("inert", ""));
    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        restoreFocusRef.current = true;
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled])",
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // Jika layar melebar ke desktop saat drawer terbuka, tutup otomatis
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const handleViewport = () => {
      if (desktopQuery.matches) {
        restoreFocusRef.current = false;
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", handleViewport);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", handleViewport);
      backgroundRegions.forEach((el) => el.removeAttribute("inert"));
      document.body.style.overflow = previousOverflow;
      if (restoreFocusRef.current) menuButton?.focus();
      restoreFocusRef.current = true;
    };
  }, [open]);

  return (
    <>
      {/* Header melayang berbentuk pil: tidak ada garis batas selebar layar */}
      <header
        ref={headerRef}
        data-scrolled="false"
        className="group sticky top-0 z-50 px-3 pt-3 sm:px-6"
      >
        <div className="relative mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white/70 bg-white/70 px-4 py-2.5 shadow-lg shadow-blue-900/5 backdrop-blur-xl backdrop-saturate-150 transition-shadow duration-300 group-data-[scrolled=true]:shadow-xl group-data-[scrolled=true]:shadow-blue-900/10 sm:px-6">
          {/* Logo & Nama Brand */}
          <Link
            href="#beranda"
            className="flex items-center gap-2.5 rounded-full text-slate-900 transition-opacity hover:opacity-90"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-md shadow-blue-500/25">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Sahabat <span className="text-brand">Alfary</span>
            </span>
          </Link>

          {/* Navigasi Desktop */}
          <nav
            className="hidden items-center gap-6 md:flex lg:gap-8"
            aria-label="Navigasi utama"
          >
            {navLinks.map((link) => {
              const isActive = activeId === link.href.slice(1);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative rounded-md px-1 py-2 text-sm font-medium transition-colors after:absolute after:inset-x-1 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-brand after:transition-transform after:duration-300 hover:text-brand ${
                    isActive
                      ? "text-brand after:scale-x-100"
                      : "text-slate-600 after:scale-x-0 hover:after:scale-x-50"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* CTA Desktop */}
          <div className="hidden md:block">
            <Link
              href={siteConfig.appUrl}
              className="inline-flex items-center justify-center rounded-full bg-action px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-action-strong hover:shadow-lg hover:shadow-blue-500/25"
            >
              Mulai Belajar
            </Link>
          </div>

          {/* Tombol Hamburger Mobile */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => {
              restoreFocusRef.current = true;
              setOpen(true);
            }}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/60 text-slate-700 shadow-sm backdrop-blur-md transition-colors hover:bg-brand-soft hover:text-brand md:hidden"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-controls="menu-mobile"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>

          {/* Garis progres baca: menunjukkan posisi di halaman */}
          <div
            aria-hidden="true"
            className="absolute inset-x-8 bottom-0 h-0.5 overflow-hidden rounded-full"
          >
            <div
              ref={progressRef}
              className="h-full origin-left bg-gradient-to-r from-blue-500 via-blue-400 to-sky-300"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </div>
      </header>

      {/* Drawer menu mobile: overlay di atas halaman, tidak mendorong konten */}
      <div
        className={`fixed inset-0 z-[60] md:hidden ${
          open ? "" : "pointer-events-none"
        }`}
      >
        {/* Scrim gelap dengan blur pada area yang tertutup */}
        <div
          aria-hidden="true"
          onClick={() => closeDrawer(true)}
          className={`absolute inset-0 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Panel kaca dengan sudut kiri membulat */}
        <div
          ref={drawerRef}
          id="menu-mobile"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          inert={!open}
          className={`absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col rounded-l-[2rem] border-l border-white/60 bg-white/80 shadow-2xl shadow-slate-950/30 backdrop-blur-2xl backdrop-saturate-150 transition-[transform,visibility] duration-300 ease-out ${
            open ? "visible translate-x-0" : "invisible translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-6 py-5">
            <span className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Menu
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => closeDrawer(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/70 text-slate-700 shadow-sm transition-colors hover:bg-brand-soft hover:text-brand"
              aria-label="Tutup menu navigasi"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <nav
            className="flex-1 overflow-y-auto px-4 pb-4"
            aria-label="Navigasi mobile"
          >
            <ul className="space-y-1">
              {navLinks.map((link, index) => {
                const isActive = activeId === link.href.slice(1);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => closeDrawer(false)}
                      aria-current={isActive ? "location" : undefined}
                      style={{
                        transitionDelay: open ? `${110 + index * 45}ms` : "0ms",
                      }}
                      className={`flex min-h-12 items-center gap-3 rounded-full px-5 text-base font-semibold transition-[opacity,translate,background-color,color] duration-300 ${
                        open
                          ? "translate-x-0 opacity-100"
                          : "translate-x-4 opacity-0"
                      } ${
                        isActive
                          ? "bg-brand-soft text-brand-strong"
                          : "text-slate-700 hover:bg-white/80 hover:text-brand"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full transition-colors ${
                          isActive ? "bg-brand" : "bg-slate-300"
                        }`}
                      />
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="px-6 pb-7 pt-5">
            <Link
              href={siteConfig.appUrl}
              onClick={() => closeDrawer(false)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-action px-5 text-base font-semibold text-white shadow-lg shadow-blue-500/20 transition-colors hover:bg-action-strong"
            >
              <span>Mulai Belajar</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="mt-4 text-center text-sm leading-relaxed text-slate-600">
              {siteConfig.tagline}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
