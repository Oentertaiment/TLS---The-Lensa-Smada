import { useState, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Edit3,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { MULTIMEDIA_CATEGORIES } from '../../data/multimedia';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
  adminService,
  type UpsertMultimediaPayload,
} from '../../services/adminService';
import type { AdminMultimediaItem, MediaAsset } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';

interface MultimediaFormState {
  id: string | null;
  type: 'photo' | 'video';
  title: string;
  category: string;
  caption: string;
  documentedAt: string;
  creatorName: string;
  thumbnailAssetId: string;
  thumbnailPreviewUrl: string;
  mediaAssetId: string;
  mediaPreviewLabel: string;
  alt: string;
  duration: string;
  status: 'DRAFT' | 'PUBLISHED';
}

function toDatetimeLocalValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function createEmptyForm(
  creatorName: string,
  defaultStatus: 'DRAFT' | 'PUBLISHED' = 'PUBLISHED',
): MultimediaFormState {
  return {
    id: null,
    type: 'photo',
    title: '',
    category: MULTIMEDIA_CATEGORIES[0],
    caption: '',
    documentedAt: toDatetimeLocalValue(),
    creatorName,
    thumbnailAssetId: '',
    thumbnailPreviewUrl: '',
    mediaAssetId: '',
    mediaPreviewLabel: '',
    alt: '',
    duration: '',
    status: defaultStatus,
  };
}

