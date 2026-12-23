import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Play } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import type { MultimediaItem } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';

export interface MultimediaPreviewSectionProps {
  items: MultimediaItem[];
}

export function MultimediaPreviewSection({
  items,
}: MultimediaPreviewSectionProps) {
  return (
    <section
      aria-labelledby="multimedia-preview-heading"
      className="bg-[#0A0A0C] text-[#FFFFFF] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#EEFF73]">
            Dokumentasi Visual Sekolah
          </p>
          <h2
            id="multimedia-preview-heading"
            className="mt-1 font-sans text-2xl sm:text-3xl font-black uppercase text-[#FFFFFF]"
          >
            Multimedia
          </h2>
        </div>

        <Link
          to={ROUTES.MULTIMEDIA}
          className="group tls-pressable cursor-pointer inline-flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#FFFFFF] hover:text-[#EEFF73] py-1"
        >
          <span>Jelajahi Galeri Multimedia</span>
          <span className="w-8 h-8 rounded-full bg-[#EEFF73] text-[#0A0A0C] inline-flex items-center justify-center">
            <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
          </span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
        {items.slice(0, 4).map((item) => {
          const isVideo = item.type === 'video';
          const imageAlt = item.alt.trim() || item.title;
          return (
            <article
              key={item.id}
              className="group tls-card-lift min-w-0 border border-white/15 bg-[#141418] hover:border-[#EEFF73] rounded-2xl overflow-hidden flex flex-col"
            >
              <Link
                to={ROUTES.MULTIMEDIA}
                className="relative block aspect-[3/2] w-full overflow-hidden bg-[#0A0A0C]"
                aria-label={`${item.title} — Buka Multimedia`}
              >
                <img
                  src={item.thumbnailUrl}
                  alt={imageAlt}
                  width={1200}
                  height={800}
                  className="tls-img-zoom w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 bg-[#0A0A0C] border border-white/25 text-[#FFFFFF] text-[10px] font-extrabold uppercase tracking-wider rounded-full tabular-nums">
                  {isVideo ? (
                    <>
                      <Play className="w-3 h-3 text-[#EEFF73]" aria-hidden="true" />
                      <span>Video{item.duration ? ` • ${item.duration}` : ''}</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-3 h-3 text-[#EEFF73]" aria-hidden="true" />
                      <span>Foto</span>
                    </>
                  )}
                </span>
              </Link>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 min-w-0">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#EEFF73]">
                    {item.category}
                  </p>
                  <h3 className="font-sans text-sm sm:text-base font-extrabold leading-snug text-[#FFFFFF]">
                    <Link
                      to={ROUTES.MULTIMEDIA}
                      className="hover:text-[#EEFF73] transition-colors"
                    >
                      {item.title}
                    </Link>
                  </h3>
                </div>

                <time
                  dateTime={item.documentedAt}
                  className="text-[11px] text-[#A1A1AA] tabular-nums"
                >
                  {formatShortIndonesianDate(item.documentedAt)}
                </time>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
