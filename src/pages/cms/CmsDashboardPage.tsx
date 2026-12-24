import { Link } from 'react-router-dom';
import {
  Archive,
  CheckCircle2,
  Clock3,
  FileEdit,
  FilePlus2,
  Film,
  Inbox,
  Image as ImageIcon,
  ArrowRight,
} from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../data/navigation';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { adminService } from '../../services/adminService';
import type { ArticleStatus } from '../../types/editorial';
import { formatShortIndonesianDate } from '../../utils/date';

const STATUS_BADGE: Record<ArticleStatus, string> = {
  DRAFT: 'bg-[#F4F4F6] text-[#5C5C66] dark:bg-[#27272E] dark:text-[#D1D1D9]',
  IN_REVIEW:
    'bg-[#FEF3C7] text-[#92400E] dark:bg-[#451A03] dark:text-[#FDE68A]',
  PUBLISHED:
    'bg-[#DCFCE7] text-[#166534] dark:bg-[#143321] dark:text-[#86EFAC]',
  ARCHIVED:
    'bg-[#E5E7EB] text-[#374151] dark:bg-[#1F2937] dark:text-[#9CA3AF]',
};

export function CmsDashboardPage() {
  const { user } = useAuth();
  const isEditorOrAdmin =
    user?.accessLevel === 'SUPER_ADMIN' || user?.accessLevel === 'EDITOR';

  useDocumentMeta({
    title: 'Ringkasan Ruang Web — Youth Broadcasting Corporation (YBC)',
    description: 'Dasbor ringkasan pengelolaan website Youth Broadcasting Corporation.',
    canonicalPath: ROUTES.REDAKSI,
  });

  const { data, isLoading, error, retry } = useAsyncData(
    async (signal) => {
      // Jalankan secara bertahap (sequential) agar tidak membanjiri
      // pool koneksi serverless Supabase & tetap tangguh jika salah satu metrik gagal.
      const safeTotal = async (
        run: () => Promise<{ meta: { total: number } }>,
      ): Promise<number> => {
        const result = await run();
        return result.meta.total;
      };

      const errors: string[] = [];
      const tryRun = async <T,>(
        label: string,
        run: () => Promise<T>,
        fallback: T,
      ): Promise<T> => {
        try {
          return await run();
        } catch (err) {
          errors.push(
            `${label}: ${err instanceof Error ? err.message : 'gagal dimuat'}`,
          );
          return fallback;
        }
      };

      const draftCount = await tryRun(
        'Draft',
        () =>
          safeTotal(() =>
            adminService.listAdminArticles({ status: 'DRAFT', limit: 1 }, signal),
          ),
        0,
      );
      const reviewCount = await tryRun(
        'Review',
        () =>
          safeTotal(() =>
            adminService.listAdminArticles(
              { status: 'IN_REVIEW', limit: 1 },
              signal,
            ),
          ),
        0,
      );
      const publishedCount = await tryRun(
        'Terbit',
        () =>
          safeTotal(() =>
            adminService.listAdminArticles(
              { status: 'PUBLISHED', limit: 1 },
              signal,
            ),
          ),
        0,
      );
      const archivedCount = await tryRun(
        'Arsip',
        () =>
          safeTotal(() =>
            adminService.listAdminArticles(
              { status: 'ARCHIVED', limit: 1 },
              signal,
            ),
          ),
        0,
      );
      const recentRes = await tryRun(
        'Naskah Terbaru',
        () => adminService.listAdminArticles({ page: 1, limit: 6 }, signal),
        { items: [], meta: { page: 1, limit: 6, total: 0, totalPages: 1 } },
      );
      const multimediaCount = await tryRun(
        'Multimedia',
        () =>
          safeTotal(() =>
            adminService.listAdminMultimedia({ limit: 1 }, signal),
          ),
        0,
      );
      const mediaCount = await tryRun(
        'Pustaka Media',
        () =>
          safeTotal(() => adminService.listMediaAssets({ limit: 1 }, signal)),
        0,
      );
      const newMessages = isEditorOrAdmin
        ? await tryRun(
            'Pesan Masuk',
            () =>
              safeTotal(() =>
                adminService.listAdminContactMessages(
                  { status: 'NEW', limit: 1 },
                  signal,
                ),
              ),
            0,
          )
        : null;

      // Hanya tampilkan error penuh jika semua panggilan utama gagal.
      if (errors.length >= (isEditorOrAdmin ? 8 : 7)) {
        throw new Error(errors[0] ?? 'Terjadi kesalahan saat memuat dasbor.');
      }

      return {
        counts: {
          DRAFT: draftCount,
          IN_REVIEW: reviewCount,
          PUBLISHED: publishedCount,
          ARCHIVED: archivedCount,
          multimedia: multimediaCount,
          media: mediaCount,
          newMessages,
        },
        recentArticles: recentRes.items,
        partialWarning: errors.length > 0 ? errors.join(' • ') : null,
      };
    },
    [isEditorOrAdmin],
    { pollIntervalMs: 60_000 },
  );

  return (
    <div className="space-y-6">
      <header className="tls-card relative overflow-hidden p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Ruang Web •{' '}
            {user?.editorialRole === 'Pemimpin Ekskul Jurnalistik'
              ? 'Pengelola Web'
              : user?.editorialRole}
          </p>
          <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Halo, {user?.displayName}
          </h1>
          <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
            {isEditorOrAdmin
              ? 'Pantau seluruh naskah, antrean tinjauan, galeri multimedia, dan pesan masuk pembaca.'
              : 'Kelola naskah draft Anda, unggah foto liputan, dan ajukan artikel untuk ditinjau editor.'}
          </p>
        </div>

        <Link
          to={`${ROUTES.REDAKSI_ARTIKEL}?baru=1`}
          className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider shrink-0"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          <span>Tulis Artikel Baru</span>
        </Link>
      </header>

      {error ? (
        <ErrorState
          title="Gagal Memuat Ringkasan Website"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading || !data ? (
        <LoadingState label="Memuat ringkasan statistik website..." rows={4} />
      ) : (
        <>
          <section
            aria-label="Statistik Artikel dan Website"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="tls-card p-5 space-y-2">
              <div className="flex items-center justify-between text-[#5C5C66] dark:text-[#A1A1AA]">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">
                  Draft
                </span>
                <FileEdit className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]" />
              </div>
              <p className="text-3xl font-black tabular-nums">
                {data.counts.DRAFT}
              </p>
            </div>

            <div className="tls-card p-5 space-y-2">
              <div className="flex items-center justify-between text-[#5C5C66] dark:text-[#A1A1AA]">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">
                  Menunggu Review
                </span>
                <Clock3 className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
              </div>
              <p className="text-3xl font-black tabular-nums">
                {data.counts.IN_REVIEW}
              </p>
            </div>

            <div className="tls-card p-5 space-y-2">
              <div className="flex items-center justify-between text-[#5C5C66] dark:text-[#A1A1AA]">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">
                  Terbit
                </span>
                <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#86EFAC]" />
              </div>
              <p className="text-3xl font-black tabular-nums">
                {data.counts.PUBLISHED}
              </p>
            </div>

            <div className="tls-card p-5 space-y-2">
              <div className="flex items-center justify-between text-[#5C5C66] dark:text-[#A1A1AA]">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">
                  Diarsipkan
                </span>
                <Archive className="w-4 h-4 text-[#5C5C66] dark:text-[#A1A1AA]" />
              </div>
              <p className="text-3xl font-black tabular-nums">
                {data.counts.ARCHIVED}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to={ROUTES.REDAKSI_MULTIMEDIA}
              className="tls-card tls-card-lift p-5 flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                  Galeri Multimedia
                </p>
                <p className="text-2xl font-black tabular-nums">
                  {data.counts.multimedia}{' '}
                  <span className="text-xs font-bold text-[#5C5C66] dark:text-[#A1A1AA]">
                    item
                  </span>
                </p>
              </div>
              <Film className="w-6 h-6 text-[#5D2BFF] dark:text-[#EEFF73]" />
            </Link>

            <Link
              to={ROUTES.REDAKSI_MEDIA}
              className="tls-card tls-card-lift p-5 flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                  Pustaka Media
                </p>
                <p className="text-2xl font-black tabular-nums">
                  {data.counts.media}{' '}
                  <span className="text-xs font-bold text-[#5C5C66] dark:text-[#A1A1AA]">
                    aset
                  </span>
                </p>
              </div>
              <ImageIcon className="w-6 h-6 text-[#5D2BFF] dark:text-[#EEFF73]" />
            </Link>

            {isEditorOrAdmin && data.counts.newMessages !== null && (
              <Link
                to={ROUTES.REDAKSI_PESAN}
                className="tls-card tls-card-lift p-5 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                    Pesan Kontak Baru
                  </p>
                  <p className="text-2xl font-black tabular-nums">
                    {data.counts.newMessages}{' '}
                    <span className="text-xs font-bold text-[#5C5C66] dark:text-[#A1A1AA]">
                      NEW
                    </span>
                  </p>
                </div>
                <Inbox className="w-6 h-6 text-[#5D2BFF] dark:text-[#EEFF73]" />
              </Link>
            )}
          </section>

          <section className="tls-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E6E6EA] dark:border-[#27272E] flex items-center justify-between gap-3">
              <h2 className="font-sans text-base font-black uppercase">
                Naskah Terbaru
              </h2>
              <Link
                to={ROUTES.REDAKSI_ARTIKEL}
                className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] hover:underline"
              >
                <span>Kelola Semua</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {data.recentArticles.length === 0 ? (
              <p className="p-6 text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
                Belum ada artikel yang tercatat. Klik tombol &ldquo;Tulis Artikel
                Baru&rdquo; untuk memulai.
              </p>
            ) : (
              <ul className="divide-y divide-[#E6E6EA] dark:divide-[#27272E]">
                {data.recentArticles.map((art) => (
                  <li
                    key={art.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${STATUS_BADGE[art.status]}`}
                        >
                          {art.status}
                        </span>
                        <span className="text-xs font-bold text-[#5D2BFF] dark:text-[#EEFF73]">
                          {art.category}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold truncate max-w-xl">
                        {art.title}
                      </p>
                      <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
                        {art.authorName} •{' '}
                        {formatShortIndonesianDate(
                          art.updatedAt ?? art.publishedAt,
                        )}
                      </p>
                    </div>
                    <Link
                      to={ROUTES.REDAKSI_ARTIKEL}
                      className="text-xs font-bold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73] hover:underline"
                    >
                      Buka
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
