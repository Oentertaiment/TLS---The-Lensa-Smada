import type {
  DemoLoginResult,
  LoginValidationResult,
} from '../types/editorial';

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
      roleLabel: 'Anggota Redaksi (Demo)',
    },
  };
}

export const authService = {
  validateLoginCredentials,
  simulateDemoLogin,
};
