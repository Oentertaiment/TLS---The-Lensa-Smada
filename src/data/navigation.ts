import type { NavItem } from '../types/editorial';

export const ROUTES = {
  HOME: '/',
  HOMEPAGE_ALIAS: '/homepage',
  BERITA: '/berita',
  KEGIATAN_SEKOLAH: '/kegiatan-sekolah',
  PRESTASI: '/prestasi',
  CERITA_SISWA: '/cerita-siswa',
  OPINI: '/opini',
  MULTIMEDIA: '/multimedia',
  ARTIKEL: '/artikel',
  ARTIKEL_DETAIL: '/artikel/:slug',
  SEARCH: '/search',
  SEARCH_ALIAS: '/cari',
  ARSIP: '/arsip',
  ARSIP_ALIAS: '/arsip-digital',
  TENTANG_KAMI: '/tentang-kami',
  TIM_REDAKSI: '/tim-redaksi',
  KONTAK: '/kontak',
  KEBIJAKAN_PRIVASI: '/kebijakan-privasi',
  PEDOMAN_REDAKSI: '/pedoman-redaksi',
  LOGIN: '/login',
  REDAKSI: '/redaksi',
  REDAKSI_ARTIKEL: '/redaksi/artikel',
  REDAKSI_MEDIA: '/redaksi/media',
  REDAKSI_MULTIMEDIA: '/redaksi/multimedia',
  REDAKSI_TIM: '/redaksi/tim',
  REDAKSI_PESAN: '/redaksi/pesan',
  REDAKSI_HALAMAN: '/redaksi/halaman',
  REDAKSI_PENGGUNA: '/redaksi/pengguna',
  REDAKSI_AKUN: '/redaksi/akun',
} as const;

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Homepage', path: ROUTES.HOME, exact: true },
  { label: 'Berita', path: ROUTES.BERITA },
  { label: 'Kegiatan Sekolah', path: ROUTES.KEGIATAN_SEKOLAH },
  { label: 'Prestasi', path: ROUTES.PRESTASI },
  { label: 'Cerita Siswa', path: ROUTES.CERITA_SISWA },
  { label: 'Opini', path: ROUTES.OPINI },
  { label: 'Multimedia', path: ROUTES.MULTIMEDIA },
  { label: 'Arsip Digital', path: ROUTES.ARSIP },
];

export const SECONDARY_INSTITUTIONAL_ITEMS: NavItem[] = [
  { label: 'Tentang Kami', path: ROUTES.TENTANG_KAMI },
  { label: 'Tim Jurnalis', path: ROUTES.TIM_REDAKSI },
  { label: 'Kontak', path: ROUTES.KONTAK },
  { label: 'Pedoman Jurnalis', path: ROUTES.PEDOMAN_REDAKSI },
  { label: 'Kebijakan Privasi', path: ROUTES.KEBIJAKAN_PRIVASI },
];

export const FOOTER_CATEGORY_LINKS: NavItem[] = [
  { label: 'Homepage', path: ROUTES.HOME },
  { label: 'Berita', path: ROUTES.BERITA },
  { label: 'Kegiatan Sekolah', path: ROUTES.KEGIATAN_SEKOLAH },
  { label: 'Prestasi', path: ROUTES.PRESTASI },
  { label: 'Cerita Siswa', path: ROUTES.CERITA_SISWA },
  { label: 'Opini', path: ROUTES.OPINI },
  { label: 'Multimedia', path: ROUTES.MULTIMEDIA },
  { label: 'Arsip Digital', path: ROUTES.ARSIP },
];

export const FOOTER_EDITORIAL_LINKS: NavItem[] = [
  { label: 'Tentang Kami', path: ROUTES.TENTANG_KAMI },
  { label: 'Tim Jurnalis', path: ROUTES.TIM_REDAKSI },
  { label: 'Kontak', path: ROUTES.KONTAK },
  { label: 'Kebijakan Privasi', path: ROUTES.KEBIJAKAN_PRIVASI },
  { label: 'Pedoman Jurnalis', path: ROUTES.PEDOMAN_REDAKSI },
  { label: 'Login', path: ROUTES.LOGIN },
];

export function getArticleDetailPath(slug: string): string {
  const cleanSlug = slug.trim().replace(/^\/+/, '');
  return cleanSlug ? `/artikel/${cleanSlug}` : ROUTES.ARTIKEL;
}
