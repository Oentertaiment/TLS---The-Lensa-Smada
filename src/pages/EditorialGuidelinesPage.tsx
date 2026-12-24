import { Link } from 'react-router-dom';
import { ArrowRight, BookMarked, Check, Info, Scale } from 'lucide-react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { editorialService } from '../services/editorialService';

export function EditorialGuidelinesPage() {
  const {
    data: guidelines,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) => editorialService.fetchEditorialGuidelines(signal),
    [],
  );

  useDocumentMeta({
    title: 'Pedoman Redaksi — Youth Broadcasting Corporation (YBC)',
    description:
      guidelines?.intro ??
      'Kode etik jurnalistik sekolah dan standar publikasi Youth Broadcasting Corporation (YBC).',
    canonicalPath: ROUTES.PEDOMAN_REDAKSI,
  });

  if (isLoading && !guidelines) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Pedoman Redaksi' }]} />
        <LoadingState label="Memuat pedoman redaksi..." rows={5} />
      </PageContainer>
    );
  }

  if (error || !guidelines) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Pedoman Redaksi' }]} />
        <ErrorState
          title="Gagal Memuat Pedoman Redaksi"
          message={error ?? 'Konten pedoman redaksi tidak tersedia.'}
          onRetry={retry}
        />
      </PageContainer>
    );
  }

  const showDemoNotice =
    !apiClient.isRestMode() && Boolean(guidelines.demoNotice);

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <Breadcrumb items={[{ label: 'Pedoman Redaksi' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 space-y-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
          <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em]">
            {guidelines.subtitle}
          </p>
        </div>

        <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
          {guidelines.title}
        </h1>

        <p className="max-w-3xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
          {guidelines.intro}
        </p>

        {showDemoNotice && (
          <aside
            role="note"
            aria-label="Keterangan Pedoman Redaksi Demo"
            className="tls-panel flex items-start gap-2.5 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] px-4 py-3 text-xs sm:text-sm text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            <Info
              className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <p>{guidelines.demoNotice}</p>
          </aside>
        )}
      </header>

      <nav
        aria-label="Daftar Bagian Pedoman Redaksi"
        className="tls-panel p-5 space-y-3"
      >
        <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
          <BookMarked className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="text-xs font-extrabold uppercase tracking-[0.12em]">
            Navigasi Cepat Standar Redaksi
          </p>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {guidelines.sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="tls-btn-outline tls-pressable cursor-pointer flex items-center justify-between gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold rounded-xl bg-[#FFFFFF] dark:bg-[#0A0A0C]"
              >
                <span>{section.title}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-5">
        {guidelines.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`guideline-heading-${section.id}`}
            className="scroll-mt-24 tls-card relative overflow-hidden p-6 sm:p-7 space-y-4"
          >
            <span
              aria-hidden="true"
              className="tls-accent-rule absolute top-0 left-0 right-0 h-[2px]"
            />
            <h2
              id={`guideline-heading-${section.id}`}
              className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              {section.title}
            </h2>
            <ul className="space-y-3">
              {section.points.map((point, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex items-center justify-center w-5 h-5 shrink-0 bg-[#5D2BFF] dark:bg-[#EEFF73] text-[#FFFFFF] dark:text-[#0A0A0C] rounded-full"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section
        aria-labelledby="guidelines-cta-heading"
        className="tls-panel border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="space-y-1 max-w-2xl">
          <h2
            id="guidelines-cta-heading"
            className="font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            Hak Jawab, Koreksi Berita &amp; Kontribusi Siswa
          </h2>
          <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
            Pembaca, narasumber, dan kontributor siswa dapat mengajukan hak
            jawab, permohonan ralat, maupun usulan naskah melalui kanal kontak
            jurnalis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to={ROUTES.KONTAK}
            className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
          >
            <span>Ajukan Hak Jawab atau Koreksi</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            to={ROUTES.TIM_REDAKSI}
            className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
          >
            <span>Lihat Tim Jurnalis</span>
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
