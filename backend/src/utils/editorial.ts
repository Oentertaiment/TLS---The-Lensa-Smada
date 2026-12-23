import type { EditorialRole as PrismaEditorialRole } from '@prisma/client';

export type PublicEditorialRole =
  | 'Pemimpin Ekskul Jurnalistik'
  | 'Redaktur'
  | 'Editor'
  | 'Reporter'
  | 'Fotografer'
  | 'Videografer'
  | 'Desainer'
  | 'Anggota tim';

export const EDITORIAL_ROLE_ORDER: readonly PublicEditorialRole[] = [
  'Pemimpin Ekskul Jurnalistik',
  'Redaktur',
  'Editor',
  'Reporter',
  'Fotografer',
  'Videografer',
  'Desainer',
  'Anggota tim',
] as const;

export const PRISMA_TO_EDITORIAL_ROLE: Record<
  PrismaEditorialRole,
  PublicEditorialRole
> = {
  PEMIMPIN_EKSKUL_JURNALISTIK: 'Pemimpin Ekskul Jurnalistik',
  REDAKTUR: 'Redaktur',
  EDITOR: 'Editor',
  REPORTER: 'Reporter',
  FOTOGRAFER: 'Fotografer',
  VIDEOGRAFER: 'Videografer',
  DESAINER: 'Desainer',
  ANGGOTA_TIM: 'Anggota tim',
};

export const EDITORIAL_ROLE_TO_PRISMA: Record<
  PublicEditorialRole,
  PrismaEditorialRole
> = {
  'Pemimpin Ekskul Jurnalistik': 'PEMIMPIN_EKSKUL_JURNALISTIK',
  Redaktur: 'REDAKTUR',
  Editor: 'EDITOR',
  Reporter: 'REPORTER',
  Fotografer: 'FOTOGRAFER',
  Videografer: 'VIDEOGRAFER',
  Desainer: 'DESAINER',
  'Anggota tim': 'ANGGOTA_TIM',
};

export function toPublicEditorialRole(
  role: PrismaEditorialRole,
): PublicEditorialRole {
  return PRISMA_TO_EDITORIAL_ROLE[role];
}

export function parseEditorialRoleInput(
  input: string,
): PrismaEditorialRole | null {
  const trimmed = input.trim();
  if (trimmed in EDITORIAL_ROLE_TO_PRISMA) {
    return EDITORIAL_ROLE_TO_PRISMA[trimmed as PublicEditorialRole];
  }
  if (trimmed in PRISMA_TO_EDITORIAL_ROLE) {
    return trimmed as PrismaEditorialRole;
  }
  const lower = trimmed.toLowerCase();
  for (const label of EDITORIAL_ROLE_ORDER) {
    if (label.toLowerCase() === lower) {
      return EDITORIAL_ROLE_TO_PRISMA[label];
    }
  }
  return null;
}

export function getEditorialRoleOrderIndex(role: PrismaEditorialRole): number {
  const label = PRISMA_TO_EDITORIAL_ROLE[role];
  const idx = EDITORIAL_ROLE_ORDER.indexOf(label);
  return idx === -1 ? 999 : idx;
}

export interface ArticleBlockDto {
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

export interface ArticleDto {
  id: string;
  slug: string;
  title: string;
  subheadline: string;
  excerpt: string;
  category: string;
  categorySlug: string;
  authorName: string;
  authorRole: PublicEditorialRole;
  publishedAt: string;
  updatedAt?: string;
  readingTimeMinutes: number;
  featuredImage: {
    url: string;
    thumbnailUrl?: string | null;
    ogVariantUrl?: string | null;
    alt: string;
    caption: string;
    credit: string;
  };
  blocks: ArticleBlockDto[];
  tags: string[];
  views: number;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isEditorsPick?: boolean;
  isDemo: boolean;
}

export interface MultimediaItemDto {
  id: string;
  type: 'photo' | 'video';
  title: string;
  category: string;
  caption: string;
  documentedAt: string;
  creatorName: string;
  thumbnailUrl: string;
  mediaUrl: string;
  alt: string;
  duration?: string;
  isDemo: boolean;
}

export interface EditorialMemberDto {
  id: string;
  name: string;
  role: PublicEditorialRole;
  roleDescription: string;
  division: string;
  bio: string;
  photoUrl: string;
  photoAlt: string;
  isDemo: boolean;
}

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export function getIndonesianMonthName(monthOneBased: number): string {
  return INDONESIAN_MONTHS[monthOneBased - 1] ?? '';
}

export function slugify(input: string, maxLength = 180): string {
  return input
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength);
}

