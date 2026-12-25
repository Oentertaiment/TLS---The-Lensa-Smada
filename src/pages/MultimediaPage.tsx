import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Info, Video } from 'lucide-react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { LightboxModal } from '../components/multimedia/LightboxModal';
import { MediaCard } from '../components/multimedia/MediaCard';
import { MULTIMEDIA_META } from '../data/categories';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { multimediaService } from '../services/multimediaService';
import type { MultimediaItem } from '../types/editorial';
import { cn } from '../utils/cn';

type MediaTypeFilter = 'all' | 'photo' | 'video';

const TYPE_OPTIONS: ReadonlyArray<{ value: MediaTypeFilter; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'photo', label: 'Foto' },
  { value: 'video', label: 'Video' },
];

export function MultimediaPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedType, setSelectedType] = useState<MediaTypeFilter>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useDocumentMeta({
    title: 'Multimedia — THE LENSA SMADA (TLS)',
    description:
      'Galeri foto jurnalistik dan video dokumentasi kegiatan siswa THE LENSA SMADA.',
    canonicalPath: '/multimedia',
  });

  const { data: categoriesData } = useAsyncData(
    (signal) => multimediaService.fetchMultimediaCategories(signal),
    [],
  );

  const {
    data: itemsResult,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) =>
      multimediaService.fetchMultimediaItems(
        {
          category: selectedCategory === 'Semua' ? undefined : selectedCategory,
          type: selectedType,
          page: 1,
          limit: 50,
        },
        signal,
      ),
    [selectedCategory, selectedType],
  );

  const items = useMemo(() => itemsResult?.items ?? [], [itemsResult]);
  const categories = categoriesData ?? [];
  const hasDemoItems =
    !apiClient.isRestMode() || items.some((item) => item.isDemo);

  const photoItems = useMemo(
    () => items.filter((item) => item.type === 'photo'),
    [items],
  );

  const videoItems = useMemo(
    () => items.filter((item) => item.type === 'video'),
    [items],
  );

  const lightboxItems = useMemo(
    () => [...photoItems, ...videoItems],
    [photoItems, videoItems],
  );

  const handleOpenItem = (target: MultimediaItem) => {
    const idx = lightboxItems.findIndex((item) => item.id === target.id);
    if (idx >= 0) {
      setLightboxIndex(idx);
    }
  };

  const handleResetFilters = () => {
    setSelectedCategory('Semua');
    setSelectedType('all');
  };

  const categoryOptions = ['Semua', ...categories];

  return (
    <>
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Multimedia' }]} />

        <header className="tls-card relative overflow-hidden p-6 sm:p-7">
          <span
            aria-hidden="true"
            className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
          />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            {MULTIMEDIA_META.accentLabel}
          </p>
          <h1 className="mt-1 font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            {MULTIMEDIA_META.label}
          </h1>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA]">
            {MULTIMEDIA_META.description}
          </p>
        </header>

        {hasDemoItems && (
          <aside
            aria-label="Keterangan Konten Sampel Multimedia"
            className="tls-panel flex items-start gap-3 p-4 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA]"
          >
            <Info
              className="w-4 h-4 mt-0.5 shrink-0 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <p>
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                Konten Sampel/Demo:
              </strong>{' '}
              Sebagian item galeri menggunakan materi sampel awal redaksi. Klik
              item mana saja untuk membuka pratinjau lightbox.
            </p>
          </aside>
        )}

        <section
          aria-label="Filter galeri multimedia"
          className="tls-panel p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                Jenis Media
              </p>
              <div
                role="group"
                aria-label="Filter jenis media"
                className="flex flex-wrap gap-2"
              >
                {TYPE_OPTIONS.map((option) => {
                  const active = selectedType === option.value;
                  return (
                    <motion.button
                      key={option.value}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedType(option.value)}
                      aria-pressed={active}
                      className={cn(
                        'relative cursor-pointer min-h-[44px] px-4 text-xs font-extrabold uppercase tracking-wider border rounded-full transition-colors',
                        active
                          ? 'border-[#0A0A0C] text-[#FFFFFF] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                          : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="multimedia-type-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#0A0A0C] dark:bg-[#EEFF73]"
                        />
                      )}
                      <span className="relative z-10">{option.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                Kategori Liputan
              </p>
              <div
                role="group"
                aria-label="Filter kategori multimedia"
                className="flex flex-wrap gap-2"
              >
                {categoryOptions.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <motion.button
                      key={category}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedCategory(category)}
                      aria-pressed={active}
                      className={cn(
                        'relative cursor-pointer min-h-[44px] px-4 text-xs font-extrabold uppercase tracking-wider border rounded-full transition-colors',
                        active
                          ? 'border-[#5D2BFF] text-[#FFFFFF] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                          : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="multimedia-category-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#5D2BFF] dark:bg-[#EEFF73]"
                        />
                      )}
                      <span className="relative z-10">{category}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            <span className="tabular-nums">
              Menampilkan{' '}
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                {items.length}
              </strong>{' '}
              dokumentasi
            </span>
            {(selectedCategory !== 'Semua' || selectedType !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] hover:underline underline-offset-4"
              >
                Reset Filter
              </button>
            )}
          </div>
        </section>

        {error ? (
          <ErrorState
            title="Gagal Memuat Galeri Multimedia"
            message={error}
            onRetry={retry}
          />
        ) : isLoading && !itemsResult ? (
          <LoadingState label="Memuat galeri foto & video..." rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            title="Tidak ada dokumentasi pada filter ini"
            description="Coba pilih kategori atau jenis media lain untuk melihat foto dan pratinjau video sekolah."
            actionLabel="Reset Filter"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="space-y-10">
            {(selectedType === 'all' || selectedType === 'photo') &&
              photoItems.length > 0 && (
                <section
                  aria-labelledby="multimedia-photos-heading"
                  className="space-y-4"
                >
                  <div className="border-b border-[#E6E6EA] dark:border-[#27272E] flex items-center justify-between pb-3">
                    <h2
                      id="multimedia-photos-heading"
                      className="inline-flex items-center gap-2 font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
                    >
                      <Camera
                        className="w-5 h-5 text-[#5D2BFF] dark:text-[#EEFF73]"
                        aria-hidden="true"
                      />
                      <span>Galeri Foto</span>
                    </h2>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                      {photoItems.length} foto
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {photoItems.map((item) => (
                      <MediaCard
                        key={item.id}
                        item={item}
                        onOpen={handleOpenItem}
                      />
                    ))}
                  </div>
                </section>
              )}

            {(selectedType === 'all' || selectedType === 'video') &&
              videoItems.length > 0 && (
                <section
                  aria-labelledby="multimedia-videos-heading"
                  className="space-y-4"
                >
                  <div className="border-b border-[#E6E6EA] dark:border-[#27272E] flex items-center justify-between pb-3">
                    <h2
                      id="multimedia-videos-heading"
                      className="inline-flex items-center gap-2 font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
                    >
                      <Video
                        className="w-5 h-5 text-[#5D2BFF] dark:text-[#EEFF73]"
                        aria-hidden="true"
                      />
                      <span>Galeri Video</span>
                    </h2>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
                      {videoItems.length} video
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {videoItems.map((item) => (
                      <MediaCard
                        key={item.id}
                        item={item}
                        onOpen={handleOpenItem}
                      />
                    ))}
                  </div>
                </section>
              )}
          </div>
        )}
      </PageContainer>

      <LightboxModal
        items={lightboxItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </>
  );
}
