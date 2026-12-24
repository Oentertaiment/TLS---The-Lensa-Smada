import type { EditorialMember } from '../types/editorial';

export type DivisionId =
  | 'INTI'
  | 'DOKUMENTER'
  | 'EDITOR'
  | 'REDAKTUR'
  | 'REPORTER'
  | 'PEMBINA';

export interface DivisionPosition {
  title: string;
  tier: 'lead' | 'core' | 'member';
}

export interface JurnalisDivisionMeta {
  id: DivisionId;
  name: string;
  tagline: string;
  description: string;
  positions: DivisionPosition[];
  accentHex: string;
  badgeBgClass: string;
  badgeTextClass: string;
  borderActiveClass: string;
  softBgClass: string;
  glowClass: string;
  ornament:
    | 'rings'
    | 'viewfinder'
    | 'drafting'
    | 'dotgrid'
    | 'broadcast'
    | 'crest';
}

export const JURNALIS_DIVISIONS_LIST: readonly JurnalisDivisionMeta[] = [
  {
    id: 'INTI',
    name: 'INTI',
    tagline: 'Pusat Koordinasi & Pengelolaan Organisasi',
    description:
      'Mengawal arah gerak, administrasi, keuangan, dan sinergi seluruh divisi ekstrakurikuler jurnalistik Youth Broadcasting Corporation.',
    positions: [
      { title: 'Ketua', tier: 'lead' },
      { title: 'Ketua 1', tier: 'lead' },
      { title: 'Bendahara', tier: 'core' },
      { title: 'Sekretaris', tier: 'core' },
    ],
    accentHex: '#EEFF73',
    badgeBgClass: 'bg-[#EEFF73]',
    badgeTextClass: 'text-[#0A0A0C]',
    borderActiveClass: 'border-[#EEFF73]',
    softBgClass: 'bg-[#EEFF73]/12',
    glowClass: 'bg-[#EEFF73]/25',
    ornament: 'rings',
  },
  {
    id: 'DOKUMENTER',
    name: 'DOKUMENTER',
    tagline: 'Visual, Fotografi, Video & Karya Kreatif',
    description:
      'Mengabadikan setiap momen berharga sekolah melalui lensa foto, video dokumenter, dan produksi konten visual kreatif.',
    positions: [
      { title: 'Ketua Divisi', tier: 'lead' },
      { title: 'Anggota', tier: 'member' },
    ],
    accentHex: '#0EA5E9',
    badgeBgClass: 'bg-[#0EA5E9]',
    badgeTextClass: 'text-[#0A0A0C]',
    borderActiveClass: 'border-[#0EA5E9]',
    softBgClass: 'bg-[#0EA5E9]/12',
    glowClass: 'bg-[#0EA5E9]/25',
    ornament: 'viewfinder',
  },
  {
    id: 'EDITOR',
    name: 'EDITOR',
    tagline: 'Penyuntingan Bahasa & Finalisasi Karya',
    description:
      'Memastikan kualitas bahasa, struktur narasi, estetika penyajian, serta akurasi setiap naskah dan visual sebelum dipublikasikan.',
    positions: [
      { title: 'Ketua Divisi', tier: 'lead' },
      { title: 'Anggota', tier: 'member' },
    ],
    accentHex: '#5D2BFF',
    badgeBgClass: 'bg-[#5D2BFF]',
    badgeTextClass: 'text-[#FFFFFF]',
    borderActiveClass: 'border-[#5D2BFF]',
    softBgClass: 'bg-[#5D2BFF]/12',
    glowClass: 'bg-[#5D2BFF]/30',
    ornament: 'drafting',
  },
  {
    id: 'REDAKTUR',
    name: 'REDAKTUR',
    tagline: 'Kurasi Rubrik & Perencanaan Liputan',
    description:
      'Menyusun kalender terbit, memetakan sudut pandang berita, serta menjaga keseimbangan dan konsistensi rubrik Youth Broadcasting Corporation.',
    positions: [
      { title: 'Ketua Divisi', tier: 'lead' },
      { title: 'Anggota', tier: 'member' },
    ],
    accentHex: '#10B981',
    badgeBgClass: 'bg-[#10B981]',
    badgeTextClass: 'text-[#0A0A0C]',
    borderActiveClass: 'border-[#10B981]',
    softBgClass: 'bg-[#10B981]/12',
    glowClass: 'bg-[#10B981]/25',
    ornament: 'dotgrid',
  },
  {
    id: 'REPORTER',
    name: 'REPORTER',
    tagline: 'Liputan Lapangan & Suara Warga Sekolah',
    description:
      'Hadir langsung di lapangan untuk mewawancarai narasumber, menggali fakta, dan menyampaikan cerita autentik dari lingkungan sekolah.',
    positions: [
      { title: 'Ketua Divisi', tier: 'lead' },
      { title: 'Anggota', tier: 'member' },
    ],
    accentHex: '#F43F5E',
    badgeBgClass: 'bg-[#F43F5E]',
    badgeTextClass: 'text-[#FFFFFF]',
    borderActiveClass: 'border-[#F43F5E]',
    softBgClass: 'bg-[#F43F5E]/12',
    glowClass: 'bg-[#F43F5E]/25',
    ornament: 'broadcast',
  },
  {
    id: 'PEMBINA',
    name: 'PEMBINA',
    tagline: 'Pendampingan, Arahan & Pembinaan Etika',
    description:
      'Membimbing pengembangan karakter, wawasan jurnalistik, serta tata kelola ekstrakurikuler jurnalistik SMA Negeri 2 Baubau.',
    positions: [
      { title: 'Ketua', tier: 'lead' },
      { title: 'Sekretaris', tier: 'core' },
      { title: 'Anggota', tier: 'member' },
    ],
    accentHex: '#F59E0B',
    badgeBgClass: 'bg-[#F59E0B]',
    badgeTextClass: 'text-[#0A0A0C]',
    borderActiveClass: 'border-[#F59E0B]',
    softBgClass: 'bg-[#F59E0B]/12',
    glowClass: 'bg-[#F59E0B]/25',
    ornament: 'crest',
  },
] as const;

