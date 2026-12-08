/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Flip } from 'gsap/Flip';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { motion } from './tokens';
gsap.registerPlugin(useGSAP, Flip, DrawSVGPlugin);
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) { const ref = useRef<HTMLDivElement>(null); useGSAP(() => { const mm = gsap.matchMedia(); mm.add('(prefers-reduced-motion: no-preference)', () => { gsap.from(ref.current, { opacity: 0, y: motion.distance, duration: motion.dur.sm, ease: motion.ease.enter }); }); return () => mm.revert(); }, { scope: ref }); return <div ref={ref} className={className}>{children}</div>; }
export function DrawLine() { const ref = useRef<SVGSVGElement>(null); useGSAP(() => { const mm = gsap.matchMedia(); mm.add('(prefers-reduced-motion: no-preference)', () => { gsap.from('.timeline-line', { drawSVG: 0, duration: motion.dur.lg, ease: motion.ease.enter }); }); return () => mm.revert(); }, { scope: ref }); return <svg ref={ref} className="draw-line" viewBox="0 0 10 100" aria-hidden="true"><path className="timeline-line" d="M5 0 V100" stroke="var(--resolved)" strokeWidth="1.5" fill="none"/></svg>; }
export function flipMove(fn: () => void) { const state = Flip.getState('[data-flip-id]'); fn(); requestAnimationFrame(() => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) Flip.from(state, { duration: motion.dur.md, ease: motion.ease.enter, absolute: true }); }); }
