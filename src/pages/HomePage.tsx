import { AchievementsSection } from '../components/home/AchievementsSection';
import { ArchivePreviewSection } from '../components/home/ArchivePreviewSection';
import { BreakingNewsStrip } from '../components/home/BreakingNewsStrip';
import { EditorsPicksSection } from '../components/home/EditorsPicksSection';
import { FeaturedCategoriesSection } from '../components/home/FeaturedCategoriesSection';
import { HeroHeadlineSection } from '../components/home/HeroHeadlineSection';
import { LatestStoriesSection } from '../components/home/LatestStoriesSection';
import { MultimediaPreviewSection } from '../components/home/MultimediaPreviewSection';
import { SchoolSpotlightSection } from '../components/home/SchoolSpotlightSection';
import { TrendingNowSection } from '../components/home/TrendingNowSection';
import { PageContainer } from '../components/layout/PageContainer';
import { ROUTES } from '../data/navigation';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { archiveService } from '../services/archiveService';
import { articleService } from '../services/articleService';
import { multimediaService } from '../services/multimediaService';
import type { Article } from '../types/editorial';

function buildSchoolSpotlightMix(): Article[] {
  const kegiatan = articleService.getArticles({
    categorySlug: 'kegiatan-sekolah',
    sort: 'latest',
  });
  const cerita = articleService.getArticles({
    categorySlug: 'cerita-siswa',
    sort: 'latest',
  });

  const mixed: Article[] = [];
  const maxLen = Math.max(kegiatan.length, cerita.length);
  for (let i = 0; i < maxLen && mixed.length < 4; i += 1) {
    const kItem = kegiatan[i];
    if (kItem) {
      mixed.push(kItem);
    }
    if (mixed.length >= 4) {
      break;
    }
    const cItem = cerita[i];
    if (cItem) {
      mixed.push(cItem);
    }
  }
  return mixed;
}

export function HomePage() {
  useDocumentMeta({
    title: 'THE LENSA SMADA (TLS) — Homepage | Stories • Facts • Perspectives',
    description:
      'Portal berita dan jurnalisme resmi siswa SMA Negeri 2: Stories • Facts • Perspectives. Official Student Journalism Media.',
    ogType: 'website',
    canonicalPath: ROUTES.HOME,
  });

  const breakingNews = articleService.getBreakingNews(5);
  const featuredHeadline = articleService.getFeaturedHeadline();
  const supportingHeadlines = articleService.getSupportingHeadlines(3);

  const heroIds = new Set<string>([
    featuredHeadline.id,
    ...supportingHeadlines.map((article) => article.id),
  ]);
  const latestStories = articleService
    .getArticles({ sort: 'latest' })
    .filter((article) => !heroIds.has(article.id))
    .slice(0, 4);

  const editorsPicks = articleService.getEditorsPicks(4);
  const schoolSpotlight = buildSchoolSpotlightMix();
  const trendingNow = articleService.getTrendingArticles(5);
  const achievements = articleService
    .getArticles({ categorySlug: 'prestasi', sort: 'latest' })
    .slice(0, 4);
  const multimediaItems = multimediaService.getMultimediaItems().slice(0, 4);
  const archiveSummary = archiveService.getArchiveSummary();

  return (
    <div>
      <HeroHeadlineSection
        featured={featuredHeadline}
        supporting={supportingHeadlines}
      />

      <BreakingNewsStrip articles={breakingNews} />

      <PageContainer className="py-10 sm:py-12 space-y-14 sm:space-y-16">
        <LatestStoriesSection articles={latestStories} />

        <EditorsPicksSection articles={editorsPicks} />

        <FeaturedCategoriesSection />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0">
          <div className="lg:col-span-8 min-w-0">
            <SchoolSpotlightSection articles={schoolSpotlight} />
          </div>
          <div className="lg:col-span-4 min-w-0">
            <TrendingNowSection articles={trendingNow} />
          </div>
        </div>

        <AchievementsSection articles={achievements} />

        <MultimediaPreviewSection items={multimediaItems} />

        <ArchivePreviewSection summary={archiveSummary} />
      </PageContainer>
    </div>
  );
}
