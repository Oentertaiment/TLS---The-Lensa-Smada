import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import type {
  AboutContent,
  ContactInfo,
  EditorialGuidelinesContent,
  PrivacyPolicyContent,
} from '../../data/editorial';
import {
  adminService,
  type SitePageSlug,
} from '../../services/adminService';
import { editorialService } from '../../services/editorialService';
import { cn } from '../../utils/cn';

const PAGE_TABS: ReadonlyArray<{ slug: SitePageSlug; label: string }> = [
  { slug: 'tentang-kami', label: 'Tentang Kami' },
  { slug: 'pedoman-redaksi', label: 'Pedoman Jurnalis' },
  { slug: 'kebijakan-privasi', label: 'Kebijakan Privasi' },
  { slug: 'kontak-info', label: 'Info Kontak' },
];

export function CmsPagesEditorPage() {
  const { showToast } = useToast();
  const [activeSlug, setActiveSlug] = useState<SitePageSlug>('tentang-kami');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [about, setAbout] = useState<AboutContent | null>(null);
  const [guidelines, setGuidelines] =
    useState<EditorialGuidelinesContent | null>(null);
  const [privacy, setPrivacy] = useState<PrivacyPolicyContent | null>(null);
  const [contact, setContact] = useState<ContactInfo | null>(null);

  const loadAllPages = async (signal?: AbortSignal) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [a, g, p, c] = await Promise.all([
        editorialService.fetchAboutContent(signal),
        editorialService.fetchEditorialGuidelines(signal),
        editorialService.fetchPrivacyPolicy(signal),
        editorialService.fetchContactInfo(signal),
      ]);
      setAbout(a);
      setGuidelines(g);
      setPrivacy(p);
      setContact(c);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat konten halaman institusional.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadAllPages(controller.signal);
    return () => controller.abort();
  }, []);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (activeSlug === 'tentang-kami' && about) {
        await adminService.updateAdminSitePage(
          'tentang-kami',
          about.title,
          about as unknown as Record<string, unknown>,
        );
      } else if (activeSlug === 'pedoman-redaksi' && guidelines) {
        await adminService.updateAdminSitePage(
          'pedoman-redaksi',
          guidelines.title,
          guidelines as unknown as Record<string, unknown>,
        );
      } else if (activeSlug === 'kebijakan-privasi' && privacy) {
        await adminService.updateAdminSitePage(
          'kebijakan-privasi',
          privacy.title,
          privacy as unknown as Record<string, unknown>,
        );
      } else if (activeSlug === 'kontak-info' && contact) {
        await adminService.updateAdminSitePage(
          'kontak-info',
          'Info Kontak',
          contact as unknown as Record<string, unknown>,
        );
      }
      showToast({
        tone: 'success',
        title: 'Halaman Diperbarui',
        description: `Perubahan pada "${activeSlug}" berhasil disimpan dan langsung aktif di portal publik.`,
      });
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Menyimpan Halaman',
        description:
          err instanceof Error ? err.message : 'Terjadi kendala saat menyimpan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="tls-card relative overflow-hidden p-5 sm:p-6">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
          Konten Institusional
        </p>
        <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
          Editor Halaman Situs
        </h1>
      </header>

      <div className="tls-panel p-3 flex flex-wrap gap-2">
        {PAGE_TABS.map((tab) => (
          <button
            key={tab.slug}
            type="button"
            onClick={() => setActiveSlug(tab.slug)}
            className={cn(
              'cursor-pointer px-4 py-2 min-h-[42px] rounded-full text-xs font-extrabold uppercase tracking-wider',
              activeSlug === tab.slug
                ? 'bg-[#0A0A0C] text-[#EEFF73] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loadError ? (
        <ErrorState
          title="Gagal Memuat Halaman Situs"
          message={loadError}
          onRetry={() => void loadAllPages()}
          showHomeLink={false}
        />
      ) : isLoading ? (
        <LoadingState label="Memuat konten halaman institusional..." rows={5} />
      ) : (
        <form onSubmit={handleSave} className="tls-card p-5 sm:p-6 space-y-5">
          {/* 1. TENTANG KAMI */}
          {activeSlug === 'tentang-kami' && about && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Judul Halaman
                  </label>
                  <input
                    type="text"
                    value={about.title}
                    onChange={(e) =>
                      setAbout({ ...about, title: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Subjudul
                  </label>
                  <input
                    type="text"
                    value={about.subtitle}
                    onChange={(e) =>
                      setAbout({ ...about, subtitle: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={about.tagline}
                    onChange={(e) =>
                      setAbout({ ...about, tagline: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Label Deskripsi
                  </label>
                  <input
                    type="text"
                    value={about.descriptionLabel}
                    onChange={(e) =>
                      setAbout({ ...about, descriptionLabel: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Ringkasan Profil
                </label>
                <textarea
                  rows={3}
                  value={about.summary}
                  onChange={(e) =>
                    setAbout({ ...about, summary: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Visi Jurnalistik
                </label>
                <textarea
                  rows={2}
                  value={about.vision}
                  onChange={(e) =>
                    setAbout({ ...about, vision: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              {/* Mission list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase">
                    Daftar Misi
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAbout({ ...about, mission: [...about.mission, ''] })
                    }
                    className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                  >
                    <Plus className="w-3 h-3" /> Tambah Misi
                  </button>
                </div>
                {about.mission.map((m, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={m}
                      onChange={(e) => {
                        const next = [...about.mission];
                        next[idx] = e.target.value;
                        setAbout({ ...about, mission: next });
                      }}
                      className="flex-1 min-h-[40px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAbout({
                          ...about,
                          mission: about.mission.filter((_, i) => i !== idx),
                        })
                      }
                      className="cursor-pointer p-2 text-[#B91C1C]"
                      aria-label="Hapus misi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* History list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase">
                    Paragraf Sejarah Singkat
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAbout({ ...about, history: [...about.history, ''] })
                    }
                    className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                  >
                    <Plus className="w-3 h-3" /> Tambah Paragraf
                  </button>
                </div>
                {about.history.map((h, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <textarea
                      rows={2}
                      value={h}
                      onChange={(e) => {
                        const next = [...about.history];
                        next[idx] = e.target.value;
                        setAbout({ ...about, history: next });
                      }}
                      className="flex-1 px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAbout({
                          ...about,
                          history: about.history.filter((_, i) => i !== idx),
                        })
                      }
                      className="cursor-pointer p-2 text-[#B91C1C]"
                      aria-label="Hapus sejarah"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. PEDOMAN REDAKSI */}
          {activeSlug === 'pedoman-redaksi' && guidelines && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Judul
                  </label>
                  <input
                    type="text"
                    value={guidelines.title}
                    onChange={(e) =>
                      setGuidelines({ ...guidelines, title: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Subjudul
                  </label>
                  <input
                    type="text"
                    value={guidelines.subtitle}
                    onChange={(e) =>
                      setGuidelines({ ...guidelines, subtitle: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Pengantar
                </label>
                <textarea
                  rows={2}
                  value={guidelines.intro}
                  onChange={(e) =>
                    setGuidelines({ ...guidelines, intro: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase">
                    Bagian &amp; Poin Pedoman
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setGuidelines({
                        ...guidelines,
                        sections: [
                          ...guidelines.sections,
                          {
                            id: `bagian-${guidelines.sections.length + 1}`,
                            title: 'Bagian Baru',
                            points: [''],
                          },
                        ],
                      })
                    }
                    className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                  >
                    <Plus className="w-3 h-3" /> Tambah Bagian
                  </button>
                </div>
                {guidelines.sections.map((sec, sIdx) => (
                  <div
                    key={sec.id + sIdx}
                    className="tls-panel p-4 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) => {
                          const next = [...guidelines.sections];
                          next[sIdx] = { ...sec, title: e.target.value };
                          setGuidelines({ ...guidelines, sections: next });
                        }}
                        className="flex-1 min-h-[40px] px-3 text-sm font-bold bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setGuidelines({
                            ...guidelines,
                            sections: guidelines.sections.filter(
                              (_, i) => i !== sIdx,
                            ),
                          })
                        }
                        className="cursor-pointer p-2 text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {sec.points.map((pt, pIdx) => (
                      <div key={pIdx} className="flex items-center gap-2 pl-3">
                        <input
                          type="text"
                          value={pt}
                          onChange={(e) => {
                            const nextSections = [...guidelines.sections];
                            const nextPts = [...sec.points];
                            nextPts[pIdx] = e.target.value;
                            nextSections[sIdx] = { ...sec, points: nextPts };
                            setGuidelines({
                              ...guidelines,
                              sections: nextSections,
                            });
                          }}
                          className="flex-1 min-h-[38px] px-3 text-xs bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextSections = [...guidelines.sections];
                            nextSections[sIdx] = {
                              ...sec,
                              points: sec.points.filter((_, i) => i !== pIdx),
                            };
                            setGuidelines({
                              ...guidelines,
                              sections: nextSections,
                            });
                          }}
                          className="cursor-pointer p-1.5 text-[#B91C1C]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const nextSections = [...guidelines.sections];
                        nextSections[sIdx] = {
                          ...sec,
                          points: [...sec.points, ''],
                        };
                        setGuidelines({
                          ...guidelines,
                          sections: nextSections,
                        });
                      }}
                      className="cursor-pointer text-xs font-bold text-[#5D2BFF] dark:text-[#EEFF73] pl-3 hover:underline"
                    >
                      + Tambah Poin
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. KEBIJAKAN PRIVASI */}
          {activeSlug === 'kebijakan-privasi' && privacy && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Judul
                  </label>
                  <input
                    type="text"
                    value={privacy.title}
                    onChange={(e) =>
                      setPrivacy({ ...privacy, title: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Subjudul
                  </label>
                  <input
                    type="text"
                    value={privacy.subtitle}
                    onChange={(e) =>
                      setPrivacy({ ...privacy, subtitle: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Tanggal Pembaruan (YYYY-MM-DD)
                  </label>
                  <input
                    type="text"
                    value={privacy.updatedAt}
                    onChange={(e) =>
                      setPrivacy({ ...privacy, updatedAt: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm font-mono bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Pengantar
                </label>
                <textarea
                  rows={2}
                  value={privacy.intro}
                  onChange={(e) =>
                    setPrivacy({ ...privacy, intro: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-3">
                <span className="text-xs font-extrabold uppercase block">
                  Pasal Kebijakan Privasi
                </span>
                {privacy.sections.map((sec, idx) => (
                  <div key={sec.id + idx} className="tls-panel p-4 space-y-2">
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => {
                        const next = [...privacy.sections];
                        next[idx] = { ...sec, title: e.target.value };
                        setPrivacy({ ...privacy, sections: next });
                      }}
                      className="w-full min-h-[40px] px-3 text-sm font-bold bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                    />
                    <textarea
                      rows={2}
                      value={sec.body}
                      onChange={(e) => {
                        const next = [...privacy.sections];
                        next[idx] = { ...sec, body: e.target.value };
                        setPrivacy({ ...privacy, sections: next });
                      }}
                      className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. INFO KONTAK */}
          {activeSlug === 'kontak-info' && contact && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Surel Resmi
                  </label>
                  <input
                    type="email"
                    value={contact.email}
                    onChange={(e) =>
                      setContact({ ...contact, email: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-extrabold uppercase">
                    Jam Operasional
                  </label>
                  <input
                    type="text"
                    value={contact.operationalHours}
                    onChange={(e) =>
                      setContact({
                        ...contact,
                        operationalHours: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-extrabold uppercase">
                  Alamat Sekretariat
                </label>
                <input
                  type="text"
                  value={contact.address}
                  onChange={(e) =>
                    setContact({ ...contact, address: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase">
                    Daftar Topik Formulir Kontak
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setContact({
                        ...contact,
                        inquiryTopics: [...contact.inquiryTopics, ''],
                      })
                    }
                    className="tls-btn-outline cursor-pointer inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                  >
                    <Plus className="w-3 h-3" /> Tambah Topik
                  </button>
                </div>
                {contact.inquiryTopics.map((topic, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={topic}
                      onChange={(e) => {
                        const next = [...contact.inquiryTopics];
                        next[idx] = e.target.value;
                        setContact({ ...contact, inquiryTopics: next });
                      }}
                      className="flex-1 min-h-[40px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContact({
                          ...contact,
                          inquiryTopics: contact.inquiryTopics.filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                      className="cursor-pointer p-2 text-[#B91C1C]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#E6E6EA] dark:border-[#27272E] flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Simpan Perubahan Halaman</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
