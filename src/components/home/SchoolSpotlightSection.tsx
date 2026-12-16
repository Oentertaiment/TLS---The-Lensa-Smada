import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ROUTES } from '../../data/navigation';
import type { Article } from '../../types/editorial';
import { ArticleCard } from '../articles/ArticleCard';

export interface SchoolSpotlightSectionProps {
  articles: Article[];
}

export function SchoolSpotlightSection({
  articles,
}: SchoolSpotlightSectionProps) {
  const lead = articles[0];
  const rest = articles.slice(1);

  if (!lead) {
    return null;
  }

  return (
    <section aria-labelledby="school-spotlight-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E6EA] dark:border-[#27272E] pb-4">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Kehidupan Pelajar
          </p>
          <h2
            id="school-spotlight-heading"
            className="font-sans text-2xl sm:text-3xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            School Spotlight
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-extrabold uppercase tracking-wider">
          <Link
            to={ROUTES.KEGIATAN_SEKOLAH}
            className="group tls-pressable cursor-pointer inline-flex items-center gap-1.5 text-[#0A0A0C] dark:text-[#FFFFFF] hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] py-1"
          >
            <span>Kegiatan Sekolah</span>
            <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <span className="text-[#5C5C66] dark:text-[#A1A1AA]" aria-hidden="true">
            •
          </span>
          <Link
            to={ROUTES.CERITA_SISWA}
            className="group tls-pressable cursor-pointer inline-flex items-center gap-1.5 text-[#5D2BFF] dark:text-[#EEFF73] hover:underline underline-offset-4 py-1"
          >
            <span>Cerita Siswa</span>
            <ArrowRight className="tls-arrow-nudge w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 min-w-0">
        <ArticleCard
          article={lead}
          variant="standard"
          headingLevel="h3"
        />
        <div className="flex flex-col gap-3.5 min-w-0">
          {rest.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              variant="compact"
              headingLevel="h3"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
