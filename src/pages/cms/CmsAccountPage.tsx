import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';

export function CmsAccountPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});

    const nextErrors: {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    } = {};

    if (currentPassword.length === 0) {
      nextErrors.currentPassword = 'Password saat ini wajib diisi.';
    }
    if (newPassword.length < 8) {
      nextErrors.newPassword = 'Password baru minimal 8 karakter.';
    } else if (newPassword === currentPassword) {
      nextErrors.newPassword =
        'Password baru harus berbeda dari password saat ini.';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword =
        'Konfirmasi password baru tidak cocok dengan password baru.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authService.changePassword(
        currentPassword,
        newPassword,
      );

      if (!result.success) {
        setErrorMessage(result.message);
        if (result.fields) {
          setFieldErrors({
            currentPassword: result.fields.currentPassword,
            newPassword: result.fields.newPassword,
          });
        }
        return;
      }

      const finalMsg =
        result.message ||
        'Password berhasil diperbarui. Seluruh sesi login di perangkat lain telah dicabut.';
      setSuccessMessage(finalMsg);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        tone: 'success',
        title: 'Password Diperbarui',
        description:
          'Sesi perangkat lain telah dicabut secara otomatis demi keamanan akun.',
      });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memperbarui password.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="tls-card relative overflow-hidden p-5 sm:p-6">
        <span
          aria-hidden="true"
          className="tls-accent-rule absolute top-0 left-0 right-0 h-[3px]"
        />
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF] dark:text-[#EEFF73]">
          Keamanan Akun Pengelola
        </p>
        <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase mt-1">
          Profil &amp; Ganti Password
        </h1>
        <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] mt-1">
          Autentikasi Ruang Web menggunakan username + password dengan
          cookie sesi HTTP-only yang aman.
        </p>
      </header>

      {/* Ringkasan Akun Aktif */}
      <section className="tls-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#5D2BFF] dark:text-[#EEFF73]">
          <ShieldCheck className="w-4 h-4" />
          <span>Identitas Sesi Aktif</span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="tls-panel p-3.5">
            <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
              Nama Tampilan
            </dt>
            <dd className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF] mt-1">
              {user?.displayName ?? '-'}
            </dd>
          </div>
          <div className="tls-panel p-3.5">
            <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
              Username
            </dt>
            <dd className="font-mono font-bold text-[#0A0A0C] dark:text-[#FFFFFF] mt-1">
              @{user?.username ?? '-'}
            </dd>
          </div>
          <div className="tls-panel p-3.5">
            <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
              Peran Pengelola Web
            </dt>
            <dd className="font-bold text-[#0A0A0C] dark:text-[#FFFFFF] mt-1">
              {user?.editorialRole === 'Pemimpin Ekskul Jurnalistik'
                ? 'Pengelola Web'
                : (user?.editorialRole ?? '-')}
            </dd>
          </div>
          <div className="tls-panel p-3.5">
            <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C5C66] dark:text-[#A1A1AA]">
              Level Akses CMS
            </dt>
            <dd className="font-mono font-bold text-[#5D2BFF] dark:text-[#EEFF73] mt-1">
              {user?.accessLevel ?? '-'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Form Ganti Password */}
      <section className="tls-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#5D2BFF] dark:text-[#EEFF73]" />
          <h2 className="font-sans text-lg font-black uppercase">
            Ubah Password Akun
          </h2>
        </div>

        <p className="text-xs text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
          Setelah password berhasil diubah, sesi di perangkat/browser ini tetap
          aktif, sedangkan <strong>semua sesi di perangkat lain</strong> akan
          langsung dicabut secara otomatis.
        </p>

        {successMessage && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#DCFCE7] dark:bg-[#143321] border border-[#86EFAC] dark:border-[#166534] flex items-start gap-2.5 text-xs font-semibold text-[#166534] dark:text-[#86EFAC]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#3A161A] border border-[#FCA5A5] dark:border-[#7F1D1D] text-xs font-semibold text-[#991B1B] dark:text-[#FECACA]"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label
              htmlFor="account-current-password"
              className="block text-xs font-extrabold uppercase"
            >
              Password Saat Ini *
            </label>
            <div className="relative">
              <input
                id="account-current-password"
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full min-h-[44px] pl-3 pr-10 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={
                  showCurrent
                    ? 'Sembunyikan password saat ini'
                    : 'Tampilkan password saat ini'
                }
                className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                {showCurrent ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {fieldErrors.currentPassword && (
              <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {fieldErrors.currentPassword}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="account-new-password"
              className="block text-xs font-extrabold uppercase"
            >
              Password Baru (minimal 8 karakter) *
            </label>
            <div className="relative">
              <input
                id="account-new-password"
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full min-h-[44px] pl-3 pr-10 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={
                  showNew
                    ? 'Sembunyikan password baru'
                    : 'Tampilkan password baru'
                }
                className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#5C5C66] dark:text-[#A1A1AA]"
              >
                {showNew ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {fieldErrors.newPassword && (
              <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {fieldErrors.newPassword}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="account-confirm-password"
              className="block text-xs font-extrabold uppercase"
            >
              Konfirmasi Password Baru *
            </label>
            <input
              id="account-confirm-password"
              type={showNew ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm bg-[#FFFFFF] dark:bg-[#0A0A0C] border border-[#D1D1D9] dark:border-[#3A3A44] rounded-xl"
            />
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-full text-xs font-extrabold uppercase tracking-wider"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Simpan Password Baru</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
