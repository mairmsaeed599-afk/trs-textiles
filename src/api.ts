let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export async function apiRequest<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data && String(data.error)) ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

export function formatPKR(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  return `Rs. ${Math.round(num).toLocaleString('en-PK')}`;
}

export function formatWhatsAppNumber(raw: string | undefined): string {
  const digits = String(raw || '+923414805407').replace(/\D+/g, '');
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits || '923414805407';
}
