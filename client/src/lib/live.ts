/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export function useLiveUpdates() {
  const query = useQueryClient();
  useEffect(() => {
    const controller = new AbortController();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    const refresh = () => {
      if (refreshTimer) return;
      refreshTimer = setTimeout(() => {
        void query.invalidateQueries({ predicate: item => ['/conversations', '/dashboard', '/usage', '/notifications'].some(prefix => String(item.queryKey[0]).startsWith(prefix)) });
        refreshTimer = undefined;
      }, 300);
    };
    async function stream() {
      let reconnect = true;
      try {
        let token = '';
        try { token = sessionStorage.getItem('ut_token') || ''; } catch { /* Cookie authentication remains available. */ }
        const response = await fetch('/api/v1/events', { credentials: 'include', headers: token ? { Authorization: 'Bearer ' + token } : {}, signal: controller.signal });
        if (response.status === 401 || response.status === 403) { reconnect = false; return; }
        if (!response.ok || !response.body) throw new Error('Live updates temporarily unavailable');
        failures = 0;
        const reader = response.body.getReader();
        try {
          while (!controller.signal.aborted) {
            const chunk = await reader.read();
            if (chunk.done) break;
            refresh();
          }
        } finally { reader.releaseLock(); }
      } catch {
        failures += 1;
      } finally {
        if (reconnect && !controller.signal.aborted) {
          const delay = Math.min(30_000, 1000 * 2 ** Math.min(failures, 5));
          reconnectTimer = setTimeout(() => { void stream(); }, delay);
        }
      }
    }
    void stream();
    return () => {
      controller.abort();
      if (refreshTimer) clearTimeout(refreshTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [query]);
}
