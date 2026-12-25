import { useState, type FormEvent } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plus,
  ShieldCheck,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatEditorialRoleLabel } from '../../data/divisions';
import { EDITORIAL_ROLE_ORDER } from '../../data/team';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
  adminService,
  type CreateAdminUserPayload,
  type UpdateAdminUserPayload,
} from '../../services/adminService';
import { ApiRequestError } from '../../services/apiClient';
import type {
  AdminUser,
  AuthAccessLevel,
  EditorialRole,
} from '../../types/editorial';
import { formatCompactIndonesianDate } from '../../utils/date';

const ACCESS_LEVELS: readonly {
  value: AuthAccessLevel;
  label: string;
  hint: string;
}[] = [
  {
    value: 'CONTRIBUTOR',
    label: 'CONTRIBUTOR',
    hint: 'Menulis draf artikel, unggah media, ajukan review',
  },
  {
    value: 'EDITOR',
    label: 'EDITOR',
    hint: 'Publikasi artikel, multimedia, tim jurnalis, pesan, & halaman',
  },
  {
    value: 'SUPER_ADMIN',
    label: 'SUPER_ADMIN',
    hint: 'Akses penuh termasuk manajemen akun pengelola',
  },
];

interface CreateFormState {
  username: string;
  displayName: string;
  password: string;
  editorialRole: EditorialRole;
  accessLevel: AuthAccessLevel;
  isActive: boolean;
}

interface EditFormState {
  id: string;
  username: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AuthAccessLevel;
  isActive: boolean;
  newPassword: string;
}

function createEmptyNewUserForm(): CreateFormState {
  return {
    username: '',
    displayName: '',
    password: '',
    editorialRole: 'Reporter',
    accessLevel: 'CONTRIBUTOR',
    isActive: true,
  };
}

function accessLevelBadgeClass(level: AuthAccessLevel): string {
  switch (level) {
    case 'SUPER_ADMIN':
      return 'bg-[#5D2BFF] text-[#FFFFFF]';
    case 'EDITOR':
      return 'bg-[#0A0A0C] text-[#EEFF73] dark:bg-[#EEFF73] dark:text-[#0A0A0C]';
    default:
      return 'bg-[#E6E6EA] text-[#111115] dark:bg-[#27272E] dark:text-[#F4F4F7]';
  }
}