export const DIVISION_IDS: readonly DivisionId[] = JURNALIS_DIVISIONS_LIST.map(
  (d) => d.id,
);

export function getDivisionMeta(id: DivisionId): JurnalisDivisionMeta {
  return (
    JURNALIS_DIVISIONS_LIST.find((d) => d.id === id) ??
    JURNALIS_DIVISIONS_LIST[0]!
  );
}

/**
 * Memetakan data anggota (baik dari API backend dengan enum role lama maupun
 * data baru yang sudah mencantumkan nama divisi) ke salah satu dari 6 divisi resmi.
 */
export function resolveMemberDivision(member: EditorialMember): DivisionId {
  const divUpper = (member.division || '').toUpperCase();

  if (divUpper.includes('PEMBINA')) return 'PEMBINA';
  if (divUpper.includes('INTI')) return 'INTI';
  if (divUpper.includes('DOKUMENTER')) return 'DOKUMENTER';
  if (divUpper.includes('EDITOR')) return 'EDITOR';
  if (divUpper.includes('REDAKTUR')) return 'REDAKTUR';
  if (divUpper.includes('REPORTER')) return 'REPORTER';

  switch (member.role) {
    case 'Pemimpin Ekskul Jurnalistik':
      return 'INTI';
    case 'Fotografer':
    case 'Videografer':
    case 'Desainer':
      return 'DOKUMENTER';
    case 'Editor':
      return 'EDITOR';
    case 'Redaktur':
      return 'REDAKTUR';
    case 'Reporter':
      return 'REPORTER';
    case 'Anggota tim':
    default:
      if (divUpper.includes('FOTO') || divUpper.includes('VIDEO') || divUpper.includes('DESAIN')) {
        return 'DOKUMENTER';
      }
      if (divUpper.includes('LIPUT')) return 'REPORTER';
      if (divUpper.includes('SUNTING')) return 'EDITOR';
      if (divUpper.includes('REDAKTUR')) return 'REDAKTUR';
      return 'INTI';
  }
}

/**
 * Menghasilkan label jabatan yang bersih untuk ditampilkan terpisah di bawah label divisi.
 */
export function resolveMemberPositionLabel(member: EditorialMember): string {
  const roleStr = member.role || '';
  if (roleStr === 'Pemimpin Ekskul Jurnalistik') return 'Ketua';
  if (roleStr === 'Anggota tim') return 'Anggota';
  return roleStr;
}

const ROLE_DISPLAY_LABEL_MAP: Record<string, string> = {
  'Pemimpin Ekskul Jurnalistik': 'Pengelola Web (INTI)',
  Redaktur: 'REDAKTUR',
  Editor: 'EDITOR',
  Reporter: 'REPORTER',
  Fotografer: 'DOKUMENTER — Foto',
  Videografer: 'DOKUMENTER — Video',
  Desainer: 'DOKUMENTER — Desain',
  'Anggota tim': 'Anggota (INTI / PEMBINA)',
};

export function formatEditorialRoleLabel(role: string): string {
  return ROLE_DISPLAY_LABEL_MAP[role] ?? role;
}
