/* Thin API client for the Banana Studio backend.
   - Reads the access token set by the auth store.
   - Unwraps the `{ data }` envelope.
   - On 401, tries a one-shot token refresh then retries. */

export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let accessToken: string | null = null;
let refreshFn: (() => Promise<string | null>) | null = null;
let onAuthFail: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function configureApi(opts: {
  refreshFn: () => Promise<string | null>;
  onAuthFail: () => void;
}): void {
  refreshFn = opts.refreshFn;
  onAuthFail = opts.onAuthFail;
}

/**
 * Endpoints that must never trigger the refresh-and-retry dance: `/auth/refresh`
 * would recurse, and a 401 from login or logout is a real answer rather than a
 * stale access token. `/auth/me` is deliberately NOT in this list — it is the
 * first call after a page reload, and excluding the whole `/auth/` prefix made a
 * reload sign the user out whenever the 15-minute access token had expired.
 */
const NO_REFRESH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout'];

function skipsRefresh(path: string): boolean {
  return NO_REFRESH_PATHS.some((p) => path.startsWith(p));
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** multipart form data (file upload) — sent as-is, no JSON headers */
  form?: FormData;
  signal?: AbortSignal;
}

async function rawFetch(path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (options.form) {
    body = options.form;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  return fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
  });
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const message =
      typeof payload === 'object' && payload && 'message' in payload
        ? Array.isArray((payload as { message: unknown }).message)
          ? ((payload as { message: string[] }).message.join(', '))
          : String((payload as { message: unknown }).message)
        : `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }
  return (typeof payload === 'object' && payload && 'data' in payload
    ? (payload as { data: T }).data
    : (payload as T));
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await rawFetch(path, options, accessToken);

  if (res.status === 401 && refreshFn && !skipsRefresh(path)) {
    const newToken = await refreshFn();
    if (newToken) {
      accessToken = newToken;
      res = await rawFetch(path, options, newToken);
    } else {
      onAuthFail?.();
    }
  }
  return handle<T>(res);
}

/** Authenticated binary fetch (refresh-aware) — for thumbnails / file previews. */
export async function apiBlob(path: string): Promise<Blob> {
  let res = await rawFetch(path, {}, accessToken);
  if (res.status === 401 && refreshFn && !skipsRefresh(path)) {
    const newToken = await refreshFn();
    if (newToken) {
      accessToken = newToken;
      res = await rawFetch(path, {}, newToken);
    } else {
      onAuthFail?.();
    }
  }
  if (!res.ok) throw new ApiError(res.status, `Request failed (${res.status})`);
  return res.blob();
}

export const apiClient = {
  get: <T>(path: string, signal?: AbortSignal) => api<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => api<T>(path, { method: 'PATCH', body }),
  del: <T>(path: string) => api<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData) => api<T>(path, { method: 'POST', form }),
  blob: (path: string) => apiBlob(path),
};
