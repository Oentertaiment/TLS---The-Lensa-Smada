import { Link } from 'react-router-dom';
import { Database, Info, Lock, Shield } from 'lucide-react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { editorialService } from '../services/editorialService';
import { getIndonesianMonthName, getIsoYearMonth } from '../utils/date';

function formatPolicyUpdatedDate(isoDate: string): string {
  const ym = getIsoYearMonth(isoDate);
  const dayMatch = /^\d{4}-\d{2}-(\d{2})/.exec(isoDate.trim());
  if (ym && dayMatch && dayMatch[1] !== undefined) {
    const day = Number.parseInt(dayMatch[1], 10);
    const monthName = getIndonesianMonthName(ym.month);
    if (Number.isFinite(day) && monthName) {
      return `${day} ${monthName} ${ym.year}`;
    }
  }
  return isoDate;
}

export function PrivacyPolicyPage() {
  const {
    data: policy,
    isLoading,
    error,
    retry,
  } = useAsyncData((signal) => editorialService.fetchPrivacyPolicy(signal), []);

  useDocumentMeta({
    title: 'Kebijakan Privasi — THE LENSA SMADA (TLS)',
    description:
      policy?.intro ??
      'Penjelasan singkat dan sederhana tentang bagaimana kami menjaga data serta kenyamanan pembaca THE LENSA SMADA.',
    canonicalPath: ROUTES.KEBIJAKAN_PRIVASI,
  });

  if (isLoading && !policy) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Kebijakan Privasi' }]} />
        <LoadingState label="Memuat kebijakan privasi..." rows={5} />
      </PageContainer>
    );
  }

  if (error || !policy) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Kebijakan Privasi' }]} />
        <ErrorState
          title="Gagal Memuat Kebijakan Privasi"
          message={error ?? 'Konten kebijakan privasi tidak tersedia.'}
          onRetry={retry}
        />
      </PageContainer>
    );
  }

  const formattedUpdatedAt = formatPolicyUpdatedDate(policy.updatedAt);
  const showDemoNotice = !apiClient.isRestMode() && Boolean(policy.demoNotice);

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <Breadcrumb items={[{ label: 'Kebijakan Privasi' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 space-y-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            <p className="text-xs font-extrabold uppercase tracking-[0.14em]">
              {policy.subtitle}
            </p>
          </div>
          <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            Pembaruan terakhir:{' '}
            <time
              dateTime={policy.updatedAt}
              className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              {formattedUpdatedAt}
            </time>
          </p>
        </div>

        <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
          {policy.title}
        </h1>

        <p className="max-w-3xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
          {policy.intro}
        </p>

        {showDemoNotice && (
          <aside
            role="note"
            aria-label="Keterangan Kebijakan Privasi Demo"
            className="tls-panel flex items-start gap-2.5 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] px-4 py-3 text-xs sm:text-sm text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            <Info
              className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <p>{policy.demoNotice}</p>
          </aside>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {policy.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`privacy-section-${section.id}`}
              className="scroll-mt-24 tls-card p-6 space-y-2.5"
            >
              <h2
                id={`privacy-section-${section.id}`}
                className="font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
              >
                {section.title}
              </h2>
              <p className="text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <aside
          aria-labelledby="privacy-storage-heading"
          className="lg:col-span-5 space-y-4"
        >
          <section className="tls-panel relative overflow-hidden p-6 space-y-4">
            <span
              aria-hidden="true"
              className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
            />
            <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
              <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-extrabold uppercase tracking-[0.12em]">
                Data yang Tersimpan di Perangkatmu
              </span>
            </div>
            <h2
              id="privacy-storage-heading"
              className="font-sans text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              Kami Hanya Menyimpan Dua Hal Sederhana
            </h2>
            <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
              Supaya pengalaman membaca lebih nyaman, website ini hanya
              menyimpan dua pengaturan berikut di perangkat yang kamu pakai:
            </p>

            <ul className="space-y-3">
              {policy.storageKeys.map((item) => {
                const isTheme = item.key === 'tls_theme';
                const isBookmarks = item.key === 'tls_bookmarks';
                const friendlyTitle = isTheme
                  ? 'Pilihan Tampilan (Terang / Gelap)'
                  : isBookmarks
                    ? 'Artikel yang Kamu Simpan'
                    : item.key;
                const friendlyDesc = isTheme
                  ? 'Mengingat apakah kamu lebih suka tampilan layar terang atau gelap saat membuka website ini lagi.'
                  : isBookmarks
                    ? 'Menyimpan daftar berita yang kamu tandai agar bisa dibaca kembali kapan saja.'
                    : item.purpose;

                return (
                  <li
                    key={item.key}
                    className="tls-card p-4 space-y-1.5 rounded-xl"
                  >
                    <div className="flex items-center gap-2">
                      <Lock
                        className="w-3.5 h-3.5 shrink-0 text-[#5D2BFF] dark:text-[#EEFF73]"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-[#5D2BFF] dark:text-[#EEFF73]">
                        {friendlyTitle}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
                      {friendlyDesc}
                    </p>
                  </li>
                );
              })}
            </ul>

            <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed pt-2 border-t border-[#E6E6EA] dark:border-[#27272E]">
              Data akun jurnalis yang sedang login dijaga dengan aman dan tidak
              disimpan sembarangan di browser.
            </p>
          </section>

          <div className="tls-card p-5 space-y-3">
            <h3 className="font-sans text-base font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
              Pertanyaan Terkait Privasi &amp; Etika
            </h3>
            <p className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
              Lihat standar publikasi kami atau hubungi tim jurnalis untuk
              klarifikasi lebih lanjut.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to={ROUTES.PEDOMAN_REDAKSI}
                className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center px-4 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
              >
                Pedoman Jurnalis
              </Link>
              <Link
                to={ROUTES.KONTAK}
                className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center px-4 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
              >
                Kontak Jurnalis
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
