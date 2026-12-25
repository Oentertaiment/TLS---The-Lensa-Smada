import type { Article } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { StaggeredFadeIn } from '../motion/StaggeredFadeIn';
import { ArticleCard } from './ArticleCard';

export interface ArticleGridProps {
  articles: Article[];
  columns?: 2 | 3 | 4;
  cardVariant?: 'standard' | 'compact';
  headingLevel?: 'h2' | 'h3';
  showExcerpt?: boolean;
  className?: string;
}

const COLUMN_CLASSES: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export function ArticleGrid({
  articles,
  columns = 3,
  cardVariant = 'standard',
  headingLevel = 'h3',
  showExcerpt = true,
  className,
}: ArticleGridProps) {
  return (
    <div className={cn('grid gap-5 min-w-0', COLUMN_CLASSES[columns], className)}>
      {articles.map((article, index) => (
        <StaggeredFadeIn key={article.id} index={index} stepMs={65} className="flex flex-col">
          <ArticleCard
            article={article}
            variant={cardVariant}
            headingLevel={headingLevel}
            showExcerpt={showExcerpt}
            className="flex-1"
          />
        </StaggeredFadeIn>
      ))}
    </div>
  );
}
