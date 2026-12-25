import { useMemo } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { AchievementsSection } from '../components/home/AchievementsSection';
import { ArchivePreviewSection } from '../components/home/ArchivePreviewSection';
import { BreakingNewsStrip } from '../components/home/BreakingNewsStrip';
import { EditorsPicksSection } from '../components/home/EditorsPicksSection';
import { FeaturedCategoriesSection } from '../components/home/FeaturedCategoriesSection';
import { HeroHeadlineSection } from '../components/home/HeroHeadlineSection';
import { JurnalisClipsShowcase } from '../components/home/JurnalisClipsShowcase';
import { LatestStoriesSection } from '../components/home/LatestStoriesSection';
import { MultimediaPreviewSection } from '../components/home/MultimediaPreviewSection';
import { SchoolSpotlightSection } from '../components/home/SchoolSpotlightSection';
import { TrendingNowSection } from '../components/home/TrendingNowSection';
import { PageContainer } from '../components/layout/PageContainer';
import { ScrollReveal } from '../components/motion/ScrollReveal';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { articleService } from '../services/articleService';
import type { Article } from '../types/editorial';

export function HomePage() {
  useDocumentMeta({
    title: 'THE LENSA SMADA (TLS) — Portal Berita SMA Negeri 2 Baubau',
    description:
      'Portal berita dan jurnalisme resmi siswa SMA Negeri 2 Baubau: Stories • Facts • Perspectives. Official Student Journalism Media.',
    ogType: 'website',
    canonicalPath: ROUTES.HOME,
  });

  const { data, isLoading, error, retry } = useAsyncData(
    async (signal) => {
      const [homepage, categories] = await Promise.all([
        articleService.fetchHomepage(signal),
        articleService.fetchCategories(signal).catch(() => []),
      ]);
      return { homepage, categories };
    },
    [],
  );

  const combinedHomepageArticles = useMemo<Article[]>(() => {
    if (!data?.homepage) {
      return [];
    }
    const hp = data.homepage;
    const pool: Article[] = [
      ...(hp.featuredHeadline ? [hp.featuredHeadline] : []),
      ...hp.supportingHeadlines,
      ...hp.latestStories,
      ...hp.editorsPicks,
      ...hp.schoolSpotlight,
      ...hp.achievements,
      ...hp.trendingNow,
      ...hp.breakingNews,
    ];
    const seen = new Set<string>();
    return pool.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [data]);

  if (isLoading && !data) {
    return (
      <PageContainer className="py-10 sm:py-12 space-y-6">
        <LoadingState label="Memuat berita utama dan rubrik THE LENSA SMADA..." rows={5} />
        <LoadingState label="Menyiapkan sorotan kegiatan & multimedia..." rows={4} />
      </PageContainer>
    );
  }

  if (error && !data) {
    return (
      <PageContainer className="py-10 sm:py-12">
        <ErrorState
          title="Gagal Memuat Homepage"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      </PageContainer>
    );
  }

  const homepage = data?.homepage;
  if (!homepage || !homepage.featuredHeadline) {
    return (
      <PageContainer className="py-10 sm:py-12">
        <EmptyState
          title="Belum Ada Publikasi Tersedia"
          description="Artikel terbit untuk halaman utama belum tersedia saat ini. Silakan muat ulang atau kunjungi arsip digital."
          actionLabel="Muat Ulang"
          onAction={retry}
        />
      </PageContainer>
    );
  }

  return (
    <div>
      <HeroHeadlineSection
        featured={homepage.featuredHeadline}
        supporting={homepage.supportingHeadlines}
      />

      <BreakingNewsStrip articles={homepage.breakingNews} />

      <PageContainer className="py-10 sm:py-12 space-y-14 sm:space-y-16">
        <ScrollReveal>
          <LatestStoriesSection articles={homepage.latestStories} />
        </ScrollReveal>

        <ScrollReveal delay={0.04}>
          <EditorsPicksSection articles={homepage.editorsPicks} />
        </ScrollReveal>

        <ScrollReveal delay={0.04}>
          <FeaturedCategoriesSection
            categories={data?.categories}
            articles={combinedHomepageArticles}
            multimediaItems={homepage.multimediaPreview}
          />
        </ScrollReveal>

        <ScrollReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0">
            <div className="lg:col-span-8 min-w-0 space-y-8">
              {homepage.schoolSpotlight.length > 0 && (
                <SchoolSpotlightSection articles={homepage.schoolSpotlight} />
              )}
              <JurnalisClipsShowcase
                articles={combinedHomepageArticles}
                multimediaItems={homepage.multimediaPreview}
              />
            </div>
            <div className="lg:col-span-4 min-w-0 lg:sticky lg:top-24">
              <TrendingNowSection articles={homepage.trendingNow} />
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal>
          <AchievementsSection articles={homepage.achievements} />
        </ScrollReveal>

        <ScrollReveal>
          <MultimediaPreviewSection items={homepage.multimediaPreview} />
        </ScrollReveal>

        <ScrollReveal>
          <ArchivePreviewSection
            summary={homepage.archiveSummary}
            showcaseArticle={homepage.featuredHeadline}
          />
        </ScrollReveal>
      </PageContainer>
    </div>
  );
}
