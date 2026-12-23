import { useMemo, useState } from 'react';
import { Info, Users } from 'lucide-react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { EditorialAvatarGroup } from '../components/motion/EditorialAvatarGroup';
import { NumberPopIn } from '../components/motion/NumberPopIn';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { editorialService } from '../services/editorialService';
import type { EditorialRole } from '../types/editorial';
import { cn } from '../utils/cn';

type RoleFilterValue = 'Semua' | EditorialRole;

export function EditorialTeamPage() {
  useDocumentMeta({
    title: 'Tim Jurnalis — THE LENSA SMADA (TLS)',
    description:
      'Susunan kepengurusan dan profil delapan peran tim jurnalis ekstrakurikuler jurnalistik THE LENSA SMADA.',
    canonicalPath: ROUTES.TIM_REDAKSI,
  });

  const {
    data: teamData,
    isLoading,
    error,
    retry,
  } = useAsyncData(
    (signal) => editorialService.fetchEditorialTeam(undefined, signal),
    [],
  );

  const allMembers = useMemo(() => teamData ?? [], [teamData]);
  const roleOrder = useMemo(() => editorialService.getEditorialRoleOrder(), []);
  const [selectedRole, setSelectedRole] = useState<RoleFilterValue>('Semua');

  const hasDemoMembers =
    !apiClient.isRestMode() || allMembers.some((member) => member.isDemo);

  const roleCounts = useMemo(() => {
    const counts = new Map<EditorialRole, number>();
    for (const member of allMembers) {
      counts.set(member.role, (counts.get(member.role) ?? 0) + 1);
    }
    return counts;
  }, [allMembers]);

  const visibleMembers = useMemo(() => {
    if (selectedRole === 'Semua') {
      return allMembers;
    }
    return allMembers.filter((member) => member.role === selectedRole);
  }, [allMembers, selectedRole]);

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Tim Jurnalis' }]} />

      <header className="tls-card relative overflow-hidden p-6 sm:p-7 space-y-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
          <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em]">
            Struktur Organisasi
          </p>
        </div>
        <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
          Tim Jurnalis
        </h1>
        <p className="max-w-3xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
          Susunan delapan peran jurnalis ekstrakurikuler jurnalistik THE LENSA
          SMADA: Pemimpin Ekskul Jurnalistik, Redaktur, Editor, Reporter,
          Fotografer, Videografer, Desainer, dan Anggota tim.
        </p>

        <div className="pt-1">
          <EditorialAvatarGroup
            tone="light"
            maxCount={6}
            members={allMembers}
          />
        </div>

        {hasDemoMembers && (
          <aside
            role="note"
            aria-label="Keterangan Profil Demo"
            className="tls-panel flex items-start gap-2.5 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] px-4 py-3 text-xs sm:text-sm text-[#0A0A0C] dark:text-[#FFFFFF]"
          >
            <Info
              className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <p>
              <strong>Catatan Profil Sampel:</strong> Profil bertanda demo
              merupakan data awal redaksi untuk pratinjau struktur 8 peran THE
              LENSA SMADA.
            </p>
          </aside>
        )}
      </header>

      {error ? (
        <ErrorState
          title="Gagal Memuat Tim Jurnalis"
          message={error}
          onRetry={retry}
        />
      ) : isLoading && !teamData ? (
        <LoadingState label="Memuat struktur tim jurnalis..." rows={4} />
      ) : (
        <>
          <section
            aria-labelledby="team-filter-heading"
            className="tls-panel p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2
                id="team-filter-heading"
                className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                Filter Divisi Jurnalis
              </h2>
              <p
                aria-live="polite"
                className="text-xs sm:text-sm font-medium text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                Menampilkan{' '}
                <span className="font-extrabold text-[#0A0A0C] dark:text-[#FFFFFF] tabular-nums">
                  <NumberPopIn value={visibleMembers.length} />
                </span>{' '}
                anggota jurnalis
                {selectedRole !== 'Semua' ? ` untuk peran ${selectedRole}` : ''}
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter divisi tim jurnalis"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                aria-pressed={selectedRole === 'Semua'}
                onClick={() => setSelectedRole('Semua')}
                className={cn(
                  'tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider border transition-all rounded-full',
                  selectedRole === 'Semua'
                    ? 'bg-[#0A0A0C] border-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                    : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                )}
              >
                <span>Semua</span>
                <span
                  className={cn(
                    'text-[11px] font-bold tabular-nums',
                    selectedRole === 'Semua'
                      ? 'text-[#EEFF73] dark:text-[#0A0A0C]'
                      : 'text-[#5C5C66] dark:text-[#A1A1AA]',
                  )}
                >
                  ({allMembers.length})
                </span>
              </button>

              {roleOrder.map((role) => {
                const count = roleCounts.get(role) ?? 0;
                const isSelected = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedRole(role)}
                    className={cn(
                      'tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-bold border transition-all rounded-full',
                      isSelected
                        ? 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                        : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                    )}
                  >
                    <span>{role}</span>
                    <span
                      className={cn(
                        'text-[11px] tabular-nums',
                        isSelected
                          ? 'text-white/90 dark:text-[#0A0A0C]'
                          : 'text-[#5C5C66] dark:text-[#A1A1AA]',
                      )}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {visibleMembers.length === 0 ? (
            <EmptyState
              title="Tidak Ada Anggota pada Peran Ini"
              description="Belum ada anggota redaksi yang cocok dengan filter peran yang dipilih."
              actionLabel="Tampilkan Semua Peran"
              onAction={() => setSelectedRole('Semua')}
            />
          ) : (
            <section
              aria-label="Daftar Anggota Tim Jurnalis"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {visibleMembers.map((member) => (
                <article
                  key={member.id}
                  className="group tls-card tls-card-lift relative flex flex-col overflow-hidden"
                >
                  <span
                    aria-hidden="true"
                    className="tls-accent-rule h-[3px] w-full shrink-0"
                  />
                  <div className="bg-[#F4F4F6] dark:bg-[#0A0A0C] border-b border-[#E6E6EA] dark:border-[#27272E] overflow-hidden">
                    <img
                      src={member.photoUrl}
                      alt={member.photoAlt}
                      width={400}
                      height={400}
                      className="tls-img-zoom w-full aspect-square object-cover block"
                    />
                  </div>

                  <div className="flex-1 p-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-block px-3 py-1 bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] text-[10px] font-black uppercase tracking-wider rounded-full">
                        {member.role}
                      </span>
                      {member.isDemo && (
                        <span className="inline-block px-2.5 py-0.5 border border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C] text-[10px] font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] rounded-full">
                          Profil Demo
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
                        {member.name}
                      </h2>
                      <p className="mt-0.5 text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                        {member.division}
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm font-medium text-[#0A0A0C] dark:text-white/90 leading-relaxed">
                      {member.roleDescription}
                    </p>

                    <p className="mt-auto pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
                      {member.bio}
                    </p>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </PageContainer>
  );
}
