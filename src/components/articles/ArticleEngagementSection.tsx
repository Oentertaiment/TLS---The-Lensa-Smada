import { useState, type FormEvent } from 'react';
import {
  Award,
  Lightbulb,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { articleService } from '../../services/articleService';
import type { ReactionKind } from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatIndonesianDate } from '../../utils/date';
import { ButtonToProgress } from '../motion/ButtonToProgress';
import { LiquidHeartButton } from '../motion/LiquidHeartButton';

const REACTION_OPTIONS: ReadonlyArray<{
  kind: ReactionKind;
  label: string;
  icon: typeof Sparkles;
}> = [
  { kind: 'INSPIRATIF', label: 'Inspiratif', icon: Sparkles },
  { kind: 'BANGGA', label: 'Bangga', icon: Award },
  { kind: 'INFORMATIF', label: 'Informatif', icon: Lightbulb },
];

export interface ArticleEngagementSectionProps {
  slug: string;
}

export function ArticleEngagementSection({
  slug,
}: ArticleEngagementSectionProps) {
  const { showToast } = useToast();
  const {
    data: engagement,
    isLoading,
    setData,
  } = useAsyncData(
    (signal) => articleService.fetchArticleEngagement(slug, signal),
    [slug],
  );

  const [pendingKind, setPendingKind] = useState<ReactionKind | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [authorLabel, setAuthorLabel] = useState('');
  const [body, setBody] = useState('');
  const [website, setWebsite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitDone, setSubmitDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleToggleReaction = async (kind: ReactionKind) => {
    if (pendingKind) return;
    setPendingKind(kind);
    try {
      const updated = await articleService.toggleArticleReaction(slug, kind);
      setData(updated);
    } catch {
      showToast({
        tone: 'error',
        title: 'Gagal Mengirim Reaksi',
        description: 'Silakan coba beberapa saat lagi.',
      });
    } finally {
      setPendingKind(null);
    }
  };

  const handleSubmitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const trimmedName = authorName.trim();
    const trimmedBody = body.trim();
    if (trimmedName.length < 2) {
      setFormError('Nama pengirim minimal 2 karakter.');
      return;
    }
    if (trimmedBody.length < 3) {
      setFormError('Tanggapan minimal 3 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await articleService.submitArticleComment(slug, {
        authorName: trimmedName,
        authorLabel: authorLabel.trim() || undefined,
        body: trimmedBody,
        website: website || undefined,
      });

      setData((prev) => {
        const base = prev ?? {
          reactions: { INSPIRATIF: 0, BANGGA: 0, INFORMATIF: 0 },
          activeReactions: [],
          comments: [],
          totalComments: 0,
        };
        return {
          ...base,
          comments: [result.comment, ...base.comments],
          totalComments: result.totalComments,
        };
      });

      setBody('');
      setSubmitDone(true);
      window.setTimeout(() => setSubmitDone(false), 1600);
      showToast({
        tone: 'success',
        title: 'Tanggapan Terkirim',
        description: 'Terima kasih atas partisipasi Anda di ruang diskusi TLS.',
      });
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim tanggapan. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const reactions = engagement?.reactions ?? {
    INSPIRATIF: 0,
    BANGGA: 0,
    INFORMATIF: 0,
  };
  const activeReactions = new Set(engagement?.activeReactions ?? []);
  const comments = engagement?.comments ?? [];
  const totalComments = engagement?.totalComments ?? comments.length;

  return (
    <section
      aria-labelledby="article-engagement-heading"
      className="pt-6 border-t border-[#E6E6EA] dark:border-[#27272E] space-y-6"
    >
      {/* Quick Reactions */}
      <div className="tls-panel p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="article-engagement-heading"
            className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]"
          >
            Reaksi Pembaca
          </h2>
          <span className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            Pilih reaksi Anda tanpa perlu login
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {REACTION_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = activeReactions.has(option.kind);
            const count = reactions[option.kind] ?? 0;
            const busy = pendingKind === option.kind;
            if (option.kind === 'INSPIRATIF') {
              return (
                <LiquidHeartButton
                  key={option.kind}
                  liked={active}
                  count={busy ? undefined : count}
                  disabled={Boolean(pendingKind)}
                  label={option.label}
                  onToggle={() => void handleToggleReaction(option.kind)}
                />
              );
            }
            return (
              <button
                key={option.kind}
                type="button"
                disabled={Boolean(pendingKind)}
                onClick={() => void handleToggleReaction(option.kind)}
                aria-pressed={active}
                className={cn(
                  'tls-pressable cursor-pointer inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-full text-xs font-extrabold border transition-all',
                  active
                    ? 'bg-[#5D2BFF] border-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:border-[#EEFF73] dark:text-[#0A0A0C]'
                    : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border-[#E6E6EA] dark:border-[#27272E] text-[#0A0A0C] dark:text-[#FFFFFF] hover:border-[#5D2BFF] dark:hover:border-[#EEFF73]',
                )}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{option.label}</span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[11px] tabular-nums',
                    active
                      ? 'bg-black/20 text-current'
                      : 'bg-[#F4F4F6] dark:bg-[#1A1A20] text-[#5C5C66] dark:text-[#A1A1AA]',
                  )}
                >
                  {busy ? '...' : count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Comments / Tanggapan */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 font-sans text-lg sm:text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            <MessageSquare
              className="w-5 h-5 text-[#5D2BFF] dark:text-[#EEFF73]"
              aria-hidden="true"
            />
            <span>Komentar &amp; Tanggapan</span>
          </h3>
          <span className="text-xs font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums">
            {totalComments} tanggapan
          </span>
        </div>

        <form
          onSubmit={handleSubmitComment}
          className="tls-panel p-4 sm:p-5 space-y-3"
        >
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#B91C1C]/30 text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="comment-author-name"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                Nama *
              </label>
              <input
                id="comment-author-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="w-full min-h-[42px] px-3.5 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="comment-author-label"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                Kelas / Peran (Opsional)
              </label>
              <input
                id="comment-author-label"
                type="text"
                maxLength={60}
                value={authorLabel}
                onChange={(e) => setAuthorLabel(e.target.value)}
                placeholder="Contoh: Siswa XI-1, Alumni, Guru"
                className="w-full min-h-[42px] px-3.5 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
              />
            </div>
          </div>

          {/* Honeypot field hidden from real users */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="comment-website">Situs</label>
            <input
              id="comment-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="comment-body"
              className="block text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]"
            >
              Tanggapan *
            </label>
            <textarea
              id="comment-body"
              required
              minLength={3}
              maxLength={1000}
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Tuliskan apresiasi atau tanggapan Anda secara santun..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[#5C5C66] dark:text-[#A1A1AA]">
              Tanggapan akan tampil langsung dan tetap dalam pengawasan jurnalis.
            </p>
            <ButtonToProgress
              type="submit"
              busy={isSubmitting}
              done={submitDone}
              label="Kirim Tanggapan"
              doneLabel="Terkirim"
              icon={<Send className="w-3.5 h-3.5" aria-hidden="true" />}
            />
          </div>
        </form>

        {isLoading && !engagement ? (
          <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
            Memuat tanggapan pembaca...
          </p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] py-2">
            Belum ada tanggapan untuk berita ini. Jadilah yang pertama
            memberikan komentar.
          </p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className="p-4 rounded-2xl border border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF] dark:bg-[#0A0A0C] space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-[#0A0A0C] dark:text-[#FFFFFF]">
                      {comment.authorName}
                    </span>
                    {comment.authorLabel && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F4F4F6] dark:bg-[#1A1A20] text-[10px] font-bold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                        {comment.authorLabel}
                      </span>
                    )}
                  </div>
                  <time
                    dateTime={comment.createdAt}
                    className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] tabular-nums"
                  >
                    {formatIndonesianDate(comment.createdAt)}
                  </time>
                </div>
                <p className="text-sm leading-relaxed text-[#0A0A0C]/90 dark:text-white/90 whitespace-pre-line">
                  {comment.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
