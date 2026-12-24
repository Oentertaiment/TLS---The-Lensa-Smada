import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Info,
  Loader2,
  Mail,
  Map as MapIcon,
  MapPin,
  Megaphone,
  Send,
} from 'lucide-react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageContainer } from '../components/layout/PageContainer';
import { AnimatedCheckbox } from '../components/motion/AnimatedCheckbox';
import { AnimatedSuccessCheck } from '../components/motion/AnimatedSuccessCheck';
import { ConfettiBurst } from '../components/motion/ConfettiBurst';
import { useToast } from '../context/ToastContext';
import { ROUTES } from '../data/navigation';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiClient } from '../services/apiClient';
import {
  editorialService,
  type ContactMessageErrors,
  type ContactMessageResult,
} from '../services/editorialService';
import { cn } from '../utils/cn';
import { formatIndonesianDate } from '../utils/date';

const SCHOOL_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=SMA+Negeri+2+Baubau+Jl.+Betoambari+No.+67+Baubau';
const SCHOOL_MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=SMA+Negeri+2+Baubau,+Jl.+Betoambari+No.+67,+Baubau&t=&z=16&ie=UTF8&iwloc=&output=embed';

export function ContactPage() {
  const isRestMode = apiClient.isRestMode();
  const {
    data: contactInfo,
    isLoading: isInfoLoading,
    error: infoError,
    retry: retryInfo,
  } = useAsyncData((signal) => editorialService.fetchContactInfo(signal), []);

  useDocumentMeta({
    title: 'Kontak — Youth Broadcasting Corporation (YBC)',
    description:
      'Saluran informasi, jam operasional, pengiriman rilis kegiatan, serta formulir kontak redaksi Youth Broadcasting Corporation.',
    canonicalPath: ROUTES.KONTAK,
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactMessageErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(true);
  const [showInteractiveMap, setShowInteractiveMap] = useState(false);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const [successBurstKey, setSuccessBurstKey] = useState(0);
  const [submitResult, setSubmitResult] = useState<ContactMessageResult | null>(
    null,
  );
  const { showToast } = useToast();

  const isMountedRef = useRef(true);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (contactInfo && !topic && contactInfo.inquiryTopics[0]) {
      setTopic(contactInfo.inquiryTopics[0]);
    }
  }, [contactInfo, topic]);

  const clearFieldError = (field: keyof ContactMessageErrors) => {
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const focusFirstError = (nextErrors: ContactMessageErrors) => {
    if (nextErrors.name) {
      nameInputRef.current?.focus();
    } else if (nextErrors.email) {
      emailInputRef.current?.focus();
    } else if (nextErrors.subject) {
      subjectInputRef.current?.focus();
    } else if (nextErrors.message) {
      messageInputRef.current?.focus();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const result = await editorialService.submitContactMessage({
        name,
        email,
        topic: topic || contactInfo?.inquiryTopics[0],
        subject,
        message,
      });

      if (!isMountedRef.current) {
        return;
      }

      setSubmitResult(result);

      if (!result.success) {
        const nextErrors = result.errors ?? {};
        setErrors(nextErrors);
        setErrorShakeKey((prev) => prev + 1);
        focusFirstError(nextErrors);

        const isRateLimited =
          result.status === 429 || result.code === 'RATE_LIMITED';
        showToast({
          tone: 'error',
          title: isRateLimited
            ? 'Batas Pengiriman Tercapai'
            : 'Formulir Belum Valid',
          description: result.message,
        });
      } else {
        setErrors({});
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
        setSuccessBurstKey((prev) => prev + 1);
        showToast({
          tone: 'success',
          title:
            result.mode === 'rest'
              ? 'Pesan Terkirim ke Redaksi'
              : 'Simulasi Pesan Terkirim',
          description: result.message,
        });
      }
    } catch {
      if (!isMountedRef.current) {
        return;
      }
      setErrorShakeKey((prev) => prev + 1);
      setSubmitResult({
        success: false,
        mode: isRestMode ? 'rest' : 'demo',
        message: 'Terjadi kendala saat mengirim pesan. Silakan coba lagi.',
      });
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  if (isInfoLoading && !contactInfo) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Kontak' }]} />
        <LoadingState label="Memuat saluran kontak redaksi..." rows={4} />
      </PageContainer>
    );
  }

  if (infoError || !contactInfo) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <Breadcrumb items={[{ label: 'Kontak' }]} />
        <ErrorState
          title="Gagal Memuat Informasi Kontak"
          message={infoError ?? 'Informasi kontak tidak tersedia.'}
          onRetry={retryInfo}
        />
      </PageContainer>
    );
  }

  return (
    <>
      <ConfettiBurst burstKey={successBurstKey} />
      <PageContainer className="py-6 sm:py-8 space-y-8">
        <Breadcrumb items={[{ label: 'Kontak' }]} />

        <header className="tls-card relative overflow-hidden p-6 sm:p-7 space-y-4">
          <span
            aria-hidden="true"
            className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
          />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
            Hubungi Redaksi
          </p>
          <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
            Kontak
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
            Kirimkan informasi liputan kegiatan sekolah, naskah opini atau
            cerita siswa, permohonan hak jawab, serta pertanyaan kepada tim
            redaksi Youth Broadcasting Corporation.
          </p>

          {!isRestMode && contactInfo.demoNotice && (
            <aside
              role="note"
              aria-label="Keterangan Simulasi Kontak"
              className="tls-panel flex items-start gap-2.5 border-l-4 border-l-[#5D2BFF] dark:border-l-[#EEFF73] px-4 py-3 text-xs sm:text-sm text-[#0A0A0C] dark:text-[#FFFFFF]"
            >
              <Info
                className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF] dark:text-[#EEFF73]"
                aria-hidden="true"
              />
              <p>{contactInfo.demoNotice}</p>
            </aside>
          )}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section
            aria-labelledby="contact-channels-heading"
            className="lg:col-span-5 space-y-5 min-w-0"
          >
            <div className="tls-panel relative overflow-hidden p-6 space-y-5">
              <span
                aria-hidden="true"
                className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
              />
              <h2
                id="contact-channels-heading"
                className="font-sans text-xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
              >
                Informasi &amp; Saluran Redaksi
              </h2>

              <dl className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail
                    className="w-4 h-4 shrink-0 mt-1 text-[#5D2BFF] dark:text-[#EEFF73]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <dt className="text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                      {isRestMode ? 'Surel Resmi Redaksi' : 'Surel Resmi (Demo)'}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#0A0A0C] dark:text-[#FFFFFF] break-all">
                      {contactInfo.email}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin
                    className="w-4 h-4 shrink-0 mt-1 text-[#5D2BFF] dark:text-[#EEFF73]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-2">
                    <dt className="text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                      Alamat Sekolah &amp; Sekretariat Redaksi
                    </dt>
                    <dd className="mt-0.5 text-[#0A0A0C] dark:text-[#FFFFFF] break-words leading-relaxed">
                      {contactInfo.address}
                    </dd>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowInteractiveMap((prev) => !prev)}
                        className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
                      >
                        <MapIcon
                          className="w-3.5 h-3.5 text-[#5D2BFF] dark:text-[#EEFF73]"
                          aria-hidden="true"
                        />
                        <span>
                          {showInteractiveMap
                            ? 'Tutup Peta'
                            : 'Tampilkan Peta Interaktif'}
                        </span>
                      </button>
                      <a
                        href={SCHOOL_MAPS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tls-btn-outline tls-pressable cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-full bg-[#FFFFFF] dark:bg-[#0A0A0C]"
                      >
                        <span>Buka di Google Maps</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock
                    className="w-4 h-4 shrink-0 mt-1 text-[#5D2BFF] dark:text-[#EEFF73]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <dt className="text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                      Jam Operasional Ekstrakurikuler
                    </dt>
                    <dd className="mt-0.5 text-[#0A0A0C] dark:text-[#FFFFFF] break-words leading-relaxed">
                      {contactInfo.operationalHours}
                    </dd>
                  </div>
                </div>
              </dl>

              {showInteractiveMap && (
                <div className="pt-2">
                  <div className="overflow-hidden rounded-2xl border border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF] dark:bg-[#0A0A0C]">
                    <iframe
                      title="Peta Lokasi SMA Negeri 2 Baubau"
                      src={SCHOOL_MAPS_EMBED_URL}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-64 border-0"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="tls-card p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#5D2BFF] dark:text-[#EEFF73]">
                <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h3 className="font-sans text-lg font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
                  Kanal Informasi Terdaftar
                </h3>
              </div>

              <ul className="divide-y divide-[#E6E6EA] dark:divide-[#27272E]">
                {contactInfo.channels.map((channel) => (
                  <li key={channel.label} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
                      {channel.label}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0A0A0C] dark:text-[#FFFFFF] break-all">
                      {channel.value}
                    </p>
                    <p className="mt-1 text-xs text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
                      {channel.note}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            aria-labelledby="contact-form-heading"
            className="lg:col-span-7 tls-card relative overflow-hidden p-6 sm:p-8 space-y-5 min-w-0"
          >
            <span
              aria-hidden="true"
              className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="contact-form-heading"
                  className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]"
                >
                  Kirim Informasi atau Pesan Redaksi
                </h2>
                {!isRestMode && (
                  <span className="inline-block px-3 py-1 bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-[11px] font-bold uppercase tracking-wider text-[#5C5C66] dark:text-[#EEFF73] rounded-full">
                    Simulasi Mode Demo
                  </span>
                )}
              </div>
              <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA]">
                {isRestMode
                  ? 'Pesan yang Anda kirimkan akan masuk langsung ke kotak masuk redaksi Youth Broadcasting Corporation untuk ditindaklanjuti.'
                  : 'Isian formulir divalidasi secara lokal untuk mode demo tanpa mengirim data ke server.'}
              </p>
            </div>

            {submitResult && submitResult.success && (
              <div
                role="status"
                aria-live="polite"
                className="border border-[#166534]/30 border-l-4 border-l-[#15803D] bg-[#F0FDF4] dark:bg-[#143321] p-4 space-y-2 rounded-xl"
              >
                <div className="flex items-start gap-2.5">
                  <span className="shrink-0 mt-0.5 text-[#15803D] dark:text-[#86EFAC]">
                    <AnimatedSuccessCheck size={20} />
                  </span>
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#14532D] dark:text-[#DCFCE7]">
                        {submitResult.mode === 'rest'
                          ? 'Pesan Berhasil Dikirim'
                          : 'Simulasi Pesan Terkirim'}
                      </p>
                      {submitResult.mode === 'demo' && (
                        <span className="px-2 py-0.5 bg-[#DCFCE7] dark:bg-[#166534] text-[11px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#FFFFFF] rounded-full">
                          Mode Demo
                        </span>
                      )}
                    </div>
                    <p className="min-w-0 [overflow-wrap:anywhere] text-sm text-[#166534] dark:text-[#BBF7D0] leading-relaxed">
                      {submitResult.message}
                    </p>
                    {submitResult.submittedAt && (
                      <p className="text-xs text-[#15803D] dark:text-[#86EFAC]">
                        Waktu pengiriman:{' '}
                        {formatIndonesianDate(submitResult.submittedAt)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {submitResult && !submitResult.success && (
              <div
                key={errorShakeKey}
                role="alert"
                className="tls-shake-error border border-[#B91C1C]/30 border-l-4 border-l-[#B91C1C] bg-[#FEF2F2] dark:bg-[#3A161A] p-4 flex items-start gap-2.5 rounded-xl"
              >
                <AlertCircle
                  className="w-5 h-5 shrink-0 mt-0.5 text-[#B91C1C] dark:text-[#FCA5A5]"
                  aria-hidden="true"
                />
                <p className="min-w-0 flex-1 [overflow-wrap:anywhere] text-sm font-medium text-[#7F1D1D] dark:text-[#FECACA]">
                  {submitResult.message}
                </p>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isSubmitting}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    ref={nameInputRef}
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearFieldError('name');
                    }}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={
                      errors.name ? 'contact-name-error' : undefined
                    }
                    placeholder="Contoh: Nadia Pratama"
                    className={cn(
                      'w-full min-h-[44px] px-3.5 py-2 text-base bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border rounded-xl placeholder:text-[#5C5C66]/70 dark:placeholder:text-[#A1A1AA]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                      errors.name
                        ? 'border-[#B91C1C] dark:border-[#F87171]'
                        : 'border-[#D1D1D9] dark:border-[#3A3A44]',
                    )}
                  />
                  {errors.name && (
                    <p
                      id="contact-name-error"
                      className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                    >
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
                  >
                    Alamat Surel
                  </label>
                  <input
                    ref={emailInputRef}
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? 'contact-email-error' : undefined
                    }
                    placeholder="nama@sekolah.sch.id"
                    className={cn(
                      'w-full min-h-[44px] px-3.5 py-2 text-base bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border rounded-xl placeholder:text-[#5C5C66]/70 dark:placeholder:text-[#A1A1AA]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                      errors.email
                        ? 'border-[#B91C1C] dark:border-[#F87171]'
                        : 'border-[#D1D1D9] dark:border-[#3A3A44]',
                    )}
                  />
                  {errors.email && (
                    <p
                      id="contact-email-error"
                      className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
                  >
                    Topik Pesan
                  </label>
                  <select
                    id="contact-topic"
                    name="topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="cursor-pointer w-full min-h-[44px] px-3.5 py-2 text-base bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]"
                  >
                    {contactInfo.inquiryTopics.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
                  >
                    Subjek
                  </label>
                  <input
                    ref={subjectInputRef}
                    id="contact-subject"
                    name="subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      clearFieldError('subject');
                    }}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={
                      errors.subject ? 'contact-subject-error' : undefined
                    }
                    placeholder="Contoh: Rilis Lomba Karya Ilmiah"
                    className={cn(
                      'w-full min-h-[44px] px-3.5 py-2 text-base bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border rounded-xl placeholder:text-[#5C5C66]/70 dark:placeholder:text-[#A1A1AA]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                      errors.subject
                        ? 'border-[#B91C1C] dark:border-[#F87171]'
                        : 'border-[#D1D1D9] dark:border-[#3A3A44]',
                    )}
                  />
                  {errors.subject && (
                    <p
                      id="contact-subject-error"
                      className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                    >
                      {errors.subject}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C] dark:text-[#FFFFFF]"
                >
                  Pesan
                </label>
                <textarea
                  ref={messageInputRef}
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    clearFieldError('message');
                  }}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={
                    errors.message ? 'contact-message-error' : undefined
                  }
                  placeholder="Tuliskan detail liputan kegiatan, pertanyaan, atau koreksi informasi minimal 10 karakter..."
                  className={cn(
                    'w-full px-3.5 py-2.5 text-base bg-[#FFFFFF] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF] border rounded-xl placeholder:text-[#5C5C66]/70 dark:placeholder:text-[#A1A1AA]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                    errors.message
                      ? 'border-[#B91C1C] dark:border-[#F87171]'
                      : 'border-[#D1D1D9] dark:border-[#3A3A44]',
                  )}
                />
                {errors.message && (
                  <p
                    id="contact-message-error"
                    className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              {!isRestMode && (
                <AnimatedCheckbox
                  checked={confirmDemo}
                  onChange={setConfirmDemo}
                  label="Saya memahami ini adalah simulasi demo frontend"
                  description="Data tidak disimpan maupun dikirim ke server eksternal."
                />
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA]">
                  {isRestMode
                    ? 'Dilindungi batas pengiriman anti-spam (maks. 5 pesan / 15 menit).'
                    : 'Simulasi frontend: pesan tidak dikirim ke jaringan eksternal.'}
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting || (!isRestMode && !confirmDemo)}
                  className={cn(
                    'tls-btn-primary tls-pressable cursor-pointer inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] disabled:opacity-70 disabled:cursor-not-allowed text-xs font-bold uppercase tracking-wider rounded-full',
                    isSubmitting && 'tls-organic-shimmer',
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Mengirim Pesan...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isRestMode ? 'Kirim Pesan' : 'Kirim Pesan Demo'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      </PageContainer>
    </>
  );
}
