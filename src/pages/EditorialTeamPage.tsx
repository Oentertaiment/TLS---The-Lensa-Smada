import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Crown,
  Info,
  Mic,
  PenTool,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { EditorialAvatarGroup } from '../components/motion/EditorialAvatarGroup';
import { NumberPopIn } from '../components/motion/NumberPopIn';
import {
  DIVISION_IDS,
  JURNALIS_DIVISIONS_LIST,
  getDivisionMeta,
  resolveMemberDivision,
  resolveMemberPositionLabel,
  type DivisionId,
  type JurnalisDivisionMeta,
} from '../data/divisions';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import { editorialService } from '../services/editorialService';
import { cn } from '../utils/cn';

type DivisionFilterValue = 'Semua' | DivisionId;

const DIVISION_ICONS: Record<DivisionId, LucideIcon> = {
  INTI: Crown,
  DOKUMENTER: Camera,
  EDITOR: PenTool,
  REDAKTUR: BookOpen,
  REPORTER: Mic,
  PEMBINA: ShieldCheck,
};

function isValidDivisionId(value: string | null): value is DivisionId {
  return Boolean(value && DIVISION_IDS.includes(value.toUpperCase() as DivisionId));
}

function DivisionOrnament({ division }: { division: JurnalisDivisionMeta }) {
  switch (division.ornament) {
    case 'rings':
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 opacity-40"
        >
          <span className="tls-div-spin-slow block w-full h-full rounded-full border-2 border-dashed border-[#EEFF73]/50" />
          <span className="absolute inset-6 rounded-full border border-[#EEFF73]/40" />
          <span className="absolute inset-14 rounded-full bg-[#EEFF73]/15 blur-xl" />
        </div>
      );
    case 'viewfinder':
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 opacity-55"
        >
          <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-[#0EA5E9] rounded-tl-md" />
          <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-[#0EA5E9] rounded-tr-md" />
          <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-[#0EA5E9] rounded-bl-md" />
          <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-[#0EA5E9] rounded-br-md" />
          <span className="absolute top-1 right-1 inline-flex items-center gap-1.5 text-[10px] font-black tracking-widest text-[#0EA5E9]">
            <span className="w-2 h-2 rounded-full bg-[#F43F5E] animate-pulse" />
            REC
          </span>
        </div>
      );
    case 'drafting':
      return (
        <div
          aria-hidden="true"
          className="tls-div-drafting pointer-events-none absolute inset-0 opacity-45"
        />
      );
    case 'dotgrid':
      return (
        <div
          aria-hidden="true"
          className="tls-div-dotgrid pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-60"
        />
      );
    case 'broadcast':
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 w-32 h-32"
        >
          <span className="tls-signal-ring absolute inset-0 rounded-full border-2 border-[#F43F5E]/50" />
          <span
            className="tls-signal-ring absolute inset-4 rounded-full border border-[#F43F5E]/60"
            style={{ animationDelay: '0.6s' }}
          />
          <span
            className="tls-signal-ring absolute inset-8 rounded-full border border-[#F43F5E]/70"
            style={{ animationDelay: '1.2s' }}
          />
        </div>
      );
    case 'crest':
    default:
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 w-48 h-48 opacity-35"
        >
          <span className="tls-div-spin-slow block w-full h-full rounded-[32px] border-2 border-[#F59E0B]/50 rotate-12" />
          <span className="absolute inset-8 rounded-full bg-[#F59E0B]/20 blur-xl" />
        </div>
      );
  }
}

