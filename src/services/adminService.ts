import type {
  AdminArticle,
  AdminContactMessage,
  AdminEditorialMember,
  AdminMultimediaItem,
  AdminUser,
  ApiPaginationMeta,
  ArticleBlock,
  ArticleStatus,
  AuthAccessLevel,
  CategorySlug,
  ContactMessageStatus,
  EditorialRole,
  MediaAsset,
  MediaKind,
  PresignedVideoResult,
} from '../types/editorial';
import {
  apiClient,
  ApiRequestError,
  unwrapApiResponse,
} from './apiClient';

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (aman di bawah batas 4.5 MB Vercel Hobby)
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const;

export interface PaginatedResult<T> {
  items: T[];
  meta: ApiPaginationMeta;
}

function defaultMeta(
  page: number,
  limit: number,
  count: number,
): ApiPaginationMeta {
  return {
    page,
    limit,
    total: count,
    totalPages: count === 0 ? 0 : 1,
  };
}

// ============================================================================
// ARTICLES ADMIN
// ============================================================================

export interface AdminArticleListParams {
  status?: ArticleStatus;
  categorySlug?: CategorySlug;
  q?: string;
  page?: number;
  limit?: number;
}

export interface UpsertArticlePayload {
  slug?: string;
  title: string;
  subheadline: string;
  excerpt: string;
  categorySlug: CategorySlug;
  authorName?: string;
  authorRole?: EditorialRole;
  status?: ArticleStatus;
  publishedAt?: string;
  featuredImageId?: string | null;
  featuredImageAlt?: string;
  featuredImageCaption?: string;
  featuredImageCredit?: string;
  blocks: ArticleBlock[];
  tags?: string[];
  isBreaking?: boolean;
  isFeatured?: boolean;
  isEditorsPick?: boolean;
  isDemo?: boolean;
}

export async function listAdminArticles(
  params: AdminArticleListParams = {},
  signal?: AbortSignal,
): Promise<PaginatedResult<AdminArticle>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 15;
  const res = await apiClient.get<AdminArticle[]>('/admin/articles', {
    signal,
    params: {
      status: params.status,
      categorySlug: params.categorySlug,
      q: params.q?.trim() || undefined,
      page,
      limit,
    },
  });
  const items = unwrapApiResponse(res);
  return {
    items,
    meta: res.meta ?? defaultMeta(page, limit, items.length),
  };
}

export async function createAdminArticle(
  payload: UpsertArticlePayload,
): Promise<AdminArticle> {
  const res = await apiClient.post<AdminArticle>('/admin/articles', payload);
  return unwrapApiResponse(res);
}

export async function updateAdminArticle(
  id: string,
  payload: Partial<UpsertArticlePayload>,
): Promise<AdminArticle> {
  const res = await apiClient.patch<AdminArticle>(
    `/admin/articles/${encodeURIComponent(id)}`,
    payload,
  );
  return unwrapApiResponse(res);
}

export async function publishAdminArticle(
  id: string,
  options?: {
    publishedAt?: string;
    isBreaking?: boolean;
    isFeatured?: boolean;
    isEditorsPick?: boolean;
  },
): Promise<AdminArticle> {
  const res = await apiClient.post<AdminArticle>(
    `/admin/articles/${encodeURIComponent(id)}/publish`,
    options ?? {},
  );
  return unwrapApiResponse(res);
}

export async function archiveAdminArticle(id: string): Promise<AdminArticle> {
  const res = await apiClient.post<AdminArticle>(
    `/admin/articles/${encodeURIComponent(id)}/archive`,
    {},
  );
  return unwrapApiResponse(res);
}

export async function deleteAdminArticle(id: string): Promise<void> {
  const res = await apiClient.delete<{ id: string; deleted: boolean }>(
    `/admin/articles/${encodeURIComponent(id)}`,
  );
  unwrapApiResponse(res);
}

// ============================================================================
// MEDIA STORAGE
// ============================================================================

