import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FilePlus2,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { MediaPickerModal } from '../../components/cms/MediaPickerModal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES } from '../../data/categories';
import { getArticleDetailPath } from '../../data/navigation';
import { useAsyncData } from '../../hooks/useAsyncData';
import {
  adminService,
  type UpsertArticlePayload,
} from '../../services/adminService';
import type {
  AdminArticle,
  ArticleBlock,
  ArticleStatus,
  CategorySlug,
  EditorialRole,
  MediaAsset,
} from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatShortIndonesianDate } from '../../utils/date';

const STATUS_BADGES: Record<ArticleStatus, string> = {
  DRAFT: 'bg-[#F4F4F6] text-[#5C5C66] dark:bg-[#27272E] dark:text-[#D1D1D9]',
  IN_REVIEW:
    'bg-[#FEF3C7] text-[#92400E] dark:bg-[#451A03] dark:text-[#FDE68A]',
  PUBLISHED:
    'bg-[#DCFCE7] text-[#166534] dark:bg-[#143321] dark:text-[#86EFAC]',
  ARCHIVED:
    'bg-[#E5E7EB] text-[#374151] dark:bg-[#1F2937] dark:text-[#9CA3AF]',
};

const BLOCK_TYPE_LABELS: Record<ArticleBlock['type'], string> = {
  paragraph: 'Paragraf',
  heading: 'Judul Bagian (H2)',
  subheading: 'Sub-Judul (H3)',
  blockquote: 'Kutipan',
  image: 'Gambar Inline',
  list: 'Daftar / Poin',
  embed: 'Sematan YouTube/IG',
};

const AUTHOR_ROLE_OPTIONS: ReadonlyArray<{
  value: EditorialRole;
  label: string;
}> = [
  { value: 'Reporter', label: 'Reporter (Divisi Reporter)' },
  { value: 'Redaktur', label: 'Redaktur (Divisi Redaktur)' },
  { value: 'Editor', label: 'Editor (Divisi Editor)' },
  { value: 'Fotografer', label: 'Fotografer (Divisi Dokumenter)' },
  { value: 'Videografer', label: 'Videografer (Divisi Dokumenter)' },
  { value: 'Desainer', label: 'Desainer (Divisi Dokumenter)' },
  { value: 'Anggota tim', label: 'Anggota tim (Inti / Pembina)' },
  {
    value: 'Pemimpin Ekskul Jurnalistik',
    label: 'Pemimpin Ekskul Jurnalistik (Inti)',
  },
];

interface ArticleFormState {
  id: string | null;
  title: string;
  slug: string;
  subheadline: string;
  excerpt: string;
  categorySlug: CategorySlug;
  authorName: string;
  authorRole: EditorialRole;
  status: ArticleStatus;
  tagsText: string;
  featuredImageId: string | null;
  featuredImagePreviewUrl: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  featuredImageCredit: string;
  blocks: ArticleBlock[];
  isBreaking: boolean;
  isFeatured: boolean;
  isEditorsPick: boolean;
}

function createEmptyForm(): ArticleFormState {
  return {
    id: null,
    title: '',
    slug: '',
    subheadline: '',
    excerpt: '',
    categorySlug: 'berita',
    authorName: '',
    authorRole: 'Reporter',
    status: 'DRAFT',
    tagsText: '',
    featuredImageId: null,
    featuredImagePreviewUrl: '',
    featuredImageAlt: '',
    featuredImageCaption: '',
    featuredImageCredit: '',
    blocks: [{ type: 'paragraph', text: '' }],
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
  };
}

