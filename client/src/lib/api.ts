/** Thin fetch wrapper for the Kopeja API. All errors carry an Albanian message. */

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;

export function buildQuery(params?: Params): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

async function request<T>(method: string, url: string, body?: unknown, params?: Params): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${url}${buildQuery(params)}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Nuk ka lidhje me serverin. Kontrolloni internetin dhe provoni përsëri.', 0);
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const d = (data ?? {}) as { message?: string; fieldErrors?: Record<string, string> };
    if (res.status === 401 && !url.startsWith('/auth/')) {
      window.dispatchEvent(new CustomEvent('kopeja:unauthorized'));
    }
    throw new ApiError(d.message ?? 'Ndodhi një gabim. Provoni përsëri.', res.status, d.fieldErrors);
  }
  return data as T;
}

export const api = {
  get: <T>(url: string, params?: Params) => request<T>('GET', url, undefined, params),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  patch: <T>(url: string, body?: unknown) => request<T>('PATCH', url, body ?? {}),
  delete: <T>(url: string) => request<T>('DELETE', url),
  upload: <T>(url: string, form: FormData) => request<T>('POST', url, form),
};
