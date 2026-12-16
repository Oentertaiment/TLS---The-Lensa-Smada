import { TrendingUp } from 'lucide-react';
import type { Article } from '../../types/editorial';
import { ArticleCard } from '../articles/ArticleCard';

export interface TrendingNowSectionProps {
  articles: Article[];
}

export function TrendingNowSection({ articles }: TrendingNowSectionProps) {
  return (
    <section
      aria-labelledby="trending-now-heading"
      className="tls-card p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-[#0A0A0C] dark:bg-[#EEFF73] text-[#EEFF73] dark:text-[#0A0A0C] inline-flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2
            id="trending-now-heading"
            className="font-sans text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            Trending Now
          </h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-[#F4F4F6] dark:bg-[#27272E] text-[10px] font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#EEFF73]">
          Terpopuler
        </span>
      </div>

      <div className="divide-y divide-[#E6E6EA] dark:divide-[#27272E]">
        {articles.map((article, index) => (
          <ArticleCard
            key={article.id}
            article={article}
            variant="ranked"
            rank={index + 1}
            headingLevel="h3"
          />
        ))}
      </div>
    </section>
  );
}
