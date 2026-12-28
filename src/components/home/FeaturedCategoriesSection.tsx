import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CATEGORIES, MULTIMEDIA_META } from '../../data/categories';
import { ROUTES } from '../../data/navigation';
import type {
  Article,
  CategoryMeta,
  MultimediaItem,
} from '../../types/editorial';
import { BendingPhotoZoom } from '../motion/BendingPhotoZoom';
import { BlurredSlidePanel } from '../motion/BlurredSlidePanel';
import { MagneticPull } from '../motion/MagneticPull';
import { MaskedTextReveal } from '../motion/MaskedTextReveal';

interface CategoryVisualTile {
  slug: string;
  label: string;
  path: string;
  imageUrl: string;
  imageAlt: string;
}

export interface FeaturedCategoriesSectionProps {
  categories?: readonly CategoryMeta[];
  articles?: readonly Article[];
  multimediaItems?: readonly MultimediaItem[];
}

export function FeaturedCategoriesSection({
  categories = CATEGORIES,
  articles = [],
  multimediaItems = [],
}: FeaturedCategoriesSectionProps) {
  const tiles = useMemo<CategoryVisualTile[]>(() => {
    const sourceCategories = categories.length > 0 ? categories : CATEGORIES;
    const mapped: CategoryVisualTile[] = sourceCategories.map((cat) => {
      const firstArticle = articles.find((a) => a.categorySlug === cat.slug);
      return {
        slug: cat.slug,
        label: cat.label,
        path: `/${cat.slug}`,
        imageUrl: firstArticle?.featuredImage.url || '/og-cover.svg',
        imageAlt:
          firstArticle?.featuredImage.alt || `Ilustrasi rubrik ${cat.label}`,
      };
    });

    const firstMedia = multimediaItems[0];
    mapped.push({
      slug: 'multimedia',
      label: MULTIMEDIA_META.label,
      path: ROUTES.MULTIMEDIA,
      imageUrl: firstMedia?.thumbnailUrl || '/og-cover.svg',
      imageAlt: firstMedia?.alt || 'Galeri Multimedia THE LENSA SMADA',
    });

    return mapped;
  }, [categories, articles, multimediaItems]);

  const [startIndex, setStartIndex] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  const visibleTiles = Array.from({ length: 4 }, (_, offset) =>
    tiles[(startIndex + offset) % tiles.length],
  ).filter((tile): tile is CategoryVisualTile => Boolean(tile));

  const handlePrev = () => {
    setSlideDir(-1);
    setStartIndex((prev) => (prev - 1 + tiles.length) % tiles.length);
  };

  const handleNext = () => {
    setSlideDir(1);
    setStartIndex((prev) => (prev + 1) % tiles.length);
  };

  return (
    <section aria-labelledby="featured-categories-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Rubrik Utama
          </p>
          <h2
            id="featured-categories-heading"
            className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            <MaskedTextReveal>Featured Categories</MaskedTextReveal>
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <MagneticPull strength={8} innerStrength={4}>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Kategori sebelumnya"
              data-tooltip="Kategori sebelumnya"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer w-10 h-10 rounded-full border border-[#D1D1D9] dark:border-[#3A3A44] bg-[#F4F4F6] dark:bg-[#141418] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#0A0A0C] dark:hover:border-[#EEFF73] inline-flex items-center justify-center transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </MagneticPull>
          <MagneticPull strength={8} innerStrength={4}>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Kategori berikutnya"
              data-tooltip="Kategori berikutnya"
              data-tooltip-placement="top"
              className="tls-pressable cursor-pointer w-10 h-10 rounded-full bg-[#0A0A0C] dark:bg-[#EEFF73] text-[#FFFFFF] dark:text-[#0A0A0C] hover:bg-[#5D2BFF] dark:hover:bg-[#FFFFFF] inline-flex items-center justify-center transition-colors"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </MagneticPull>
        </div>
      </div>

      <BlurredSlidePanel transitionKey={startIndex} direction={slideDir}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
          {visibleTiles.map((tile, idx) => (
            <BendingPhotoZoom
              key={tile.slug}
              maxTiltDeg={7}
              zoomScale={1.08}
              baseRadiusPx={16}
              className="group tls-card-lift relative aspect-square border border-[#E6E6EA] dark:border-[#27272E] bg-[#0A0A0C]"
            >
              <Link to={tile.path} className="block w-full h-full relative">
                <img
                  src={tile.imageUrl}
                  alt={tile.imageAlt}
                  width={800}
                  height={800}
                  loading="lazy"
                  className="w-full h-full object-cover opacity-85"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/90 via-[#0A0A0C]/20 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 flex items-center justify-between gap-2">
                  <span
                    className={
                      idx === 0
                        ? 'font-sans text-sm sm:text-base font-black uppercase tracking-wider text-[#EEFF73]'
                        : 'font-sans text-sm sm:text-base font-black uppercase tracking-wider text-[#FFFFFF] group-hover:text-[#EEFF73] transition-colors'
                    }
                  >
                    {tile.label}
                  </span>
                  <ArrowRight
                    className="tls-arrow-nudge w-4 h-4 text-[#FFFFFF] opacity-80"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </BendingPhotoZoom>
          ))}
        </div>
      </BlurredSlidePanel>
    </section>
  );
}
