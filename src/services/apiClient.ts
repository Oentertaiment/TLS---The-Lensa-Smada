export type ApiMode = 'demo' | 'rest';

export interface ApiClientConfig {
  mode: ApiMode;
  baseUrl: string;
  timeoutMs: number;
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  status: number;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  mode: ApiMode;
  data: T;
  timestamp: string;
  error?: ApiErrorPayload;
}

const envBaseUrl =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL
    : '';

export const API_CLIENT_CONFIG: ApiClientConfig = {
  mode: 'demo',
  baseUrl: envBaseUrl,
  timeoutMs: 8000,
};

export function buildApiEndpoint(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): string {
  const cleanBase = API_CLIENT_CONFIG.baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const urlPath = `${cleanBase}${cleanPath}`;

  if (!params) {
    return urlPath;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `${urlPath}?${queryString}` : urlPath;
}

export function createDemoApiResponse<T>(
  data: T,
  status = 200,
): ApiResponse<T> {
  return {
    ok: status >= 200 && status < 300,
    status,
    mode: 'demo',
    data,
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

export const apiClient = {
  config: API_CLIENT_CONFIG,
  buildApiEndpoint,
  createDemoApiResponse,
  resolveLocalRepository,
};
