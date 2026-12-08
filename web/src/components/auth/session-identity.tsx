"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sessionStore } from "@/lib/auth/session";
import { authService } from "@/lib/auth/auth-service";
import { LOGIN_PATH } from "@/lib/auth/access";
import { isApiDomain } from "@/config/data-source";
import { ROLE_META, type Role } from "@/lib/roles";

export function SessionIdentity({ role }: { role: Role }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const realAuth = isApiDomain("auth");

  const sessionInfo = useSyncExternalStore(
    sessionStore.subscribe,
    () => {
      const session = sessionStore.get();
      return JSON.stringify({
        displayName: session?.displayName || session?.email || ROLE_META[role].label,
        email: session?.email || "",
      });
    },
    () => JSON.stringify({ displayName: ROLE_META[role].label, email: "" }),
  );

  const { displayName, email } = JSON.parse(sessionInfo) as {
    displayName: string;
    email: string;
  };
  const initials =
    displayName.trim().slice(0, 2).toUpperCase() || ROLE_META[role].label.slice(0, 1);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleLogout = () => {
    setOpen(false);
    authService.logout();
    router.replace(LOGIN_PATH);
  };

  return (
    <div ref={menuRef} className="relative border-l border-line/80 pl-3 sm:pl-4">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Menu akun ${displayName}`}
        className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <span
          aria-hidden="true"
          className="grid size-9 sm:size-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 ring-2 ring-brand-500/20"
        >
          {initials}
        </span>
        <div className="hidden leading-tight sm:block">
          <p className="max-w-44 truncate text-sm font-semibold text-ink">{displayName}</p>
          <p className="text-xs text-muted">{ROLE_META[role].label}</p>
        </div>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-2xl border border-line/80 bg-white/95 p-2 shadow-glass backdrop-blur-xl z-40"
        >
          <div className="border-b border-line/60 px-3 py-2">
            <p className="truncate text-xs font-bold text-ink">{displayName}</p>
            {email && <p className="truncate text-[11px] text-muted">{email}</p>}
            <span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 border border-brand-100">
              {ROLE_META[role].label}
            </span>
          </div>

          <div className="mt-1 space-y-1">
            {role === "mentor" && (
              <Link
                href="/mentor/profile"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-surface transition-colors"
              >
                Profil Saya
              </Link>
            )}
            {realAuth && (
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                Keluar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
