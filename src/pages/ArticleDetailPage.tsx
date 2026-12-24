import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ExternalLink,
  Eye,
  Info,
  Square,
  Tag,
  User,
  Volume2,
} from 'lucide-react';
import { ArticleEngagementSection } from '../components/articles/ArticleEngagementSection';
import { ArticleToolbar } from '../components/articles/ArticleToolbar';
import { ReadingProgressBar } from '../components/articles/ReadingProgressBar';
import { RelatedArticles } from '../components/articles/RelatedArticles';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { MaskedTextReveal } from '../components/motion/MaskedTextReveal';
import { ParallaxImage } from '../components/motion/ParallaxImage';
import { getArticleDetailPath } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useBookmarks } from '../hooks/useBookmarks';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useFontScale } from '../hooks/useFontScale';
import { useReadingProgress } from '../hooks/useReadingProgress';
import { articleService } from '../services/articleService';
import type { Article, ArticleBlock, FontScale } from '../types/editorial';
import { cn } from '../utils/cn';
import { formatIndonesianDate } from '../utils/date';
import { formatReadingTime } from '../utils/readingTime';
import { buildArticleShareUrl } from '../utils/share';

const FONT_SCALE_CLASSES: Record<FontScale, string> = {
  sm: 'text-[15px] leading-[1.7]',
  md: 'text-base sm:text-[17px] leading-[1.8]',
  lg: 'text-lg sm:text-[19px] leading-[1.85]',
  xl: 'text-xl sm:text-[21px] leading-[1.9]',
};

