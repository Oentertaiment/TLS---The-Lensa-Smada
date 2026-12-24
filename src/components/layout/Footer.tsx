import { Link } from 'react-router-dom';
import { Globe, Mail, MapPin, Play } from 'lucide-react';
import { SOCIAL_CHANNELS } from '../../data/social';
import { apiClient } from '../../services/apiClient';
import { TlsLogo } from '../brand/TlsLogo';
import { PageContainer } from './PageContainer';

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.24 8.24 0 0 0 4.76 1.52V6.88a4.85 4.85 0 0 1-1-.19Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const SCHOOL_ADDRESS =
  'SMA Negeri 2 Baubau — Jl. Betoambari No. 67, Kel. Tanganapada, Kec. Murhum, Kota Baubau, Sulawesi Tenggara 93725';
const SCHOOL_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=SMA+Negeri+2+Baubau+Jl.+Betoambari+No.+67+Baubau';

const CATEGORY_LINKS = [
  { label: 'Homepage', path: '/' },
  { label: 'Berita', path: '/berita' },
  { label: 'Kegiatan Sekolah', path: '/kegiatan-sekolah' },
  { label: 'Prestasi', path: '/prestasi' },
  { label: 'Cerita Siswa', path: '/cerita-siswa' },
  { label: 'Opini', path: '/opini' },
  { label: 'Multimedia', path: '/multimedia' },
  { label: 'Arsip Digital', path: '/arsip' },
];

const EDITORIAL_LINKS = [
  { label: 'Artikel Tersimpan', path: '/tersimpan' },
  { label: 'Tentang Kami', path: '/tentang-kami' },
  { label: 'Tim Jurnalis', path: '/tim-redaksi' },
  { label: 'Kontak', path: '/kontak' },
  { label: 'Kebijakan Privasi', path: '/kebijakan-privasi' },
  { label: 'Pedoman Jurnalis', path: '/pedoman-redaksi' },
  { label: 'Login', path: '/login' },
];

const OFFICIAL_CHANNELS = [
  {
    label: SOCIAL_CHANNELS.instagram.label,
    title: SOCIAL_CHANNELS.instagram.title,
    href: SOCIAL_CHANNELS.instagram.url,
    icon: InstagramIcon,
    external: true,
  },
  {
    label: SOCIAL_CHANNELS.youtube.label,
    title: SOCIAL_CHANNELS.youtube.title,
    href: SOCIAL_CHANNELS.youtube.url,
    icon: Play,
    external: true,
  },
  {
    label: SOCIAL_CHANNELS.schoolWeb.label,
    title: SOCIAL_CHANNELS.schoolWeb.title,
    href: SOCIAL_CHANNELS.schoolWeb.url,
    icon: Globe,
    external: true,
  },
  {
    label: SOCIAL_CHANNELS.tiktok.label,
    title: SOCIAL_CHANNELS.tiktok.title,
    href: SOCIAL_CHANNELS.tiktok.url,
    icon: TikTokIcon,
    external: true,
  },
] as const;

export function Footer() {
  const isRestMode = apiClient.isRestMode();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0A0A0C] text-[#FFFFFF] border-t border-white/10 pb-[env(safe-area-inset-bottom,0px)]">
      <div className="tls-accent-rule h-[3px]" aria-hidden="true" />
      <PageContainer className="py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Link
              to="/"
              aria-label="Youth Broadcasting Corporation — Homepage"
              className="inline-block"
            >
              <TlsLogo variant="dark" size="md" showTagline />
            </Link>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#EEFF73]">
              Official Student Journalism Media.
            </p>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Portal jurnalisme dan berita sekolah yang dikelola secara
              profesional oleh ekstrakurikuler jurnalistik SMA Negeri 2 Baubau
              untuk siswa, guru, orang tua, alumni, dan masyarakat luas.
            </p>
          </div>

          <nav aria-label="Navigasi Footer Rubrik" className="space-y-3">
            <h2 className="font-sans text-xs font-extrabold uppercase tracking-widest text-[#EEFF73] border-b border-white/15 pb-2">
              Rubrik Utama
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {CATEGORY_LINKS.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-white/90 hover:text-[#EEFF73] transition-colors inline-block py-0.5"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Navigasi Footer Jurnalis" className="space-y-3">
            <h2 className="font-sans text-xs font-extrabold uppercase tracking-widest text-[#EEFF73] border-b border-white/15 pb-2">
              Jurnalis &amp; Kebijakan
            </h2>
            <ul className="space-y-2 text-sm">
              {EDITORIAL_LINKS.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-white/90 hover:text-[#EEFF73] transition-colors inline-block py-0.5"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-3">
            <h2 className="font-sans text-xs font-extrabold uppercase tracking-widest text-[#EEFF73] border-b border-white/15 pb-2">
              Kontak Jurnalis
            </h2>
            <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
              <li className="flex items-start gap-2.5">
                <Mail
                  className="w-4 h-4 mt-0.5 shrink-0 text-[#EEFF73]"
                  aria-hidden="true"
                />
                <a
                  href="mailto:redaksi@thelensa-smada.sch.id"
                  className="break-all text-white/90 hover:text-[#EEFF73] transition-colors"
                >
                  redaksi@thelensa-smada.sch.id
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 mt-0.5 shrink-0 text-[#5D2BFF]"
                  aria-hidden="true"
                />
                <a
                  href={SCHOOL_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/90 hover:text-[#EEFF73] transition-colors leading-relaxed"
                >
                  {SCHOOL_ADDRESS}
                </a>
              </li>
            </ul>

            <div className="pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-2">
                Kanal Resmi
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {OFFICIAL_CHANNELS.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.href}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={social.title}
                      aria-label={social.label}
                      className="tls-pressable cursor-pointer w-10 h-10 inline-flex items-center justify-center border border-white/20 hover:border-[#EEFF73] bg-[#141418] hover:bg-[#EEFF73] text-[#FFFFFF] hover:text-[#0A0A0C] rounded-full transition-all"
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#A1A1AA]">
          <p>
            &copy; {currentYear} Youth Broadcasting Corporation (YBC). Seluruh hak cipta
            dilindungi.
          </p>
          <p>
            {isRestMode
              ? 'Portal Jurnalisme Resmi Ekstrakurikuler Jurnalistik SMA Negeri 2 Baubau.'
              : 'Edisi Pratinjau Portal — Ekstrakurikuler Jurnalistik SMA Negeri 2 Baubau.'}
          </p>
        </div>
      </PageContainer>
    </footer>
  );
}
