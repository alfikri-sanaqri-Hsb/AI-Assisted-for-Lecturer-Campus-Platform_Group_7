"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { NAV_BY_ROLE } from "@/lib/navigation";
import type { Role } from "@/lib/roles";
import { dashboardService } from "@/services";
import { sessionStore } from "@/lib/auth/session";
import { ACTIVE_MOCK_MENTOR } from "@/config/mock-identities";

type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

export function HeaderTools({ role }: { role: Role }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const navItems = useMemo(() => {
    const groups = NAV_BY_ROLE[role];
    return groups.flatMap((g) =>
      g.items
        .filter((i): i is typeof i & { href: string } => Boolean(i.href))
        .map((i) => ({ ...i, group: g.title })),
    );
  }, [role]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [navItems, query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    setLoadingNotifs(true);
    try {
      const list: NotificationItem[] = [];
      if (role === "admin") {
        const metrics = await dashboardService.getAdminDashboardMetrics();
        if (metrics) {
          const pendingCount = metrics.pendingReviewsCount ?? 0;
          if (pendingCount > 0) {
            list.push({
              id: "pending-review",
              title: `${pendingCount} konten menunggu verifikasi`,
              detail: "Periksa pengajuan materi, soal, atau tryout dari mentor.",
              href: "/admin/content-review",
            });
          }
          const upcoming = metrics.upcomingSchedules ?? [];
          if (upcoming.length > 0) {
            list.push({
              id: "upcoming-schedule",
              title: `${upcoming.length} agenda terdekat`,
              detail: upcoming[0].title,
              href: "/admin/schedules",
            });
          }
          for (const act of (metrics.recentActivities ?? []).slice(0, 3)) {
            list.push({
              id: `act-${act.id}`,
              title: act.action,
              detail: `${act.actorName} — ${act.targetTitle || act.details}`,
              href: "/admin/dashboard",
            });
          }
        }
      } else {
        const session = sessionStore.get();
        const mentorId = session ? String(session.id) : ACTIVE_MOCK_MENTOR.id;
        const metrics = await dashboardService.getMentorDashboardMetrics(mentorId);
        if (metrics) {
          const revisionCount = metrics.needsRevisionCount ?? 0;
          if (revisionCount > 0) {
            list.push({
              id: "needs-revision",
              title: `${revisionCount} konten perlu revisi`,
              detail: "Periksa catatan revisi dari Admin pada materi atau soal.",
              href: "/mentor/materials",
            });
          }
          const upcoming = metrics.upcomingSchedules ?? [];
          if (upcoming.length > 0) {
            list.push({
              id: "mentor-schedule",
              title: `${upcoming.length} jadwal sesi terdekat`,
              detail: upcoming[0].title,
              href: "/mentor/schedules",
            });
          }
        }
      }
      setNotifs(list);
    } catch {
      setNotifs([]);
    } finally {
      setLoadingNotifs(false);
    }
  };

  const toggleNotifs = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setSearchOpen(false);
    if (next) void loadNotifications();
  };

  return (
    <div ref={containerRef} className="flex items-center gap-3">
      {/* Pencarian Cepat Menu */}
      <div className="relative hidden w-72 md:block lg:w-80">
        <label className="relative block">
          <span className="sr-only">Cari menu atau fitur</span>
          <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted">
            <Icon name="search" className="size-4" />
          </span>
          <input
            type="search"
            value={query}
            onFocus={() => { setSearchOpen(true); setNotifOpen(false); }}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && filteredItems[0]) {
                e.preventDefault();
                router.push(filteredItems[0].href);
                setSearchOpen(false);
                setQuery("");
              }
            }}
            placeholder="Cari menu (siswa, soal, jadwal...)"
            className="h-10 w-full rounded-xl border border-line bg-white/80 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </label>

        {searchOpen && (
          <div className="absolute right-0 left-0 top-12 z-40 rounded-2xl border border-line/80 bg-white p-2 shadow-xl">
            {filteredItems.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted">Menu tidak ditemukan.</p>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {filteredItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => { setSearchOpen(false); setQuery(""); }}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-brand-50 hover:text-brand-700"
                    >
                      <span className="flex items-center gap-2">
                        <Icon name={item.icon} className="size-4 text-brand-600" />
                        {item.label}
                      </span>
                      <span className="text-[11px] text-muted">{item.group}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Tombol Notifikasi */}
      <div className="relative">
        <button
          type="button"
          onClick={toggleNotifs}
          aria-label="Notifikasi"
          aria-expanded={notifOpen}
          className="grid size-10 place-items-center rounded-xl border border-line/80 bg-white/80 text-ink transition-colors hover:bg-white hover:text-brand-600"
        >
          <Icon name="bell" />
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl border border-line/80 bg-white p-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-line/60 pb-2">
              <p className="text-xs font-bold text-ink">Notifikasi &amp; Pengingat</p>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-[11px] text-muted hover:text-ink"
              >
                Tutup
              </button>
            </div>
            <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
              {loadingNotifs ? (
                <p className="py-4 text-center text-xs text-muted">Memuat notifikasi...</p>
              ) : notifs.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted">Belum ada notifikasi baru.</p>
              ) : (
                notifs.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => setNotifOpen(false)}
                    className="block rounded-xl border border-line/60 bg-surface/60 p-2.5 text-xs hover:bg-brand-50/60"
                  >
                    <p className="font-semibold text-ink">{n.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted line-clamp-2">{n.detail}</p>
                  </Link>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
