import { useEffect, useState, type ChangeEvent } from 'react';
import { Check, Film, Upload, X } from 'lucide-react';
import {
  adminService,
  type ImageUploadKind,
} from '../../services/adminService';
import type { MediaAsset, MediaKind } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { getMediaKindLabel } from '../../utils/mediaLabels';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { DotMatrixLoader } from '../motion/DotMatrixLoader';
import { FastExitModal } from '../motion/FastExitModal';

export interface MediaPickerModalProps {
  open: boolean;
  title?: string;
  filterKind?: MediaKind;
  uploadKind?: ImageUploadKind;
  allowUpload?: boolean;
  /** When true (or when filterKind === 'multimedia_video'), enables direct MP4/WebM video upload. */
  videoUploadMode?: boolean;
  selectedId?: string | null;
  onSelect: (asset: MediaAsset) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  open,
  title = 'Pilih atau Unggah Media',
  filterKind,
  uploadKind = 'article_cover',
  allowUpload = true,
  videoUploadMode,
  selectedId,
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showAllKinds, setShowAllKinds] = useState(false);

  const isVideoMode = videoUploadMode ?? filterKind === 'multimedia_video';
  const effectiveKind = showAllKinds ? undefined : filterKind;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let active = true;
    setIsLoading(true);
    setError(null);

    adminService
      .listMediaAssets(
        { kind: effectiveKind, page: 1, limit: 36 },
        controller.signal,
      )
      .then((res) => {
        if (active) setAssets(res.items);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error ? err.message : 'Gagal memuat pustaka media.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, effectiveKind]);

  const handleUploadChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(isVideoMode ? 0 : null);
    try {
      const created = isVideoMode
        ? await adminService.uploadVideoMedia(file, (pct) =>
            setUploadProgress(pct),
          )
        : await adminService.uploadImageMedia(file, uploadKind);
      setAssets((prev) => [created, ...prev]);
      onSelect(created);
      onClose();
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error
          ? err.message
          : isVideoMode
            ? 'Gagal mengunggah video. Pastikan format MP4/WebM dan ukuran maksimal 50 MB.'
            : 'Gagal mengunggah gambar.',
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  return (
    <FastExitModal
      open={open}
      onBackdropClick={onClose}
      backdropClassName="bg-[#0A0A0C]/80"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="tls-card w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E6E6EA] dark:border-[#27272E] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
              Pustaka Media TLS
            </p>
            <h2 className="font-sans text-lg font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih media"
            className="cursor-pointer w-10 h-10 rounded-full border border-[#E6E6EA] dark:border-[#27272E] inline-flex items-center justify-center hover:border-[#5D2BFF]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {filterKind && (
              <button
                type="button"
                onClick={() => setShowAllKinds((prev) => !prev)}
                className="cursor-pointer px-3 py-1.5 rounded-full text-xs font-bold border border-[#D1D1D9] dark:border-[#3A3A44] bg-[#FFFFFF] dark:bg-[#141418]"
              >
                {showAllKinds
                  ? `Filter: ${getMediaKindLabel(filterKind)}`
                  : 'Tampilkan Semua Jenis Media'}
              </button>
            )}
          </div>

          {allowUpload && (
            <label className="tls-btn-primary cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full text-xs font-extrabold uppercase tracking-wider">
              {isUploading ? (
                <>
                  <DotMatrixLoader size={3} dotSizePx={3} dotClassName="bg-current" />
                  <span>
                    {uploadProgress !== null
                      ? `Mengunggah Video... ${uploadProgress}%`
                      : 'Mengunggah...'}
                  </span>
                </>
              ) : (
                <>
                  {isVideoMode ? (
                    <Film className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Upload className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {isVideoMode
                      ? 'Unggah Video Baru (MP4/WebM)'
                      : 'Unggah Gambar Baru'}
                  </span>
                </>
              )}
              <input
                type="file"
                accept={
                  isVideoMode
                    ? 'video/mp4,video/webm'
                    : 'image/jpeg,image/png,image/webp'
                }
                className="sr-only"
                disabled={isUploading}
                onChange={(e) => void handleUploadChange(e)}
              />
            </label>
          )}
        </div>

        {isUploading && uploadProgress !== null && (
          <div className="mx-5 mt-3 space-y-1">
            <div className="h-2 rounded-full bg-[#E6E6EA] dark:bg-[#27272E] overflow-hidden">
              <div
                className="h-full bg-[#5D2BFF] dark:bg-[#EEFF73] transition-[width] duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-[11px] font-bold text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
              Mengunggah video ke penyimpanan: {uploadProgress}% (maks. 50 MB)
            </p>
          </div>
        )}

        {uploadError && (
          <div
            role="alert"
            className="mx-5 mt-3 p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#B91C1C]/30 text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
          >
            {uploadError}
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1">
          {isLoading ? (
            <LoadingState label="Memuat aset media..." rows={3} />
          ) : error ? (
            <ErrorState message={error} showHomeLink={false} />
          ) : assets.length === 0 ? (
            <p className="text-sm text-center py-8 text-[#5C5C66] dark:text-[#A1A1AA]">
              {isVideoMode
                ? 'Belum ada aset video pada kategori ini. Unggah video MP4/WebM baru di atas.'
                : 'Belum ada aset media pada kategori ini. Unggah gambar baru di atas.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {assets.map((asset) => {
                const isSelected = selectedId === asset.id;
                const isVideo = asset.mimeType.startsWith('video/');
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset);
                      onClose();
                    }}
                    className={cn(
                      'cursor-pointer text-left rounded-xl overflow-hidden border transition-all bg-[#FFFFFF] dark:bg-[#0A0A0C]',
                      isSelected
                        ? 'border-[#5D2BFF] dark:border-[#EEFF73] ring-2 ring-[#5D2BFF]/40'
                        : 'border-[#E6E6EA] dark:border-[#27272E] hover:border-[#5D2BFF]',
                    )}
                  >
                    <div className="relative aspect-video bg-[#F4F4F6] dark:bg-[#141418] overflow-hidden">
                      {isVideo ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-xs font-black uppercase text-[#5D2BFF] dark:text-[#EEFF73]">
                          <Film className="w-5 h-5" aria-hidden="true" />
                          <span>VIDEO ({asset.mimeType.replace('video/', '')})</span>
                        </div>
                      ) : (
                        <img
                          src={asset.thumbnailUrl || asset.publicUrl}
                          alt={asset.objectKey}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      )}
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#5D2BFF] text-[#FFFFFF] inline-flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-2 space-y-0.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                        {getMediaKindLabel(asset.kind)}
                      </p>
                      <p className="text-[11px] font-mono truncate text-[#5C5C66] dark:text-[#A1A1AA]">
                        {asset.objectKey.split('/').pop()}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </FastExitModal>
  );
}
