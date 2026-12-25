import { useState, type FormEvent } from 'react';
import {
  Edit3,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import {
  TEAM_DIVISION_SELECT_ORDER,
  formatTeamDivisionValue,
  getDivisionMeta,
  getPositionsForDivision,
  parseTeamDivisionAndPosition,
  resolveMemberDivision,
  resolveMemberPositionLabel,
  type DivisionId,
} from '../../data/divisions';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
  adminService,
  type UpsertTeamMemberPayload,
} from '../../services/adminService';
import type {
  AdminEditorialMember,
  EditorialRole,
  MediaAsset,
} from '../../types/editorial';

interface TeamFormState {
  id: string | null;
  name: string;
  divisionId: DivisionId;
  position: string;
  role: EditorialRole;
  roleDescription: string;
  bio: string;
  photoAssetId: string;
  photoPreviewUrl: string;
  photoAlt: string;
  sortOrder: number;
  isActive: boolean;
}

function createEmptyTeamForm(): TeamFormState {
  const defaultDivision: DivisionId = 'INTI';
  const defaultPosition = getPositionsForDivision(defaultDivision)[0]!;
  return {
    id: null,
    name: '',
    divisionId: defaultDivision,
    position: defaultPosition.label,
    role: defaultPosition.editorialRole,
    roleDescription: '',
    bio: '',
    photoAssetId: '',
    photoPreviewUrl: '',
    photoAlt: '',
    sortOrder: 0,
    isActive: true,
  };
}

