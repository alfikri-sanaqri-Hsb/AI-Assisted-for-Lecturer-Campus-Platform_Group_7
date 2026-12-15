"use client";

import { useState, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { API_BASE_URL } from "@/config/data-source";

interface ZoomEmbeddedClient {
  init: (config: {
    zoomAppRoot: HTMLElement;
    language?: string;
    patchJsMedia?: boolean;
    leaveOnPageUnload?: boolean;
    customize?: {
      video?: {
        isResizable?: boolean;
        viewSizes?: {
          default?: { width?: number; height?: number };
        };
      };
    };
  }) => Promise<unknown>;
  join: (config: {
    signature: string;
    sdkKey: string;
    meetingNumber: string;
    password?: string;
    userName: string;
    userEmail?: string;
  }) => Promise<unknown>;
}

interface ZoomMtgEmbeddedStatic {
  createClient: () => ZoomEmbeddedClient;
}

declare global {
  interface Window {
    ZoomMtgEmbedded?: ZoomMtgEmbeddedStatic;
  }
}

const ZOOM_SDK_VERSION = "3.11.2";

type JoinPhase = "ready" | "checking_media" | "loading_sdk" | "joining" | "joined" | "error";
type MediaPermissionState = "idle" | "requesting" | "granted" | "denied" | "unsupported";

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
  const classTitle = searchParams.get("title") ?? "Kelas Live Sahabat Alfary";
  const mentorName = searchParams.get("mentor") ?? searchParams.get("mentorName") ?? "Tim Mentor Sahabat Alfary";
  const isLive = (searchParams.get("live") ?? "1") !== "0";
  const explicitMeetingUrl = searchParams.get("meetingUrl") ?? searchParams.get("meeting_url") ?? "";

  const cleanMeetingNumber = rawMeetingNumber.replace(/[\s-]+/g, "").trim();
  const fallbackZoomUrl =
    explicitMeetingUrl ||
    (cleanMeetingNumber
      ? `https://zoom.us/j/${cleanMeetingNumber}${passcode ? `?pwd=${encodeURIComponent(passcode)}` : ""}`
      : null);

  const [phase, setPhase] = useState<JoinPhase>("ready");
  const [statusMessage, setStatusMessage] = useState("Siap bergabung ke ruang kelas live");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mediaState, setMediaState] = useState<MediaPermissionState>("idle");
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const sdkContainerRef = useRef<HTMLDivElement | null>(null);
  const joiningRef = useRef(false);

  const requestCameraAndMic = useCallback(async (): Promise<boolean> => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMediaState("unsupported");
      setMediaNotice("Perangkat/WebView tidak mendukung pratinjau kamera otomatis. Zoom SDK akan meminta izin saat masuk.");
      return true;
    }

    setMediaState("requesting");
    setMediaNotice(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      // Hentikan stream sementara agar kamera & mikrofon bebas dipakai Zoom Meeting SDK
      stream.getTracks().forEach((track) => track.stop());
      setMediaState("granted");
      return true;
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      setMediaState("denied");
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setMediaNotice(
          "Izin Kamera & Mikrofon ditolak. Aktifkan izin Kamera & Mikrofon di pengaturan browser/HP agar video dan suaramu aktif di kelas.",
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setMediaNotice("Kamera atau mikrofon tidak ditemukan pada perangkat ini. Kamu tetap dapat bergabung untuk menyimak kelas.");
        return true;
      } else {
        setMediaNotice("Tidak dapat mengakses kamera/mikrofon secara otomatis. Pastikan tidak sedang dipakai aplikasi lain.");
      }
      return false;
    }
  }, []);

  const joinMeeting = useCallback(
    async (skipMediaPrecheck = false) => {
      if (joiningRef.current) return;

      if (!cleanMeetingNumber || !/^\d{9,15}$/.test(cleanMeetingNumber)) {
        setPhase("error");
        setErrorMessage("Nomor meeting Zoom (meetingNumber) tidak valid atau kosong.");
        return;
      }

      joiningRef.current = true;
      setErrorMessage(null);

      try {
        if (!skipMediaPrecheck) {
          setPhase("checking_media");
          setStatusMessage("Meminta izin Kamera & Mikrofon...");
          const allowed = await requestCameraAndMic();
          if (!allowed) {
            joiningRef.current = false;
            setPhase("ready");
            return;
          }
        }

        setPhase("loading_sdk");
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

        setStatusMessage("Memuat Zoom Live Player...");
        loadStylesheet(`https://source.zoom.us/${ZOOM_SDK_VERSION}/css/bootstrap.css`);
        loadStylesheet(`https://source.zoom.us/${ZOOM_SDK_VERSION}/css/react-select.css`);

        const scripts = [
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/react.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/react-dom.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/redux.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/redux-thunk.min.js`,
          `https://source.zoom.us/${ZOOM_SDK_VERSION}/lib/vendor/lodash.min.js`,
          `https://source.zoom.us/zoom-meeting-embedded-${ZOOM_SDK_VERSION}.min.js`,
        ];

        for (const src of scripts) {
          await loadScript(src);
        }

        const ZoomMtgEmbedded = window.ZoomMtgEmbedded;
        const rootEl = sdkContainerRef.current;
        if (!ZoomMtgEmbedded || !rootEl) {
          throw new Error("Komponen Zoom Live Player tidak tersedia di perangkat ini.");
        }

        setPhase("joining");
        setStatusMessage("Menghubungkan ke ruang Live Class...");

        const client = ZoomMtgEmbedded.createClient();
        const width = Math.max(320, Math.min(rootEl.clientWidth || window.innerWidth, 1280));
        const height = Math.max(240, Math.min(rootEl.clientHeight || Math.round((width * 9) / 16), 720));

        await client.init({
          zoomAppRoot: rootEl,
          language: "en-US",
          patchJsMedia: true,
          leaveOnPageUnload: true,
          customize: {
            video: {
              isResizable: false,
              viewSizes: {
                default: { width, height },
              },
            },
          },
        });

        await client.join({
          signature,
          sdkKey,
          meetingNumber: cleanMeetingNumber,
          password: passcode,
          userName,
          ...(userEmail ? { userEmail } : {}),
        });

        setPhase("joined");
      } catch (err) {
        joiningRef.current = false;
        setPhase("error");
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === "object" && err && "reason" in err
              ? String((err as { reason?: unknown }).reason)
              : "Gagal menghubungkan ke sesi Zoom.";
        setErrorMessage(msg);
      }
    },
    [cleanMeetingNumber, passcode, requestCameraAndMic, role, userEmail, userName],
  );

  const mediaStatusLabel =
    mediaState === "granted"
      ? "Kamera & Mikrofon Diizinkan"
      : mediaState === "requesting"
        ? "Meminta izin Kamera & Mikrofon..."
        : mediaState === "denied"
          ? "Izin Kamera & Mikrofon Ditolak"
          : mediaState === "unsupported"
            ? "Izin media dikelola oleh Zoom"
            : "Kamera & Mikrofon akan diaktifkan saat bergabung";

  const mediaDotClass =
    mediaState === "granted"
      ? "bg-emerald-400"
      : mediaState === "denied"
        ? "bg-rose-400"
        : mediaState === "requesting"
          ? "bg-amber-400 animate-pulse"
          : "bg-sky-300";

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#07142C] p-3 text-white sm:p-5">
      <div className="relative flex aspect-video w-full max-w-5xl min-h-[340px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#0F2A5A] via-[#163676] to-[#1E40AF] shadow-[0_24px_70px_-15px_rgba(0,0,0,0.65)]">
        {/* Top bar ringan dengan badge LIVE & tombol cadangan */}
        <div className="z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-slate-950/70 to-transparent px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {isLive ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                <span className="size-2 animate-ping rounded-full bg-white" />
                <span className="relative -ml-3.5 size-2 rounded-full bg-white" />
                LIVE
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
                KELAS ONLINE
              </span>
            )}
            <span className="truncate text-xs font-semibold text-white/95 sm:text-sm">{classTitle}</span>
          </div>

          {fallbackZoomUrl ? (
            <a
              href={fallbackZoomUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-sm transition hover:bg-white/20"
            >
              Buka via Aplikasi Zoom
            </a>
          ) : null}
        </div>

        {/* Container Zoom Meeting SDK Embedded */}
        <div
          ref={sdkContainerRef}
          id="meetingSDKElement"
          className={`relative z-10 flex-1 w-full ${phase === "joined" ? "block" : "hidden"}`}
        />

        {/* Pre-Join / Loading / Error Overlay di dalam kotak player */}
        {phase !== "joined" && (
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-6 pt-2 text-center">
            {/* Dekorasi cahaya halus */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -left-16 -top-16 size-56 rounded-full bg-sky-400/20 blur-3xl" />
              <div className="absolute -bottom-20 -right-12 size-64 rounded-full bg-blue-300/15 blur-3xl" />
            </div>

            <div className="relative z-10 flex max-w-md flex-col items-center">
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur-md">
                {phase === "checking_media" || phase === "loading_sdk" || phase === "joining" ? (
                  <span className="size-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : phase === "error" ? (
                  <svg viewBox="0 0 24 24" className="size-7 text-rose-300" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v5M12 16h.01" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="size-7 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14v-4z" />
                    <rect x="3" y="6" width="12" height="12" rx="2.5" />
                  </svg>
                )}
              </div>

              <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">{classTitle}</h1>
              <p className="mt-1 text-xs font-medium text-sky-100/90 sm:text-sm">
                Mentor: {mentorName}
                {cleanMeetingNumber ? ` • ID ${cleanMeetingNumber}` : ""}
              </p>

              {phase === "ready" ? (
                <>
                  <button
                    type="button"
                    onClick={() => void joinMeeting(false)}
                    className="mt-5 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-[#0F2A5A] shadow-xl shadow-slate-950/30 transition hover:scale-[1.02] hover:bg-sky-50 active:scale-[0.98]"
                  >
                    <svg viewBox="0 0 24 24" className="size-5 text-[#1E40AF]" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14v-4z" />
                      <rect x="3" y="6" width="12" height="12" rx="2.5" />
                    </svg>
                    Gabung Rapat Zoom
                  </button>

                  {/* Indikator izin Kamera & Mikrofon */}
                  <div className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/35 px-3.5 py-1.5 text-[11px] font-medium text-sky-100 backdrop-blur-sm">
                    <span className={`size-2 rounded-full ${mediaDotClass}`} />
                    <span>{mediaStatusLabel}</span>
                  </div>

                  {mediaNotice ? (
                    <div className="mt-3 rounded-2xl border border-amber-300/35 bg-amber-500/15 px-4 py-2.5 text-left text-[11px] leading-relaxed text-amber-100">
                      <p>{mediaNotice}</p>
                      {mediaState === "denied" ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void joinMeeting(false)}
                            className="rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/30"
                          >
                            Coba Minta Izin Lagi
                          </button>
                          <button
                            type="button"
                            onClick={() => void joinMeeting(true)}
                            className="rounded-lg border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-white/90 transition hover:bg-white/10"
                          >
                            Tetap Gabung Tanpa Kamera
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </>
              ) : phase === "error" ? (
                <div className="mt-4 w-full">
                  <p className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-2.5 text-xs leading-relaxed text-rose-100">
                    {errorMessage || "Gagal menghubungkan ke ruang kelas Zoom."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void joinMeeting(false)}
                      className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0F2A5A] transition hover:bg-sky-50"
                    >
                      Coba Gabung Lagi
                    </button>
                    {fallbackZoomUrl ? (
                      <a
                        href={fallbackZoomUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                      >
                        Buka via Aplikasi Zoom
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs font-medium text-sky-100/90">{statusMessage}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
