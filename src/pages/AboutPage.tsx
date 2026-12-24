import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  History,
  Info,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { TlsLogo } from '../components/brand/TlsLogo';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { editorialService } from '../services/editorialService';

const EDITORIAL_GOALS = [
  'Menyajikan informasi kegiatan dan peristiwa sekolah secara faktual bagi siswa, guru, orang tua, alumni, dan masyarakat umum.',
  'Melatih kemampuan literasi media, reportase lapangan, penyuntingan, serta produksi visual pelajar secara beretika.',
  'Mendokumentasikan rekam jejak prestasi dan dinamika kehidupan sekolah dalam arsip digital yang terstruktur.',
] as const;

export function AboutPage() {
  const {
    data: about,
    isLoading,
    error,
    retry,
  } = useAsyncData((signal) => editorialService.fetchAboutContent(signal), []);

  useDocumentMeta({
    title: 'Tentang Kami — Youth Broadcasting Corporation (YBC)',
    description:
      about?.summary ??
      'Profil redaksi ekstrakurikuler jurnalistik Youth Broadcasting Corporation (YBC).',
    canonicalPath: ROUTES.TENTANG_KAMI,
  });

  if (isLoading && !about) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Tentang Kami' }]} />
        <LoadingState label="Memuat profil redaksi Youth Broadcasting Corporation..." rows={5} />
      </PageContainer>
    );
  }

  if (error || !about) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Tentang Kami' }]} />
        <ErrorState
          title="Gagal Memuat Halaman Tentang Kami"
          message={error ?? 'Konten halaman tidak tersedia.'}
          onRetry={retry}
        />
      </PageContainer>
    );
  }

  const showDemoNotice = !apiClient.isRestMode() && Boolean(about.demoNotice);

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <Breadcrumb items={[{ label: 'Tentang Kami' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-8 space-y-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
          {about.subtitle}
        </p>
        <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
          {about.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
          <TlsLogo variant="light" size="sm" />
          <span
            className="hidden sm:inline-block h-4 w-px bg-[#E6E6EA] dark:bg-[#27272E]"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm font-extrabold text-[#5D2BFF] dark:text-[#EEFF73]">
            {about.tagline}
          </p>
          <span
            className="hidden sm:inline-block h-4 w-px bg-[#E6E6EA] dark:bg-[#27272E]"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
            {about.descriptionLabel}
          </p>
        </div>

        {showDemoNotice && (
          <aside
            role="note"
            aria-label="Keterangan Konten Demo"
            className="tls-panel flex items-start gap-2.5 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] px-4 py-3 text-xs sm:text-sm text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            <Info
              className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <p>{about.demoNotice}</p>
          </aside>
        )}
      </header>

      <section
        aria-labelledby="about-profile-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <article className="lg:col-span-7 tls-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase tracking-[0.12em]">
              Profil Media Pelajar
            </span>
          </div>
          <h2
            id="about-profile-heading"
            className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            Identitas &amp; Peran Youth Broadcasting Corporation
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#5C5C66] dark:text-[#A1A1AA]">
            {about.summary}
          </p>
        </article>

        <article className="lg:col-span-5 tls-panel relative overflow-hidden p-6 space-y-3">
          <span
            aria-hidden="true"
            className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
          />
          <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
            <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase tracking-[0.12em]">
              Mandat Redaksi
            </span>
          </div>
          <h2 className="font-sans text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Tujuan
          </h2>
          <ul className="space-y-2.5 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
            {EDITORIAL_GOALS.map((goal, index) => (
              <li key={index} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 w-2 h-2 shrink-0 rounded-full bg-[#5D2BFF] dark:bg-[#EEFF73]"
                />
                <span className="leading-relaxed">{goal}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section
        aria-labelledby="about-vision-mission-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div className="lg:col-span-5 tls-panel border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase tracking-[0.12em]">
              Arah Jurnalisme
            </span>
          </div>
          <h2
            id="about-vision-mission-heading"
            className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            Visi &amp; Misi
          </h2>
          <div className="pt-1 space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
              Visi Redaksi
            </h3>
            <p className="font-sans text-base sm:text-lg font-bold leading-relaxed text-[#0A0A0C] dark:text-[#FFFFFF]">
              “{about.vision}”
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 tls-card p-6 space-y-4">
          <h3 className="font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Misi Ekstrakurikuler Jurnalistik
          </h3>
          <ol className="space-y-3">
            {about.mission.map((item, index) => (
              <li
                key={index}
                className="flex items-start gap-3 text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 shrink-0 bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] text-xs font-black rounded-full tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="leading-relaxed pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="about-history-heading"
        className="tls-card p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
          <History className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-xs font-extrabold uppercase tracking-[0.12em]">
            Jejak Perkembangan
          </span>
        </div>
        <h2
          id="about-history-heading"
          className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
        >
          Sejarah Singkat
        </h2>
        <div className="max-w-3xl space-y-4">
          {about.history.map((paragraph, index) => (
            <div key={index} className="flex items-start gap-3">
              <span className="mt-1 text-xs font-black uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] shrink-0 tabular-nums">
                0{index + 1}
              </span>
              <p className="text-sm sm:text-base leading-relaxed text-[#5C5C66] dark:text-[#A1A1AA]">
                {paragraph}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-principles-heading" className="space-y-4">
        <div className="border-b border-[#E6E6EA] dark:border-[#27272E] pb-3 flex items-center gap-2">
          <ShieldCheck
            className="w-5 h-5 text-[#5D2BFF] dark:text-[#EEFF73]"
            aria-hidden="true"
          />
          <h2
            id="about-principles-heading"
            className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            Prinsip Jurnalistik
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {about.principles.map((principle, index) => (
            <article
              key={principle.title}
              className="tls-card relative overflow-hidden p-5 space-y-2"
            >
              <span
                aria-hidden="true"
                className="tls-accent-rule absolute top-0 left-0 right-0 h-[2px]"
              />
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] tabular-nums">
                Prinsip 0{index + 1}
              </p>
              <h3 className="font-sans text-lg font-extrabold text-[#0A0A0C] dark:text-[#FFFFFF]">
                {principle.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#5C5C66] dark:text-[#A1A1AA]">
                {principle.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-label="Navigasi Halaman Redaksi Terkait"
        className="tls-panel p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="font-sans text-lg font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Kenali Redaksi &amp; Standar Publikasi YBC
          </h2>
          <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
            Telusuri susunan peran redaksi, pedoman etik, atau hubungi meja
            redaksi kami.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={ROUTES.TIM_REDAKSI}
            className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
          >
            <span>Tim Redaksi</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            to={ROUTES.PEDOMAN_REDAKSI}
            className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <span>Pedoman Redaksi</span>
          </Link>
          <Link
            to={ROUTES.KONTAK}
            className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <span>Kontak</span>
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
