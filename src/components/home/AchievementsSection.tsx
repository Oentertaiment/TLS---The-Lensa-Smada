import { Link } from 'react-router-dom';
import { ArrowRight, Trophy } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { ArticleGrid } from '../articles/ArticleGrid';

export interface AchievementsSectionProps {
  articles: Article[];
}

export function AchievementsSection({ articles }: AchievementsSectionProps) {
  return (
    <section aria-labelledby="achievements-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E6EA] dark:border-[#27272E] pb-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-[#5D2BFF] text-[#FFFFFF] shrink-0">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
              Kebanggaan Sekolah
            </p>
            <h2
              id="achievements-heading"
              className="font-sans text-2xl sm:text-3xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              Achievements &amp; Inspiration
            </h2>
          </div>
        </div>

        <Link
          to={ROUTES.PRESTASI}
          className="group tls-pressable cursor-pointer inline-flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF] hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] py-1"
        >
          <span>Lihat Rubrik Prestasi</span>
          <span className="tls-arrow-circle w-8 h-8">
            <ArrowRight className="tls-arrow-nudge w-4 h-4" aria-hidden="true" />
          </span>
        </Link>
      </div>

      <ArticleGrid articles={articles} columns={4} headingLevel="h3" />
    </section>
  );
}