export function calculateReadingTimeMinutes(
  blocks: readonly ArticleBlockDto[],
): number {
  const words = blocks
    .map((b) => [b.text ?? '', ...(b.items ?? [])].join(' '))
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export interface ArticleRecordLike {
  id: string;
  slug: string;
  title: string;
  subheadline: string;
  excerpt: string;
  authorName: string;
  authorRole: PrismaEditorialRole;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt?: Date;
  readingTimeMinutes: number;
  featuredImageAlt: string;
  featuredImageCaption: string;
  featuredImageCredit: string;
  blocks: unknown;
  views: number;
  isBreaking: boolean;
  isFeatured: boolean;
  isEditorsPick: boolean;
  isDemo: boolean;
  category: { slug: string; label: string };
  featuredImage: {
    publicUrl: string;
    thumbnailUrl?: string | null;
    ogVariantUrl?: string | null;
  } | null;
  articleTags: Array<{ tag: { name: string } }>;
}

export function formatArticleDto(article: ArticleRecordLike): ArticleDto {
  const blocks = Array.isArray(article.blocks)
    ? (article.blocks as ArticleBlockDto[])
    : [];
  const dto: ArticleDto = {
    id: article.id,
    slug: article.slug,
    title: article.title,
    subheadline: article.subheadline,
    excerpt: article.excerpt,
    category: article.category.label,
    categorySlug: article.category.slug,
    authorName: article.authorName,
    authorRole: toPublicEditorialRole(article.authorRole),
    publishedAt: (article.publishedAt ?? article.createdAt).toISOString(),
    updatedAt: (
      article.updatedAt ??
      article.publishedAt ??
      article.createdAt
    ).toISOString(),
    readingTimeMinutes: article.readingTimeMinutes,
    featuredImage: {
      url: article.featuredImage?.publicUrl ?? '',
      ...(article.featuredImage?.thumbnailUrl !== undefined
        ? { thumbnailUrl: article.featuredImage.thumbnailUrl }
        : {}),
      ...(article.featuredImage?.ogVariantUrl !== undefined
        ? { ogVariantUrl: article.featuredImage.ogVariantUrl }
        : {}),
      alt: article.featuredImageAlt,
      caption: article.featuredImageCaption,
      credit: article.featuredImageCredit,
    },
    blocks,
    tags: article.articleTags.map((at) => at.tag.name),
    views: article.views,
    isDemo: article.isDemo,
  };

  if (article.isBreaking) dto.isBreaking = true;
  if (article.isFeatured) dto.isFeatured = true;
  if (article.isEditorsPick) dto.isEditorsPick = true;
  return dto;
}

export interface MultimediaRecordLike {
  id: string;
  type: 'photo' | 'video';
  title: string;
  category: string;
  caption: string;
  documentedAt: Date;
  creatorName: string;
  alt: string;
  duration: string | null;
  isDemo: boolean;
  thumbnailAsset: { publicUrl: string; thumbnailUrl: string | null };
  mediaAsset: { publicUrl: string };
}

export function formatMultimediaDto(item: MultimediaRecordLike): MultimediaItemDto {
  const dto: MultimediaItemDto = {
    id: item.id,
    type: item.type,
    title: item.title,
    category: item.category,
    caption: item.caption,
    documentedAt: item.documentedAt.toISOString(),
    creatorName: item.creatorName,
    thumbnailUrl: item.thumbnailAsset.thumbnailUrl ?? item.thumbnailAsset.publicUrl,
    mediaUrl: item.mediaAsset.publicUrl,
    alt: item.alt,
    isDemo: item.isDemo,
  };
  if (item.duration) {
    dto.duration = item.duration;
  }
  return dto;
}

export interface EditorialMemberRecordLike {
  id: string;
  name: string;
  role: PrismaEditorialRole;
  roleDescription: string;
  division: string;
  bio: string;
  photoAlt: string;
  isDemo: boolean;
  photoAsset: { publicUrl: string; thumbnailUrl: string | null };
}

export function formatEditorialMemberDto(
  member: EditorialMemberRecordLike,
): EditorialMemberDto {
  return {
    id: member.id,
    name: member.name,
    role: toPublicEditorialRole(member.role),
    roleDescription: member.roleDescription,
    division: member.division,
    bio: member.bio,
    photoUrl: member.photoAsset.publicUrl,
    photoAlt: member.photoAlt,
    isDemo: member.isDemo,
  };
}
