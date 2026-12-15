"use client";

import { useState, useEffect } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { StatusBadge } from "@/components/ui/data-table/status-badge";
import { ConfirmModal, GlassModal } from "@/components/ui/data-table/table-modal";
import { Icon } from "@/components/ui/icon";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ErrorState } from "@/components/ui/async-state";
import { mentorService } from "@/services";
import type { Mentor, MentorStatus } from "@/types";
import type { ColumnDef, FormField } from "@/components/ui/data-table/types";
import { normalizeEmail, validateEmail } from "@/lib/validation/email";
import { normalizePhone, validatePhone } from "@/lib/validation/phone";
import { formatRating } from "@/lib/format";

export function AdminMentorManagement() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modal kelola kewenangan mentor
  const [permissionMentor, setPermissionMentor] = useState<Mentor | null>(null);
  const [permMaterials, setPermMaterials] = useState(false);
  const [permQuestions, setPermQuestions] = useState(false);
  const [permTryouts, setPermTryouts] = useState(false);
  const [permVideos, setPermVideos] = useState(false);
  const [confirmSavePerm, setConfirmSavePerm] = useState(false);

  const loadData = async () => {
    try {
      const data = await mentorService.getAllMentors();
      setMentors(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Data mentor gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleOpenPermissions = (m: Mentor) => {
    setPermissionMentor(m);
    setPermMaterials(m.permissions.canCreateMaterials);
    setPermQuestions(m.permissions.canCreateQuestions);
    setPermTryouts(m.permissions.canCreateTryouts);
    setPermVideos(Boolean(m.permissions.canManageVideos));
  };

  const handleSavePermissions = async () => {
    if (!permissionMentor) return;
    await mentorService.updateMentorPermissions(
      permissionMentor.id,
      {
        canCreateMaterials: permMaterials,
        canCreateQuestions: permQuestions,
        canCreateTryouts: permTryouts,
        canManageVideos: permVideos,
        canDirectPublish: false,
      },
      "admin"
    );
    setPermissionMentor(null);
    loadData();
  };

  const columns: ColumnDef<Mentor>[] = [
    {
      key: "name",
      header: "Mentor",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <UserAvatar name={row.name} src={row.avatarUrl} />
          <div className="leading-tight">
            <p className="font-semibold text-ink">{row.name}</p>
            <p className="text-xs text-muted">{row.email}</p>
            {row.groupUrl ? (
              <a
                href={row.groupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-emerald-700 hover:underline"
              >
                Link Konsultasi WA / Grup &rarr;
              </a>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "subject",
      header: "Spesialisasi Subtes",
      sortable: true,
      render: (row) => (
        <span className="font-medium text-ink bg-white/60 px-2.5 py-1 rounded-lg border border-line text-xs">
          {row.subject}
        </span>
      ),
    },
    {
      key: "assignedStudentsCount",
      header: "Siswa Binaan",
      sortable: true,
      className: "text-center",
      render: (row) => (
        <span className="font-semibold text-ink tabular-nums">{row.assignedStudentsCount === null ? "Belum tersedia" : `${row.assignedStudentsCount} siswa`}</span>
      ),
    },
    {
      key: "materialsCount",
      header: "Materi / Modul",
      sortable: true,
      className: "text-center",
      render: (row) => (
        <span className="font-semibold text-ink tabular-nums">{row.materialsCount === null ? "Belum tersedia" : `${row.materialsCount} modul`}</span>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      sortable: true,
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200/60 text-xs">
          ⭐ {row.rating === null ? "Belum tersedia" : formatRating(row.rating)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const formFields: FormField[] = [
    { name: "name", label: "Nama Mentor Lengkap & Gelar", type: "text", required: true, placeholder: "Contoh: Dr. Rian Pratama, M.Si." },
    {
      name: "email",
      label: "Email Resmi Mentor",
      type: "email",
      required: true,
      placeholder: "nama.mentor@alfary.id",
      helpText: "Gunakan alamat email aktif milik mentor.",
      normalize: normalizeEmail,
      validate: validateEmail,
    },
    {
      name: "phone",
      label: "Nomor WhatsApp / Kontak",
      type: "tel",
      required: true,
      placeholder: "0812-3456-7890",
      helpText: "Diawali 08, 10–13 digit. Spasi dan tanda hubung dibuang otomatis.",
      normalize: normalizePhone,
      validate: validatePhone,
    },
    {
      name: "password",
      label: "Kata Sandi Akun Mentor",
      type: "text",
      placeholder: "Minimal 8 karakter (kosongkan = Mentor123)",
      helpText: "Dipakai saat mentor baru login pertama kali ke Panel Mentor.",
      validate: (value) => (value.length > 0 && value.length < 8 ? "Kata sandi minimal 8 karakter." : null),
    },
    {
      name: "subject",
      label: "Spesialisasi Subtes",
      type: "select",
      required: true,
      options: [
        { label: "Penalaran Umum (PU)", value: "Penalaran Umum (PU)" },
        { label: "Pengetahuan Kuantitatif (PK)", value: "Pengetahuan Kuantitatif (PK)" },
        { label: "Literasi Bahasa Indonesia & Inggris", value: "Literasi Bahasa Indonesia & Inggris" },
        { label: "Pemahaman Bacaan & Menulis (PBM)", value: "Pemahaman Bacaan & Menulis (PBM)" },
        { label: "Penalaran Matematika & TPS", value: "Penalaran Matematika & TPS" },
      ],
    },
    {
      name: "status",
      label: "Status Verifikasi",
      type: "select",
      required: true,
      options: [
        { label: "Aktif", value: "Aktif" },
        { label: "Menunggu Verifikasi", value: "Menunggu Verifikasi" },
        { label: "Cuti", value: "Cuti" },
        { label: "Nonaktif", value: "Nonaktif" },
      ],
      defaultValue: "Aktif",
    },
    {
      name: "groupUrl",
      label: "Link WhatsApp / Grup Konsultasi (wa.me/...)",
      type: "text",
      placeholder: "https://wa.me/6281234567890 atau https://chat.whatsapp.com/...",
      helpText: "Ditampilkan pada fitur Konsul Mentor di aplikasi mobile agar siswa bisa langsung menghubungi mentor.",
    },
    { name: "bio", label: "Biografi Singkat & Kredensial", type: "textarea", placeholder: "Lulusan dan keahlian mengajar..." },
  ];

  const handleCreate = async (newFields: Record<string, string | number>) => {
    await mentorService.createMentor(
      {
        name: String(newFields.name),
        email: String(newFields.email),
        phone: String(newFields.phone || "-"),
        ...(newFields.password ? { password: String(newFields.password) } : {}),
        subject: String(newFields.subject),
        status: (newFields.status as MentorStatus) || "Aktif",
        assignedStudentsCount: null,
        materialsCount: null,
        questionsCount: null,
        tryoutsCount: null,
        rating: null,
        groupUrl: String(newFields.groupUrl || ""),
        bio: String(newFields.bio || ""),
        permissions: {
          canCreateMaterials: false,
          canCreateQuestions: false,
          canCreateTryouts: false,
          canManageVideos: false,
          canDirectPublish: false,
        },
      },
      "admin"
    );
    loadData();
  };

  const handleUpdate = async (id: string | number, updated: Record<string, string | number>) => {
    await mentorService.updateMentor(String(id), updated as Partial<Mentor>, "admin");
    loadData();
  };

  const handleDelete = async (id: string | number) => {
    await mentorService.deleteMentor(String(id), "admin");
    loadData();
  };

  if (loadError) return <ErrorState message={loadError} onRetry={() => { setLoadError(null); void loadData(); }} />;
  if (loading) {
    return <div className="p-8 text-center text-sm text-muted">Memuat data mentor...</div>;
  }

  return (
    <>
      <DataTable<Mentor>
        title="Daftar Mentor & Tim Akademik"
        description="Kelola data mentor, spesialisasi subtes pengajaran, atur kewenangan konten akademik, dan pantau status aktif."
        columns={columns}
        data={mentors}
        onRefresh={loadData}
        searchPlaceholder="Cari mentor, email, atau subtes..."
        searchKeys={["name", "email", "subject"]}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { label: "Aktif", value: "Aktif" },
              { label: "Menunggu Verifikasi", value: "Menunggu Verifikasi" },
              { label: "Cuti", value: "Cuti" },
              { label: "Nonaktif", value: "Nonaktif" },
            ],
          },
        ]}
        formFields={formFields}
        mode="controlled"
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        onItemCreate={handleCreate}
        onItemUpdate={handleUpdate}
        onItemDelete={handleDelete}
        capabilities={{ create: true, edit: true, delete: true }}
        fieldLabels={{
          name: "Nama Lengkap & Gelar",
          email: "Email Resmi",
          phone: "Nomor WhatsApp",
          groupUrl: "Link WhatsApp / Grup Konsultasi",
          subject: "Spesialisasi Subtes UTBK",
          assignedStudentsCount: "Jumlah Siswa Binaan",
          materialsCount: "Jumlah Materi Disusun",
          questionsCount: "Jumlah Soal",
          tryoutsCount: "Jumlah Paket TryOut",
          rating: "Rating Pengajaran Siswa",
          status: "Status Verifikasi",
          joinedAt: "Tanggal Bergabung",
          bio: "Biografi & Kredensial",
        }}
        customRowActions={(item) => (
          <button
            type="button"
            onClick={() => handleOpenPermissions(item)}
            title="Kelola Izin & Kewenangan Mentor"
            className="inline-flex items-center gap-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 px-2.5 py-1 text-xs font-semibold border border-brand-200/60 transition-colors mr-1"
          >
            <Icon name="settings" className="size-3.5" />
            <span className="hidden xl:inline">Kewenangan</span>
          </button>
        )}
        exportFileName="data-mentor-sahabat-alfary"
      />

      {/* Modal Pengaturan Kewenangan Mentor */}
      <GlassModal
        isOpen={!!permissionMentor}
        onClose={() => setPermissionMentor(null)}
        title={`Kewenangan: ${permissionMentor?.name || ""}`}
        subtitle="Atur 4 hak akses pembuatan materi, bank soal, paket tryout, dan video pembelajaran untuk mentor ini."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-line/80 bg-white/60 p-4 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-ink">Menyusun Materi Pembelajaran</p>
                <p className="text-xs text-muted">Izinkan mentor membuat modul ringkasan teori dan pembahasan materi.</p>
              </div>
              <input
                type="checkbox"
                checked={permMaterials}
                onChange={(e) => setPermMaterials(e.target.checked)}
                className="size-4 rounded border-line text-brand-500 focus:ring-brand-500/20"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer border-t border-line/60 pt-3">
              <div>
                <p className="text-sm font-semibold text-ink">Menyusun Naskah Bank Soal</p>
                <p className="text-xs text-muted">Izinkan mentor menyusun butir soal latihan dan kunci jawaban.</p>
              </div>
              <input
                type="checkbox"
                checked={permQuestions}
                onChange={(e) => setPermQuestions(e.target.checked)}
                className="size-4 rounded border-line text-brand-500 focus:ring-brand-500/20"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer border-t border-line/60 pt-3">
              <div>
                <p className="text-sm font-semibold text-ink">Menyusun Paket TryOut Akbar</p>
                <p className="text-xs text-muted">Izinkan mentor menyusun bundel paket tryout skala nasional.</p>
              </div>
              <input
                type="checkbox"
                checked={permTryouts}
                onChange={(e) => setPermTryouts(e.target.checked)}
                className="size-4 rounded border-line text-brand-500 focus:ring-brand-500/20"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer border-t border-line/60 pt-3">
              <div>
                <p className="text-sm font-semibold text-ink">Video Pembelajaran</p>
                <p className="text-xs text-muted">Izinkan mentor menambah, mengedit, dan menghapus video pembelajaran (Gratis &amp; Premium).</p>
              </div>
              <input
                type="checkbox"
                checked={permVideos}
                onChange={(e) => setPermVideos(e.target.checked)}
                className="size-4 rounded border-line text-brand-500 focus:ring-brand-500/20"
              />
            </label>
          </div>

          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3 text-xs text-amber-900 leading-relaxed">
            <strong>Catatan Kebijakan Platform:</strong> Seluruh konten yang disusun mentor tetap wajib melewati verifikasi Administrator sebelum dapat diterbitkan ke aplikasi siswa. Mentor tidak dapat mempublikasikan konten secara langsung.
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line/60 pt-4">
            <button
              type="button"
              onClick={() => setPermissionMentor(null)}
              className="rounded-xl border border-line bg-white/80 px-4 py-2 text-xs font-semibold text-ink hover:bg-white"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => setConfirmSavePerm(true)}
              className="cursor-pointer rounded-xl bg-[#1E40AF] hover:bg-[#0F2A5A] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              Simpan Kewenangan
            </button>
          </div>
        </div>
      </GlassModal>

      <ConfirmModal
        isOpen={confirmSavePerm && !!permissionMentor}
        onClose={() => setConfirmSavePerm(false)}
        onConfirm={async () => {
          await handleSavePermissions();
          setConfirmSavePerm(false);
        }}
        title="Simpan Perubahan Kewenangan?"
        message={`Perubahan hak akses konten (Materi, Bank Soal, Paket TryOut, dan Video Pembelajaran) untuk mentor "${permissionMentor?.name || ""}" akan langsung diterapkan.`}
        confirmLabel="Ya, Simpan Kewenangan"
        confirmVariant="brand"
      />
    </>
  );
}
