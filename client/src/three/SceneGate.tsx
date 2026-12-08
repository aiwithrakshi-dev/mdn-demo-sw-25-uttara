/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { lazy, Suspense, useEffect, useState } from 'react';
import { POSTER_URL } from '@/lib/api';
import type { ParcelSceneProps } from './ParcelScene';

const Scene = lazy(() => import('./ParcelScene'));

export default function SceneGate({ posterUrl = POSTER_URL, className = '' }: ParcelSceneProps) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const update = () => setAllowed(!motion.matches && !device.connection?.saveData && (device.deviceMemory ?? 8) > 4);
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);
  const poster = <img src={posterUrl} className={className} alt="Matte phone and rose-taped parcels" loading="eager" />;
  return allowed ? <Suspense fallback={poster}><Scene posterUrl={posterUrl} className={className} /></Suspense> : poster;
}
