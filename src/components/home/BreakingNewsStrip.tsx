import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Radio } from 'lucide-react';
import { getArticleDetailPath } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { PageContainer } from '../layout/PageContainer';
import { IconSwap } from '../motion/IconSwap';

export interface BreakingNewsStripProps {
  articles: Article[];
}

export function BreakingNewsStrip({ articles }: BreakingNewsStripProps) {
  const [isPaused, setIsPaused] = useState(false);

  if (articles.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Breaking News"
      className={cn(
        'w-full overflow-hidden motion-reduce:overflow-visible bg-[#141418] text-[#FFFFFF] border-b border-white/10',
        isPaused && 'tls-ticker-paused',
      )}
    >
      <PageContainer>
        <div className="flex items-center gap-3 py-2.5 min-w-0 motion-reduce:flex-col motion-reduce:items-start sm:motion-reduce:flex-row">
          <div className="tls-organic-shimmer shrink-0 inline-flex items-center gap-2 px-3 py-1 bg-[#EEFF73] text-[#0A0A0C] text-[11px] font-black uppercase tracking-wider rounded-full">
            <span className="relative inline-flex w-2.5 h-2.5 items-center justify-center" aria-hidden="true">
              <span className="tls-signal-ring absolute inset-0 rounded-full bg-[#0A0A0C]/50" />
              <span className="relative w-1.5 h-1.5 rounded-full bg-[#0A0A0C]" />
            </span>
            <Radio className="w-3.5 h-3.5 text-[#0A0A0C]" aria-hidden="true" />
            <span>Breaking News</span>
          </div>

          <div className="tls-ticker-viewport min-w-0 w-full flex-1">
            <div className="tls-ticker-track">
              <ul className="inline-flex items-center gap-6 pr-6 motion-reduce:flex motion-reduce:flex-wrap motion-reduce:w-full motion-reduce:max-w-full motion-reduce:pr-0">
                {articles.map((article) => (
                  <li
                    key={article.id}
                    className="inline-flex items-center gap-2 shrink-0 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:min-w-0 motion-reduce:max-w-full"
                  >
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wider text-[#EEFF73]"
                      aria-hidden="true"
                    >
                      [{article.category}]
                    </span>
                    <Link
                      to={getArticleDetailPath(article.slug)}
                      className="text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:text-[#EEFF73] transition-colors whitespace-nowrap motion-reduce:whitespace-normal motion-reduce:min-w-0 motion-reduce:max-w-full py-1"
                    >
                      {article.title}
                    </Link>
                  </li>
                ))}
              </ul>

              <ul
                className="tls-ticker-duplicate inline-flex items-center gap-6 pr-6"
                aria-hidden="true"
              >
                {articles.map((article) => (
                  <li
                    key={`dup-${article.id}`}
                    className="inline-flex items-center gap-2 shrink-0"
                  >
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#EEFF73]">
                      [{article.category}]
                    </span>
                    <Link
                      to={getArticleDetailPath(article.slug)}
                      tabIndex={-1}
                      className="text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:text-[#EEFF73] transition-colors whitespace-nowrap py-1"
                    >
                      {article.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-pressed={isPaused}
            aria-label={
              isPaused
                ? 'Putar ticker berita terkini'
                : 'Jeda ticker berita terkini'
            }
            className="tls-pressable motion-reduce:hidden cursor-pointer shrink-0 inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2 border border-white/20 hover:border-[#EEFF73] bg-[#0A0A0C] text-[#FFFFFF] rounded-full"
          >
            <IconSwap
              swapped={isPaused}
              primary={<Pause className="w-3.5 h-3.5 text-[#EEFF73]" />}
              secondary={<Play className="w-3.5 h-3.5 fill-current text-[#EEFF73]" />}
              className="w-3.5 h-3.5"
            />
          </button>
        </div>
      </PageContainer>
    </section>
  );
}