export function CmsUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateFormState>(
    createEmptyNewUserForm,
  );
  const [createError, setCreateError] = useState<string | null>(null);
  const [createFieldErrors, setCreateFieldErrors] = useState<
    Record<string, string>
  >({});
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);

  const { data, isLoading, error, retry } = useAsyncData(
    (signal) => adminService.listAdminUsers(signal),
    [],
  );

  const openCreateForm = () => {
    setCreateForm(createEmptyNewUserForm());
    setCreateError(null);
    setCreateFieldErrors({});
    setShowCreatePassword(false);
    setEditForm(null);
    setCreateOpen(true);
  };

  const openEditForm = (target: AdminUser) => {
    setCreateOpen(false);
    setEditError(null);
    setShowResetPassword(false);
    setEditForm({
      id: target.id,
      username: target.username,
      displayName: target.displayName,
      editorialRole: target.editorialRole,
      accessLevel: target.accessLevel,
      isActive: target.isActive,
      newPassword: '',
    });
  };

  const handleCreateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isCreating) return;
    setCreateError(null);
    setCreateFieldErrors({});

    const normalizedUsername = createForm.username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,32}$/.test(normalizedUsername)) {
      setCreateFieldErrors({
        username:
          'Username harus 3–32 karakter huruf kecil, angka, titik, garis bawah, atau tanda hubung.',
      });
      return;
    }

    if (createForm.password.length < 8) {
      setCreateFieldErrors({
        password: 'Password minimal 8 karakter.',
      });
      return;
    }

    const payload: CreateAdminUserPayload = {
      username: normalizedUsername,
      password: createForm.password,
      displayName: createForm.displayName.trim(),
      editorialRole: createForm.editorialRole,
      accessLevel: createForm.accessLevel,
      isActive: createForm.isActive,
    };

    setIsCreating(true);
    try {
      const created = await adminService.createAdminUser(payload);
      showToast({
        tone: 'success',
        title: 'Akun Pengelola Dibuat',
        description: `@${created.username} (${created.editorialRole}) siap digunakan.`,
      });
      setCreateOpen(false);
      setCreateForm(createEmptyNewUserForm());
      retry();
    } catch (err: unknown) {
      if (err instanceof ApiRequestError && err.fields) {
        setCreateFieldErrors(err.fields);
      }
      setCreateError(
        err instanceof Error ? err.message : 'Gagal membuat akun pengelola.',
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editForm || isUpdating) return;
    setEditError(null);

    if (editForm.newPassword.trim().length > 0 && editForm.newPassword.length < 8) {
      setEditError('Password reset minimal 8 karakter.');
      return;
    }

    const payload: UpdateAdminUserPayload = {
      displayName: editForm.displayName.trim(),
      editorialRole: editForm.editorialRole,
      accessLevel: editForm.accessLevel,
      isActive: editForm.isActive,
      ...(editForm.newPassword.trim().length > 0
        ? { password: editForm.newPassword }
        : {}),
    };

    setIsUpdating(true);
    try {
      const updated = await adminService.updateAdminUser(editForm.id, payload);
      const revokedNote =
        payload.password || !updated.isActive
          ? ' Sesi aktif akun tersebut telah dicabut.'
          : '';
      showToast({
        tone: 'success',
        title: 'Akun Pengelola Diperbarui',
        description: `@${updated.username} berhasil disimpan.${revokedNote}`,
      });
      setEditForm(null);
      retry();
    } catch (err: unknown) {
      setEditError(
        err instanceof Error ? err.message : 'Gagal memperbarui akun pengelola.',
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleToggleActive = async (target: AdminUser) => {
    if (currentUser && target.id === currentUser.id) {
      showToast({
        tone: 'error',
        title: 'Tindakan Dibatasi',
        description:
          'Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang aktif.',
      });
      return;
    }

    setTogglingUserId(target.id);
    try {
      const nextActive = !target.isActive;
      await adminService.updateAdminUser(target.id, { isActive: nextActive });
      showToast({
        tone: 'info',
        title: nextActive ? 'Akun Diaktifkan' : 'Akun Dinonaktifkan',
        description: nextActive
          ? `@${target.username} dapat masuk kembali ke Ruang Web.`
          : `@${target.username} dinonaktifkan dan sesi aktifnya dicabut.`,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Mengubah Status Akun',
        description:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat mengubah status akun.',
      });
    } finally {
      setTogglingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="tls-card relative overflow-hidden p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Khusus SUPER_ADMIN • Username &amp; Password
          </p>
          <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
            Manajemen Akun Pengelola
          </h1>
          <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] mt-1">
            Kelola akun internal pengelola web, peran struktural TLS,
            level akses CMS, serta reset password.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Akun Pengelola</span>
        </button>
      </header>

      {/* Form Buat Akun Baru */}
      {createOpen && (
        <section
          aria-label="Form Buat Akun Pengelola Baru"
          className="tls-card p-5 sm:p-6 space-y-4 border-2 border-[#5D2BFF]/40"
        >
          <div className="flex items-center justify-between border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
            <h2 className="font-sans text-lg font-black uppercase">
              Buat Akun Pengelola Baru
            </h2>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              aria-label="Tutup form buat akun"
              className="cursor-pointer w-9 h-9 rounded-full border border-[#E6E6EA] dark:border-[#27272E] inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {createError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {createError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="new-user-username"
                  className="block text-xs font-extrabold uppercase"
                >
                  Username *
                </label>
                <input
                  id="new-user-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  value={createForm.username}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      username: e.target.value.toLowerCase(),
                    }))
                  }
                  placeholder="contoh: fotografer.tls"
                  className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
                {createFieldErrors.username && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {createFieldErrors.username}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="new-user-displayname"
                  className="block text-xs font-extrabold uppercase"
                >
                  Nama Tampilan *
                </label>
                <input
                  id="new-user-displayname"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={createForm.displayName}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, displayName: e.target.value }))
                  }
                  placeholder="Nama lengkap pengelola web"
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
                {createFieldErrors.displayName && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {createFieldErrors.displayName}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="new-user-password"
                  className="block text-xs font-extrabold uppercase"
                >
                  Password Awal (min. 8 karakter) *
                </label>
                <div className="relative">
                  <input
                    id="new-user-password"
                    type={showCreatePassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    value={createForm.password}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, password: e.target.value }))
                    }
                    placeholder="Minimal 8 karakter"
                    className="w-full min-h-[42px] pl-3 pr-10 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword((v) => !v)}
                    aria-label={
                      showCreatePassword
                        ? 'Sembunyikan password'
                        : 'Tampilkan password'
                    }
                    className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#5C5C66] dark:text-[#A1A1AA]"
                  >
                    {showCreatePassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {createFieldErrors.password && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {createFieldErrors.password}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="new-user-role"
                  className="block text-xs font-extrabold uppercase"
                >
                  Peran Pengelola Web *
                </label>
                <select
                  id="new-user-role"
                  value={createForm.editorialRole}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      editorialRole: e.target.value as EditorialRole,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {EDITORIAL_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {formatEditorialRoleLabel(r)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label
                  htmlFor="new-user-level"
                  className="block text-xs font-extrabold uppercase"
                >
                  Level Akses CMS *
                </label>
                <select
                  id="new-user-level"
                  value={createForm.accessLevel}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      accessLevel: e.target.value as AuthAccessLevel,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {ACCESS_LEVELS.map((lvl) => (
                    <option key={lvl.value} value={lvl.value}>
                      {lvl.label} — {lvl.hint}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={createForm.isActive}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, isActive: e.target.checked }))
                }
              />
              <span>Akun langsung aktif dan dapat masuk ke Ruang Web</span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E6EA] dark:border-[#27272E]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="tls-btn-outline cursor-pointer px-4 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="tls-btn-primary cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Simpan Akun Baru</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Form Edit & Reset Password */}
      {editForm && (
        <section
          aria-label="Form Edit Akun Pengelola"
          className="tls-card p-5 sm:p-6 space-y-4 border-2 border-[#5D2BFF]/40"
        >
          <div className="flex items-center justify-between border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
            <div>
              <h2 className="font-sans text-lg font-black uppercase">
                Edit Akun @{editForm.username}
              </h2>
              <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
                Menonaktifkan akun atau mereset password akan langsung mencabut
                seluruh sesi login akun ini.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditForm(null)}
              aria-label="Tutup form edit akun"
              className="cursor-pointer w-9 h-9 rounded-full border border-[#E6E6EA] dark:border-[#27272E] inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {editError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {editError}
            </div>
          )}

          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="edit-user-displayname"
                  className="block text-xs font-extrabold uppercase"
                >
                  Nama Tampilan *
                </label>
                <input
                  id="edit-user-displayname"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={editForm.displayName}
                  onChange={(e) =>
                    setEditForm((p) =>
                      p ? { ...p, displayName: e.target.value } : p,
                    )
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-user-role"
                  className="block text-xs font-extrabold uppercase"
                >
                  Peran Pengelola Web *
                </label>
                <select
                  id="edit-user-role"
                  value={editForm.editorialRole}
                  onChange={(e) =>
                    setEditForm((p) =>
                      p
                        ? {
                            ...p,
                            editorialRole: e.target.value as EditorialRole,
                          }
                        : p,
                    )
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {EDITORIAL_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {formatEditorialRoleLabel(r)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-user-level"
                  className="block text-xs font-extrabold uppercase"
                >
                  Level Akses CMS *
                </label>
                <select
                  id="edit-user-level"
                  value={editForm.accessLevel}
                  onChange={(e) =>
                    setEditForm((p) =>
                      p
                        ? {
                            ...p,
                            accessLevel: e.target.value as AuthAccessLevel,
                          }
                        : p,
                    )
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {ACCESS_LEVELS.map((lvl) => (
                    <option key={lvl.value} value={lvl.value}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-user-password"
                  className="block text-xs font-extrabold uppercase"
                >
                  Reset Password (opsional, min. 8 karakter)
                </label>
                <div className="relative">
                  <input
                    id="edit-user-password"
                    type={showResetPassword ? 'text' : 'password'}
                    minLength={8}
                    maxLength={128}
                    value={editForm.newPassword}
                    onChange={(e) =>
                      setEditForm((p) =>
                        p ? { ...p, newPassword: e.target.value } : p,
                      )
                    }
                    placeholder="Kosongkan jika tidak mereset password"
                    className="w-full min-h-[42px] pl-3 pr-10 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    aria-label={
                      showResetPassword
                        ? 'Sembunyikan password reset'
                        : 'Tampilkan password reset'
                    }
                    className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#5C5C66] dark:text-[#A1A1AA]"
                  >
                    {showResetPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.isActive}
                disabled={currentUser?.id === editForm.id}
                onChange={(e) =>
                  setEditForm((p) =>
                    p ? { ...p, isActive: e.target.checked } : p,
                  )
                }
              />
              <span>
                Status akun aktif
                {currentUser?.id === editForm.id
                  ? ' (akun Anda sendiri tidak dapat dinonaktifkan dari sini)'
                  : ''}
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E6EA] dark:border-[#27272E]">
              <button
                type="button"
                onClick={() => setEditForm(null)}
                className="tls-btn-outline cursor-pointer px-4 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isUpdating}
                className="tls-btn-primary cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Daftar Akun */}
      {error ? (
        <ErrorState
          title="Gagal Memuat Daftar Akun Pengelola"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading && !data ? (
        <LoadingState label="Memuat akun pengelola..." rows={4} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="Belum Ada Akun Pengelola"
          description="Buat akun pengelola baru untuk memberi akses ke Ruang Web."
          actionLabel="Buat Akun Pengelola"
          onAction={openCreateForm}
        />
      ) : (
        <div className="space-y-3">
          {data.map((account) => {
            const isSelf = currentUser?.id === account.id;
            const isToggling = togglingUserId === account.id;

            return (
              <article
                key={account.id}
                className="tls-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${accessLevelBadgeClass(account.accessLevel)}`}
                    >
                      {account.accessLevel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        account.isActive
                          ? 'bg-[#DCFCE7] text-[#166534] dark:bg-[#143321] dark:text-[#86EFAC]'
                          : 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#3A161A] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {account.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                    {isSelf && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F2F6] dark:bg-[#22222A] text-[10px] font-bold uppercase text-[#5D2BFF] dark:text-[#EEFF73]">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Sesi Anda</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="text-base font-black text-[#0A0A0C] dark:text-[#FFFFFF]">
                      {account.displayName}
                    </h3>
                    <span className="text-xs font-mono text-[#5C5C66] dark:text-[#A1A1AA]">
                      @{account.username}
                    </span>
                  </div>

                  <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
                    Peran:{' '}
                    <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                      {account.editorialRole}
                    </strong>{' '}
                    • Dibuat {formatCompactIndonesianDate(account.createdAt)} • Login
                    terakhir:{' '}
                    {account.lastLoginAt
                      ? formatCompactIndonesianDate(account.lastLoginAt)
                      : 'Belum pernah'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditForm(account)}
                    className="tls-btn-outline cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                    <KeyRound className="w-3 h-3 opacity-70" />
                  </button>

                  {!isSelf && (
                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => void handleToggleActive(account)}
                      className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border ${
                        account.isActive
                          ? 'border-[#B91C1C]/40 text-[#B91C1C] dark:text-[#FCA5A5]'
                          : 'border-[#166534]/40 text-[#166534] dark:text-[#86EFAC]'
                      }`}
                    >
                      {isToggling ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : account.isActive ? (
                        <UserX className="w-3.5 h-3.5" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {account.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
