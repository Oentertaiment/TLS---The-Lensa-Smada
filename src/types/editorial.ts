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

export type ReactionKind = 'INSPIRATIF' | 'BANGGA' | 'INFORMATIF';

export interface ArticleComment {
  id: string;
  authorName: string;
  authorLabel: string | null;
  body: string;
  createdAt: string;
}

export interface ArticleEngagement {
  reactions: Record<ReactionKind, number>;
  activeReactions: ReactionKind[];
  comments: ArticleComment[];
  totalComments: number;
}

export interface ArticleBlock {
  type:
    | 'paragraph'
    | 'heading'
    | 'subheading'
    | 'blockquote'
    | 'image'
    | 'list'
    | 'embed';
  text?: string;
  imageUrl?: string;
  imageAlt?: string;
  caption?: string;
  credit?: string;
  ordered?: boolean;
  items?: string[];
  embedType?: 'youtube' | 'instagram';
  embedUrl?: string;
}

export interface ArticleFeaturedImage {
  url: string;
  thumbnailUrl?: string | null;
  ogVariantUrl?: string | null;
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
  updatedAt?: string;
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

export type ArticleStatus = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export interface AdminArticle extends Article {
  status: ArticleStatus;
  authorUserId?: string | null;
  featuredImageId?: string | null;
  updatedAt?: string;
}

export type MediaKind =
  | 'article_cover'
  | 'article_inline'
  | 'multimedia_photo'
  | 'multimedia_video'
  | 'team_avatar'
  | 'site_og';

export interface MediaAsset {
  id: string;
  objectKey: string;
  publicUrl: string;
  thumbnailKey: string | null;
  thumbnailUrl: string | null;
  ogVariantKey: string | null;
  ogVariantUrl: string | null;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  sha256: string;
  uploadedById: string | null;
  createdAt: string;
}

export interface PresignedVideoResult {
  objectKey: string;
  uploadUrl: string;
  publicUrl: string;
  expiresInSeconds: number;
  maxSizeBytes: number;
}

export interface AdminMultimediaItem extends MultimediaItem {
  status: 'DRAFT' | 'PUBLISHED';
  thumbnailAssetId?: string;
  mediaAssetId?: string;
}

export interface AdminEditorialMember extends EditorialMember {
  userId?: string | null;
  photoAssetId?: string;
  sortOrder: number;
  isActive: boolean;
}

export type ContactMessageStatus = 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED';

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  topic: string | null;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AuthAccessLevel;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface NavItem {
  label: string;
  path: string;
  exact?: boolean;
}

export type ThemeMode = 'light' | 'sunset' | 'dark';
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
  author?: string;
  tag?: string;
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
  noindex?: boolean;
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
