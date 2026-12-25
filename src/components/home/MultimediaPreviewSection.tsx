import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import type { MultimediaItem } from '../../types/editorial';
import { LoopPanoramicCarousel } from '../motion/LoopPanoramicCarousel';

export interface MultimediaPreviewSectionProps {
  items: MultimediaItem[];
}

export function MultimediaPreviewSection({
  items,
}: MultimediaPreviewSectionProps) {
  return (
    <section
      aria-labelledby="multimedia-preview-heading"
      className="relative overflow-hidden bg-[#0A0A0C] text-[#FFFFFF] border border-white/10 rounded-3xl p-5 sm:p-8 space-y-6 shadow-2xl"
    >
      <span
        aria-hidden="true"
        className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
      />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#EEFF73]">
            Dokumentasi Visual Sekolah • 3D Loop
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

      {/* Loop.mp4-inspired 3D Curved Panoramic Infinite Carousel */}
      <LoopPanoramicCarousel items={items} />
    </section>
  );
}
