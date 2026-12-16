export type CategorySlug =
  | 'berita'
  | 'kegiatan-sekolah'
  | 'prestasi'
  | 'cerita-siswa'
  | 'opini';

export type CategoryLabel =
  | 'Berita'
  | 'Kegiatan Sekolah'
  | 'Prestasi'
  | 'Cerita Siswa'
  | 'Opini';

export type EditorialRole =
  | 'Pemimpin Ekskul Jurnalistik'
  | 'Redaktur'
  | 'Editor'
  | 'Reporter'
  | 'Fotografer'
  | 'Videografer'
  | 'Desainer'
  | 'Anggota tim';

export interface ArticleBlock {
  type: 'paragraph' | 'heading' | 'subheading' | 'blockquote' | 'image';
  text?: string;
  imageUrl?: string;
  imageAlt?: string;
  caption?: string;
  credit?: string;
}

export interface ArticleFeaturedImage {
  url: string;
  alt: string;
  caption: string;
  credit: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subheadline: string;
  excerpt: string;
  category: CategoryLabel;
  categorySlug: CategorySlug;
  authorName: string;
  authorRole: EditorialRole;
  publishedAt: string; // ISO 8601
  readingTimeMinutes: number;
  featuredImage: ArticleFeaturedImage;
  blocks: ArticleBlock[];
  tags: string[];
  views: number;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isEditorsPick?: boolean;
  isDemo: boolean;
}

export interface MultimediaItem {
  id: string;
  type: 'photo' | 'video';
  title: string;
  category: string;
  caption: string;
  documentedAt: string; // ISO 8601
  creatorName: string;
  thumbnailUrl: string;
  mediaUrl: string;
  alt: string;
  duration?: string;
  isDemo: boolean;
}

export interface EditorialMember {
  id: string;
  name: string;
  role: EditorialRole;
  roleDescription: string;
  division: string;
  bio: string;
  photoUrl: string;
  photoAlt: string;
  isDemo: boolean;
}

export interface CategoryMeta {
  slug: CategorySlug;
  label: CategoryLabel;
  description: string;
  accentLabel: string;
}

export interface CategoryWithCount extends CategoryMeta {
  id?: string;
  articleCount: number;
}

export interface ApiPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HomepagePayload {
  breakingNews: Article[];
  featuredHeadline: Article | null;
  supportingHeadlines: Article[];
  latestStories: Article[];
  editorsPicks: Article[];
  schoolSpotlight: Article[];
  trendingNow: Article[];
  achievements: Article[];
  multimediaPreview: MultimediaItem[];
  archiveSummary: ArchiveYearSummary[];
}

export interface ArticleDetailPayload {
  article: Article;
  relatedArticles: Article[];
  sameCategoryArticles: Article[];
}

export type AuthAccessLevel = 'SUPER_ADMIN' | 'EDITOR' | 'CONTRIBUTOR';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AuthAccessLevel;
}

export interface AuthLoginResult {
  success: boolean;
  mode: 'rest' | 'demo';
  message: string;
  status?: number;
  fields?: {
    username?: string;
    password?: string;
  };
  user?: AuthUser;
}

export interface NavItem {
  label: string;
  path: string;
  exact?: boolean;
}

export type ThemeMode = 'light' | 'dark';
export type FontScale = 'sm' | 'md' | 'lg' | 'xl';
export type ArticleTimeRange = 'all' | 'week' | 'month' | 'year';
export type ArticleSortOrder = 'latest' | 'popular';

export interface ArticleQueryParams {
  categorySlug?: CategorySlug;
  timeRange?: ArticleTimeRange;
  sort?: ArticleSortOrder;
  year?: number;
  month?: number;
  query?: string;
  ids?: string[];
  page?: number;
  limit?: number;
}

export interface MultimediaQueryParams {
  category?: string;
  type?: 'all' | 'photo' | 'video';
  page?: number;
  limit?: number;
}

export interface ArchiveMonthSummary {
  month: number;
  label: string;
  count: number;
}

export interface ArchiveYearSummary {
  year: number;
  totalCount: number;
  months: ArchiveMonthSummary[];
}

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export interface DocumentMetaConfig {
  title: string;
  description: string;
  ogType?: string;
  ogImage?: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown> | null;
}

export interface LoginValidationResult {
  valid: boolean;
  errors: {
    username?: string;
    password?: string;
  };
}

export interface DemoLoginResult {
  success: boolean;
  mode: 'demo';
  message: string;
  user?: {
    displayName: string;
    roleLabel: string;
  };
}