function articleToForm(article: AdminArticle): ArticleFormState {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    subheadline: article.subheadline,
    excerpt: article.excerpt,
    categorySlug: article.categorySlug,
    authorName: article.authorName ?? '',
    authorRole: article.authorRole ?? 'Reporter',
    status: article.status,
    tagsText: article.tags.join(', '),
    featuredImageId: article.featuredImageId ?? null,
    featuredImagePreviewUrl: article.featuredImage.url,
    featuredImageAlt: article.featuredImage.alt,
    featuredImageCaption: article.featuredImage.caption,
    featuredImageCredit: article.featuredImage.credit,
    blocks:
      article.blocks.length > 0
        ? article.blocks.map((b) => ({ ...b }))
        : [{ type: 'paragraph', text: '' }],
    isBreaking: Boolean(article.isBreaking),
    isFeatured: Boolean(article.isFeatured),
    isEditorsPick: Boolean(article.isEditorsPick),
  };
}

export function CmsArticlesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const isEditorOrAdmin =
    user?.accessLevel === 'SUPER_ADMIN' || user?.accessLevel === 'EDITOR';

  const [statusFilter, setStatusFilter] = useState<ArticleStatus | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<CategorySlug | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ArticleFormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Media picker targets either cover or a specific inline image block index
  const [pickerTarget, setPickerTarget] = useState<
    { type: 'cover' } | { type: 'block'; index: number } | null
  >(null);

  // Publish modal state (EDITOR & SUPER_ADMIN)
  const [publishModalArticle, setPublishModalArticle] =
    useState<AdminArticle | null>(null);
  const [publishFlags, setPublishFlags] = useState({
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
  });
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (searchParams.get('baru') === '1') {
      setForm(createEmptyForm());
      setFormError(null);
      setEditorOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data, isLoading, error, retry } = useAsyncData(
    (signal) =>
      adminService.listAdminArticles(
        {
          status: statusFilter || undefined,
          categorySlug: categoryFilter || undefined,
          q: appliedSearch || undefined,
          page,
          limit: 12,
        },
        signal,
      ),
    [statusFilter, categoryFilter, appliedSearch, page],
  );

  const openCreateForm = () => {
    setForm(createEmptyForm());
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditForm = (article: AdminArticle) => {
    setForm(articleToForm(article));
    setFormError(null);
    setEditorOpen(true);
  };

  const handleMediaSelected = (asset: MediaAsset) => {
    if (!pickerTarget) return;
    if (pickerTarget.type === 'cover') {
      setForm((prev) => ({
        ...prev,
        featuredImageId: asset.id,
        featuredImagePreviewUrl: asset.publicUrl,
      }));
    } else {
      setForm((prev) => {
        const nextBlocks = [...prev.blocks];
        const target = nextBlocks[pickerTarget.index];
        if (target) {
          nextBlocks[pickerTarget.index] = {
            ...target,
            imageUrl: asset.publicUrl,
          };
        }
        return { ...prev, blocks: nextBlocks };
      });
    }
  };

  const addBlock = (type: ArticleBlock['type']) => {
    setForm((prev) => ({
      ...prev,
      blocks: [
        ...prev.blocks,
        type === 'image'
          ? { type: 'image', imageUrl: '', imageAlt: '', caption: '', credit: '' }
          : type === 'list'
            ? { type: 'list', ordered: false, items: [''] }
            : type === 'embed'
              ? {
                  type: 'embed',
                  embedType: 'youtube',
                  embedUrl: '',
                  caption: '',
                }
              : { type, text: '' },
      ],
    }));
  };

  const updateBlock = (index: number, patch: Partial<ArticleBlock>) => {
    setForm((prev) => {
      const next = [...prev.blocks];
      const existing = next[index];
      if (existing) {
        next[index] = { ...existing, ...patch };
      }
      return { ...prev, blocks: next };
    });
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    setForm((prev) => {
      const targetIdx = index + delta;
      if (targetIdx < 0 || targetIdx >= prev.blocks.length) return prev;
      const next = [...prev.blocks];
      const temp = next[index]!;
      next[index] = next[targetIdx]!;
      next[targetIdx] = temp;
      return { ...prev, blocks: next };
    });
  };

  const removeBlock = (index: number) => {
    setForm((prev) => {
      if (prev.blocks.length <= 1) return prev;
      return { ...prev, blocks: prev.blocks.filter((_, idx) => idx !== index) };
    });
  };

  const saveArticle = async (overrideStatus?: ArticleStatus) => {
    if (isSaving) return;
    setFormError(null);

    const cleanedBlocks: ArticleBlock[] = form.blocks
      .map((block) => {
        if (block.type === 'image') {
          return {
            type: 'image' as const,
            imageUrl: block.imageUrl?.trim() ?? '',
            ...(block.imageAlt?.trim()
              ? { imageAlt: block.imageAlt.trim() }
              : {}),
            ...(block.caption?.trim() ? { caption: block.caption.trim() } : {}),
            ...(block.credit?.trim() ? { credit: block.credit.trim() } : {}),
          };
        }
        if (block.type === 'list') {
          const cleanItems = (block.items ?? [])
            .map((item) => item.trim())
            .filter(Boolean);
          return {
            type: 'list' as const,
            ordered: Boolean(block.ordered),
            items: cleanItems,
          };
        }
        if (block.type === 'embed') {
          return {
            type: 'embed' as const,
            embedType: block.embedType ?? 'youtube',
            embedUrl: block.embedUrl?.trim() ?? '',
            ...(block.caption?.trim() ? { caption: block.caption.trim() } : {}),
          };
        }
        return {
          type: block.type,
          text: block.text?.trim() ?? '',
        };
      })
      .filter((block) => {
        if (block.type === 'image') return Boolean(block.imageUrl);
        if (block.type === 'list')
          return Boolean(block.items && block.items.length > 0);
        if (block.type === 'embed') return Boolean(block.embedUrl);
        return Boolean(block.text && block.text.length > 0);
      });

    if (cleanedBlocks.length === 0) {
      setFormError(
        'Artikel wajib memiliki minimal 1 blok teks atau blok gambar yang valid.',
      );
      return;
    }

    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const nextStatus = overrideStatus ?? form.status;

    const payload: UpsertArticlePayload = {
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      title: form.title.trim(),
      subheadline: form.subheadline.trim(),
      excerpt: form.excerpt.trim(),
      categorySlug: form.categorySlug,
      ...(form.authorName.trim() ? { authorName: form.authorName.trim() } : {}),
      authorRole: form.authorRole,
      status: nextStatus,
      featuredImageId: form.featuredImageId,
      featuredImageAlt: form.featuredImageAlt.trim(),
      featuredImageCaption: form.featuredImageCaption.trim(),
      featuredImageCredit: form.featuredImageCredit.trim(),
      blocks: cleanedBlocks,
      tags,
      ...(isEditorOrAdmin
        ? {
            isBreaking: form.isBreaking,
            isFeatured: form.isFeatured,
            isEditorsPick: form.isEditorsPick,
          }
        : {}),
      isDemo: false,
    };

    setIsSaving(true);
    try {
      if (form.id) {
        await adminService.updateAdminArticle(form.id, payload);
        showToast({
          tone: 'success',
          title: 'Artikel Diperbarui',
          description: `Status naskah saat ini: ${nextStatus}.`,
        });
      } else {
        await adminService.createAdminArticle(payload);
        showToast({
          tone: 'success',
          title: 'Artikel Disimpan',
          description: `Naskah baru berhasil disimpan (${nextStatus}).`,
        });
      }
      setEditorOpen(false);
      retry();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan artikel.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    void saveArticle();
  };

  const openPublishModal = (article: AdminArticle) => {
    setPublishModalArticle(article);
    setPublishFlags({
      isBreaking: Boolean(article.isBreaking),
      isFeatured: Boolean(article.isFeatured),
      isEditorsPick: Boolean(article.isEditorsPick),
    });
  };

  const confirmPublish = async () => {
    if (!publishModalArticle || isPublishing) return;
    setIsPublishing(true);
    try {
      await adminService.publishAdminArticle(
        publishModalArticle.id,
        publishFlags,
      );
      showToast({
        tone: 'success',
        title: 'Artikel Dipublikasikan',
        description: `"${publishModalArticle.title}" kini tayang di portal publik.`,
      });
      setPublishModalArticle(null);
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Mempublikasikan',
        description:
          err instanceof Error ? err.message : 'Terjadi kendala saat publish.',
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleArchive = async (article: AdminArticle) => {
    try {
      await adminService.archiveAdminArticle(article.id);
      showToast({
        tone: 'info',
        title: 'Artikel Diarsipkan',
        description: `"${article.title}" dipindahkan ke status ARCHIVED.`,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Mengarsipkan',
        description:
          err instanceof Error ? err.message : 'Terjadi kendala saat arsip.',
      });
    }
  };

  const handleDelete = async (article: AdminArticle) => {
    try {
      await adminService.deleteAdminArticle(article.id);
      showToast({
        tone: 'info',
        title: 'Artikel Dihapus',
        description: `"${article.title}" telah dihapus lunak.`,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Menghapus Artikel',
        description:
          err instanceof Error ? err.message : 'Tidak dapat menghapus artikel.',
      });
    }
  };

  const canEditArticle = (article: AdminArticle) => {
    if (isEditorOrAdmin) return true;
    return article.authorUserId === user?.id && article.status === 'DRAFT';
  };

  return (
    <div className="space-y-6">
      <header className="tls-card relative overflow-hidden p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Manajemen Naskah
          </p>
          <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
            Artikel &amp; Block Editor
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          <span>Tulis Artikel Baru</span>
        </button>
      </header>

      {/* Editor Panel */}
      {editorOpen && (
        <section
          aria-label="Form Editor Artikel"
          className="tls-card p-5 sm:p-6 space-y-5 border-2 border-[#5D2BFF]/40 dark:border-[#EEFF73]/40"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#E6E6EA] dark:border-[#27272E] pb-3">
            <h2 className="font-sans text-lg font-black uppercase">
              {form.id ? 'Edit Artikel' : 'Buat Artikel Baru'}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              aria-label="Tutup editor artikel"
              className="cursor-pointer w-9 h-9 rounded-full border border-[#E6E6EA] dark:border-[#27272E] inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#B91C1C]/30 text-xs sm:text-sm font-semibold text-[#991B1B] dark:text-[#FECACA]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="cms-art-title"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Judul Artikel *
                </label>
                <input
                  id="cms-art-title"
                  type="text"
                  required
                  minLength={5}
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Minimal 5 karakter"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cms-art-slug"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Slug URL (Opsional)
                </label>
                <input
                  id="cms-art-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: e.target.value }))
                  }
                  placeholder="otomatis-dari-judul"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cms-art-category"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Rubrik *
                </label>
                <select
                  id="cms-art-category"
                  value={form.categorySlug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      categorySlug: e.target.value as CategorySlug,
                    }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="cms-art-subheadline"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Subjudul *
                </label>
                <input
                  id="cms-art-subheadline"
                  type="text"
                  required
                  minLength={5}
                  value={form.subheadline}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      subheadline: e.target.value,
                    }))
                  }
                  placeholder="Ringkasan subjudul pengantar"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="cms-art-excerpt"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Ringkasan / Excerpt *
                </label>
                <textarea
                  id="cms-art-excerpt"
                  required
                  minLength={10}
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                  }
                  placeholder="Minimal 10 karakter untuk kartu berita dan pratinjau"
                  className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cms-art-author"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Nama Penulis
                </label>
                <input
                  id="cms-art-author"
                  type="text"
                  maxLength={120}
                  value={form.authorName}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      authorName: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Dinda (kosongkan untuk nama akun)"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cms-art-author-role"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Divisi / Peran Penulis
                </label>
                <select
                  id="cms-art-author-role"
                  value={form.authorRole}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      authorRole: e.target.value as EditorialRole,
                    }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                >
                  {AUTHOR_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="cms-art-tags"
                  className="block text-xs font-extrabold uppercase tracking-wider"
                >
                  Topik / Tags (pisahkan koma)
                </label>
                <input
                  id="cms-art-tags"
                  type="text"
                  value={form.tagsText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tagsText: e.target.value }))
                  }
                  placeholder="contoh: olimpiade, sains, prestasi"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>
            </div>

            {/* Featured Cover Image */}
            <div className="tls-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                  Gambar Sampul
                </p>
                <button
                  type="button"
                  onClick={() => setPickerTarget({ type: 'cover' })}
                  className="tls-btn-outline cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#FFFFFF] dark:bg-[#0A0A0C]"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pilih / Unggah Sampul</span>
                </button>
              </div>

              {form.featuredImagePreviewUrl && (
                <div className="flex flex-wrap items-center gap-3">
                  <img
                    src={form.featuredImagePreviewUrl}
                    alt={form.featuredImageAlt || 'Pratinjau sampul'}
                    className="w-40 aspect-video object-cover rounded-xl border border-[#E6E6EA] dark:border-[#27272E]"
                  />
                  <div className="text-xs space-y-1">
                    <p className="font-mono text-[#5C5C66] dark:text-[#A1A1AA]">
                      ID: {form.featuredImageId ?? '-'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          featuredImageId: null,
                          featuredImagePreviewUrl: '',
                        }))
                      }
                      className="text-[#B91C1C] font-bold hover:underline cursor-pointer"
                    >
                      Lepas Sampul
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={form.featuredImageAlt}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      featuredImageAlt: e.target.value,
                    }))
                  }
                  placeholder="Teks alt foto sampul"
                  className="min-h-[40px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
                <input
                  type="text"
                  value={form.featuredImageCaption}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      featuredImageCaption: e.target.value,
                    }))
                  }
                  placeholder="Takarir (caption)"
                  className="min-h-[40px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
                <input
                  type="text"
                  value={form.featuredImageCredit}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      featuredImageCredit: e.target.value,
                    }))
                  }
                  placeholder="Kredit foto (nama asli fotografer)"
                  className="min-h-[40px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>
            </div>

            {/* Interactive Block Editor */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                  Isi Artikel
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'paragraph',
                      'heading',
                      'subheading',
                      'blockquote',
                      'image',
                      'list',
                      'embed',
                    ] as const
                  ).map((blockType) => (
                    <button
                      key={blockType}
                      type="button"
                      onClick={() => addBlock(blockType)}
                      className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border border-[#D1D1D9] dark:border-[#3A3A44] bg-[#FFFFFF] dark:bg-[#0A0A0C] hover:border-[#5D2BFF]"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>{BLOCK_TYPE_LABELS[blockType]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {form.blocks.map((block, index) => (
                  <div
                    key={index}
                    className="p-3.5 rounded-xl border border-[#E6E6EA] dark:border-[#27272E] bg-[#F7F7FA] dark:bg-[#0A0A0C] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                        #{index + 1} • {BLOCK_TYPE_LABELS[block.type]}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveBlock(index, -1)}
                          disabled={index === 0}
                          aria-label="Pindah blok ke atas"
                          className="cursor-pointer p-1.5 rounded-lg border border-[#D1D1D9] dark:border-[#3A3A44] disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(index, 1)}
                          disabled={index === form.blocks.length - 1}
                          aria-label="Pindah blok ke bawah"
                          className="cursor-pointer p-1.5 rounded-lg border border-[#D1D1D9] dark:border-[#3A3A44] disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBlock(index)}
                          disabled={form.blocks.length <= 1}
                          aria-label="Hapus blok"
                          className="cursor-pointer p-1.5 rounded-lg border border-[#B91C1C]/40 text-[#B91C1C] disabled:opacity-35"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {block.type === 'image' ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPickerTarget({ type: 'block', index })
                            }
                            className="tls-btn-outline cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FFFFFF] dark:bg-[#141418]"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>Pilih / Unggah Gambar Inline</span>
                          </button>
                          {block.imageUrl && (
                            <img
                              src={block.imageUrl}
                              alt={block.imageAlt || 'Inline'}
                              className="h-12 w-20 object-cover rounded-lg border border-[#E6E6EA] dark:border-[#27272E]"
                            />
                          )}
                        </div>
                        <input
                          type="url"
                          value={block.imageUrl ?? ''}
                          onChange={(e) =>
                            updateBlock(index, { imageUrl: e.target.value })
                          }
                          placeholder="https://... (URL gambar inline)"
                          className="w-full min-h-[38px] px-3 text-xs font-mono bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={block.imageAlt ?? ''}
                            onChange={(e) =>
                              updateBlock(index, { imageAlt: e.target.value })
                            }
                            placeholder="Alt gambar"
                            className="min-h-[38px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                          />
                          <input
                            type="text"
                            value={block.caption ?? ''}
                            onChange={(e) =>
                              updateBlock(index, { caption: e.target.value })
                            }
                            placeholder="Takarir"
                            className="min-h-[38px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                          />
                          <input
                            type="text"
                            value={block.credit ?? ''}
                            onChange={(e) =>
                              updateBlock(index, { credit: e.target.value })
                            }
                            placeholder="Kredit foto (nama asli)"
                            className="min-h-[38px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                          />
                        </div>
                      </div>
                    ) : block.type === 'list' ? (
                      <div className="space-y-2">
                        <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(block.ordered)}
                            onChange={(e) =>
                              updateBlock(index, { ordered: e.target.checked })
                            }
                          />
                          <span>Daftar Bernomor (1, 2, 3)</span>
                        </label>
                        <textarea
                          rows={3}
                          value={(block.items ?? []).join('\n')}
                          onChange={(e) =>
                            updateBlock(index, {
                              items: e.target.value.split('\n'),
                            })
                          }
                          placeholder="Tulis satu poin per baris..."
                          className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                        />
                      </div>
                    ) : block.type === 'embed' ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <select
                            value={block.embedType ?? 'youtube'}
                            onChange={(e) =>
                              updateBlock(index, {
                                embedType: e.target.value as
                                  | 'youtube'
                                  | 'instagram',
                              })
                            }
                            className="min-h-[38px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                          >
                            <option value="youtube">YouTube</option>
                            <option value="instagram">Instagram</option>
                          </select>
                          <input
                            type="url"
                            value={block.embedUrl ?? ''}
                            onChange={(e) =>
                              updateBlock(index, { embedUrl: e.target.value })
                            }
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="sm:col-span-2 min-h-[38px] px-3 text-xs font-mono bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                          />
                        </div>
                        <input
                          type="text"
                          value={block.caption ?? ''}
                          onChange={(e) =>
                            updateBlock(index, { caption: e.target.value })
                          }
                          placeholder="Keterangan / takarir sematan (opsional)"
                          className="w-full min-h-[38px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <textarea
                          rows={block.type === 'paragraph' ? 3 : 2}
                          value={block.text ?? ''}
                          onChange={(e) =>
                            updateBlock(index, { text: e.target.value })
                          }
                          placeholder={`Tulis isi ${BLOCK_TYPE_LABELS[block.type].toLowerCase()}...`}
                          className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#141418] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                        />
                        {(block.type === 'paragraph' ||
                          block.type === 'blockquote') && (
                          <p className="text-[11px] text-[#5C5C66] dark:text-[#A1A1AA]">
                            Format inline: <code>**tebal**</code>,{' '}
                            <code>*miring*</code>,{' '}
                            <code>[teks](https://...)</code>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Editorial Flags for EDITOR & SUPER_ADMIN */}
            {isEditorOrAdmin && (
              <div className="tls-panel p-4 flex flex-wrap items-center gap-5 text-xs font-bold">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBreaking}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isBreaking: e.target.checked,
                      }))
                    }
                  />
                  <span>Breaking News</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isFeatured: e.target.checked,
                      }))
                    }
                  />
                  <span>Headline Utama (Featured)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isEditorsPick}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isEditorsPick: e.target.checked,
                      }))
                    }
                  />
                  <span>Pilihan Jurnalis</span>
                </label>
              </div>
            )}

            {/* Submit Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#E6E6EA] dark:border-[#27272E]">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="tls-btn-outline cursor-pointer px-4 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="tls-btn-outline cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Simpan Draft</span>
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void saveArticle('IN_REVIEW')}
                className="tls-btn-primary cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ajukan Review</span>
              </button>
              {isEditorOrAdmin && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void saveArticle('PUBLISHED')}
                  className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#15803D] hover:bg-[#166534] text-[#FFFFFF] text-xs font-extrabold uppercase tracking-wider"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan &amp; Terbitkan</span>
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Filter Bar */}
      <section className="tls-panel p-4 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter status artikel"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as ArticleStatus | '');
            setPage(1);
          }}
          className="min-h-[42px] px-3 text-xs font-bold bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
        >
          <option value="">Semua Status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="IN_REVIEW">IN_REVIEW</option>
          <option value="PUBLISHED">PUBLISHED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>

        <select
          aria-label="Filter rubrik artikel"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value as CategorySlug | '');
            setPage(1);
          }}
          className="min-h-[42px] px-3 text-xs font-bold bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
        >
          <option value="">Semua Rubrik</option>
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(searchInput.trim());
            setPage(1);
          }}
          className="flex items-center flex-1 min-w-[200px] max-w-sm"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari judul artikel..."
            className="w-full min-h-[42px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-l-xl"
          />
          <button
            type="submit"
            aria-label="Cari artikel"
            className="tls-btn-primary cursor-pointer min-h-[42px] px-3.5 rounded-r-xl"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* Articles Table / List */}
      {error ? (
        <ErrorState
          title="Gagal Memuat Daftar Artikel"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading && !data ? (
        <LoadingState label="Memuat daftar artikel website..." rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="Belum Ada Artikel"
          description="Tidak ada artikel yang cocok dengan filter saat ini."
          actionLabel="Tulis Artikel Baru"
          onAction={openCreateForm}
        />
      ) : (
        <div className="space-y-4">
          <div className="tls-card overflow-hidden divide-y divide-[#E6E6EA] dark:divide-[#27272E]">
            {data.items.map((article) => {
              const editable = canEditArticle(article);
              return (
                <article
                  key={article.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {article.featuredImage.url && (
                      <img
                        src={article.featuredImage.url}
                        alt={article.featuredImage.alt || article.title}
                        className="hidden sm:block w-24 aspect-video object-cover rounded-xl border border-[#E6E6EA] dark:border-[#27272E] shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider',
                            STATUS_BADGES[article.status],
                          )}
                        >
                          {article.status}
                        </span>
                        <span className="text-xs font-bold text-[#5D2BFF] dark:text-[#EEFF73]">
                          {article.category}
                        </span>
                        {article.isFeatured && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EEFF73] text-[#0A0A0C] text-[10px] font-black uppercase">
                            Featured
                          </span>
                        )}
                        {article.isBreaking && (
                          <span className="px-2 py-0.5 rounded-full bg-[#B91C1C] text-[#FFFFFF] text-[10px] font-black uppercase">
                            Breaking
                          </span>
                        )}
                        {article.isEditorsPick && (
                          <span className="px-2 py-0.5 rounded-full bg-[#5D2BFF] text-[#FFFFFF] text-[10px] font-black uppercase">
                            Pilihan
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm sm:text-base font-extrabold leading-snug">
                        {article.title}
                      </h3>

                      <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
                        {article.authorName} ({article.authorRole}) •{' '}
                        {formatShortIndonesianDate(
                          article.updatedAt ?? article.publishedAt,
                        )}{' '}
                        • {article.views.toLocaleString('id-ID')} dibaca
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {article.status === 'PUBLISHED' && (
                      <Link
                        to={getArticleDetailPath(article.slug)}
                        className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-full text-[11px] font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Lihat</span>
                      </Link>
                    )}

                    {editable && (
                      <button
                        type="button"
                        onClick={() => openEditForm(article)}
                        className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-full text-[11px] font-bold"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}

                    {isEditorOrAdmin && article.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => openPublishModal(article)}
                        className="cursor-pointer inline-flex items-center gap-1 px-3.5 py-1.5 min-h-[38px] rounded-full bg-[#15803D] hover:bg-[#166534] text-[#FFFFFF] text-[11px] font-extrabold uppercase"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Publikasikan</span>
                      </button>
                    )}

                    {isEditorOrAdmin && article.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => void handleArchive(article)}
                        className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-full text-[11px] font-bold"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Arsipkan</span>
                      </button>
                    )}

                    {(isEditorOrAdmin || editable) && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(article)}
                        aria-label={`Hapus ${article.title}`}
                        className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-full border border-[#B91C1C]/40 text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161A] text-[11px] font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C5C66] dark:text-[#A1A1AA]">
                Halaman {data.meta.page} dari {data.meta.totalPages} (
                {data.meta.total} artikel)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="tls-btn-outline cursor-pointer px-3.5 py-1.5 rounded-full font-bold disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page >= data.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="tls-btn-outline cursor-pointer px-3.5 py-1.5 rounded-full font-bold disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Publish Flags Modal */}
      {publishModalArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Publikasikan Artikel"
          className="fixed inset-0 z-50 bg-[#0A0A0C]/80 flex items-center justify-center p-4"
        >
          <div className="tls-card w-full max-w-md p-6 space-y-4">
            <h2 className="font-sans text-lg font-black uppercase">
              Publikasikan Artikel
            </h2>
            <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
              Terbitkan{' '}
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                {publishModalArticle.title}
              </strong>{' '}
              ke portal publik THE LENSA SMADA?
            </p>
            <div className="space-y-2.5 text-sm">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishFlags.isFeatured}
                  onChange={(e) =>
                    setPublishFlags((p) => ({
                      ...p,
                      isFeatured: e.target.checked,
                    }))
                  }
                />
                <span>Tandai sebagai Headline Utama (Featured)</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishFlags.isBreaking}
                  onChange={(e) =>
                    setPublishFlags((p) => ({
                      ...p,
                      isBreaking: e.target.checked,
                    }))
                  }
                />
                <span>Tampilkan di Breaking News Strip</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishFlags.isEditorsPick}
                  onChange={(e) =>
                    setPublishFlags((p) => ({
                      ...p,
                      isEditorsPick: e.target.checked,
                    }))
                  }
                />
                <span>Masukkan ke Pilihan Jurnalis</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E6E6EA] dark:border-[#27272E]">
              <button
                type="button"
                onClick={() => setPublishModalArticle(null)}
                className="tls-btn-outline cursor-pointer px-4 py-2 rounded-full text-xs font-extrabold uppercase"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => void confirmPublish()}
                className="cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-[#FFFFFF] text-xs font-extrabold uppercase"
              >
                {isPublishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Konfirmasi Publikasi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Picker Modal */}
      <MediaPickerModal
        open={pickerTarget !== null}
        title={
          pickerTarget?.type === 'cover'
            ? 'Pilih / Unggah Gambar Sampul Artikel'
            : 'Pilih / Unggah Gambar Inline Artikel'
        }
        filterKind={
          pickerTarget?.type === 'cover' ? 'article_cover' : 'article_inline'
        }
        uploadKind={
          pickerTarget?.type === 'cover' ? 'article_cover' : 'article_inline'
        }
        selectedId={
          pickerTarget?.type === 'cover' ? form.featuredImageId : undefined
        }
        onSelect={handleMediaSelected}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
}