function renderInlineRichText(text: string): ReactNode[] {
  const tokenRe =
    /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;
  const parts = text.split(tokenRe);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    const linkMatch = part.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#5D2BFF] dark:text-[#EEFF73] underline underline-offset-4 hover:opacity-80"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

function extractYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
    } else if (host.includes('youtube')) {
      videoId =
        parsed.searchParams.get('v') ||
        parsed.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1] ||
        '';
    }
    return videoId
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`
      : null;
  } catch {
    return null;
  }
}

function ArticleEmbedBlock({ block }: { block: ArticleBlock }) {
  const [loaded, setLoaded] = useState(false);
  const url = block.embedUrl ?? '';
  if (!url) return null;
  const youtubeEmbed =
    block.embedType === 'youtube' ? extractYouTubeEmbedUrl(url) : null;

  return (
    <figure className="my-6 tls-panel p-4 space-y-3">
      {loaded && youtubeEmbed ? (
        <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#0A0A0C]">
          <iframe
            title={block.caption || 'Video YouTube'}
            src={youtubeEmbed}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
              {block.embedType === 'youtube' ? 'Sematan YouTube' : 'Sematan Instagram'}
            </p>
            <p className="text-sm font-semibold text-[#0A0A0C] dark:text-[#FFFFFF] truncate">
              {block.caption || url}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {youtubeEmbed && (
              <button
                type="button"
                onClick={() => setLoaded(true)}
                className="tls-btn-primary tls-pressable cursor-pointer px-4 py-2 min-h-[38px] rounded-full text-xs font-extrabold uppercase tracking-wider"
              >
                Putar Video
              </button>
            )}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full text-xs font-bold"
            >
              <span>Buka Tautan</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
      {block.caption && loaded && (
        <figcaption className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
          {block.caption}
        </figcaption>
      )}
    </figure>
  );
}

function renderArticleBlock(
  block: ArticleBlock,
  article: Article,
  index: number,
) {
  const key = `${article.id}-block-${index}`;

  switch (block.type) {
    case 'heading':
      if (!block.text) {
        return null;
      }
      return (
        <h2
          key={key}
          className="font-sans text-xl sm:text-2xl font-black text-[#0A0A0C] dark:text-[#FFFFFF] mt-8 mb-3 pt-4 border-t border-[#E6E6EA] dark:border-[#27272E]"
        >
          {block.text}
        </h2>
      );

    case 'subheading':
      if (!block.text) {
        return null;
      }
      return (
        <h3
          key={key}
          className="font-sans text-lg sm:text-xl font-extrabold text-[#5D2BFF] dark:text-[#EEFF73] mt-6 mb-2"
        >
          {block.text}
        </h3>
      );

    case 'blockquote':
      if (!block.text) {
        return null;
      }
      return (
        <blockquote
          key={key}
          className="tls-panel my-6 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] px-5 py-4 italic text-[#0A0A0C] dark:text-[#FFFFFF]"
        >
          <p>{renderInlineRichText(block.text)}</p>
        </blockquote>
      );

    case 'list': {
      const items = (block.items ?? []).filter((item) => item.trim().length > 0);
      if (items.length === 0) {
        return null;
      }
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag
          key={key}
          className={cn(
            'mb-5 pl-6 space-y-1.5 text-[#0A0A0C] dark:text-[#FFFFFF]',
            block.ordered ? 'list-decimal' : 'list-disc',
          )}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineRichText(item)}</li>
          ))}
        </ListTag>
      );
    }

    case 'embed':
      return <ArticleEmbedBlock key={key} block={block} />;

    case 'image':
      if (!block.imageUrl) {
        return null;
      }
      return (
        <figure key={key} className="my-6 space-y-2">
          <img
            src={block.imageUrl}
            alt={block.imageAlt || block.caption || article.title}
            width={1200}
            height={675}
            loading="lazy"
            className="w-full aspect-video object-cover rounded-2xl border border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C]"
          />
          {(block.caption || block.credit?.trim()) && (
            <figcaption className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] border-l-2 border-[#5D2BFF] dark:border-[#EEFF73] pl-3">
              {block.caption && <span>{block.caption}</span>}
              {block.caption && block.credit?.trim() && <span> — </span>}
              {block.credit?.trim() && (
                <span className="italic">
                  Kredit foto: {block.credit.trim()}
                </span>
              )}
            </figcaption>
          )}
        </figure>
      );

    case 'paragraph':
    default:
      if (!block.text) {
        return null;
      }
      return (
        <p key={key} className="mb-4 text-[#0A0A0C] dark:text-[#FFFFFF]">
          {renderInlineRichText(block.text)}
        </p>
      );
  }
}

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug?: string }>();
  const readingProgress = useReadingProgress();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const {
    fontScale,
    increaseFont,
    decreaseFont,
    resetFont,
    canIncrease,
    canDecrease,
  } = useFontScale();

  const {
    data: detail,
    isLoading,
    error,
    retry,
    setData,
  } = useAsyncData(
    (signal) => articleService.fetchArticleDetail(slug, signal),
    [slug],
  );

  const viewedSlugRef = useRef<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const article = detail?.article ?? null;
  const relatedArticles = detail?.relatedArticles ?? [];
  const sameCategoryArticles = detail?.sameCategoryArticles ?? [];

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [slug]);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleToggleSpeech = () => {
    if (!speechSupported || !article) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const spokenText = [
      article.title,
      article.subheadline,
      ...article.blocks
        .flatMap((b) => [b.text ?? '', ...(b.items ?? [])])
        .filter(Boolean),
    ].join('. ');
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = 'id-ID';
    utterance.rate = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    const activeSlug = article?.slug;
    if (!activeSlug || viewedSlugRef.current === activeSlug) {
      return;
    }
    viewedSlugRef.current = activeSlug;

    let cancelled = false;
    articleService
      .incrementArticleViews(activeSlug)
      .then((result) => {
        if (cancelled || !result) return;
        setData((prev) =>
          prev && prev.article.slug === result.slug
            ? {
                ...prev,
                article: { ...prev.article, views: result.views },
              }
            : prev,
        );
      })
      .catch(() => {
        // Non-blocking telemetry
      });

    return () => {
      cancelled = true;
    };
  }, [article?.slug, setData]);

  const safeOgImage = useMemo(() => {
    if (!article) {
      return '/og-cover.png';
    }
    const candidates = [
      article.featuredImage.ogVariantUrl,
      article.featuredImage.url,
    ];
    for (const candidate of candidates) {
      if (
        typeof candidate === 'string' &&
        candidate.trim().length > 0 &&
        !candidate.startsWith('data:') &&
        !/\.svg(\?.*)?$/i.test(candidate)
      ) {
        return candidate;
      }
    }
    return '/og-cover.png';
  }, [article]);

  const shareUrl = useMemo(() => {
    if (!article) {
      return buildArticleShareUrl('/artikel');
    }
    return buildArticleShareUrl(getArticleDetailPath(article.slug));
  }, [article]);

  const jsonLd = useMemo<Record<string, unknown> | null>(() => {
    if (!article) {
      return null;
    }
    return {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.subheadline || article.excerpt,
      articleSection: article.category,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt ?? article.publishedAt,
      image: [buildArticleShareUrl(safeOgImage)],
      author: {
        '@type': 'Person',
        name: article.authorName,
        jobTitle: article.authorRole,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Youth Broadcasting Corporation (YBC)',
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': shareUrl,
      },
      keywords: article.tags.join(', '),
    };
  }, [article, safeOgImage, shareUrl]);

  useDocumentMeta({
    title: article
      ? `${article.title} — Youth Broadcasting Corporation (YBC)`
      : isLoading
        ? 'Memuat Artikel — Youth Broadcasting Corporation (YBC)'
        : 'Artikel Tidak Ditemukan — Youth Broadcasting Corporation (YBC)',
    description: article
      ? article.subheadline || article.excerpt
      : 'Artikel yang Anda cari tidak tersedia atau telah dipindahkan di portal Youth Broadcasting Corporation.',
    ogType: article ? 'article' : 'website',
    ogImage: safeOgImage,
    canonicalPath: article
      ? slug
        ? `/artikel/${article.slug}`
        : '/artikel'
      : slug
        ? `/artikel/${slug}`
        : '/artikel',
    jsonLd,
    noindex: !article && !isLoading && !error,
  });

  if (isLoading && !detail) {
    return (
      <PageContainer className="py-6 sm:py-10 space-y-6">
        <LoadingState label="Memuat artikel lengkap..." rows={6} />
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer className="py-6 sm:py-10 space-y-6">
        <Breadcrumb
          items={[{ label: 'Berita', path: '/berita' }, { label: 'Artikel' }]}
        />
        <ErrorState
          title="Gagal Memuat Artikel"
          message={error}
          onRetry={retry}
        />
      </PageContainer>
    );
  }

  if (!article) {
    return (
      <PageContainer className="py-6 sm:py-10 space-y-6">
        <Breadcrumb
          items={[
            { label: 'Berita', path: '/berita' },
            { label: 'Artikel Tidak Ditemukan' },
          ]}
        />

        <header className="tls-card relative overflow-hidden p-6">
          <span
            aria-hidden="true"
            className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
          />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Arsip Redaksi
          </p>
          <h1 className="mt-1 font-sans text-2xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Artikel Tidak Ditemukan
          </h1>
        </header>

        <EmptyState
          title="Artikel Tidak Tersedia"
          description={
            slug
              ? `Liputan dengan alamat "${slug}" tidak ditemukan dalam indeks artikel Youth Broadcasting Corporation.`
              : 'Artikel yang Anda cari tidak ditemukan dalam indeks redaksi.'
          }
          actionLabel="Jelajahi Berita"
          actionTo="/berita"
        />

        <div className="flex justify-center">
          <Link
            to="/"
            className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center justify-center min-h-[44px] px-5 py-2 text-xs font-extrabold uppercase tracking-wider rounded-full"
          >
            Kembali ke Homepage
          </Link>
        </div>
      </PageContainer>
    );
  }

  const bookmarked = isBookmarked(article.id);

  return (
    <>
      <ReadingProgressBar progress={readingProgress} />

      <PageContainer className="py-6 sm:py-10 space-y-10">
        <Breadcrumb
          items={[
            { label: article.category, path: `/${article.categorySlug}` },
            { label: article.title },
          ]}
        />

        <article className="tls-card relative overflow-hidden mx-auto max-w-4xl p-6 sm:p-8 lg:p-10 space-y-6">
          <span
            aria-hidden="true"
            className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
          />

          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/${article.categorySlug}`}
                className="cursor-pointer inline-block bg-[#5D2BFF] hover:bg-[#4A1EE0] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full transition-colors"
              >
                {article.category}
              </Link>
              {article.isDemo && (
                <span className="inline-block border border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C] text-[#5C5C66] dark:text-[#A1A1AA] text-[11px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full">
                  Konten Sampel
                </span>
              )}
            </div>

            <h1 className="font-sans text-2xl sm:text-4xl lg:text-[2.5rem] font-black leading-tight text-[#0A0A0C] dark:text-[#FFFFFF]">
              <MaskedTextReveal immediate>{article.title}</MaskedTextReveal>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#5C5C66] dark:text-[#A1A1AA]">
              {article.subheadline}
            </p>

            <div className="py-3 border-y border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <User
                  className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]"
                  aria-hidden="true"
                />
                <span>
                  <Link
                    to={`/penulis/${encodeURIComponent(article.authorName?.trim() || article.authorRole || 'Redaksi YBC')}`}
                    className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF] hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] underline-offset-4 hover:underline"
                  >
                    {article.authorName?.trim() ||
                      article.authorRole ||
                      'Redaksi YBC'}
                  </Link>
                  {article.authorRole &&
                    article.authorName?.trim().toLowerCase() !==
                      article.authorRole.trim().toLowerCase() && (
                      <> — {article.authorRole}</>
                    )}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Calendar
                  className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]"
                  aria-hidden="true"
                />
                <time dateTime={article.publishedAt}>
                  {formatIndonesianDate(article.publishedAt)}
                </time>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Clock
                  className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]"
                  aria-hidden="true"
                />
                <span>{formatReadingTime(article.readingTimeMinutes)}</span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Eye
                  className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]"
                  aria-hidden="true"
                />
                <span>{article.views.toLocaleString('id-ID')} dibaca</span>
              </span>
            </div>
          </header>

          <figure className="space-y-2">
            <ParallaxImage
              src={article.featuredImage.url}
              alt={article.featuredImage.alt || article.title}
              width={1200}
              height={675}
              maxShiftPx={22}
              className="w-full aspect-video rounded-2xl border border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C]"
            />
            <figcaption className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] border-l-2 border-[#5D2BFF] dark:border-[#EEFF73] pl-3">
              <span>{article.featuredImage.caption}</span>
              {article.featuredImage.credit?.trim() && (
                <>
                  {' '}
                  <span className="italic">
                    (Kredit foto: {article.featuredImage.credit.trim()})
                  </span>
                </>
              )}
            </figcaption>
          </figure>

          <ArticleToolbar
            key={article.id}
            articleTitle={article.title}
            shareUrl={shareUrl}
            fontScale={fontScale}
            canDecreaseFont={canDecrease}
            canIncreaseFont={canIncrease}
            onDecreaseFont={decreaseFont}
            onResetFont={resetFont}
            onIncreaseFont={increaseFont}
            bookmarked={bookmarked}
            onToggleBookmark={() => toggleBookmark(article.id)}
          />

          {speechSupported && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-pressed={isSpeaking}
                className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-1.5 min-h-[38px] rounded-full text-xs font-bold"
              >
                {isSpeaking ? (
                  <Square className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
                )}
                <span>{isSpeaking ? 'Hentikan Suara' : 'Dengarkan Artikel'}</span>
              </button>
            </div>
          )}

          <div
            className={cn(
              'pt-2 font-serif text-[#0A0A0C] dark:text-[#FFFFFF]',
              FONT_SCALE_CLASSES[fontScale],
            )}
          >
            {article.blocks.map((block, index) =>
              renderArticleBlock(block, article, index),
            )}
          </div>

          {article.tags.length > 0 && (
            <div className="pt-5 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] mr-1">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                Topik:
              </span>
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/topik/${encodeURIComponent(tag)}`}
                  className="tls-btn-outline tls-pressable cursor-pointer px-3 py-1 text-xs font-bold rounded-full"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          <ArticleEngagementSection slug={article.slug} />

          {article.isDemo && (
            <aside
              aria-label="Keterangan Konten Sampel"
              className="tls-panel flex items-start gap-3 p-4 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA]"
            >
              <Info
                className="w-4 h-4 mt-0.5 shrink-0 text-[#5D2BFF] dark:text-[#EEFF73]"
                aria-hidden="true"
              />
              <p>
                <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                  Catatan Sampel/Demo:
                </strong>{' '}
                Artikel, nama penulis, kutipan, dan ilustrasi di halaman ini
                adalah materi sampel awal yang tersimpan pada basis data portal
                Youth Broadcasting Corporation (YBC).
              </p>
            </aside>
          )}
        </article>

        <RelatedArticles
          title="Artikel Terkait"
          articles={relatedArticles}
        />

        <RelatedArticles
          title={`Lainnya di ${article.category}`}
          articles={sameCategoryArticles}
          viewAllTo={`/${article.categorySlug}`}
          viewAllLabel={`Lihat semua di ${article.category}`}
        />
      </PageContainer>
    </>
  );
}
