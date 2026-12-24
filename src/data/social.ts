export interface JurnalisClipItem {
  id: string;
  title: string;
  caption: string;
  category: 'Liputan' | 'BTS' | 'Prestasi';
  duration: string;
  durationSeconds: number;
  division: string;
  authorHandle: string;
  /** Optional direct MP4/WebM clip URL (plays muted & looped automatically). */
  videoUrl?: string;
  /** Optional external TikTok / Instagram Reel link. */
  externalUrl?: string;
  /** Optional fallback cover image when no videoUrl is set. */
  posterUrl?: string;
  likes: number;
  viewsLabel: string;
  accent: 'lime' | 'purple' | 'cyan';
}

export const SOCIAL_CHANNELS = {
  instagram: {
    label: 'Instagram @jurnalistik_smadabaubau',
    title: 'Instagram: @jurnalistik_smadabaubau',
    handle: '@jurnalistik_smadabaubau',
    url: 'https://www.instagram.com/jurnalistik_smadabaubau/#',
  },
  youtube: {
    label: 'YouTube @JurnalisSmada',
    title: 'YouTube: @JurnalisSmada',
    handle: '@JurnalisSmada',
    url: 'https://youtube.com/@jurnalissmada?si=xgdmDv4P7sQ9vpuO',
  },
  schoolWeb: {
    label: 'Portal Web Resmi SMA Negeri 2 Baubau',
    title: 'Web Resmi SMA Negeri 2 Baubau',
    url: 'https://sman2baubau.sch.id/',
  },
  tiktok: {
    label: 'TikTok @jurnalistiksmadabb — Jurnalistik SMA Negeri 2 Baubau',
    title: 'TikTok: @jurnalistiksmadabb',
    handle: '@jurnalistiksmadabb',
    url: 'https://www.tiktok.com/@jurnalistiksmadabb?_r=1&_t=ZS-9CSiI4eOSnc',
  },
} as const;

export const JURNALIS_DIVISIONS = [
  'INTI',
  'DOKUMENTER',
  'EDITOR',
  'REDAKTUR',
  'REPORTER',
  'PEMBINA',
] as const;

/**
 * Daftar klip singkat bergaya TikTok/Reels untuk mengisi area Spotlight.
 * Untuk menayangkan video asli, isi properti `videoUrl` (file .mp4/.webm pendek)
 * dan `externalUrl` (tautan postingan TikTok/Instagram asli).
 */
export const DEFAULT_JURNALIS_CLIPS: JurnalisClipItem[] = [
  {
    id: 'clip-lkbb-recap',
    title: 'Recap 15 Detik: Euforia Juara Umum LKBB',
    caption:
      'Momen tegang pengumuman hingga sorak kemenangan Pasukan Nusantara SMAN 2 Baubau di panggung utama.',
    category: 'Prestasi',
    duration: '0:15',
    durationSeconds: 7,
    division: 'DOKUMENTER',
    authorHandle: '@jurnalistiksmadabb',
    externalUrl: SOCIAL_CHANNELS.tiktok.url,
    likes: 128,
    viewsLabel: '1.4K',
    accent: 'lime',
  },
  {
    id: 'clip-bts-liputan',
    title: 'Behind The Lens: Sehari Bersama Jurnalis',
    caption:
      'Dari briefing pagi, berburu sudut foto terbaik, hingga editing kilat sebelum tayang di portal YBC.',
    category: 'BTS',
    duration: '0:12',
    durationSeconds: 6,
    division: 'DOKUMENTER',
    authorHandle: '@jurnalistiksmadabb',
    externalUrl: SOCIAL_CHANNELS.tiktok.url,
    likes: 94,
    viewsLabel: '980',
    accent: 'purple',
  },
  {
    id: 'clip-vox-pop',
    title: 'Vox Pop Siswa: Momen Paling Seru Minggu Ini',
    caption:
      'Reporter YBC turun langsung ke lapangan menyapa siswa dan mendengar cerita autentik dari lorong sekolah.',
    category: 'Liputan',
    duration: '0:18',
    durationSeconds: 8,
    division: 'REPORTER',
    authorHandle: '@jurnalistiksmadabb',
    externalUrl: SOCIAL_CHANNELS.tiktok.url,
    likes: 76,
    viewsLabel: '820',
    accent: 'cyan',
  },
  {
    id: 'clip-design-sprint',
    title: 'Time-Lapse: Desain Cover & Grafis YBC',
    caption:
      'Intip proses cepat divisi desain merangkai tipografi dan palet khas Youth Broadcasting Corporation untuk setiap rilis.',
    category: 'BTS',
    duration: '0:10',
    durationSeconds: 6,
    division: 'EDITOR',
    authorHandle: '@jurnalistiksmadabb',
    externalUrl: SOCIAL_CHANNELS.tiktok.url,
    likes: 63,
    viewsLabel: '640',
    accent: 'lime',
  },
];
