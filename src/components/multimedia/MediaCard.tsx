import { Camera, Maximize2, Play, Video } from 'lucide-react';
import type { MultimediaItem } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';
import { BendingPhotoZoom } from '../motion/BendingPhotoZoom';
import { RimGlowButton } from '../motion/RimGlowButton';

export interface MediaCardProps {
  item: MultimediaItem;
  onOpen: (item: MultimediaItem) => void;
  className?: string;
}

export function MediaCard({ item, onOpen, className }: MediaCardProps) {
  const isVideo = item.type === 'video';
  const actionLabel = isVideo ? 'Putar Pratinjau' : 'Lihat Foto';

  return (
    <article
      className={cn(
        'group tls-card tls-card-lift overflow-hidden flex flex-col',
        className,
      )}
    >
      <BendingPhotoZoom
        maxTiltDeg={6}
        zoomScale={1.07}
        baseRadiusPx={0}
        warpRadius={false}
        className="w-full aspect-[3/2] bg-[#0A0A0C]"
      >
        <button
          type="button"
          onClick={() => onOpen(item)}
          aria-label={`${actionLabel}: ${item.title}`}
          className="relative block w-full h-full text-left cursor-pointer"
        >
          <img
            src={item.thumbnailUrl}
            alt={item.alt || item.title}
            width={1200}
            height={800}
            loading="lazy"
            className="w-full h-full object-cover"
          />

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#0A0A0C] text-[#FFFFFF] border border-white/20 text-[10px] font-black uppercase tracking-wider rounded-full">
              {isVideo ? (
                <Video className="w-3 h-3 text-[#EEFF73]" aria-hidden="true" />
              ) : (
                <Camera className="w-3 h-3 text-[#EEFF73]" aria-hidden="true" />
              )}
              <span>{isVideo ? 'Video' : 'Foto'}</span>
            </span>
            {isVideo && item.duration && (
              <span className="px-2.5 py-0.5 bg-[#5D2BFF] text-[#FFFFFF] text-[10px] font-mono font-bold tabular-nums rounded-full">
                {item.duration}
              </span>
            )}
          </div>

          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 w-9 h-9 inline-flex items-center justify-center bg-[#0A0A0C] text-[#EEFF73] border border-white/25 rounded-full group-hover:bg-[#5D2BFF] group-hover:text-[#FFFFFF] transition-colors"
          >
            {isVideo ? (
              <Play className="w-4 h-4 fill-current" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </span>
        </button>
      </BendingPhotoZoom>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5D2BFF] dark:text-[#EEFF73]">
              {item.category}
            </span>
            {item.isDemo && (
              <span className="text-[11px] font-semibold text-[#5C5C66] dark:text-[#A1A1AA]">
                Sampel
              </span>
            )}
          </div>

          <h3 className="font-sans text-lg font-extrabold leading-snug text-[#0A0A0C] dark:text-[#FFFFFF]">
            {item.title}
          </h3>

          <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] line-clamp-2">
            {item.caption}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
          <div className="space-y-0.5 min-w-0">
            <time dateTime={item.documentedAt} className="block font-medium tabular-nums">
              {formatShortIndonesianDate(item.documentedAt)}
            </time>
            <p className="truncate">{item.creatorName}</p>
          </div>

          <RimGlowButton
            type="button"
            onClick={() => onOpen(item)}
            glowColor="#EEFF73"
            secondaryGlowColor="#0EA5E9"
            className="tls-btn-primary tls-pressable cursor-pointer min-h-[44px] px-4 inline-flex items-center justify-center text-xs font-extrabold uppercase tracking-wider rounded-full shrink-0"
          >
            {actionLabel}
          </RimGlowButton>
        </div>
      </div>
    </article>
  );
}