export async function listMediaAssets(
  params: { kind?: MediaKind; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<PaginatedResult<MediaAsset>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 24;
  const res = await apiClient.get<MediaAsset[]>('/media', {
    signal,
    params: {
      kind: params.kind,
      page,
      limit,
    },
  });
  const items = unwrapApiResponse(res);
  return {
    items,
    meta: res.meta ?? defaultMeta(page, limit, items.length),
  };
}

export type ImageUploadKind = Exclude<MediaKind, 'multimedia_video'>;

export function validateImageFileClient(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  if (mime === 'image/svg+xml' || lowerName.endsWith('.svg')) {
    return 'Berkas SVG tidak diizinkan demi keamanan. Gunakan JPEG, PNG, atau WebP.';
  }
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
    )
  ) {
    return 'Format gambar tidak didukung. Hanya JPEG, PNG, dan WebP yang diizinkan.';
  }
  if (file.size <= 0) {
    return 'Berkas gambar kosong.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Ukuran gambar melebihi batas maksimal 4 MB.';
  }
  return null;
}

export async function uploadImageMedia(
  file: File,
  kind: ImageUploadKind,
): Promise<MediaAsset> {
  const clientErr = validateImageFileClient(file);
  if (clientErr) {
    throw new ApiRequestError(clientErr, 400, 'VALIDATION_ERROR');
  }

  // IMPORTANT: append `kind` BEFORE `file` so @fastify/multipart request.file() captures it
  const formData = new FormData();
  formData.append('kind', kind);
  formData.append('file', file, file.name);

  const res = await apiClient.post<MediaAsset>('/media/upload', formData, {
    timeoutMs: 30_000,
  });
  return unwrapApiResponse(res);
}

export function validateVideoFileClient(file: File): string | null {
  const mime = file.type.toLowerCase();
  if (
    !ALLOWED_VIDEO_MIME_TYPES.includes(
      mime as (typeof ALLOWED_VIDEO_MIME_TYPES)[number],
    )
  ) {
    return 'Format video tidak didukung. Hanya MP4 (video/mp4) atau WebM (video/webm) yang diizinkan.';
  }
  if (file.size <= 0) {
    return 'Berkas video kosong.';
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return 'Ukuran video melebihi batas maksimal 50 MB.';
  }
  return null;
}

function putFileWithProgress(
  uploadUrl: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(
          new ApiRequestError(
            `Unggahan langsung ke Object Storage gagal (HTTP ${xhr.status}).`,
            xhr.status,
            'STORAGE_UPLOAD_ERROR',
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiRequestError(
          'Gagal mengunggah video ke Object Storage. Periksa koneksi atau kebijakan CORS bucket.',
          0,
          'STORAGE_NETWORK_ERROR',
        ),
      );
    };

    xhr.send(file);
  });
}

const SERVER_PROXY_VIDEO_MAX_BYTES = 4 * 1024 * 1024;

