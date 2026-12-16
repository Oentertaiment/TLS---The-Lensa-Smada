import { useState } from 'react';
import { Inbox, Mail } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { useToast } from '../../context/ToastContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { adminService } from '../../services/adminService';
import type {
  AdminContactMessage,
  ContactMessageStatus,
} from '../../types/editorial';
import { cn } from '../../utils/cn';
import { formatIndonesianDate } from '../../utils/date';

const STATUS_OPTIONS: readonly ContactMessageStatus[] = [
  'NEW',
  'READ',
  'REPLIED',
  'ARCHIVED',
];

const STATUS_BADGE: Record<ContactMessageStatus, string> = {
  NEW: 'bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C]',
  READ: 'bg-[#DBEAFE] text-[#1E40AF] dark:bg-[#1E3A8A] dark:text-[#BFDBFE]',
  REPLIED:
    'bg-[#DCFCE7] text-[#166534] dark:bg-[#143321] dark:text-[#86EFAC]',
  ARCHIVED:
    'bg-[#E5E7EB] text-[#374151] dark:bg-[#27272E] dark:text-[#A1A1AA]',
};

export function CmsInboxPage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<ContactMessageStatus | ''>(
    '',
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { data, isLoading, error, retry } = useAsyncData(
    (signal) =>
      adminService.listAdminContactMessages(
        { status: statusFilter || undefined, page: 1, limit: 50 },
        signal,
      ),
    [statusFilter],
  );

  const messages = data?.items ?? [];
  const selectedMessage: AdminContactMessage | null =
    messages.find((m) => m.id === selectedId) ?? messages[0] ?? null;

  const handleStatusChange = async (
    msg: AdminContactMessage,
    nextStatus: ContactMessageStatus,
  ) => {
    setUpdatingId(msg.id);
    try {
      await adminService.updateContactMessageStatus(msg.id, nextStatus);
      showToast({
        tone: 'success',
        title: 'Status Pesan Diperbarui',
        description: `"${msg.subject}" ditandai sebagai ${nextStatus}.`,
      });
      retry();
    } catch (err: unknown) {
      showToast({
        tone: 'error',
        title: 'Gagal Memperbarui Status',
        description:
          err instanceof Error ? err.message : 'Tidak dapat mengubah status.',
      });
    } finally {
      setUpdatingId(null);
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
          Formulir Kontak Publik
        </p>
        <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase">
          Kotak Masuk Pesan Redaksi
        </h1>
      </header>

      <div className="tls-panel p-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={cn(
            'cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase',
            statusFilter === ''
              ? 'bg-[#0A0A0C] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
              : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E]',
          )}
        >
          Semua
        </button>
        {STATUS_OPTIONS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={cn(
              'cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase',
              statusFilter === st
                ? 'bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                : 'bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E]',
            )}
          >
            {st}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState
          title="Gagal Memuat Kotak Masuk"
          message={error}
          onRetry={retry}
          showHomeLink={false}
        />
      ) : isLoading && !data ? (
        <LoadingState label="Memuat pesan masuk pembaca..." rows={4} />
      ) : messages.length === 0 ? (
        <EmptyState
          title="Kotak Masuk Kosong"
          description="Belum ada pesan pembaca pada filter status yang dipilih."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 tls-card overflow-hidden divide-y divide-[#E6E6EA] dark:divide-[#27272E]">
            {messages.map((msg) => {
              const active = selectedMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedId(msg.id)}
                  className={cn(
                    'cursor-pointer w-full text-left p-4 space-y-1.5 transition-colors',
                    active
                      ? 'bg-[#F4F4F6] dark:bg-[#1C1C22]'
                      : 'hover:bg-[#F7F7FA] dark:hover:bg-[#141418]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${STATUS_BADGE[msg.status]}`}
                    >
                      {msg.status}
                    </span>
                    <span className="text-[11px] text-[#5C5C66] dark:text-[#A1A1AA]">
                      {formatIndonesianDate(msg.createdAt, {
                        includeWeekday: false,
                      })}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold line-clamp-1">
                    {msg.subject}
                  </p>
                  <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] truncate">
                    {msg.name} • {msg.email}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedMessage && (
            <section
              aria-label="Detail Pesan Kontak"
              className="lg:col-span-7 tls-card p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E6EA] dark:border-[#27272E] pb-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${STATUS_BADGE[selectedMessage.status]}`}
                    >
                      {selectedMessage.status}
                    </span>
                    {selectedMessage.topic && (
                      <span className="text-xs font-bold text-[#5D2BFF] dark:text-[#EEFF73]">
                        {selectedMessage.topic}
                      </span>
                    )}
                  </div>
                  <h2 className="font-sans text-xl font-black">
                    {selectedMessage.subject}
                  </h2>
                  <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>
                      {selectedMessage.name} ({selectedMessage.email})
                    </span>
                  </p>
                </div>
                <Inbox className="w-5 h-5 text-[#5D2BFF] dark:text-[#EEFF73] shrink-0" />
              </div>

              <div className="p-4 rounded-xl bg-[#F7F7FA] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] whitespace-pre-wrap text-sm leading-relaxed">
                {selectedMessage.message}
              </div>

              <div className="pt-2 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
                  Ubah Status Pesan
                </p>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={
                        updatingId === selectedMessage.id ||
                        selectedMessage.status === st
                      }
                      onClick={() => void handleStatusChange(selectedMessage, st)}
                      className={cn(
                        'cursor-pointer px-3.5 py-2 min-h-[40px] rounded-full text-xs font-extrabold uppercase disabled:opacity-45',
                        selectedMessage.status === st
                          ? 'bg-[#0A0A0C] text-[#EEFF73] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                          : 'tls-btn-outline',
                      )}
                    >
                      Tandai {st}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
