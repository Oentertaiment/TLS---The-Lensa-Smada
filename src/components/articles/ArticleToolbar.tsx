import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  Check,
  Copy,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { FontScale } from '../../types/editorial';
import { cn } from '../../utils/cn';
import {
  buildFacebookShareUrl,
  buildWhatsAppShareUrl,
  copyToClipboard,
} from '../../utils/share';
import { ConfettiBurst } from '../motion/ConfettiBurst';
import { IconSwap } from '../motion/IconSwap';
import { TextStateSwap } from '../motion/TextStateSwap';

export interface ArticleToolbarProps {
  articleTitle: string;
  shareUrl: string;
  fontScale: FontScale;
  canDecreaseFont: boolean;
  canIncreaseFont: boolean;
  onDecreaseFont: () => void;
  onResetFont: () => void;
  onIncreaseFont: () => void;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  className?: string;
}

const FONT_SCALE_LABELS: Record<FontScale, string> = {
  sm: 'Kecil',
  md: 'Normal',
  lg: 'Besar',
  xl: 'Sangat Besar',
};

export function ArticleToolbar({
  articleTitle,
  shareUrl,
  fontScale,
  canDecreaseFont,
  canIncreaseFont,
  onDecreaseFont,
  onResetFont,
  onIncreaseFont,
  bookmarked,
  onToggleBookmark,
  className,
}: ArticleToolbarProps) {
  const reducedMotion = useReducedMotion();
  const { showToast } = useToast();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  );
  const [bookmarkBurstKey, setBookmarkBurstKey] = useState(0);
  const [prevShareUrl, setPrevShareUrl] = useState(shareUrl);
  const timerRef = useRef<number | null>(null);

  if (prevShareUrl !== shareUrl) {
    setPrevShareUrl(shareUrl);
    setCopyState('idle');
  }

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCopyState('idle');
  }, [shareUrl]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleBookmarkClick = () => {
    const willSave = !bookmarked;
    onToggleBookmark();
    if (willSave) {
      setBookmarkBurstKey((prev) => prev + 1);
      showToast({
        tone: 'success',
        title: 'Artikel Disimpan',
        description: 'Ditambahkan ke daftar bacaan bookmark Anda.',
      });
    } else {
      showToast({
        tone: 'info',
        title: 'Bookmark Dihapus',
        description: 'Artikel dihapus dari daftar bookmark.',
      });
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(shareUrl);
    setCopyState(ok ? 'copied' : 'failed');
    if (ok) {
      showToast({
        tone: 'success',
        title: 'Tautan Disalin',
        description: 'Tautan artikel siap dibagikan.',
      });
    } else {
      showToast({
        tone: 'error',
        title: 'Gagal Menyalin',
        description: 'Izin papan klip tidak tersedia pada peramban ini.',
      });
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      timerRef.current = null;
    }, 2500);
  };

  const handleScrollToTop = () => {
    if (typeof window === 'undefined') {
      return;
    }
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const whatsappUrl = buildWhatsAppShareUrl(articleTitle, shareUrl);
  const facebookUrl = buildFacebookShareUrl(shareUrl);

  return (
    <>
      <ConfettiBurst burstKey={bookmarkBurstKey} />

      <div
        className={cn(
          'tls-panel flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4',
          className,
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Pengaturan ukuran teks"
            className="inline-flex items-center overflow-hidden border border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF] dark:bg-[#0A0A0C] rounded-full"
          >
            <button
              type="button"
              onClick={onDecreaseFont}
              disabled={!canDecreaseFont}
              aria-label="Perkecil ukuran teks"
              data-tooltip="Perkecil teks"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer min-h-[40px] min-w-[40px] px-2.5 text-xs font-bold text-[#0A0A0C] dark:text-[#FFFFFF] hover:bg-[#F4F4F6] dark:hover:bg-[#141418] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              A-
            </button>
            <button
              type="button"
              onClick={onResetFont}
              aria-label="Reset ukuran teks ke normal"
              data-tooltip="Ukuran normal"
              data-tooltip-placement="top"
              aria-pressed={fontScale === 'md'}
              className={cn(
                'tls-pressable cursor-pointer min-h-[40px] min-w-[40px] px-2.5 text-xs font-bold border-x border-[#E6E6EA] dark:border-[#27272E]',
                fontScale === 'md'
                  ? 'bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                  : 'text-[#0A0A0C] dark:text-[#FFFFFF] hover:bg-[#F4F4F6] dark:hover:bg-[#141418]',
              )}
            >
              A
            </button>
            <button
              type="button"
              onClick={onIncreaseFont}
              disabled={!canIncreaseFont}
              aria-label="Perbesar ukuran teks"
              data-tooltip="Perbesar teks"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer min-h-[40px] min-w-[40px] px-2.5 text-xs font-bold text-[#0A0A0C] dark:text-[#FFFFFF] hover:bg-[#F4F4F6] dark:hover:bg-[#141418] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              A+
            </button>
          </div>

          <span className="inline-block min-w-[126px] text-xs font-medium text-[#5C5C66] dark:text-[#A1A1AA]">
            Teks:{' '}
            <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
              <TextStateSwap text={FONT_SCALE_LABELS[fontScale]} />
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleBookmarkClick}
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? 'Hapus artikel dari bookmark'
                : 'Simpan artikel ke bookmark'
            }
            data-tooltip={bookmarked ? 'Hapus bookmark' : 'Simpan artikel'}
            data-tooltip-placement="top"
            className={cn(
              'tls-pressable cursor-pointer min-h-[40px] min-w-[134px] justify-center px-3.5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider border rounded-full',
              bookmarked
                ? 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
            )}
          >
            <Bookmark
              className={cn('w-4 h-4 shrink-0', bookmarked && 'fill-current')}
              aria-hidden="true"
            />
            <TextStateSwap text={bookmarked ? 'Tersimpan' : 'Simpan'} />
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Bagikan artikel ke WhatsApp"
            data-tooltip="Kirim via WhatsApp"
            data-tooltip-placement="top"
            className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <MessageCircle
              className="w-4 h-4 shrink-0 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <span>WhatsApp</span>
          </a>

          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Bagikan artikel ke Facebook"
            data-tooltip="Bagikan ke Facebook"
            data-tooltip-placement="top"
            className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <Share2
              className="w-4 h-4 shrink-0 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <span>Facebook</span>
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            aria-label="Salin tautan artikel"
            data-tooltip={copyState === 'copied' ? 'Berhasil disalin!' : 'Salin tautan'}
            data-tooltip-placement="top"
            className={cn(
              'tls-pressable cursor-pointer min-h-[40px] min-w-[146px] justify-center px-3.5 inline-flex items-center gap-1.5 text-xs font-bold border rounded-full',
              copyState === 'copied'
                ? 'bg-[#EEFF73] border-[#0A0A0C]/20 text-[#0A0A0C]'
                : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
            )}
          >
            <IconSwap
              swapped={copyState === 'copied'}
              primary={<Copy className="w-4 h-4" />}
              secondary={<Check className="w-4 h-4" />}
            />
            <TextStateSwap
              text={
                copyState === 'copied'
                  ? 'Tautan Disalin'
                  : copyState === 'failed'
                    ? 'Gagal Menyalin'
                    : 'Salin Tautan'
              }
            />
          </button>

          <button
            type="button"
            onClick={handleScrollToTop}
            aria-label="Kembali ke atas halaman"
            data-tooltip="Kembali ke atas"
            data-tooltip-placement="top"
            className="tls-btn-outline tls-pressable cursor-pointer min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <ArrowUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ke Atas</span>
          </button>
        </div>

        <span role="status" aria-live="polite" className="sr-only">
          {copyState === 'copied'
            ? 'Tautan artikel berhasil disalin ke papan klip.'
            : copyState === 'failed'
              ? 'Tidak dapat menyalin tautan artikel secara otomatis.'
              : ''}
        </span>
      </div>
    </>
  );
}
