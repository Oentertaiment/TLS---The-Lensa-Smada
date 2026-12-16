import { useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
  adminService,
  type ImageUploadKind,
} from '../../services/adminService';
import { ApiRequestError } from '../../services/apiClient';
import type { MediaAsset, MediaKind } from '../../types/editorial';

const MEDIA_KINDS: readonly MediaKind[] = [
  'article_cover',
  'article_inline',
  'multimedia_photo',
  'multimedia_video',
  'team_avatar',
  'site_og',
];

const IMAGE_KINDS: readonly ImageUploadKind[] = [
  'article_cover',
  'article_inline',
  'multimedia_photo',
  'team_avatar',
  'site_og',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CmsMediaPage() {
  const { showToast } = useToast();

  const [kindFilter, setKindFilter] = useState<MediaKind | ''>('');
  const [page, setPage] = useState(1);

  // Image upload state
  const [uploadKind, setUploadKind] =
    useState<ImageUploadKind>('article_cover');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [latestUploaded, setLatestUploaded] = useState<MediaAsset | null>(null);

  // Video upload state
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);

  // Delete / Copy feedback
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading, error, retry } = useAsyncData(
    (signal) =>
      adminService.listMediaAssets(
        { kind: kindFilter || undefined, page, limit: 18 },
        signal,
      ),
    [kindFilter, page],
  );

  const handleImageFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImageUploadError(null);
    setDeleteError(null);
    setIsUploadingImage(true);
    try {
      const asset = await adminService.uploadImageMedia(file, uploadKind);
      setLatestUploaded(asset);
      showToast({
        tone: 'success',
        title: 'Gambar Berhasil Diunggah',
        description: `Tersimpan sebagai WebP teroptimasi (${formatBytes(asset.sizeBytes)}).`,
      });
      retry();
    } catch (err: unknown) {
      setImageUploadError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar.',
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleVideoFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setVideoUploadError(null);
    setDeleteError(null);
    setVideoProgress(0);
    setIsUploadingVideo(true);
    try {
      const asset = await adminService.uploadVideoMedia(file, (pct) =>
        setVideoProgress(pct),
      );
      setLatestUploaded(asset);
      showToast({
        tone: 'success',
        title: 'Video Berhasil Diunggah',
        description: `Video terdaftar di Pustaka Media (${formatBytes(asset.sizeBytes)}).`,
      });
      retry();
    } catch (err: unknown) {
      setVideoUploadError(
        err instanceof Error ? err.message : 'Gagal mengunggah video.',
      );
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleCopyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.publicUrl);
      setCopiedId(asset.id);
      showToast({
        tone: 'info',
        title: 'URL Disalin',
        description: asset.publicUrl,
      });
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast({
        tone: 'error',
        title: 'Gagal Menyalin URL',
        description: 'Salin URL secara manual dari kartu media.',
      });
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    if (deletingId) return;
    setDeleteError(null);
    setDeletingId(asset.id);
    try {
      await adminService.deleteMediaAsset(asset.id);
      if (latestUploaded?.id === asset.id) {
        setLatestUploaded(null);
      }
      showToast({
        tone: 'info',
        title: 'Media Dihapus',
        description: 'Aset media telah dihapus dari Object Storage & database.',
      });
      retry();
    } catch (err: unknown) {
      const isInUse =
        err instanceof ApiRequestError &&
        (err.code === 'MEDIA_IN_USE' || err.status === 409);
      const msg = isInUse
        ? `409 MEDIA_IN_USE: ${err.message}`
        : err instanceof Error
          ? err.message
          : 'Gagal menghapus media.';
      setDeleteError(msg);
      showToast({
        tone: 'error',
        title: isInUse ? 'Media Sedang Digunakan (409)' : 'Gagal Menghapus',
        description: err instanceof Error ? err.message : msg,
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="tls-card relative overflow-hidden p-5 sm:p-6">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
          Object Storage S3 / MinIO
        </p>
        <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
          Pustaka Media
        </h1>
        <p className="mt-1 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
          Unggah gambar JPEG/PNG/WebP (maks. 4 MB, otomatis konversi WebP +
          thumbnail + varian OG 1200×630 + hapus EXIF/GPS) atau video MP4/WebM
          (maks. 50 MB).
        </p>
      </header>

      {/* Upload Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Image Upload */}
        <section className="tls-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <h2 className="font-sans text-base font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
              Unggah Gambar (Maks. 4 MB)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Pilih jenis unggahan gambar"
              value={uploadKind}
              onChange={(e) =>
                setUploadKind(e.target.value as ImageUploadKind)
              }
              className="min-h-[42px] px-3 text-xs font-bold bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
            >
              {IMAGE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <label className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-full text-xs font-extrabold uppercase tracking-wider">
              {isUploadingImage ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses WebP...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Pilih Gambar</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={isUploadingImage}
                onChange={(e) => void handleImageFileChange(e)}
                className="sr-only"
              />
            </label>
          </div>

          <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            Hanya JPEG, PNG, WebP. SVG ditolak demi mencegah XSS.
          </p>

          {imageUploadError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#B91C1C]/30 text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {imageUploadError}
            </div>
          )}
        </section>

        {/* Video Upload */}
        <section className="tls-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
            <Film className="w-4 h-4" aria-hidden="true" />
            <h2 className="font-sans text-base font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
              Unggah Video Presigned (Maks. 50 MB)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-full text-xs font-extrabold uppercase tracking-wider">
              {isUploadingVideo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengunggah {videoProgress}%...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Pilih Video MP4 / WebM</span>
                </>
              )}
              <input
                type="file"
                accept="video/mp4,video/webm"
                disabled={isUploadingVideo}
                onChange={(e) => void handleVideoFileChange(e)}
                className="sr-only"
              />
            </label>
          </div>

          {isUploadingVideo && (
            <div className="space-y-1">
              <div className="h-2.5 w-full rounded-full bg-[#E6E6EA] dark:bg-[#27272E] overflow-hidden">
                <div
                  className="h-full bg-[#5D2BFF] dark:bg-[#EEFF73] transition-all"
                  style={{ width: `${videoProgress}%` }}
                />
              </div>
              <p className="text-[11px] font-mono text-[#5C5C66] dark:text-[#A1A1AA]">
                Presigned PUT progress: {videoProgress}%
              </p>
            </div>
          )}

          <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            Alur 3 langkah: Presign URL (5 mnt) → PUT langsung ke bucket →
            Konfirmasi objek.
          </p>

          {videoUploadError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#B91C1C]/30 text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {videoUploadError}
            </div>
          )}
        </section>
      </div>

      {/* Latest Uploaded Preview Card (WebP + Thumb + OG 1200x630) */}
      {latestUploaded && (
        <section
          aria-label="Hasil Unggahan Terbaru"
          className="tls-panel p-5 space-y-3 border-l-4 border-l-[#15803D]"
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#15803D] dark:text-[#86EFAC]">
            Hasil Optimasi Unggahan Terbaru ({latestUploaded.kind})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <p className="font-bold">Utama ({latestUploaded.mimeType})</p>
              {!latestUploaded.mimeType.startsWith('video/') && (
                <img
                  src={latestUploaded.publicUrl}
                  alt="Utama WebP"
                  className="w-full aspect-video object-cover rounded-xl border border-[#E6E6EA] dark:border-[#27272E]"
                />
              )}
              <a
                href={latestUploaded.publicUrl}
                target="_blank"
                rel="noreferrer"
                className="block font-mono truncate text-[#5D2BFF] dark:text-[#EEFF73] hover:underline"
              >
                {latestUploaded.publicUrl}
              </a>
            </div>

            {latestUploaded.thumbnailUrl && (
              <div className="space-y-1.5">
                <p className="font-bold">Thumbnail (640px WebP)</p>
                <img
                  src={latestUploaded.thumbnailUrl}
                  alt="Thumbnail 640px"
                  className="w-full aspect-video object-cover rounded-xl border border-[#E6E6EA] dark:border-[#27272E]"
                />
                <a
                  href={latestUploaded.thumbnailUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block font-mono truncate text-[#5D2BFF] dark:text-[#EEFF73] hover:underline"
                >
                  {latestUploaded.thumbnailUrl}
                </a>
              </div>
            )}

            {latestUploaded.ogVariantUrl && (
              <div className="space-y-1.5">
                <p className="font-bold">Varian OG (1200×630 JPEG)</p>
                <img
                  src={latestUploaded.ogVariantUrl}
                  alt="Varian OG 1200x630"
                  className="w-full aspect-[1200/630] object-cover rounded-xl border border-[#E6E6EA] dark:border-[#27272E]"
                />
                <a
                  href={latestUploaded.ogVariantUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block font-mono truncate text-[#5D2BFF] dark:text-[#EEFF73] hover:underline"
                >
                  {latestUploaded.ogVariantUrl}
                </a>
              </div>
            )}
          </div>
        </section>
      )}

      {deleteError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#B91C1C]/40 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#991B1B] dark:text-[#FECACA]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="tls-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setKindFilter('');
              setPage(1);
            }}
            className={`cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase ${
              kindFilter === ''
                ? 'bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E]'
            }`}
          >
            Semua
          </button>
          {MEDIA_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKindFilter(k);
                setPage(1);
              }}
              className={`cursor-pointer px-3 py-1.5 rounded-full text-xs font-bold ${
                kindFilter === k
                  ? 'bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                  : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        {data && (
          <span className="text-xs font-bold text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
            Total {data.meta.total} aset
          </span>
        )}
      </div>

      {/* Media Grid */}
      {error ? (
        <ErrorState
          title="Gagal Memuat Pustaka Media"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading && !data ? (
        <LoadingState label="Memuat katalog aset media..." rows={4} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="Belum Ada Aset Media"
          description="Unggah gambar atau video pertama Anda melalui panel di atas."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.items.map((asset) => {
              const isVideo = asset.mimeType.startsWith('video/');
              return (
                <article
                  key={asset.id}
                  data-media-id={asset.id}
                  className="tls-card overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-[#F4F4F6] dark:bg-[#0A0A0C] relative overflow-hidden border-b border-[#E6E6EA] dark:border-[#27272E]">
                    {isVideo ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[#5D2BFF] dark:text-[#EEFF73]">
                        <Film className="w-8 h-8" />
                        <span className="text-xs font-black uppercase">
                          {asset.mimeType}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={asset.thumbnailUrl || asset.publicUrl}
                        alt={asset.objectKey}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-[#0A0A0C]/85 text-[#EEFF73] text-[10px] font-black uppercase">
                      {asset.kind}
                    </span>
                    {asset.ogVariantUrl && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#15803D] text-[#FFFFFF] text-[10px] font-black uppercase">
                        OG 1200×630
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-mono font-bold truncate">
                        {asset.objectKey.split('/').pop()}
                      </p>
                      <p className="text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                        {formatBytes(asset.sizeBytes)}
                        {asset.width && asset.height
                          ? ` • ${asset.width}×${asset.height}px`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E6EA] dark:border-[#27272E]">
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(asset)}
                        className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold"
                      >
                        {copiedId === asset.id ? (
                          <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedId === asset.id ? 'Tersalin' : 'Salin URL'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === asset.id}
                        onClick={() => void handleDelete(asset)}
                        aria-label={`Hapus media ${asset.objectKey}`}
                        className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#B91C1C]/40 text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161A] text-[11px] font-bold disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs">
              <span>
                Halaman {data.meta.page} dari {data.meta.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="tls-btn-outline cursor-pointer px-3.5 py-1.5 rounded-full font-bold disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page >= data.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="tls-btn-outline cursor-pointer px-3.5 py-1.5 rounded-full font-bold disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
