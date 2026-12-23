const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// One helper for every logged-in request
export async function apiFetch<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' = 'GET',
  body?: object,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // token expired: go back to login
  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.assign('/login');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error([data?.message ?? 'Request failed'].flat().join(', '));
  }
  return data as T;
}