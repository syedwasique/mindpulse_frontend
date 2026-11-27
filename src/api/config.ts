// Backend base URL. In production (Vercel) set VITE_API_BASE_URL to the Railway URL.
// In local dev it can stay empty: the Vite proxy forwards /analyze and /chat to Flask.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const LOCAL_FLASK = 'http://127.0.0.1:5000';

// Candidate URLs for a backend path. The direct-to-local-Flask fallback is dev-only.
export function apiUrls(path: string): string[] {
  const primary = `${API_BASE_URL}${path}`;
  return import.meta.env.DEV ? [primary, `${LOCAL_FLASK}${path}`] : [primary];
}