export function CmsMultimediaPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isEditorOrAdmin =
    user?.accessLevel === 'SUPER_ADMIN' || user?.accessLevel === 'EDITOR';

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<MultimediaFormState>(() =>
    createEmptyForm(
      user?.displayName ?? '',
      isEditorOrAdmin ? 'PUBLISHED' : 'DRAFT',
    ),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<
    'thumbnail' | 'media' | null
  >(null);

  const { data, isLoading, error, retry } = useAsyncData(
    (signal) => adminService.listAdminMultimedia({ page: 1, limit: 50 }, signal),
    [],
  );

  const openCreate = () => {
    setForm(
      createEmptyForm(
        user?.displayName ?? '',
        isEditorOrAdmin ? 'PUBLISHED' : 'DRAFT',
      ),
    );
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: AdminMultimediaItem) => {
    setForm({
      id: item.id,
      type: item.type,
      title: item.title,
      category: item.category,
      caption: item.caption,
      documentedAt: toDatetimeLocalValue(item.documentedAt),
      creatorName: item.creatorName,
      thumbnailAssetId: item.thumbnailAssetId ?? '',
      thumbnailPreviewUrl: item.thumbnailUrl,
      mediaAssetId: item.mediaAssetId ?? '',
      mediaPreviewLabel: item.mediaUrl.split('/').pop() ?? item.mediaUrl,
      alt: item.alt,
      duration: item.duration ?? '',
      status: item.status,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSelectMedia = (asset: MediaAsset) => {
    if (pickerTarget === 'thumbnail') {
      setForm((prev) => ({
        ...prev,
        thumbnailAssetId: asset.id,
        thumbnailPreviewUrl: asset.thumbnailUrl ?? asset.publicUrl,
        ...(prev.type === 'photo' && !prev.mediaAssetId
          ? {
              mediaAssetId: asset.id,
              mediaPreviewLabel: asset.objectKey.split('/').pop() ?? asset.id,
            }
          : {}),
      }));
    } else if (pickerTarget === 'media') {
      setForm((prev) => ({
        ...prev,
        mediaAssetId: asset.id,
        mediaPreviewLabel: asset.objectKey.split('/').pop() ?? asset.id,
      }));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    setFormError(null);

    if (!form.thumbnailAssetId || !form.mediaAssetId) {
      setFormError('Thumbnail dan aset media utama wajib dipilih.');
      return;
    }

    const payload: UpsertMultimediaPayload = {
      type: form.type,
      title: form.title.trim(),
      category: form.category.trim(),
      caption: form.caption.trim(),
      documentedAt: new Date(form.documentedAt).toISOString(),
      creatorName: form.creatorName.trim(),
      thumbnailAssetId: form.thumbnailAssetId,
      mediaAssetId: form.mediaAssetId,
      alt: form.alt.trim(),
      ...(form.type === 'video' && form.duration.trim()
        ? { duration: form.duration.trim() }
        : { duration: null }),
      status: isEditorOrAdmin ? form.status : 'DRAFT',
      isDemo: false,
    };

    setIsSaving(true);
    try {
      if (form.id) {
        await adminService.updateAdminMultimedia(form.id, payload);
        showToast({
          tone: 'success',
          title: 'Item Multimedia Diperbarui',
          description: form.title,
        });
      } else {
        await adminService.createAdminMultimedia(payload);
        showToast({
          tone: 'success',
          title: 'Item Multimedia Ditambahkan',
          description: form.title,
        });
      }
      setFormOpen(false);
      retry();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan multimedia.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePublish = async (item: AdminMultimediaItem) => {
    if (togglingId) return;
    const nextStatus = item.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    setTogglingId(item.id);
    try {
      await adminService.updateAdminMultimedia(item.id, { status: nextStatus });
      showToast({
        tone: 'success',
        title:
          nextStatus === 'PUBLISHED'
            ? 'Multimedia Dipublikasikan'
            : 'Multimedia Dikembalikan ke Draft',
        description: item.title,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Mengubah Status',
        description:
          err instanceof Error
            ? err.message
            : 'Tidak dapat mengubah status publikasi.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: AdminMultimediaItem) => {
    try {
      await adminService.deleteAdminMultimedia(item.id);
      showToast({
        tone: 'info',
        title: 'Multimedia Dihapus',
        description: item.title,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Menghapus',
        description:
          err instanceof Error ? err.message : 'Tidak dapat menghapus item.',
      });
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
            Galeri Dokumentasi Visual
          </p>
          <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
            Manajemen Multimedia
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Foto / Video</span>
        </button>
      </header>

      {formOpen && (
        <section className="tls-card p-5 sm:p-6 space-y-4 border-2 border-[#5D2BFF]/40">
          <div className="flex items-center justify-between border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
            <h2 className="font-sans text-lg font-black uppercase">
              {form.id ? 'Edit Item Multimedia' : 'Tambah Item Multimedia'}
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
                  Jenis Media *
                </label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      type: e.target.value as 'photo' | 'video',
                    }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  <option value="photo">Foto</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Kategori *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {MULTIMEDIA_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-extrabold uppercase">
                  Judul Dokumentasi *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Pembuat / Fotografer *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.creatorName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, creatorName: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Tanggal Dokumentasi *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.documentedAt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, documentedAt: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              {form.type === 'video' && (
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Durasi Video (MM:SS)
                  </label>
                  <input
                    type="text"
                    placeholder="03:45"
                    value={form.duration}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, duration: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
              )}

              {isEditorOrAdmin && (
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Status Publikasi
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        status: e.target.value as 'DRAFT' | 'PUBLISHED',
                      }))
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  >
                    <option value="PUBLISHED">
                      PUBLISHED (Tampil di Website)
                    </option>
                    <option value="DRAFT">DRAFT (Belum Tayang)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-extrabold uppercase">
                  Teks Alt *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.alt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, alt: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-extrabold uppercase">
                  Takarir / Caption *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={form.caption}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, caption: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="tls-panel p-3.5 space-y-2">
                <p className="text-xs font-extrabold uppercase">
                  Aset Thumbnail *
                </p>
                {form.thumbnailPreviewUrl && (
                  <img
                    src={form.thumbnailPreviewUrl}
                    alt="Thumbnail"
                    className="w-36 aspect-video object-cover rounded-lg"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setPickerTarget('thumbnail')}
                  className="tls-btn-outline cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Pilih / Unggah Thumbnail</span>
                </button>
              </div>

              <div className="tls-panel p-3.5 space-y-2">
                <p className="text-xs font-extrabold uppercase">
                  Aset Media Utama ({form.type === 'video' ? 'Video' : 'Foto'})
                  *
                </p>
                {form.mediaPreviewLabel && (
                  <p className="text-xs font-mono text-[#5D2BFF] dark:text-[#EEFF73] truncate">
                    {form.mediaPreviewLabel}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setPickerTarget('media')}
                  className="tls-btn-outline cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>
                    {form.type === 'video'
                      ? 'Pilih / Unggah Video'
                      : 'Pilih / Unggah Foto'}
                  </span>
                </button>
              </div>
            </div>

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
                <span>Simpan Multimedia</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {error ? (
        <ErrorState
          title="Gagal Memuat Multimedia"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading && !data ? (
        <LoadingState label="Memuat daftar multimedia..." rows={4} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="Belum Ada Item Multimedia"
          description="Tambahkan dokumentasi foto atau video sekolah pertama Anda."
          actionLabel="Tambah Foto / Video"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.items.map((item) => (
            <article
              key={item.id}
              className="tls-card overflow-hidden flex flex-col"
            >
              <div className="aspect-video relative bg-[#0A0A0C] overflow-hidden">
                <img
                  src={item.thumbnailUrl}
                  alt={item.alt}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0A0A0C]/85 text-[#EEFF73] text-[10px] font-black uppercase">
                  {item.type === 'video' ? (
                    <Video className="w-3 h-3" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  {item.type}
                  {item.duration ? ` • ${item.duration}` : ''}
                </span>
                <span
                  className={`absolute top-2 right-2 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    item.status === 'PUBLISHED'
                      ? 'bg-[#15803D] text-[#FFFFFF]'
                      : 'bg-[#F4F4F6] text-[#0A0A0C]'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold uppercase text-[#5D2BFF] dark:text-[#EEFF73]">
                    {item.category}
                  </p>
                  <h3 className="text-sm font-extrabold line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
                    {item.creatorName} •{' '}
                    {formatShortIndonesianDate(item.documentedAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6E6EA] dark:border-[#27272E]">
                  {isEditorOrAdmin && (
                    <button
                      type="button"
                      disabled={togglingId === item.id}
                      onClick={() => void handleTogglePublish(item)}
                      className={`cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors disabled:opacity-50 ${
                        item.status === 'PUBLISHED'
                          ? 'border border-[#D1D1D9] dark:border-[#3A3A44] text-[#5C5C66] dark:text-[#A1A1AA] hover:border-[#0A0A0C]'
                          : 'bg-[#15803D] text-[#FFFFFF] hover:bg-[#166534]'
                      }`}
                    >
                      {togglingId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {item.status === 'PUBLISHED'
                          ? 'Jadikan Draft'
                          : 'Publikasikan'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  {isEditorOrAdmin && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#B91C1C]/40 text-[#B91C1C] text-[11px] font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        title={
          pickerTarget === 'thumbnail'
            ? 'Pilih / Unggah Thumbnail Multimedia'
            : form.type === 'video'
              ? 'Pilih / Unggah Video Multimedia (MP4 / WebM)'
              : 'Pilih / Unggah Foto Multimedia'
        }
        filterKind={
          pickerTarget === 'media' && form.type === 'video'
            ? 'multimedia_video'
            : 'multimedia_photo'
        }
        uploadKind="multimedia_photo"
        allowUpload={true}
        videoUploadMode={pickerTarget === 'media' && form.type === 'video'}
        selectedId={
          pickerTarget === 'thumbnail'
            ? form.thumbnailAssetId
            : form.mediaAssetId
        }
        onSelect={handleSelectMedia}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
}