export async function uploadVideoMedia(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<MediaAsset> {
  const clientErr = validateVideoFileClient(file);
  if (clientErr) {
    throw new ApiRequestError(clientErr, 400, 'VALIDATION_ERROR');
  }

  // Untuk video pendek (<= 4 MB), unggah lewat server agar bebas error CORS bucket.
  if (file.size <= SERVER_PROXY_VIDEO_MAX_BYTES) {
    onProgress?.(20);
    const formData = new FormData();
    formData.append('file', file, file.name);
    const res = await apiClient.post<MediaAsset>(
      '/media/upload-video',
      formData,
      { timeoutMs: 60_000 },
    );
    onProgress?.(100);
    return unwrapApiResponse(res);
  }

  // Step 1: Request presigned PUT URL (untuk video > 4 MB hingga 50 MB)
  const presignRes = await apiClient.post<PresignedVideoResult>(
    '/media/presign',
    {
      kind: 'multimedia_video',
      mimeType: file.type,
      sizeBytes: file.size,
    },
  );
  const presigned = unwrapApiResponse(presignRes);

  // Step 2: Direct PUT upload to S3 / MinIO with progress
  try {
    await putFileWithProgress(presigned.uploadUrl, file, onProgress);
  } catch (err) {
    if (err instanceof ApiRequestError && err.code === 'STORAGE_NETWORK_ERROR') {
      throw new ApiRequestError(
        'Unggahan langsung video (> 4 MB) ditolak oleh CORS Object Storage. Kompres video hingga ≤ 4 MB agar langsung diunggah lewat server, atau aktifkan kebijakan CORS PUT pada bucket storage.',
        0,
        'STORAGE_NETWORK_ERROR',
      );
    }
    throw err;
  }

  // Step 3: Confirm object exists in bucket & register in media_assets
  const confirmRes = await apiClient.post<MediaAsset>('/media/confirm', {
    objectKey: presigned.objectKey,
    mimeType: file.type,
  });
  return unwrapApiResponse(confirmRes);
}

export async function deleteMediaAsset(id: string): Promise<void> {
  const res = await apiClient.delete<{ id: string; deleted: boolean }>(
    `/media/${encodeURIComponent(id)}`,
  );
  unwrapApiResponse(res);
}

// ============================================================================
// MULTIMEDIA ADMIN
// ============================================================================

export interface UpsertMultimediaPayload {
  type: 'photo' | 'video';
  title: string;
  category: string;
  caption: string;
  documentedAt: string;
  creatorName: string;
  thumbnailAssetId: string;
  mediaAssetId: string;
  alt: string;
  duration?: string | null;
  status?: 'DRAFT' | 'PUBLISHED';
  isDemo?: boolean;
}

export async function listAdminMultimedia(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<PaginatedResult<AdminMultimediaItem>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const res = await apiClient.get<AdminMultimediaItem[]>('/admin/multimedia', {
    signal,
    params: { page, limit },
  });
  const items = unwrapApiResponse(res);
  return {
    items,
    meta: res.meta ?? defaultMeta(page, limit, items.length),
  };
}

export async function createAdminMultimedia(
  payload: UpsertMultimediaPayload,
): Promise<AdminMultimediaItem> {
  const res = await apiClient.post<AdminMultimediaItem>(
    '/admin/multimedia',
    payload,
  );
  return unwrapApiResponse(res);
}

export async function updateAdminMultimedia(
  id: string,
  payload: Partial<UpsertMultimediaPayload>,
): Promise<AdminMultimediaItem> {
  const res = await apiClient.patch<AdminMultimediaItem>(
    `/admin/multimedia/${encodeURIComponent(id)}`,
    payload,
  );
  return unwrapApiResponse(res);
}

export async function deleteAdminMultimedia(id: string): Promise<void> {
  const res = await apiClient.delete<{ id: string; deleted: boolean }>(
    `/admin/multimedia/${encodeURIComponent(id)}`,
  );
  unwrapApiResponse(res);
}

// ============================================================================
// EDITORIAL TEAM ADMIN (EDITOR & SUPER_ADMIN)
// ============================================================================

export interface UpsertTeamMemberPayload {
  userId?: string | null;
  name: string;
  role: EditorialRole;
  roleDescription: string;
  division: string;
  bio: string;
  photoAssetId: string;
  photoAlt: string;
  sortOrder?: number;
  isActive?: boolean;
  isDemo?: boolean;
}

export async function listAdminTeam(
  signal?: AbortSignal,
): Promise<AdminEditorialMember[]> {
  const res = await apiClient.get<AdminEditorialMember[]>('/admin/team', {
    signal,
  });
  return unwrapApiResponse(res);
}

export async function createAdminTeamMember(
  payload: UpsertTeamMemberPayload,
): Promise<AdminEditorialMember> {
  const res = await apiClient.post<AdminEditorialMember>('/admin/team', payload);
  return unwrapApiResponse(res);
}

export async function updateAdminTeamMember(
  id: string,
  payload: Partial<UpsertTeamMemberPayload>,
): Promise<AdminEditorialMember> {
  const res = await apiClient.patch<AdminEditorialMember>(
    `/admin/team/${encodeURIComponent(id)}`,
    payload,
  );
  return unwrapApiResponse(res);
}

export async function deleteAdminTeamMember(id: string): Promise<void> {
  const res = await apiClient.delete<{ id: string; deleted: boolean }>(
    `/admin/team/${encodeURIComponent(id)}`,
  );
  unwrapApiResponse(res);
}

// ============================================================================
// CONTACT MESSAGES INBOX (EDITOR & SUPER_ADMIN)
// ============================================================================

export async function listAdminContactMessages(
  params: { status?: ContactMessageStatus; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<PaginatedResult<AdminContactMessage>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const res = await apiClient.get<AdminContactMessage[]>(
    '/admin/contact-messages',
    {
      signal,
      params: {
        status: params.status,
        page,
        limit,
      },
    },
  );
  const items = unwrapApiResponse(res);
  return {
    items,
    meta: res.meta ?? defaultMeta(page, limit, items.length),
  };
}

export async function updateContactMessageStatus(
  id: string,
  status: ContactMessageStatus,
): Promise<{ id: string; status: ContactMessageStatus; updatedAt: string }> {
  const res = await apiClient.patch<{
    id: string;
    status: ContactMessageStatus;
    updatedAt: string;
  }>(`/admin/contact-messages/${encodeURIComponent(id)}`, { status });
  return unwrapApiResponse(res);
}

// ============================================================================
// INSTITUTIONAL SITE PAGES (EDITOR & SUPER_ADMIN)
// ============================================================================

export type SitePageSlug =
  | 'tentang-kami'
  | 'pedoman-redaksi'
  | 'kebijakan-privasi'
  | 'kontak-info';

export async function updateAdminSitePage(
  slug: SitePageSlug,
  title: string,
  content: Record<string, unknown>,
): Promise<{
  slug: string;
  title: string;
  content: Record<string, unknown>;
  updatedAt: string;
}> {
  const res = await apiClient.put<{
    slug: string;
    title: string;
    content: Record<string, unknown>;
    updatedAt: string;
  }>(`/admin/pages/${slug}`, { title, content });
  return unwrapApiResponse(res);
}

// ============================================================================
// USERS ADMIN (SUPER_ADMIN ONLY)
// ============================================================================

export interface CreateAdminUserPayload {
  username: string;
  password: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AuthAccessLevel;
  isActive?: boolean;
}

export interface UpdateAdminUserPayload {
  displayName?: string;
  editorialRole?: EditorialRole;
  accessLevel?: AuthAccessLevel;
  isActive?: boolean;
  password?: string;
}

export async function listAdminUsers(
  signal?: AbortSignal,
): Promise<AdminUser[]> {
  const res = await apiClient.get<AdminUser[]>('/admin/users', { signal });
  return unwrapApiResponse(res);
}

export async function createAdminUser(
  payload: CreateAdminUserPayload,
): Promise<AdminUser> {
  const res = await apiClient.post<AdminUser>('/admin/users', payload);
  return unwrapApiResponse(res);
}

export async function updateAdminUser(
  id: string,
  payload: UpdateAdminUserPayload,
): Promise<AdminUser> {
  const res = await apiClient.patch<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}`,
    payload,
  );
  return unwrapApiResponse(res);
}

export const adminService = {
  listAdminArticles,
  createAdminArticle,
  updateAdminArticle,
  publishAdminArticle,
  archiveAdminArticle,
  deleteAdminArticle,
  listMediaAssets,
  uploadImageMedia,
  uploadVideoMedia,
  deleteMediaAsset,
  listAdminMultimedia,
  createAdminMultimedia,
  updateAdminMultimedia,
  deleteAdminMultimedia,
  listAdminTeam,
  createAdminTeamMember,
  updateAdminTeamMember,
  deleteAdminTeamMember,
  listAdminContactMessages,
  updateContactMessageStatus,
  updateAdminSitePage,
  listAdminUsers,
  createAdminUser,
  updateAdminUser,
};
