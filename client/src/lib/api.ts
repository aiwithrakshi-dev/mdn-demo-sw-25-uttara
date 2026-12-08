/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { useQuery, useQueryClient } from '@tanstack/react-query';
export const APP_NAME = 'Uttara';
export const POSTER_URL = '/parcel-poster.webp';
export type Row = Record<string, any>;
export type Session = { user: { id: string; name: string; email: string; role: string }; org: { id: string; name: string; slug: string; aiEnabled: boolean; isDemo: boolean }; organizations: Row[]; token?: string };
export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let token = ''; try { token = sessionStorage.getItem('ut_token') || ''; } catch {}
  const r = await fetch('/api/v1' + path, { method, credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || 'Something went wrong. Please try again.');
  return data as T;
}
export function keepToken(token?: string) { try { if (token) sessionStorage.setItem('ut_token', token); else sessionStorage.removeItem('ut_token'); } catch {} }
export function useData<T = any>(path: string) { return useQuery<T>({ queryKey: [path], queryFn: () => api<T>(path), retry: 1 }); }
export function useRefresh() { const q = useQueryClient(); return () => q.invalidateQueries(); }
export function money(paise: number = 0) { return '₹' + Math.round(paise / 100).toLocaleString('en-IN'); }
export function count(value: number = 0) { return value.toLocaleString('en-IN'); }
export function readable(value: string = '') { return value.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()); }
export const laneNames: Record<string, string> = { ai_handling: 'AI handling', waiting_customer: 'Waiting on customer', needs_human: 'Needs human', resolved: 'Resolved' };
