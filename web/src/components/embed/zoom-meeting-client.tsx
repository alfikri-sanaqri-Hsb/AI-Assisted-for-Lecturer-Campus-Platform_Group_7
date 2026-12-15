"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { API_BASE_URL } from "@/config/data-source";

interface ZoomMtgStatic {
  setZoomJSLib: (path: string, dir: string) => void;
  preLoadWasm: () => void;
  prepareWebSDK: () => void;
  i18n: { load: (lang: string) => void; reload: (lang: string) => void };
  init: (config: {
    leaveUrl: string;
    patchJsMedia?: boolean;
    leaveOnPageUnload?: boolean;
    success: () => void;
    error: (err: unknown) => void;
  }) => void;
  join: (config: {
    signature: string;
    sdkKey: string;
    meetingNumber: string;
    passWord: string;
    userName: string;
    userEmail?: string;
    success: () => void;
    error: (err: unknown) => void;
  }) => void;
}

declare global {
  interface Window {
    ZoomMtg?: ZoomMtgStatic;
  }
}

const ZOOM_SDK_VERSION = "3.11.2";

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Gagal memuat skrip Zoom SDK: ${src}`));
    document.body.appendChild(script);
  });
}

function loadStylesheet(href: string): void {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

export function ZoomMeetingClient() {
  const searchParams = useSearchParams();
  const rawMeetingNumber = searchParams.get("meetingNumber") ?? searchParams.get("mn") ?? "";
  const passcode = searchParams.get("passcode") ?? searchParams.get("pwd") ?? "";
  const userName = searchParams.get("userName") ?? "Peserta Sahabat AlFaRy";
  const userEmail = searchParams.get("userEmail") ?? "";
  const role = Number(searchParams.get("role") ?? "0") === 1 ? 1 : 0;

  const cleanMeetingNumber = rawMeetingNumber.replace(/[\s-]+/g, "").trim();

  const [status, setStatus] = useState<"loading" | "joining" | "joined" | "error">("loading");
  const [statusMessage, setStatusMessage] = useState("Menyiapkan ruang Live Class Zoom...");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    async function startMeeting() {
      if (!cleanMeetingNumber || !/^\d{9,15}$/.test(cleanMeetingNumber)) {
        setStatus("error");
        setErrorMessage("Nomor meeting Zoom (meetingNumber) tidak valid atau kosong.");
        return;
      }

      try {
        setStatus("loading");
        setStatusMessage("Meminta signature keamanan dari server...");

        const base = API_BASE_URL.replace(/\/$/, "");
        const sigRes = await fetch(`${base}/zoom/signature`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ meetingNumber: cleanMeetingNumber, role }),
        });

        const sigJson = await sigRes.json().catch(() => null);
        if (!sigRes.ok || !sigJson?.success || !sigJson?.data?.signature) {
          throw new Error(sigJson?.message || `Gagal membuat signature Zoom (HTTP ${sigRes.status}).`);
        }

        const { signature, sdkKey } = sigJson.data as { signature: string; sdkKey: string };

        setStatusMessage("Memuat Zoom Meeting SDK...");
        loadStylesheet(`https://source.zoom.us/${ZOOM_SDK_VERSION}/css/bootstrap.css`);
        loadStylesheet(`https://source.zoom.us/${ZOOM_SDK_VERSION}/css/react-select.css`);

        const scripts = [
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/react.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/react-dom.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/redux.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/redux-thunk.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/lodash.min.js`,
          `https://source.zoom.us/zoom-meeting-${ZOOM_SDK_VERSION}.min.js`,
        ];
        for (const src of scripts) {
          await loadScript(src);
        }

        const ZoomMtg = window.ZoomMtg;
        if (!ZoomMtg) {
          throw new Error("Zoom Meeting SDK tidak tersedia setelah dimuat.");
        }

        ZoomMtg.setZoomJSLib(`https://source.zoom.us/${ZOOM_SDK_VERSION}/lib`, "/av");
        ZoomMtg.preLoadWasm();
        ZoomMtg.prepareWebSDK();

        setStatus("joining");
        setStatusMessage("Menghubungkan ke ruang Live Class...");

        ZoomMtg.init({
          leaveUrl: window.location.origin,
          patchJsMedia: true,
          leaveOnPageUnload: true,
          success: () => {
            ZoomMtg.join({
              signature,
              sdkKey,
              meetingNumber: cleanMeetingNumber,
              passWord: passcode,
              userName,
              ...(userEmail ? { userEmail } : {}),
              success: () => {
                setStatus("joined");
              },
              error: (err: unknown) => {
                setStatus("error");
                setErrorMessage(
                  err instanceof Error
                    ? err.message
                    : typeof err === "object" && err && "reason" in err
                      ? String((err as { reason?: unknown }).reason)
                      : "Gagal bergabung ke sesi Zoom.",
                );
              },
            });
          },
          error: (err: unknown) => {
            setStatus("error");
            setErrorMessage(
              err instanceof Error ? err.message : "Gagal menginisialisasi Zoom Meeting SDK.",
            );
          },
        });
      } catch (err) {
        setStatus("error");
        setErrorMessage(err instanceof Error ? err.message : "Terjadi kesalahan saat membuka Zoom.");
      }
    }

    void startMeeting();
  }, [cleanMeetingNumber, passcode, role, userEmail, userName]);

  const fallbackZoomUrl = cleanMeetingNumber
    ? `https://zoom.us/j/${cleanMeetingNumber}${passcode ? `?pwd=${encodeURIComponent(passcode)}` : ""}`
    : null;

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-slate-950 text-white">
      {status !== "joined" && (
        <div className="mx-4 w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900/90 p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-600/20 text-brand-400">
            {status === "error" ? (
              <span className="text-xl font-bold">!</span>
            ) : (
              <span className="size-6 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
            )}
          </div>

          <h1 className="text-base font-bold text-white">
            {status === "error" ? "Tidak Dapat Memuat Live Class" : "Sahabat AlFaRy Live Class"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {status === "error" ? errorMessage : statusMessage}
          </p>

          {cleanMeetingNumber ? (
            <p className="mt-3 font-mono text-[11px] text-slate-400">
              Meeting ID: {cleanMeetingNumber}
            </p>
          ) : null}

          {status === "error" && fallbackZoomUrl ? (
            <div className="mt-5 flex flex-col gap-2">
              <a
                href={fallbackZoomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-500"
              >
                Buka di Aplikasi Zoom
              </a>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                Coba Muat Ulang
              </button>
            </div>
          ) : null}
        </div>
      )}
      <div id="zmmtg-root" className="h-full w-full" />
    </div>
  );
}
