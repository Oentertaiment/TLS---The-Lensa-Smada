import type {
  AuthLoginResult,
  AuthUser,
  DemoLoginResult,
  LoginValidationResult,
} from '../types/editorial';
import { apiClient } from './apiClient';

const DEMO_FAILURE_USERNAMES = new Set(['gagal', 'invalid', 'error', 'tolak']);

export function validateLoginCredentials(
  username: string,
  password: string,
): LoginValidationResult {
  const errors: LoginValidationResult['errors'] = {};
  const trimmedUsername = username.trim();

  if (trimmedUsername.length === 0) {
    errors.username = 'Nama pengguna wajib diisi.';
  } else if (trimmedUsername.length < 3) {
    errors.username = 'Nama pengguna minimal 3 karakter.';
  } else if (!/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
    errors.username =
      'Nama pengguna hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.';
  }

  if (password.trim().length === 0) {
    errors.password = 'Password wajib diisi.';
  } else if (password.length < 6) {
    errors.password = 'Password minimal 6 karakter.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function simulateDemoLogin(
  username: string,
  password: string,
): Promise<DemoLoginResult> {
  const validation = validateLoginCredentials(username, password);

  await new Promise<void>((resolve) => {
    setTimeout(resolve, 220);
  });

  if (!validation.valid) {
    return {
      success: false,
      mode: 'demo',
      message:
        validation.errors.username ??
        validation.errors.password ??
        'Periksa kembali Nama Pengguna dan Password Anda.',
    };
  }

  const normalizedUsername = username.trim().toLowerCase();
  if (DEMO_FAILURE_USERNAMES.has(normalizedUsername)) {
    return {
      success: false,
      mode: 'demo',
      message:
        'Simulasi gagal masuk: Nama Pengguna atau Password tidak cocok pada mode demonstrasi.',
    };
  }

  return {
    success: true,
    mode: 'demo',
    message:
      'Simulasi masuk berhasil (Mode Demo Frontend — siap terhubung ke API autentikasi di masa mendatang).',
    user: {
      displayName: username.trim(),
      roleLabel: 'Anggota Jurnalis (Demo)',
    },
  };
}

export async function login(
  username: string,
  password: string,
): Promise<AuthLoginResult> {
  const validation = validateLoginCredentials(username, password);
  if (!validation.valid) {
    return {
      success: false,
      mode: apiClient.config.mode,
      status: 400,
      message:
        validation.errors.username ??
        validation.errors.password ??
        'Periksa kembali Nama Pengguna dan Password Anda.',
      fields: validation.errors,
    };
  }

  if (!apiClient.isRestMode()) {
    const demoRes = await simulateDemoLogin(username, password);
    return {
      success: demoRes.success,
      mode: 'demo',
      status: demoRes.success ? 200 : 401,
      message: demoRes.message,
      ...(demoRes.success
        ? {
            user: {
              id: 'demo-user',
              username: username.trim().toLowerCase(),
              displayName: demoRes.user?.displayName ?? username.trim(),
              editorialRole: 'Reporter',
              accessLevel: 'CONTRIBUTOR',
            },
          }
        : {}),
    };
  }

  const res = await apiClient.post<{ user: AuthUser }>('/auth/login', {
    username: username.trim().toLowerCase(),
    password,
  });

  if (!res.ok) {
    const isRateLimited =
      res.status === 429 || res.error?.code === 'RATE_LIMITED';
    return {
      success: false,
      mode: 'rest',
      status: res.status,
      message: isRateLimited
        ? (res.error?.message ??
          'Terlalu banyak percobaan masuk. Silakan tunggu beberapa menit sebelum mencoba lagi.')
        : (res.error?.message ?? 'Nama pengguna atau password tidak sesuai.'),
      fields: res.error?.fields
        ? {
            username: res.error.fields.username,
            password: res.error.fields.password,
          }
        : undefined,
    };
  }

  return {
    success: true,
    mode: 'rest',
    status: res.status,
    message: `Selamat datang kembali, ${res.data.user.displayName.trim().toLowerCase() === 'ketua jurnalistik' ? 'Pengelola Website' : res.data.user.displayName}. Sesi website Anda aktif.`,
    user: res.data.user,
  };
}

export async function getCurrentUser(
  signal?: AbortSignal,
): Promise<AuthUser | null> {
  if (!apiClient.isRestMode()) {
    return null;
  }

  const res = await apiClient.get<AuthUser>('/auth/me', { signal });
  if (!res.ok || !res.data) {
    return null;
  }
  return res.data;
}

export async function logout(): Promise<boolean> {
  if (!apiClient.isRestMode()) {
    return true;
  }
  const res = await apiClient.post<{ loggedOut: boolean }>('/auth/logout');
  return res.ok;
}

export interface ChangePasswordResult {
  success: boolean;
  message: string;
  fields?: {
    currentPassword?: string;
    newPassword?: string;
  };
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const res = await apiClient.post<{ message: string }>(
    '/auth/change-password',
    {
      currentPassword,
      newPassword,
    },
  );

  if (!res.ok) {
    return {
      success: false,
      message: res.error?.message ?? 'Gagal memperbarui password.',
      fields: res.error?.fields
        ? {
            currentPassword: res.error.fields.currentPassword,
            newPassword: res.error.fields.newPassword,
          }
        : undefined,
    };
  }

  return {
    success: true,
    message:
      res.data?.message ??
      'Password berhasil diperbarui dan sesi perangkat lain telah dicabut.',
  };
}

export const authService = {
  validateLoginCredentials,
  simulateDemoLogin,
  login,
  getCurrentUser,
  logout,
  changePassword,
};