export function CmsTeamPage() {
  const { showToast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TeamFormState>(createEmptyTeamForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const { data, isLoading, error, retry } = useAsyncData(
    (signal) => adminService.listAdminTeam(signal),
    [],
  );

  const openCreate = () => {
    setForm(createEmptyTeamForm());
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (member: AdminEditorialMember) => {
    const parsed = parseTeamDivisionAndPosition(member);
    setForm({
      id: member.id,
      name: member.name,
      divisionId: parsed.divisionId,
      position: parsed.positionLabel,
      role: parsed.editorialRole,
      roleDescription: member.roleDescription,
      bio: member.bio,
      photoAssetId: member.photoAssetId ?? '',
      photoPreviewUrl: member.photoUrl,
      photoAlt: member.photoAlt,
      sortOrder: member.sortOrder,
      isActive: member.isActive,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleDivisionChange = (nextDivision: DivisionId) => {
    const positions = getPositionsForDivision(nextDivision);
    const first = positions[0]!;
    setForm((prev) => ({
      ...prev,
      divisionId: nextDivision,
      position: first.label,
      role: first.editorialRole,
    }));
  };

  const handlePositionChange = (nextPosition: string) => {
    const positions = getPositionsForDivision(form.divisionId);
    const matched = positions.find((opt) => opt.label === nextPosition);
    setForm((prev) => ({
      ...prev,
      position: nextPosition,
      role: matched ? matched.editorialRole : prev.role,
    }));
  };

  const handleSelectPhoto = (asset: MediaAsset) => {
    setForm((prev) => ({
      ...prev,
      photoAssetId: asset.id,
      photoPreviewUrl: asset.publicUrl,
      photoAlt: prev.photoAlt || `Potret ${prev.name || 'anggota jurnalis'}`,
    }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    setFormError(null);

    if (!form.photoAssetId) {
      setFormError('Foto potret anggota (team_avatar) wajib dipilih.');
      return;
    }

    const payload: UpsertTeamMemberPayload = {
      name: form.name.trim(),
      role: form.role,
      roleDescription: form.roleDescription.trim(),
      division: formatTeamDivisionValue(form.divisionId, form.position),
      bio: form.bio.trim(),
      photoAssetId: form.photoAssetId,
      photoAlt: form.photoAlt.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
      isDemo: false,
    };

    setIsSaving(true);
    try {
      if (form.id) {
        await adminService.updateAdminTeamMember(form.id, payload);
        showToast({
          tone: 'success',
          title: 'Anggota Tim Diperbarui',
          description: form.name,
        });
      } else {
        await adminService.createAdminTeamMember(payload);
        showToast({
          tone: 'success',
          title: 'Anggota Tim Ditambahkan',
          description: `${form.name} (${form.divisionId} — ${form.position})`,
        });
      }
      setFormOpen(false);
      retry();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan anggota tim.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (member: AdminEditorialMember) => {
    try {
      await adminService.updateAdminTeamMember(member.id, {
        isActive: !member.isActive,
      });
      showToast({
        tone: 'info',
        title: 'Status Diperbarui',
        description: `${member.name} kini ${!member.isActive ? 'aktif' : 'nonaktif'}.`,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Memperbarui Status',
        description:
          err instanceof Error ? err.message : 'Tidak dapat mengubah status.',
      });
    }
  };

  const handleDelete = async (member: AdminEditorialMember) => {
    try {
      await adminService.deleteAdminTeamMember(member.id);
      showToast({
        tone: 'info',
        title: 'Anggota Dihapus',
        description: member.name,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Menghapus Anggota',
        description:
          err instanceof Error ? err.message : 'Tidak dapat menghapus anggota.',
      });
    }
  };

  const positionOptions = getPositionsForDivision(form.divisionId);
  const hasCurrentPositionInList = positionOptions.some(
    (opt) => opt.label === form.position,
  );

  return (
    <div className="space-y-6">
      <header className="tls-card relative overflow-hidden p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Struktur 8 Peran Resmi
          </p>
          <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
            Manajemen Tim Jurnalis
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Anggota</span>
        </button>
      </header>

      {formOpen && (
        <section className="tls-card p-5 sm:p-6 space-y-4 border-2 border-[#5D2BFF]/40">
          <div className="flex items-center justify-between border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
            <h2 className="font-sans text-lg font-black uppercase">
              {form.id ? 'Edit Anggota Tim' : 'Tambah Anggota Tim Baru'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="cursor-pointer w-9 h-9 rounded-full border border-[#E6E6EA] dark:border-[#27272E] inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Divisi *
                </label>
                <select
                  value={form.divisionId}
                  onChange={(e) =>
                    handleDivisionChange(e.target.value as DivisionId)
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {TEAM_DIVISION_SELECT_ORDER.map((divId) => (
                    <option key={divId} value={divId}>
                      {getDivisionMeta(divId).name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Peran / Jabatan *
                </label>
                <select
                  value={form.position}
                  onChange={(e) => handlePositionChange(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {!hasCurrentPositionInList && form.position && (
                    <option value={form.position}>{form.position}</option>
                  )}
                  {positionOptions.map((opt) => (
                    <option key={opt.label} value={opt.label}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Urutan Tampil (sortOrder)
                </label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      sortOrder: Number.parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-extrabold uppercase">
                  Deskripsi Tugas Peran *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={form.roleDescription}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, roleDescription: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-extrabold uppercase">
                  Biodata Singkat *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={form.bio}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, bio: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>
            </div>

            <div className="tls-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase">
                  Foto Potret (team_avatar) *
                </p>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="tls-btn-outline cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Pilih / Unggah Foto</span>
                </button>
              </div>
              {form.photoPreviewUrl && (
                <img
                  src={form.photoPreviewUrl}
                  alt={form.photoAlt || form.name}
                  className="w-20 h-20 rounded-xl object-cover border border-[#E6E6EA] dark:border-[#27272E]"
                />
              )}
              <input
                type="text"
                required
                minLength={3}
                value={form.photoAlt}
                onChange={(e) =>
                  setForm((p) => ({ ...p, photoAlt: e.target.value }))
                }
                placeholder="Teks alt foto potret"
                className="w-full min-h-[40px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((p) => ({ ...p, isActive: e.target.checked }))
                }
              />
              <span>Tampilkan di halaman publik Tim Jurnalis (Aktif)</span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E6EA] dark:border-[#27272E]">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="tls-btn-outline cursor-pointer px-4 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="tls-btn-primary cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Simpan Anggota</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {error ? (
        <ErrorState
          title="Gagal Memuat Tim Jurnalis"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading && !data ? (
        <LoadingState label="Memuat daftar tim jurnalis..." rows={4} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="Belum Ada Anggota Tim"
          description="Tambahkan anggota jurnalis untuk ditampilkan pada halaman publik."
          actionLabel="Tambah Anggota"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.map((member) => {
            const divId = resolveMemberDivision(member);
            const divMeta = getDivisionMeta(divId);
            const positionLabel = resolveMemberPositionLabel(member);
            return (
              <article
                key={member.id}
                className="tls-card p-4 flex items-start gap-4"
              >
                <img
                  src={member.photoUrl}
                  alt={member.photoAlt}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E6E6EA] dark:border-[#27272E]"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] text-[10px] font-black uppercase">
                      Divisi {divMeta.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        member.isActive
                          ? 'bg-[#DCFCE7] text-[#166534] dark:bg-[#143321] dark:text-[#86EFAC]'
                          : 'bg-[#E5E7EB] text-[#374151] dark:bg-[#27272E] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {member.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <span className="text-[11px] font-mono text-[#5C5C66] dark:text-[#A1A1AA]">
                      #{member.sortOrder}
                    </span>
                  </div>
                  <h3 className="text-sm font-black uppercase truncate">
                    {member.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#5D2BFF] dark:text-[#EEFF73]">
                    {positionLabel}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEdit(member)}
                      className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(member)}
                      className="tls-btn-outline cursor-pointer px-3 py-1 rounded-full text-[11px] font-bold"
                    >
                      {member.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(member)}
                      className="cursor-pointer inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#B91C1C]/40 text-[#B91C1C] text-[11px] font-bold"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        title="Pilih / Unggah Foto Potret Tim Jurnalis"
        filterKind="team_avatar"
        uploadKind="team_avatar"
        selectedId={form.photoAssetId}
        onSelect={handleSelectPhoto}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
