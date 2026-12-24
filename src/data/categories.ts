import type { CategoryMeta, CategorySlug } from '../types/editorial';

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: 'berita',
    label: 'Berita',
    accentLabel: 'Kabar Sekolah',
    description:
      'Kabar utama, kebijakan sekolah, serta laporan aktual kegiatan akademik dan kesiswaan.',
  },
  {
    slug: 'kegiatan-sekolah',
    label: 'Kegiatan Sekolah',
    accentLabel: 'School Spotlight',
    description:
      'Liputan agenda OSIS, ekstrakurikuler, upacara, serta festival tahunan sekolah.',
  },
  {
    slug: 'prestasi',
    label: 'Prestasi',
    accentLabel: 'Achievements & Inspiration',
    description:
      'Capaian membanggakan siswa, guru, dan tim sekolah di tingkat daerah hingga nasional.',
  },
  {
    slug: 'cerita-siswa',
    label: 'Cerita Siswa',
    accentLabel: 'Potret Pelajar',
    description:
      'Kisah keseharian, pengalaman inspiratif, dan potret kehidupan pelajar SMA Negeri 2.',
  },
  {
    slug: 'opini',
    label: 'Opini',
    accentLabel: 'Tajuk & Gagasan',
    description:
      'Tajuk rencana, esai, dan sudut pandang kritis pelajar mengenai isu pendidikan dan sosial.',
  },
];

export const CATEGORY_MAP: Record<CategorySlug, CategoryMeta> = {
  berita: {
    slug: 'berita',
    label: 'Berita',
    accentLabel: 'Kabar Sekolah',
    description:
      'Kabar utama, kebijakan sekolah, serta laporan aktual kegiatan akademik dan kesiswaan.',
  },
  'kegiatan-sekolah': {
    slug: 'kegiatan-sekolah',
    label: 'Kegiatan Sekolah',
    accentLabel: 'School Spotlight',
    description:
      'Liputan agenda OSIS, ekstrakurikuler, upacara, serta festival tahunan sekolah.',
  },
  prestasi: {
    slug: 'prestasi',
    label: 'Prestasi',
    accentLabel: 'Achievements & Inspiration',
    description:
      'Capaian membanggakan siswa, guru, dan tim sekolah di tingkat daerah hingga nasional.',
  },
  'cerita-siswa': {
    slug: 'cerita-siswa',
    label: 'Cerita Siswa',
    accentLabel: 'Potret Pelajar',
    description:
      'Kisah keseharian, pengalaman inspiratif, dan potret kehidupan pelajar SMA Negeri 2.',
  },
  opini: {
    slug: 'opini',
    label: 'Opini',
    accentLabel: 'Tajuk & Gagasan',
    description:
      'Tajuk rencana, esai, dan sudut pandang kritis pelajar mengenai isu pendidikan dan sosial.',
  },
};

export interface MultimediaMeta {
  slug: 'multimedia';
  label: 'Multimedia';
  accentLabel: string;
  description: string;
}

export const MULTIMEDIA_META: MultimediaMeta = {
  slug: 'multimedia',
  label: 'Multimedia',
  accentLabel: 'Dokumentasi Visual',
  description:
    'Galeri foto liputan dan rekaman dokumentasi video kegiatan resmi sekolah oleh tim fotografer dan videografer Youth Broadcasting Corporation.',
};
