import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { NavLink } from "@/components/layout/nav-link";
import { NAV_BY_ROLE, type NavItem } from "@/lib/navigation";
import { ROLE_META, type Role } from "@/lib/roles";
import { LogoutButton } from "@/components/auth/logout-button";
import { SessionIdentity } from "@/components/auth/session-identity";
import { HeaderTools } from "@/components/layout/header-tools";
import { DATA_SOURCE_MODE, isApiDomain } from "@/config/data-source";

const navBase =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150";

function NavEntry({ item }: { item: NavItem }) {
  if (item.href) {
    return (
      <NavLink href={item.href}>
        <Icon name={item.icon} />
        {item.label}
      </NavLink>
    );
  }

  // Halaman belum tersedia: tampil nonaktif agar tidak tampak berfungsi.
  return (
    <span
      aria-disabled="true"
      title="Segera tersedia"
      className={`${navBase} cursor-not-allowed text-muted/60`}
    >
      <Icon name={item.icon} />
      {item.label}
    </span>
  );
}

export function AppShell({
  role,
  children,
}: {
  role: Role;
  children: ReactNode;
}) {
  const meta = ROLE_META[role];
  const groups = NAV_BY_ROLE[role];
  const otherRole: Role = role === "admin" ? "mentor" : "admin";
  const other = ROLE_META[otherRole];
  const realAuth = isApiDomain("auth");

  return (
    <div className="relative min-h-dvh lg:flex lg:h-screen lg:overflow-hidden text-ink font-sans selection:bg-brand-100 selection:text-brand-800">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-600 focus:shadow-glass"
      >
        Lewati ke konten utama
      </a>

      {/* Pengendali menu seluler */}
      <input
        id="nav-toggle"
        type="checkbox"
        aria-label="Menu navigasi"
        className="peer sr-only"
      />

      <label
        htmlFor="nav-toggle"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 bg-[#383B3F]/30 backdrop-blur-xs opacity-0 transition-opacity peer-checked:pointer-events-auto peer-checked:opacity-100 lg:hidden"
      />

      <aside className="fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col overflow-y-auto overscroll-contain scrollbar-thin bg-white/80 backdrop-blur-2xl shadow-[4px_0_24px_-8px_rgba(33,69,152,0.08)] ring-1 ring-white/80 transition-[transform,visibility] duration-200 max-lg:invisible max-lg:-translate-x-full peer-checked:max-lg:visible peer-checked:max-lg:translate-x-0 lg:static lg:inset-auto lg:h-full lg:translate-x-0 lg:visible">
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-5">
          <div className="flex items-center gap-3">
            {/* Logo Resmi Sahabat Alfary */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-icon.png"
              alt="Sahabat Alfary"
              className="size-9 shrink-0 rounded-xl bg-white p-1 object-contain shadow-sm ring-1 ring-brand-100/80"
            />
            <div className="leading-tight">
              <p className="text-sm font-bold text-ink">Sahabat Alfary</p>
              <p className="text-xs font-medium text-brand-600">Persiapan UTBK-SNBT</p>
            </div>
          </div>
          <label
            htmlFor="nav-toggle"
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface/80 lg:hidden"
          >
            <Icon name="close" />
            <span className="sr-only">Tutup menu navigasi</span>
          </label>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="flex-1 space-y-6 px-3 py-5"
        >
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted">
                {group.title}
              </p>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => (
                  <li key={item.label}>
                    <NavEntry item={item} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="m-3 shrink-0 rounded-2xl bg-brand-50/70 border border-brand-100/70 p-4 text-xs leading-relaxed text-brand-900 backdrop-blur-xs">
          <div className="flex items-center gap-1.5 font-semibold text-brand-700">
            <span className="size-2 rounded-full bg-brand-500 animate-pulse" />
            Mode Peran Dashboard
          </div>
          <p className="mt-1 text-ink/80">
            Sedang aktif sebagai <strong className="text-brand-700">{meta.label}</strong>. Jelajahi antarmuka peran lainnya:
          </p>
          {realAuth ? (
            <span
              aria-disabled="true"
              title="Pratinjau lintas peran tidak tersedia saat login sungguhan"
              className="mt-3 inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-white/60 px-3 py-1.5 text-xs font-semibold text-muted"
            >
              Pratinjau {other.label} tidak tersedia
            </span>
          ) : (
          <Link
            href={other.dashboardHref}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-brand-600 shadow-xs hover:bg-white hover:text-brand-700 hover:shadow transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            Buka tampilan {other.label} &rarr;
          </Link>
          )}
        </div>
        <div className="shrink-0 p-3 pt-1 pb-4">
          <LogoutButton variant="sidebar" />
        </div>
      </aside>

      <div className="app-main relative z-10 flex min-h-dvh flex-1 flex-col lg:h-full lg:min-h-0 lg:overflow-y-auto overscroll-contain">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 bg-white/75 backdrop-blur-xl shadow-[0_4px_20px_-6px_rgba(33,69,152,0.05)] px-4 sm:px-6 lg:px-8">
          <label
            htmlFor="nav-toggle"
            className="menu-button -ml-1 grid size-10 cursor-pointer place-items-center rounded-xl text-ink hover:bg-surface/80 lg:hidden"
          >
            <Icon name="menu" />
            <span className="sr-only">Buka menu navigasi</span>
          </label>

          <div className="mr-auto flex items-center gap-2.5">
            <p className="text-sm font-semibold sm:text-base text-ink">
              {meta.panelTitle}
            </p>
            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border ${
                DATA_SOURCE_MODE === "api"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  DATA_SOURCE_MODE === "api" ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {DATA_SOURCE_MODE === "api" ? "API Terhubung" : "Data demo"}
            </span>
          </div>

          <HeaderTools role={role} />

          <SessionIdentity role={role} />

          <LogoutButton variant="navbar" />
        </header>

        <main
          id="konten-utama"
          className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
