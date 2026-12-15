"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { settingsService } from "@/services";
import type { MentorProfile } from "@/types";
import { ACTIVE_MOCK_MENTOR } from "@/config/mock-identities";
import { isApiDomain } from "@/config/data-source";
import { request as fetchApi } from "@/lib/api/http";
import { uploadFile } from "@/lib/api/upload";
import { ErrorState } from "@/components/ui/async-state";
import { sessionStore } from "@/lib/auth/session";
import { formatRating } from "@/lib/format";

export function MentorProfileView() {
  const [profile, setProfile] = useState<MentorProfile | null>(null);
  const [initialProfile, setInitialProfile] = useState<MentorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState(() => sessionStore.get()?.avatarUrl || "");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setSaveError(null);
    try {
      const uploaded = await uploadFile(file, "profile");
      setAvatarUrl(uploaded.url);
      const current = sessionStore.get();
      if (current) sessionStore.set({ ...current, avatarUrl: uploaded.url });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Gagal mengunggah foto profil.");
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  };

  const realAuth = isApiDomain("auth");

  // Form ubah password
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const loadProfile = async () => {
    try {
      const session = sessionStore.get();
      const mentorId = session?.role === "mentor"
        ? String(session.id)
        : ACTIVE_MOCK_MENTOR.id;
      const data = await settingsService.getMentorProfile(mentorId);
      setProfile(data);
      setInitialProfile(data);
      if (data.photoUrl) {
        setAvatarUrl(data.photoUrl);
        if (session) sessionStore.set({ ...session, displayName: data.name || session.displayName, avatarUrl: data.photoUrl });
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Profil mentor gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadProfile(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const hasUnsavedChanges = useMemo(() => {
    if (!profile || !initialProfile) return false;
    return (
      profile.name !== initialProfile.name ||
      profile.title !== initialProfile.title ||
      profile.phone !== initialProfile.phone ||
      profile.bio !== initialProfile.bio ||
      profile.availabilityNotes !== initialProfile.availabilityNotes
    );
  }, [profile, initialProfile]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  const submitSaveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveError(null);
    setSavedSuccess(false);
    try {
      const session = sessionStore.get();
      const mentorId = session?.role === "mentor"
        ? String(session.id)
        : ACTIVE_MOCK_MENTOR.id;
      const updated = await settingsService.updateMentorProfile(
        mentorId,
        profile,
        "mentor"
      );
      setProfile(updated);
      setInitialProfile(updated);
      if (session) sessionStore.set({ ...session, displayName: updated.name });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? `Data profil belum tersimpan: ${error.message}`
          : "Data profil belum tersimpan karena terjadi gangguan jaringan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitSaveProfile();
  };

  const handleCancelChanges = () => {
    if (!initialProfile) return;
    setProfile(initialProfile);
    setSaveError(null);
    setSavedSuccess(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!realAuth) {
      setPasswordError("Perubahan kata sandi hanya tersedia saat terhubung ke server aktif.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setChangingPassword(true);
    try {
      await fetchApi("/users/password", {
        method: "PUT",
        body: {
          currentPassword: oldPassword,
          newPassword,
        },
      });
      setPasswordSuccess(true);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 4000);
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui kata sandi. Periksa kata sandi lama Anda."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => { setLoadError(null); void loadProfile(); }} />;
  }
  if (loading || !profile) {
    return <div className="p-8 text-center text-sm text-muted">Memuat profil mentor...</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Kartu Profil Utama & Metrik Pengajaran */}
      <div className="lg:col-span-1 space-y-5">
        <div className="glass-container rounded-card p-6 shadow-glass text-center">
          <div className="relative mx-auto size-24">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profile.name}
                className="size-24 rounded-3xl object-cover shadow-xl ring-2 ring-white"
              />
            ) : (
              <span className="grid size-24 place-items-center rounded-3xl bg-brand-500 text-2xl font-bold text-white shadow-xl shadow-brand-500/25">
                {profile.name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <span className="absolute bottom-0 right-0 grid size-7 place-items-center rounded-full bg-emerald-500 text-white ring-4 ring-white">
              <Icon name="check" className="size-4" />
            </span>
          </div>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => photoInputRef.current?.click()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-1.5 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Icon name="upload" className="size-3.5" />
            <span>{uploadingPhoto ? "Mengunggah..." : "Unggah / Ganti Foto"}</span>
          </button>
          <p className="mt-1 text-[10px] text-muted">Format: JPG, JPEG, PNG, WEBP · Maks. 10 MB</p>

          <h2 className="mt-4 text-base font-bold text-ink">{profile.name}</h2>
          <p className="text-xs text-brand-600 font-semibold">{profile.title || "Mentor Akademik"}</p>
          <p className="text-xs text-muted mt-0.5">{profile.email || "-"}</p>

          <div className="mt-5 border-t border-line/60 pt-4">
            <div className="rounded-xl bg-white/70 p-3 border border-line/60">
              <p className="text-sm sm:text-base font-bold text-brand-600">
                {profile.rating !== null && profile.rating > 0 ? `${formatRating(profile.rating)} ⭐` : "Belum tersedia"}
              </p>
              <p className="text-[11px] text-muted">Rating Pengajaran</p>
            </div>
          </div>

          <div className="mt-5 text-left rounded-xl bg-brand-50/60 border border-brand-100 p-3 text-xs leading-relaxed text-brand-900">
            <p className="font-semibold text-brand-800">Spesialisasi Subtes UTBK:</p>
            <p className="mt-0.5">{profile.subject || "Belum diatur oleh Admin"}</p>
          </div>

          {profile.permissions && (
            <div className="mt-4 text-left rounded-xl bg-white/80 border border-line/70 p-3 text-xs">
              <p className="font-semibold text-ink mb-2">Kewenangan Konten Akademik (4 Fitur):</p>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: "Materi Pembelajaran", active: profile.permissions.canCreateMaterials },
                  { label: "Bank Soal", active: profile.permissions.canCreateQuestions },
                  { label: "Paket TryOut", active: profile.permissions.canCreateTryouts },
                  { label: "Video Pembelajaran", active: Boolean(profile.permissions.canManageVideos) },
                ].map((perm) => (
                  <div
                    key={perm.label}
                    className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold border ${
                      perm.active
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                        : "bg-slate-50 text-slate-500 border-slate-200/80"
                    }`}
                  >
                    <span className="truncate">{perm.label}</span>
                    <span className="shrink-0">{perm.active ? "✓" : "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Form Ubah Password */}
        <div className="glass-container rounded-card p-5 shadow-glass space-y-4">
          <div className="border-b border-line/60 pb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-ink text-sm">Keamanan Akun & Sandi</h3>
              <p className="text-xs text-muted">Perbarui kata sandi akun mentor Anda.</p>
            </div>
            {!realAuth && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-line">
                Mode Demo
              </span>
            )}
          </div>

          {passwordSuccess && (
            <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
              <Icon name="check" className="size-4 text-emerald-600 shrink-0" />
              <span>Kata sandi berhasil diperbarui di server.</span>
            </div>
          )}

          {passwordError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {passwordError}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label htmlFor="old-pass" className="block text-xs font-semibold text-ink mb-1">
                Kata Sandi Lama <span className="text-rose-500">*</span>
              </label>
              <input
                id="old-pass"
                type="password"
                required
                disabled={!realAuth || changingPassword}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-line bg-white/80 px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="new-pass" className="block text-xs font-semibold text-ink mb-1">
                Kata Sandi Baru <span className="text-rose-500">*</span>
              </label>
              <input
                id="new-pass"
                type="password"
                required
                minLength={8}
                disabled={!realAuth || changingPassword}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter..."
                className="w-full rounded-xl border border-line bg-white/80 px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="confirm-pass" className="block text-xs font-semibold text-ink mb-1">
                Konfirmasi Kata Sandi Baru <span className="text-rose-500">*</span>
              </label>
              <input
                id="confirm-pass"
                type="password"
                required
                minLength={8}
                disabled={!realAuth || changingPassword}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru..."
                className="w-full rounded-xl border border-line bg-white/80 px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={!realAuth || changingPassword}
              className="w-full rounded-xl bg-slate-900 hover:bg-black px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              {!realAuth
                ? "Belum tersedia pada Mode Demo"
                : changingPassword
                  ? "Memperbarui Kata Sandi..."
                  : "Perbarui Kata Sandi"}
            </button>
          </form>
        </div>
      </div>

      {/* Formulir Edit Profil yang Diizinkan */}
      <div className="lg:col-span-2 space-y-5">
        <form onSubmit={handleSaveProfile} className="glass-container rounded-card p-5 sm:p-6 shadow-glass space-y-6">
          <div className="border-b border-line/60 pb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Informasi Profil Pengajar</h2>
              <p className="text-xs text-muted">Perbarui identitas tampilan, kontak konsultasi, dan ketersediaan bimbingan Anda.</p>
            </div>
            {savedSuccess && (
              <span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                <Icon name="check" className="size-3.5" />
                <span>Perubahan tersimpan</span>
              </span>
            )}
          </div>

          {saveError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <span>{saveError}</span>
              <button
                type="button"
                onClick={() => void submitSaveProfile()}
                disabled={saving}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1 font-semibold text-white transition-colors disabled:opacity-50"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Kelompok 1: Identitas */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-muted">Identitas</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="mentor-name-input" className="block text-xs font-semibold text-ink mb-1">
                  Nama Lengkap & Gelar Akademik <span className="text-rose-500">*</span>
                </label>
                <input
                  id="mentor-name-input"
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="mentor-title-input" className="block text-xs font-semibold text-ink mb-1">
                  Jabatan Pengajar / Kredensial <span className="text-rose-500">*</span>
                </label>
                <input
                  id="mentor-title-input"
                  type="text"
                  required
                  value={profile.title}
                  onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                  className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* Kelompok 2: Kontak */}
          <fieldset className="space-y-3 border-t border-line/60 pt-4">
            <legend className="text-xs font-bold uppercase tracking-wider text-muted">Kontak</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="mentor-email-input" className="block text-xs font-semibold text-ink mb-1">
                  Email Resmi Sahabat Alfary
                </label>
                <input
                  id="mentor-email-input"
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full rounded-xl border border-line bg-slate-100 px-3.5 py-2.5 text-xs text-muted cursor-not-allowed"
                />
                <span className="text-[10px] text-muted">Hanya dapat diubah oleh Administrator.</span>
              </div>

              <div>
                <label htmlFor="mentor-phone-input" className="block text-xs font-semibold text-ink mb-1">
                  Nomor Telepon / WhatsApp Konsultasi <span className="text-rose-500">*</span>
                </label>
                <input
                  id="mentor-phone-input"
                  type="text"
                  required
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* Kelompok 3: Informasi Mengajar */}
          <fieldset className="space-y-4 border-t border-line/60 pt-4">
            <legend className="text-xs font-bold uppercase tracking-wider text-muted">Informasi Mengajar</legend>
            <div>
              <label htmlFor="mentor-bio-input" className="block text-xs font-semibold text-ink mb-1">
                Biografi Singkat & Pengalaman Mengajar <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="mentor-bio-input"
                rows={4}
                required
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="mentor-availability-input" className="block text-xs font-semibold text-ink mb-1">
                Catatan Ketersediaan Jadwal Bimbingan
              </label>
              <textarea
                id="mentor-availability-input"
                rows={3}
                value={profile.availabilityNotes}
                onChange={(e) => setProfile({ ...profile, availabilityNotes: e.target.value })}
                placeholder="Contoh: Tersedia hari Senin & Rabu pukul 15:00 - 18:00 WIB..."
                className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:outline-none leading-relaxed"
              />
              <span className="text-[10px] text-muted">
                Catatan ketersediaan ini menjadi referensi bagi Administrator saat menetapkan jadwal sesi bimbingan siswa.
              </span>
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line/60 pt-4">
            <button
              type="button"
              onClick={handleCancelChanges}
              disabled={!hasUnsavedChanges || saving}
              className="rounded-xl border border-line bg-white/80 hover:bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-500 hover:bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors disabled:opacity-50"
            >
              {saving ? "Menyimpan Profil..." : "Simpan Perubahan Profil"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
