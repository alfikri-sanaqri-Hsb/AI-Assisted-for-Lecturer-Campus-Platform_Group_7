"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";

export type ConfirmVariant = "danger" | "warning" | "brand";

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
}

export type NoticeTone = "success" | "error" | "info";

interface NoticeItem {
  id: number;
  message: string;
  tone: NoticeTone;
}

interface ConfirmState extends ConfirmDialogOptions {
  resolve: (confirmed: boolean) => void;
}

interface FeedbackContextValue {
  confirm: (options: ConfirmDialogOptions) => Promise<boolean>;
  notify: (message: string, tone?: NoticeTone) => void;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

// Jembatan imperatif agar hook/komponen di luar tree atau utilitas tetap bisa memicu PopupNotice global.
type NoticeListener = (message: string, tone: NoticeTone) => void;
const noticeListeners = new Set<NoticeListener>();

export function notifyPopup(message: string, tone: NoticeTone = "success") {
  noticeListeners.forEach((listener) => listener(message, tone));
}

export function useConfirmDialog() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("useConfirmDialog must be used within AppFeedbackProvider");
  }
  return ctx.confirm;
}

export function usePopupNotice() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("usePopupNotice must be used within AppFeedbackProvider");
  }
  return ctx.notify;
}

export function AppFeedbackProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const nextIdRef = useRef(1);

  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(t);
  }, []);

  const notify = useCallback((message: string, tone: NoticeTone = "success") => {
    const id = nextIdRef.current++;
    setNotices((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setNotices((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    const listener: NoticeListener = (msg, tone) => notify(msg, tone);
    noticeListeners.add(listener);
    return () => {
      noticeListeners.delete(listener);
    };
  }, [notify]);

  const confirm = useCallback((options: ConfirmDialogOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const closeConfirm = useCallback(
    (result: boolean) => {
      setConfirmState((current) => {
        if (current) current.resolve(result);
        return null;
      });
    },
    [],
  );

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeConfirm(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmState, closeConfirm]);

  const variant: ConfirmVariant = confirmState?.variant ?? "danger";

  return (
    <FeedbackContext.Provider value={{ confirm, notify }}>
      {children}

      {/* Global Confirm Dialog Portal (Selalu Tengah Layar, z-[99999]) */}
      {mounted && confirmState
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="global-confirm-title"
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
            >
              <div
                aria-hidden="true"
                onClick={() => closeConfirm(false)}
                className="fixed inset-0"
              />
              <div className="animate-scaleIn relative z-10 mx-4 w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-2xl shadow-[#0F2A5A]/20">
                <span
                  className={`mx-auto grid size-16 place-items-center rounded-full ${
                    variant === "danger"
                      ? "bg-rose-50 text-rose-600 ring-8 ring-rose-50/70"
                      : variant === "warning"
                        ? "bg-amber-50 text-amber-600 ring-8 ring-amber-50/70"
                        : "bg-sky-50 text-[#0095FF] ring-8 ring-sky-50/70"
                  }`}
                >
                  <Icon name={variant === "brand" ? "check" : "alert"} className="size-8" />
                </span>

                <h3
                  id="global-confirm-title"
                  className="mt-5 text-lg font-extrabold tracking-tight text-[#0F2A5A]"
                >
                  {confirmState.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {confirmState.message}
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => closeConfirm(false)}
                    className="min-h-11 flex-1 cursor-pointer rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                  >
                    {confirmState.cancelLabel || "Batal"}
                  </button>
                  <button
                    type="button"
                    onClick={() => closeConfirm(true)}
                    className={`min-h-11 flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors ${
                      variant === "danger"
                        ? "bg-rose-600 hover:bg-rose-700"
                        : variant === "warning"
                          ? "bg-amber-500 hover:bg-amber-600"
                          : "bg-[#0095FF] hover:bg-[#1E40AF]"
                    }`}
                  >
                    {confirmState.confirmLabel || "Ya, Lanjutkan"}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {/* Global Popup Notice Portal (Floating Top-Center, z-[100000]) */}
      {mounted && notices.length > 0
        ? createPortal(
            <div
              aria-live="polite"
              className="pointer-events-none fixed inset-x-0 top-5 z-[100000] flex flex-col items-center gap-2 px-4"
            >
              {notices.map((n) => {
                const isError = n.tone === "error";
                return (
                  <div
                    key={n.id}
                    role={isError ? "alert" : "status"}
                    className={`animate-scaleIn pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl backdrop-blur-md ${
                      isError
                        ? "border-rose-200 bg-rose-50/95 text-rose-800 shadow-rose-600/15"
                        : "border-sky-200 bg-white/95 text-[#0F2A5A] shadow-[#0F2A5A]/15"
                    }`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full ${
                        isError
                          ? "bg-rose-100 text-rose-600"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      <Icon name={isError ? "alert" : "check"} className="size-4" />
                    </span>
                    <p className="min-w-0 flex-1 text-xs sm:text-sm leading-snug">{n.message}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setNotices((prev) => prev.filter((item) => item.id !== n.id))
                      }
                      aria-label="Tutup pemberitahuan"
                      className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Icon name="close" className="size-4" />
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </FeedbackContext.Provider>
  );
}