export function EditorialTeamPage() {
  useDocumentMeta({
    title: 'Tim Jurnalis — THE LENSA SMADA (TLS)',
    description:
      'Struktur 6 divisi resmi ekstrakurikuler jurnalistik THE LENSA SMADA: INTI, DOKUMENTER, EDITOR, REDAKTUR, REPORTER, dan PEMBINA.',
    canonicalPath: ROUTES.TIM_REDAKSI,
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const initialDivParam = searchParams.get('divisi');
  const initialSelection: DivisionFilterValue = isValidDivisionId(initialDivParam)
    ? (initialDivParam.toUpperCase() as DivisionId)
    : 'Semua';

  const [selectedDivision, setSelectedDivision] =
    useState<DivisionFilterValue>(initialSelection);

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
  const hasDemoMembers =
    !apiClient.isRestMode() || allMembers.some((member) => member.isDemo);

  const membersByDivision = useMemo(() => {
    const map = new Map<DivisionId, typeof allMembers>();
    for (const divId of DIVISION_IDS) {
      map.set(divId, []);
    }
    for (const member of allMembers) {
      const divId = resolveMemberDivision(member);
      const list = map.get(divId) ?? [];
      list.push(member);
      map.set(divId, list);
    }
    return map;
  }, [allMembers]);

  const visibleMembers = useMemo(() => {
    if (selectedDivision === 'Semua') return allMembers;
    return membersByDivision.get(selectedDivision) ?? [];
  }, [allMembers, membersByDivision, selectedDivision]);

  const activeDivisionMeta =
    selectedDivision === 'Semua' ? null : getDivisionMeta(selectedDivision);

  const handleSelectDivision = (value: DivisionFilterValue) => {
    setSelectedDivision(value);
    if (value === 'Semua') {
      searchParams.delete('divisi');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ divisi: value }, { replace: true });
    }
  };

  return (
    <PageContainer className="py-6 sm:py-8 space-y-6">
      <Breadcrumb items={[{ label: 'Tim Jurnalis' }]} />

      {/* Page Hero */}
      <header className="tls-card relative overflow-hidden p-6 sm:p-7 space-y-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
          <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em]">
            Struktur Organisasi • 6 Divisi Resmi
          </p>
        </div>
        <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
          Tim Jurnalis
        </h1>
        <p className="max-w-3xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
          Pilih salah satu dari enam divisi resmi ekstrakurikuler jurnalistik
          THE LENSA SMADA untuk melihat fokus kerja, susunan jabatan, dan
          anggota yang bertugas.
        </p>

        <div className="pt-1">
          <EditorialAvatarGroup
            tone="light"
            maxCount={6}
            members={allMembers}
          />
        </div>

        {hasDemoMembers && allMembers.length > 0 && (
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
              merupakan data awal pratinjau untuk struktur divisi THE LENSA
              SMADA.
            </p>
          </aside>
        )}
      </header>

      {/* Filter Divisi */}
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
            {selectedDivision !== 'Semua'
              ? ` pada divisi ${selectedDivision}`
              : ''}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter divisi tim jurnalis"
          className="flex flex-wrap gap-2"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            aria-pressed={selectedDivision === 'Semua'}
            onClick={() => handleSelectDivision('Semua')}
            className={cn(
              'relative cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider border transition-colors rounded-full',
              selectedDivision === 'Semua'
                ? 'border-[#0A0A0C] text-[#FFFFFF] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
            )}
          >
            {selectedDivision === 'Semua' && (
              <motion.span
                layoutId="team-division-active-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#0A0A0C] dark:bg-[#EEFF73]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Semua</span>
              <span
                className={cn(
                  'text-[11px] font-bold tabular-nums',
                  selectedDivision === 'Semua'
                    ? 'text-[#EEFF73] dark:text-[#0A0A0C]'
                    : 'text-[#5C5C66] dark:text-[#A1A1AA]',
                )}
              >
                ({allMembers.length})
              </span>
            </span>
          </motion.button>

          {JURNALIS_DIVISIONS_LIST.map((div) => {
            const Icon = DIVISION_ICONS[div.id];
            const count = membersByDivision.get(div.id)?.length ?? 0;
            const isSelected = selectedDivision === div.id;
            return (
              <motion.button
                key={div.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                aria-pressed={isSelected}
                onClick={() => handleSelectDivision(div.id)}
                className={cn(
                  'relative cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[44px] text-xs font-extrabold uppercase tracking-wider border transition-colors rounded-full',
                  isSelected
                    ? cn(div.badgeTextClass, div.borderActiveClass, 'shadow-md')
                    : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="team-division-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={cn('absolute inset-0 rounded-full', div.badgeBgClass)}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{div.name}</span>
                  <span
                    className={cn(
                      'text-[11px] font-bold tabular-nums',
                      isSelected
                        ? 'opacity-80'
                        : 'text-[#5C5C66] dark:text-[#A1A1AA]',
                    )}
                  >
                    ({count})
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {error ? (
        <ErrorState
          title="Gagal Memuat Tim Jurnalis"
          message={error}
          onRetry={retry}
        />
      ) : isLoading && !teamData ? (
        <LoadingState label="Memuat struktur divisi jurnalis..." rows={4} />
      ) : (
        <>
          {/* Animated Division Spotlight Banner (when a specific division is active) */}
          <AnimatePresence mode="wait">
          {activeDivisionMeta && (() => {
            const ActiveIcon = DIVISION_ICONS[activeDivisionMeta.id];
            return (
              <motion.section
                key={activeDivisionMeta.id}
                initial={{ opacity: 0, y: 14, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                aria-labelledby="active-division-heading"
                className="relative overflow-hidden rounded-3xl bg-[#0A0A0C] text-[#FFFFFF] border border-white/15 p-6 sm:p-8 shadow-xl"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-0 left-0 right-0 h-[4px]',
                    activeDivisionMeta.badgeBgClass,
                  )}
                />
                <div
                  aria-hidden="true"
                  className={cn(
                    'tls-float-slow pointer-events-none absolute -top-20 -left-16 w-64 h-64 rounded-full blur-3xl',
                    activeDivisionMeta.glowClass,
                  )}
                />
                <DivisionOrnament division={activeDivisionMeta} />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-6">
                  {/* Animated Icon Emblem */}
                  <div
                    className={cn(
                      'tls-div-float w-20 h-20 sm:w-24 sm:h-24 rounded-3xl flex items-center justify-center shrink-0 shadow-2xl border-2 border-white/20',
                      activeDivisionMeta.badgeBgClass,
                      activeDivisionMeta.badgeTextClass,
                    )}
                  >
                    <ActiveIcon
                      className="w-10 h-10 sm:w-12 sm:h-12"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Division Info — Jabatan strictly on its own separated row below! */}
                  <div className="space-y-4 min-w-0 flex-1">
                    <div className="space-y-1">
                      <p
                        className="text-xs font-extrabold uppercase tracking-[0.16em]"
                        style={{ color: activeDivisionMeta.accentHex }}
                      >
                        {activeDivisionMeta.tagline}
                      </p>
                      <h2
                        id="active-division-heading"
                        className="font-sans text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#FFFFFF]"
                      >
                        Divisi {activeDivisionMeta.name}
                      </h2>
                    </div>

                    <p className="max-w-2xl text-sm text-white/80 leading-relaxed">
                      {activeDivisionMeta.description}
                    </p>

                    {/* Separated Jabatan Row (never inline with division name) */}
                    <div className="pt-3 border-t border-white/15 space-y-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#A1A1AA]">
                        Susunan Jabatan
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {activeDivisionMeta.positions.map((pos) => (
                          <li
                            key={pos.title}
                            className={cn(
                              'px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border',
                              pos.tier === 'lead'
                                ? cn(
                                    activeDivisionMeta.badgeBgClass,
                                    activeDivisionMeta.badgeTextClass,
                                    'border-transparent',
                                  )
                                : 'bg-[#141418] text-[#FFFFFF] border-white/20',
                            )}
                          >
                            {pos.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.section>
            );
          })()}
          </AnimatePresence>

          {/* 6 Division Cards Grid when viewing "Semua" */}
          {selectedDivision === 'Semua' && (
            <section
              aria-label="Daftar 6 Divisi Resmi THE LENSA SMADA"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {JURNALIS_DIVISIONS_LIST.map((div) => {
                const DivIcon = DIVISION_ICONS[div.id];
                const count = membersByDivision.get(div.id)?.length ?? 0;
                return (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => handleSelectDivision(div.id)}
                    className="group tls-card-lift cursor-pointer relative text-left overflow-hidden rounded-3xl bg-[#0A0A0C] text-[#FFFFFF] border border-white/15 hover:border-white/40 p-5 sm:p-6 flex flex-col gap-4 transition-all"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-0 left-0 right-0 h-[3px]',
                        div.badgeBgClass,
                      )}
                    />
                    <div
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full blur-2xl opacity-50 group-hover:opacity-90 transition-opacity',
                        div.glowClass,
                      )}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          'w-12 h-12 rounded-2xl inline-flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3',
                          div.badgeBgClass,
                          div.badgeTextClass,
                        )}
                      >
                        <DivIcon className="w-6 h-6" aria-hidden="true" />
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#141418] border border-white/15 text-[10px] font-extrabold uppercase tracking-wider text-white/80 tabular-nums">
                        {count} Anggota
                      </span>
                    </div>

                    {/* Division Name (separate line from Jabatan!) */}
                    <div className="relative z-10 space-y-1">
                      <h2 className="font-sans text-xl sm:text-2xl font-black uppercase tracking-tight text-[#FFFFFF]">
                        {div.name}
                      </h2>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed">
                        {div.tagline}
                      </p>
                    </div>

                    {/* Jabatan List stacked on its own section */}
                    <div className="relative z-10 mt-auto pt-3 border-t border-white/12 space-y-2 w-full">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A1A1AA]">
                        Jabatan
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {div.positions.map((pos) => (
                          <span
                            key={pos.title}
                            className="px-2.5 py-1 rounded-full bg-[#141418] border border-white/15 text-[10px] font-bold uppercase tracking-wider text-white/90"
                          >
                            {pos.title}
                          </span>
                        ))}
                      </div>
                      <span
                        className="inline-flex items-center gap-1.5 pt-2 text-[11px] font-extrabold uppercase tracking-wider"
                        style={{ color: div.accentHex }}
                      >
                        <span>Lihat Divisi</span>
                        <ArrowRight
                          className="tls-arrow-nudge w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </button>
                );
              })}
            </section>
          )}

          {/* Member Cards (or clean subtle notice when DB has 0 members for the division) */}
          {visibleMembers.length === 0 ? (
            <section
              aria-label="Status Daftar Anggota"
              className="tls-panel relative overflow-hidden p-6 sm:p-8 text-center space-y-3"
            >
              <p className="text-sm sm:text-base font-extrabold text-[#0A0A0C] dark:text-[#FFFFFF]">
                {selectedDivision === 'Semua'
                  ? 'Daftar anggota belum ditambahkan ke sistem.'
                  : `Belum ada anggota terdaftar di Divisi ${selectedDivision}.`}
              </p>
              <p className="text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] max-w-lg mx-auto">
                Struktur divisi dan jabatan sudah aktif. Anggota akan tampil di
                sini setelah profil ditambahkan melalui panel Jurnalis (CMS).
              </p>
              {selectedDivision !== 'Semua' && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => handleSelectDivision('Semua')}
                    className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider"
                  >
                    Tampilkan Semua Divisi
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section
              aria-label="Daftar Anggota Tim Jurnalis"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {visibleMembers.map((member) => {
                const divId = resolveMemberDivision(member);
                const divMeta = getDivisionMeta(divId);
                const DivIcon = DIVISION_ICONS[divId];
                const positionLabel = resolveMemberPositionLabel(member);

                return (
                  <article
                    key={member.id}
                    className="group tls-card tls-card-lift relative flex flex-col overflow-hidden"
                  >
                    <span
                      aria-hidden="true"
                      className={cn('h-[3px] w-full shrink-0', divMeta.badgeBgClass)}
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
                      <div className="flex items-start justify-between gap-2">
                        {/* Divisi and Jabatan strictly on separate lines! */}
                        <div className="space-y-1.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full',
                              divMeta.badgeBgClass,
                              divMeta.badgeTextClass,
                            )}
                          >
                            <DivIcon className="w-3 h-3" aria-hidden="true" />
                            <span>Divisi {divMeta.name}</span>
                          </span>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                            Jabatan: {positionLabel}
                          </p>
                        </div>

                        {member.isDemo && (
                          <span className="inline-block px-2.5 py-0.5 border border-[#E6E6EA] dark:border-[#27272E] bg-[#F4F4F6] dark:bg-[#0A0A0C] text-[10px] font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] rounded-full shrink-0">
                            Demo
                          </span>
                        )}
                      </div>

                      <h2 className="font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
                        {member.name}
                      </h2>

                      <p className="text-xs sm:text-sm font-medium text-[#0A0A0C] dark:text-white/90 leading-relaxed">
                        {member.roleDescription}
                      </p>

                      <p className="mt-auto pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] text-xs sm:text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
                        {member.bio}
                      </p>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </PageContainer>
  );
}
