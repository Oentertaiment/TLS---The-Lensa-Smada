import { Link } from 'react-router-dom';
import { ArrowLeft, FileSearch, Newspaper } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { ROUTES } from '../data/navigation';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function NotFoundPage() {
  useDocumentMeta({
    title: 'Halaman Tidak Ditemukan — Youth Broadcasting Corporation (YBC)',
    description:
      'Halaman yang Anda cari tidak tersedia di portal Youth Broadcasting Corporation.',
    canonicalPath: '/404',
    noindex: true,
  });

  return (
    <PageContainer className="py-12 sm:py-16">
      <section
        aria-labelledby="not-found-heading"
        className="tls-card relative overflow-hidden max-w-xl mx-auto p-6 sm:p-10 text-center space-y-5"
      >
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="mx-auto w-12 h-12 inline-flex items-center justify-center bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-[#5D2BFF] dark:text-[#EEFF73] rounded-2xl">
          <FileSearch className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Kesalahan 404
          </p>
          <h1
            id="not-found-heading"
            className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
            Maaf, alamat halaman yang Anda tuju tidak tersedia atau telah
            dipindahkan. Anda dapat kembali ke beranda atau menelusuri kabar
            terbaru di rubrik Berita.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={ROUTES.HOME}
            className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Homepage</span>
          </Link>
          <Link
            to={ROUTES.BERITA}
            className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
          >
            <Newspaper className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]" aria-hidden="true" />
            <span>Berita</span>
          </Link>
        </div>

        <nav
          aria-label="Tautan Pemulihan Halaman"
          className="pt-4 border-t border-[#E6E6EA] dark:border-[#27272E] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]"
        >
          <Link
            to={ROUTES.ARSIP}
            className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] underline-offset-4 hover:underline"
          >
            Arsip Digital
          </Link>
          <Link
            to={ROUTES.SEARCH}
            className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] underline-offset-4 hover:underline"
          >
            Cari Artikel
          </Link>
          <Link
            to={ROUTES.KONTAK}
            className="hover:text-[#5D2BFF] dark:hover:text-[#EEFF73] underline-offset-4 hover:underline"
          >
            Kontak Jurnalis
          </Link>
        </nav>
      </section>
    </PageContainer>
  );
}
