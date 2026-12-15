"use client";
import { formatDateId } from "@/lib/format";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";
import { SimulationBanner } from "@/components/dashboard/simulation-badge";
import { StatSection } from "@/components/dashboard/stat-section";
import { ContentFlowPanel } from "@/components/dashboard/content-flow-panel";
import { GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon, type IconName } from "@/components/ui/icon";
import { dashboardService, settingsService } from "@/services";
import type { MentorPermissions } from "@/types";
import { sessionStore } from "@/lib/auth/session";
import { ACTIVE_MOCK_MENTOR } from "@/config/mock-identities";

export default function MentorDashboardPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof dashboardService.getMentorDashboardMetrics>> | null>(null);
  const [permissions, setPermissions] = useState<MentorPermissions | null>(null);
  const [error, setError] = useState(false);
  const [showAuthorityModal, setShowAuthorityModal] = useState(false);

  const loadMetrics = useCallback(() => {
    const mentorId = String(sessionStore.get()?.id ?? ACTIVE_MOCK_MENTOR.id);
    dashboardService.getMentorDashboardMetrics(mentorId).then(setData).catch(() => setError(true));
    settingsService
      .getMentorProfile(mentorId)
      .then((profile) => {
        if (profile.permissions) setPermissions(profile.permissions);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadMetrics();
    const onFocus = () => loadMetrics();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadMetrics]);

  if (error) return <p role="alert" className="p-6 text-sm text-rose-700">Ringkasan dashboard gagal dimuat. Silakan muat ulang halaman.</p>;
  if (!data) return <p role="status" className="p-6 text-sm text-muted">Memuat ringkasan dashboard…</p>;

  const stats = [
    {
      id: "own-materials",
      label: "Materi Saya",
      value: data.ownMaterialsCount,
      hint: data.publishedCount === null ? "Belum tersedia" : `${data.publishedCount} konten telah terbit ke siswa`,
      icon: "book" as IconName,
    },
    {
      id: "own-questions",
      label: "Bank Soal Saya",
      value: data.ownQuestionsCount,
      hint: data.pendingReviewCount === null ? "Belum tersedia" : `${data.pendingReviewCount} konten menunggu verifikasi`,
      icon: "file" as IconName,
    },
    {
      id: "own-tryouts",
      label: "Paket TryOut Saya",
      value: data.ownTryoutsCount,
      hint: "Paket simulasi UTBK-SNBT yang disusun",
      icon: "clipboard" as IconName,
    },
    {
      id: "needs-revision",
      label: "Perlu Revisi / Ditolak",
      value: data.needsRevisionCount,
      hint: "Catatan perbaikan kurikulum dari admin",
      icon: "revise" as IconName,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Mentor Akademik"
        description="Kelola modul materi, butir bank soal, paket tryout, dan pantau jadwal sesi persiapan UTBK-SNBT."
      />

      <SimulationBanner />

      {/* Notifikasi Kewenangan Mentor */}
      <div className="glass-container flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100/80">
            <Icon name="info" className="size-4" />
          </span>
          <div>
            <p className="font-semibold text-ink">Kewenangan Pembuatan Materi, Video Pembelajaran, Bank Soal &amp; Paket TryOut</p>
            <p className="text-muted">
              Akses pembuatan konten akademik (4 fitur) diatur oleh Administrator. Ajukan materi, video, soal, atau tryout untuk ditinjau sebelum terbit.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAuthorityModal(true)}
          className="rounded-xl bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer"
        >
          Lihat Rincian Kewenangan
        </button>
      </div>

      <WelcomeBanner
        id="judul-sambutan-mentor"
        eyebrow="Portal Mentor Akademik Sahabat Alfary"
        heading="Selamat Mengajar, Mentor Sahabat Alfary"
        text="Susun naskah materi pembelajaran dan butir soal berstandar nasional, kelola paket simulasi tryout, ajukan kurasi ke admin, dan pantau jadwal sesi bimbingan."
      />

      <StatSection
        id="judul-ringkasan-mentor"
        title="Ringkasan Konten & Kurasi Akademik"
        stats={stats}
      />

      {/* Akses Cepat Menu Kerja Mentor */}
      <section aria-labelledby="modul-cepat-mentor" className="space-y-3">
        <h2 id="modul-cepat-mentor" className="text-base font-bold text-ink">
          Pusat Kerja Akademik
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Link
            href="/mentor/materials"
            className="group flex flex-col justify-between rounded-card border border-line/80 bg-white/70 p-4 shadow-glass transition-all hover:bg-white hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 border border-brand-100 group-hover:scale-105 transition-transform">
                <Icon name="book" className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-ink group-hover:text-brand-600 transition-colors">
                  Materi Pembelajaran
                </p>
                <p className="text-xs text-muted">{data.ownMaterialsCount === null ? "Belum tersedia" : `${data.ownMaterialsCount} modul disusun`}</p>
              </div>
            </div>
            <span className="mt-3 text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              Susun &amp; Ajukan Materi &rarr;
            </span>
          </Link>

          <Link
            href="/mentor/videos"
            className="group flex flex-col justify-between rounded-card border border-line/80 bg-white/70 p-4 shadow-glass transition-all hover:bg-white hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 border border-brand-100 group-hover:scale-105 transition-transform">
                <Icon name="eye" className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-ink group-hover:text-brand-600 transition-colors">
                  Video Pembelajaran
                </p>
                <p className="text-xs text-muted">Video YouTube Gratis &amp; Premium</p>
              </div>
            </div>
            <span className="mt-3 text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              Kelola Video Materi &rarr;
            </span>
          </Link>

          <Link
            href="/mentor/question-bank"
            className="group flex flex-col justify-between rounded-card border border-line/80 bg-white/70 p-4 shadow-glass transition-all hover:bg-white hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 border border-brand-100 group-hover:scale-105 transition-transform">
                <Icon name="file" className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-ink group-hover:text-brand-600 transition-colors">
                  Bank Soal Saya
                </p>
                <p className="text-xs text-muted">{data.ownQuestionsCount === null ? "Belum tersedia" : `${data.ownQuestionsCount} butir soal dibuat`}</p>
              </div>
            </div>
            <span className="mt-3 text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              Kelola Naskah Soal &rarr;
            </span>
          </Link>

          <Link
            href="/mentor/tryout-packages"
            className="group flex flex-col justify-between rounded-card border border-line/80 bg-white/70 p-4 shadow-glass transition-all hover:bg-white hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 border border-brand-100 group-hover:scale-105 transition-transform">
                <Icon name="clipboard" className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-ink group-hover:text-brand-600 transition-colors">
                  Paket TryOut
                </p>
                <p className="text-xs text-muted">{data.ownTryoutsCount === null ? "Belum tersedia" : `${data.ownTryoutsCount} paket simulasi`}</p>
              </div>
            </div>
            <span className="mt-3 text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              Susun Paket TryOut &rarr;
            </span>
          </Link>

          <Link
            href="/mentor/schedules"
            className="group flex flex-col justify-between rounded-card border border-line/80 bg-white/70 p-4 shadow-glass transition-all hover:bg-white hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 border border-brand-100 group-hover:scale-105 transition-transform">
                <Icon name="calendar" className="size-5" />
              </span>
              <div>
                <p className="font-semibold text-ink group-hover:text-brand-600 transition-colors">
                  Jadwal Sesi Saya
                </p>
                <p className="text-xs text-muted">{data.upcomingSchedules === null ? "Belum tersedia" : `${data.upcomingSchedules.length} total jadwal sesi`}</p>
              </div>
            </div>
            <span className="mt-3 text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              Lihat Jadwal Bimbingan &rarr;
            </span>
          </Link>
        </div>
      </section>

      {/* Grid Alur & Sesi Mentoring */}
      <div className="grid gap-5 lg:grid-cols-3 lg:items-stretch">
        <div className="lg:col-span-2 flex flex-col gap-5">
          <ContentFlowPanel
            id="judul-alur-mentor"
            title="Alur Pengajuan & Kurasi Konten"
            description="Naskah modul materi dan paket soal yang Anda ajukan akan diverifikasi oleh administrator sebelum diterbitkan secara publik."
          />

          {/* Semua Jadwal Sesi Mentor */}
          <div className="glass-container flex-1 rounded-card p-5">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h3 className="font-bold text-ink">Semua Jadwal Sesi Saya</h3>
                <p className="text-xs text-muted">Seluruh jadwal tatap muka daring dan bimbingan yang dimiliki akun Anda.</p>
              </div>
              <Link
                href="/mentor/schedules"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Kelola Jadwal &rarr;
              </Link>
            </div>

            <div className="mt-2 space-y-2">
              {data.upcomingSchedules === null || data.upcomingSchedules.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                    <Icon name="calendar" className="size-5" />
                  </span>
                  <p className="mt-3 text-xs font-bold text-ink">Belum Ada Jadwal Sesi</p>
                  <p className="mt-1 max-w-xs text-[11px] text-muted">
                    Jadwal live class atau bimbingan yang ditugaskan oleh Administrator akan tampil otomatis di sini.
                  </p>
                </div>
              ) : (
                data.upcomingSchedules?.map((sch) => (
                  <div key={sch.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/60 px-3.5 py-2.5 text-xs ring-1 ring-white/80">
                    <div>
                      <p className="font-semibold text-ink">{sch.title}</p>
                      <p className="text-muted">
                        {formatDateId(sch.date)} &bull; {sch.startTime} - {sch.endTime} WIB &bull; {sch.platform}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-slate-100/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                        {sch.status}
                      </span>
                      {sch.meetUrl && (
                        <a
                          href={sch.meetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-brand-500 hover:bg-brand-600 px-3 py-1 font-semibold text-white transition-colors"
                        >
                          Buka Sesi
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Notifikasi Perlu Revisi */}
        <div className="rounded-card border border-line/80 bg-white/75 p-5 shadow-glass backdrop-blur-md flex flex-col lg:max-h-[470px]">
          <div className="border-b border-line/60 pb-3">
            <h3 className="font-bold text-ink">Catatan Revisi dari Administrator</h3>
            <p className="text-xs text-muted">Naskah yang dikembalikan untuk disempurnakan.</p>
          </div>

          <div className="mt-3 flex-1 overflow-y-auto">
            {data.needsRevisionCount === null ? (
              <p className="py-6 text-center text-xs text-muted">Belum tersedia</p>
            ) : data.needsRevisionCount === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted">
                <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 mb-2 border border-emerald-100">
                  <Icon name="check" className="size-5" />
                </span>
                <p className="font-semibold text-ink text-xs">Tidak Ada Naskah Ditolak</p>
                <p className="text-[11px] text-muted mt-1 max-w-[200px]">
                  Semua naskah yang Anda ajukan telah disetujui atau masih dalam proses kurasi.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900 leading-relaxed">
                  <p className="font-bold flex items-center gap-1.5">
                    <Icon name="alert" className="size-4 text-rose-600" />
                    <span>Terdapat {data.needsRevisionCount ?? 0} Konten Memerlukan Perbaikan</span>
                  </p>
                  <p className="mt-1 text-[11px] text-rose-800">
                    Buka menu Materi Pembelajaran atau Bank Soal untuk melihat catatan revisi dan memperbarui naskah.
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Link
                      href="/mentor/materials"
                      className="rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors"
                    >
                      Buka Materi Ditolak
                    </Link>
                    <Link
                      href="/mentor/question-bank"
                      className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 border border-rose-300 hover:bg-rose-50 transition-colors"
                    >
                      Buka Soal Ditolak
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <GlassModal
        isOpen={showAuthorityModal}
        onClose={() => setShowAuthorityModal(false)}
        title="Kewenangan Pembuatan Konten Mentor"
        subtitle="Rincian 4 hak akses pembuatan materi pembelajaran, video pembelajaran, bank soal, dan paket tryout untuk akun mentor."
      >
        <div className="space-y-3 text-xs text-ink">
          {[
            {
              num: 1,
              title: "Materi Pembelajaran",
              enabled: permissions ? permissions.canCreateMaterials : null,
              desc: "Menyusun draf materi, mengedit draf/revisi, serta mengajukan ke Admin untuk diterbitkan. Aktif apabila izin Buat Materi diaktifkan oleh Admin.",
            },
            {
              num: 2,
              title: "Bank Soal UTBK-SNBT",
              enabled: permissions ? permissions.canCreateQuestions : null,
              desc: "Membuat butir soal baru (Pilihan Ganda / Isian Singkat) dan mengajukannya untuk kurasi. Aktif apabila izin Buat Soal diberikan Admin.",
            },
            {
              num: 3,
              title: "Paket TryOut",
              enabled: permissions ? permissions.canCreateTryouts : null,
              desc: "Menyusun paket tryout simulasi dan mengajukannya ke Admin apabila izin Buat TryOut diaktifkan di menu Daftar Mentor Admin.",
            },
            {
              num: 4,
              title: "Video Pembelajaran",
              enabled: permissions ? Boolean(permissions.canManageVideos) : null,
              desc: "Menambah, mengedit, dan menghapus tautan video pembelajaran (Gratis & Premium) untuk aplikasi siswa apabila izin Video Pembelajaran diaktifkan Admin.",
            },
          ].map((item) => (
            <div key={item.num} className="rounded-xl bg-brand-50/70 p-3.5 ring-1 ring-brand-100/80">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-brand-800">
                  {item.num}. {item.title}
                </p>
                {item.enabled !== null ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.enabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {item.enabled ? "Aktif" : "Nonaktif"}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-muted">{item.desc}</p>
            </div>
          ))}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setShowAuthorityModal(false)}
              className="rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2A5A] transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
