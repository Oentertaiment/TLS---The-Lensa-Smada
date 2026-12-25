import type { ApiPaginationMeta } from '../types/editorial';

export type ApiMode = 'demo' | 'rest';

export interface ApiClientConfig {
  mode: ApiMode;
  baseUrl: string;
  timeoutMs: number;
}

export type ApiQueryParams = Record<
  string,
  string | number | boolean | undefined | null
>;

import { notifyLiveContentUpdated } from '../utils/liveSync';

export interface ApiRequestOptions {
  params?: ApiQueryParams;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  status: number;
  fields?: Record<string, string>;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  mode: ApiMode;
  data: T;
  meta?: ApiPaginationMeta;
  timestamp: string;
  error?: ApiErrorPayload;
}

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fields?: Record<string, string>;

  constructor(
    message: string,
    status = 500,
    code = 'NETWORK_ERROR',
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const rawEnvMode =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_API_MODE === 'string'
    ? import.meta.env.VITE_API_MODE.trim().toLowerCase()
    : '';

const envBaseUrl =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : '';

const resolvedMode: ApiMode =
  rawEnvMode === 'demo'
    ? 'demo'
    : rawEnvMode === 'rest' || envBaseUrl.length > 0
      ? 'rest'
      : 'demo';

const resolvedBaseUrl =
  envBaseUrl.length > 0
    ? envBaseUrl.replace(/\/+$/, '')
    : 'http://localhost:4000/api/v1';

const rawTimeoutMs =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_API_TIMEOUT_MS === 'string'
    ? Number.parseInt(import.meta.env.VITE_API_TIMEOUT_MS.trim(), 10)
    : Number.NaN;

const resolvedTimeoutMs =
  Number.isFinite(rawTimeoutMs) && rawTimeoutMs >= 3000 && rawTimeoutMs <= 120000
    ? rawTimeoutMs
    : 30_000;

export const API_CLIENT_CONFIG: ApiClientConfig = {
  mode: resolvedMode,
  baseUrl: resolvedBaseUrl,
  timeoutMs: resolvedTimeoutMs,
};

export function isRestApiMode(): boolean {
  return API_CLIENT_CONFIG.mode === 'rest';
}

export function buildApiEndpoint(
  path: string,
  params?: ApiQueryParams,
): string {
  const cleanBase = API_CLIENT_CONFIG.baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const urlPath = `${cleanBase}${cleanPath}`;

  if (!params) {
    return urlPath;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `${urlPath}?${queryString}` : urlPath;
}

export function createDemoApiResponse<T>(
  data: T,
  status = 200,
  meta?: ApiPaginationMeta,
): ApiResponse<T> {
  return {
    ok: status >= 200 && status < 300,
    status,
    mode: 'demo',
    data,
    ...(meta ? { meta } : {}),
    timestamp: new Date().toISOString(),
  };
}

export async function resolveLocalRepository<T>(
  _endpoint: string,
  resolver: () => T,
  _options?: ApiRequestOptions,
): Promise<ApiResponse<T>> {
  const result = resolver();
  return Promise.resolve(createDemoApiResponse(result, 200));
}

function createAbortSignalWithTimeout(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

const TRANSIENT_RETRY_STATUSES = new Set([502, 503, 504]);
const GET_RETRY_DELAY_MS = 800;

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
  options?: ApiRequestOptions,
): Promise<ApiResponse<T>> {
  const maxAttempts = method === 'GET' ? 2 : 1;
  let lastResult: ApiResponse<T> | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    lastResult = await executeRequest<T>(method, path, body, options);
    if (
      lastResult.ok ||
      attempt >= maxAttempts ||
      !TRANSIENT_RETRY_STATUSES.has(lastResult.status)
    ) {
      return lastResult;
    }
    await waitWithSignal(GET_RETRY_DELAY_MS * attempt, options?.signal);
  }

  return lastResult!;
}

async function executeRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
  options?: ApiRequestOptions,
): Promise<ApiResponse<T>> {
  const url = buildApiEndpoint(path, options?.params);
  const timeoutMs = options?.timeoutMs ?? API_CLIENT_CONFIG.timeoutMs;
  const { signal, cleanup, didTimeout } = createAbortSignalWithTimeout(
    timeoutMs,
    options?.signal,
  );

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options?.headers,
  };

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      serializedBody = body;
    } else {
      headers['Content-Type'] = 'application/json';
      serializedBody = JSON.stringify(body);
    }
  }

  try {
    const isPrivateEndpoint =
      path.startsWith('/admin/') || path.startsWith('/auth/');
    const response = await fetch(url, {
      method,
      credentials: 'include',
      cache: method === 'GET' && isPrivateEndpoint ? 'no-store' : 'default',
      headers,
      body: serializedBody,
      signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    let parsed: Partial<ApiResponse<T>> | null = null;
    if (contentType.includes('application/json')) {
      try {
        parsed = (await response.json()) as Partial<ApiResponse<T>>;
      } catch {
        parsed = null;
      }
    }

    if (parsed && typeof parsed.ok === 'boolean') {
      if (parsed.ok && method !== 'GET' && !path.startsWith('/auth/')) {
        notifyLiveContentUpdated(path);
      }
      return {
        ok: parsed.ok,
        status: parsed.status ?? response.status,
        mode: parsed.mode ?? 'rest',
        data: (parsed.data ?? null) as T,
        ...(parsed.meta ? { meta: parsed.meta } : {}),
        ...(parsed.error ? { error: parsed.error } : {}),
        timestamp: parsed.timestamp ?? new Date().toISOString(),
      };
    }

    if (response.ok) {
      if (method !== 'GET' && !path.startsWith('/auth/')) {
        notifyLiveContentUpdated(path);
      }
      return {
        ok: true,
        status: response.status,
        mode: 'rest',
        data: (parsed ?? null) as T,
        timestamp: new Date().toISOString(),
      };
    }

    return {
      ok: false,
      status: response.status,
      mode: 'rest',
      data: null as T,
      error: {
        code: response.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR',
        message:
          response.status === 429
            ? 'Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.'
            : `Permintaan ke server gagal (HTTP ${response.status}).`,
        status: response.status,
      },
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    if (didTimeout()) {
      return {
        ok: false,
        status: 408,
        mode: 'rest',
        data: null as T,
        error: {
          code: 'REQUEST_TIMEOUT',
          message:
            'Koneksi ke server melampaui batas waktu. Silakan coba lagi.',
          status: 408,
        },
        timestamp: new Date().toISOString(),
      };
    }

    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }

    return {
      ok: false,
      status: 0,
      mode: 'rest',
      data: null as T,
      error: {
        code: 'NETWORK_ERROR',
        message:
          'Tidak dapat terhubung ke server API THE LENSA SMADA. Pastikan server backend aktif.',
        status: 0,
      },
      timestamp: new Date().toISOString(),
    };
  } finally {
    cleanup();
  }
}

export function unwrapApiResponse<T>(res: ApiResponse<T>): T {
  if (!res.ok) {
    throw new ApiRequestError(
      res.error?.message ?? 'Gagal memuat data dari server.',
      res.error?.status ?? res.status,
      res.error?.code ?? 'API_ERROR',
      res.error?.fields,
    );
  }
  return res.data;
}

export const apiClient = {
  config: API_CLIENT_CONFIG,
  isRestMode: isRestApiMode,
  buildApiEndpoint,
  createDemoApiResponse,
  resolveLocalRepository,
  get<T>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return request<T>('GET', path, undefined, options);
  },
  post<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<ApiResponse<T>> {
    return request<T>('POST', path, body, options);
  },
  patch<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<ApiResponse<T>> {
    return request<T>('PATCH', path, body, options);
  },
  put<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<ApiResponse<T>> {
    return request<T>('PUT', path, body, options);
  },
  delete<T>(
    path: string,
    options?: ApiRequestOptions,
  ): Promise<ApiResponse<T>> {
    return request<T>('DELETE', path, undefined, options);
  },
};
