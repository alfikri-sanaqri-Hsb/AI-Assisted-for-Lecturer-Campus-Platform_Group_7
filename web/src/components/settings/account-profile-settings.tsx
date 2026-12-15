"use client";

import { useState, useRef, useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { request as fetchApi } from "@/lib/api/http";
import { uploadFile } from "@/lib/api/upload";
import { sessionStore } from "@/lib/auth/session";
import { isApiDomain } from "@/config/data-source";

export function AccountProfileSettings() {
  const session = sessionStore.get();
  const realAuth = isApiDomain("auth");

  const [fullName, setFullName] = useState(session?.displayName || "");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(session?.avatarUrl || "");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!realAuth) return;
    let cancelled = false;
    void fetchApi<Record<string, unknown>>("/users/dashboard")
      .then((data) => {
        if (cancelled || !data) return;
        const dbName = typeof data.fullName === "string" ? data.fullName : "";
        const dbPhone = typeof data.phoneNumber === "string" ? data.phoneNumber : "";
        const dbPic = typeof data.profilePicture === "string" ? data.profilePicture : "";
        if (dbName) setFullName(dbName);
        if (dbPhone) setPhone(dbPhone);
        if (dbPic) setAvatarUrl(dbPic);
        const current = sessionStore.get();
        if (current) {
          sessionStore.set({
            ...current,
            ...(dbName ? { displayName: dbName } : {}),
            ...(dbPic ? { avatarUrl: dbPic } : {}),
          });
        }
      })
      .catch(() => {
        /* fallback ke data sesi lokal bila endpoint dashboard belum tersedia */
      });
    return () => {
      cancelled = true;
    };
  }, [realAuth]);

  const initials = (fullName || session?.email || "AD").trim().slice(0, 2).toUpperCase();

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setProfileMsg(null);
    try {
      const uploaded = await uploadFile(file, "profile");
      setAvatarUrl(uploaded.url);
      const current = sessionStore.get();
      if (current) {
        sessionStore.set({ ...current, avatarUrl: uploaded.url });
      }
      setProfileMsg({ tone: "ok", text: "Foto profil berhasil diunggah dan diperbarui." });
    } catch (error) {
      setProfileMsg({
        tone: "err",
        text: error instanceof Error ? error.message : "Gagal mengunggah foto profil.",
      });
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      if (realAuth) {
        await fetchApi("/users/profile", {
          method: "PUT",
          body: {
            fullName: fullName.trim() || undefined,
            phoneNumber: phone.trim() || undefined,
          },
        });
      }
      const current = sessionStore.get();
      if (current && fullName.trim()) {
        sessionStore.set({ ...current, displayName: fullName.trim() });
      }
      setProfileMsg({ tone: "ok", text: "Profil akun berhasil diperbarui." });
    } catch (error) {
      setProfileMsg({
        tone: "err",
        text: error instanceof Error ? error.message : "Gagal memperbarui profil.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordMsg({ tone: "err", text: "Kata sandi baru minimal 8 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ tone: "err", text: "Konfirmasi kata sandi baru tidak cocok." });
      return;
    }
    setSavingPassword(true);
    try {
      if (realAuth) {
        await fetchApi("/users/password", {
          method: "PUT",
          body: { oldPassword, newPassword },
        });
      }
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg({ tone: "ok", text: "Kata sandi berhasil diperbarui." });
    } catch (error) {
      setPasswordMsg({
        tone: "err",
        text: error instanceof Error ? error.message : "Gagal mengubah kata sandi.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Edit Profil & Upload Foto */}
      <form onSubmit={handleSaveProfile} className="glass-container rounded-card p-5 sm:p-6 space-y-5">
        <div className="pb-2">
          <h2 className="text-base font-bold text-ink">Profil &amp; Foto Akun</h2>
          <p className="text-xs text-muted">Perbarui nama tampilan, nomor kontak, dan foto profil Anda.</p>
        </div>

        {profileMsg && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-medium ${
              profileMsg.tone === "ok"
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80"
                : "bg-rose-50 text-rose-800 ring-1 ring-rose-200/80"
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Foto Profil"
              className="size-16 rounded-full object-cover ring-2 ring-white shadow-sm"
            />
          ) : (
            <span className="grid size-16 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-700 ring-2 ring-white shadow-sm">
              {initials}
            </span>
          )}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Icon name="upload" className="size-3.5" />
              <span>{uploadingPhoto ? "Mengunggah..." : "Unggah / Ganti Foto"}</span>
            </button>
            <p className="mt-1 text-[11px] text-muted">Format: JPG, JPEG, PNG, WEBP · Maks. 10 MB.</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="admin-profile-name" className="block text-xs font-semibold text-ink mb-1">
              Nama Lengkap
            </label>
            <input
              id="admin-profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama Administrator"
              className="w-full rounded-xl bg-white/80 px-3 py-2 text-xs text-ink ring-1 ring-line/80 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-profile-email" className="block text-xs font-semibold text-ink mb-1">
              Email Akun
            </label>
            <input
              id="admin-profile-email"
              type="email"
              value={session?.email || ""}
              disabled
              className="w-full rounded-xl bg-slate-100/80 px-3 py-2 text-xs text-muted ring-1 ring-line/60 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="admin-profile-phone" className="block text-xs font-semibold text-ink mb-1">
              Nomor WhatsApp / Telepon
            </label>
            <input
              id="admin-profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
              className="w-full rounded-xl bg-white/80 px-3 py-2 text-xs text-ink ring-1 ring-line/80 focus:ring-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            {savingProfile ? "Menyimpan..." : "Simpan Profil"}
          </button>
        </div>
      </form>

      {/* Ubah Kata Sandi */}
      <form onSubmit={handleSavePassword} className="glass-container rounded-card p-5 sm:p-6 space-y-5">
        <div className="pb-2">
          <h2 className="text-base font-bold text-ink">Keamanan &amp; Ubah Kata Sandi</h2>
          <p className="text-xs text-muted">Ganti kata sandi akun secara berkala untuk menjaga keamanan panel.</p>
        </div>

        {passwordMsg && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-medium ${
              passwordMsg.tone === "ok"
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80"
                : "bg-rose-50 text-rose-800 ring-1 ring-rose-200/80"
            }`}
          >
            {passwordMsg.text}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label htmlFor="admin-old-pass" className="block text-xs font-semibold text-ink mb-1">
              Kata Sandi Saat Ini
            </label>
            <input
              id="admin-old-pass"
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full rounded-xl bg-white/80 px-3 py-2 text-xs text-ink ring-1 ring-line/80 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-new-pass" className="block text-xs font-semibold text-ink mb-1">
              Kata Sandi Baru
            </label>
            <input
              id="admin-new-pass"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full rounded-xl bg-white/80 px-3 py-2 text-xs text-ink ring-1 ring-line/80 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-confirm-pass" className="block text-xs font-semibold text-ink mb-1">
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              id="admin-confirm-pass"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl bg-white/80 px-3 py-2 text-xs text-ink ring-1 ring-line/80 focus:ring-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            {savingPassword ? "Memperbarui..." : "Perbarui Kata Sandi"}
          </button>
        </div>
      </form>
    </div>
  );
}
