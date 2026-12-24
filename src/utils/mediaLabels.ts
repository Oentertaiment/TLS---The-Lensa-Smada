import type { MediaKind } from '../types/editorial';

/**
 * Label bahasa Indonesia yang ramah pengguna untuk setiap jenis media.
 * Nilai key internal (MediaKind) tetap tidak berubah di API & database.
 */
export const MEDIA_KIND_LABELS: Record<MediaKind, string> = {
  article_cover: 'Sampul Artikel',
  article_inline: 'Foto Isi Artikel',
  multimedia_photo: 'Foto Galeri',
  multimedia_video: 'Video Galeri',
  team_avatar: 'Foto Tim',
  site_og: 'Gambar Bagikan Link',
};

export function getMediaKindLabel(kind: MediaKind): string {
  return MEDIA_KIND_LABELS[kind] ?? kind;
}
