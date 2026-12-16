import { AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/cn';
import { AnimatedSuccessCheck } from './AnimatedSuccessCheck';

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Notifikasi Portal"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-4 sm:right-5 z-50 flex flex-col gap-2.5 w-[min(340px,calc(100vw-2rem))] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-2xl',
            toast.closing ? 'tls-toast-exit' : 'tls-toast-enter',
            toast.tone === 'error'
              ? 'bg-[#0A0A0C] text-[#FFFFFF] border-[#F87171]/60'
              : 'bg-[#0A0A0C] text-[#FFFFFF] border-white/20',
          )}
        >
          <span
            className={cn(
              'mt-0.5 shrink-0',
              toast.tone === 'error'
                ? 'text-[#F87171]'
                : toast.tone === 'info'
                  ? 'text-[#5D2BFF]'
                  : 'text-[#EEFF73]',
            )}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            ) : toast.tone === 'info' ? (
              <Info className="w-5 h-5 text-[#EEFF73]" aria-hidden="true" />
            ) : (
              <AnimatedSuccessCheck size={20} />
            )}
          </span>

          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs font-black uppercase tracking-wider text-[#FFFFFF]">
              {toast.title}
            </p>
            {toast.description && (
              <p className="text-xs text-[#A1A1AA] leading-snug">
                {toast.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Tutup notifikasi"
            className="tls-pressable cursor-pointer w-7 h-7 rounded-full inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-white/10 shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
