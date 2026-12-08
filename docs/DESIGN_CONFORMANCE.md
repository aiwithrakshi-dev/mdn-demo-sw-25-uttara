# Design conformance

**Assessment date:** 2026-12-03
**Scope:** Functional demo review, not a full-production readiness sign-off.

## Verdict

Uttara has a coherent warm-counter design system implemented in source: both theme token sets are present, the shared UI vocabulary and living style-guide route exist, motion primitives use GSAP timing tokens with reduced-motion branches, and the 3D scene has a poster fallback. Conformance is **partial**, not a clean aggregate pass. The style guide does not yet demonstrate every required component state, the landing scroll story is not built as specified, the reported 3D engine/scene payload is **254.19 KB**, above the **220 KB gzip** budget, and the exhaustive responsive, worst-case, screen-reader, Lighthouse, Core Web Vitals, and 200-updates-per-minute measurements are not evidenced in the current audit artifacts.

No aggregate acceptance item is treated as passed merely because a related screen or component exists.

## Evidence reviewed

- `DESIGN.md` — design source of truth and requirements.
- `client/src/styles/tokens.css` — light and dark semantic tokens.
- `client/src/components/ui/uttara.tsx` and `client/src/features/WorkspacePages.tsx` — shared components and `/app/design-system` implementation.
- `client/src/motion/` — motion primitives and timing tokens.
- `client/src/three/SceneGate.tsx` and `client/src/three/ParcelScene.tsx` — pre-import reduced-motion, Save-Data, and low-memory gating, plus in-engine WebGL detection, visibility pause, demand rendering, and poster fallback.
- `client/src/App.tsx` — route inventory.
- `docs/visual-audit-results.json` — existing visual artifact, limited to the recorded 360px light routes. A separate audit run currently reports 43 seeded cases clean but was interrupted by navigation; it is not a final audit result.
- `docs/api-walkthrough-results.json` — functional evidence used only where relevant to visible product behavior.
- `docs/TEST_REPORT.md` and `docs/AUDIT_REPORT.md` — **pending parent-agent write-up; not treated as current evidence**.

## Conformance matrix

| Area | Status | Evidence and honest limit |
|---|---|---|
| Semantic color tokens | **Pass for implemented tokens** | `tokens.css` defines the required light and dark semantic colors, including customer, AI, human, resolved, waiting, and alert identities. Representative ratios are measured below. This does not prove every rendered text pair. |
| Typography, spacing, radius, and shadows | **Partial** | The token stylesheet and `DESIGN.md` define the requested scales and the app uses shared styles. A complete rendered audit of every component and route is not evidenced. |
| Shared UI vocabulary | **Partial** | Shared Button, Panel, Bubble, Pill, Empty, ErrorState, Loading, Toggle and related components are present. The style guide includes a useful subset of states, but not every required component in every hover, active, focus, disabled, loading, empty, and error state in both themes. |
| Living style guide | **Partial** | `/app/design-system` is routed and renders token swatches, computed contrast, type samples, component states, motion replay, and depth references. Full specification coverage is incomplete, including the complete state matrix and full 3D story presentation. |
| Motion system | **Partial** | `client/src/motion/` contains shared GSAP primitives and tokenized durations; the scene and chat use reduced-motion checks. 60 fps, long-task, and route-wide performance traces are not measured here. |
| 3D placement and fallback | **Partial** | `SceneGate` prevents importing the 3D engine when reduced motion is enabled, Save-Data is requested, or device memory is 4 GB or less; `ParcelScene` additionally checks WebGL, uses `frameloop="demand"`, pauses when not visible, and renders a poster fallback. The full pinned landing scroll story is not built, and the reported engine+scene payload is 254.19 KB, above the 220 KB gzip target. |
| Landing page story | **Not met** | The current scene is a procedural idle composition. The specified four-stage ScrollTrigger story (Ask, Answer, Rescue, Resolve) is not evidenced as implemented. |
| Responsive visual audit | **Partial** | `docs/visual-audit-results.json` records the current 360px light audit for the listed public routes. A later 43-seeded-case run is currently clean but was interrupted by navigation and is being resumed; it is not a final audit. The required 768/1280/1920 widths, dark theme coverage, seeded/empty/worst-case fixtures, or every app/admin route remain unevidenced. |
| Accessibility | **Pending measurement** | Existing artifact rows show no axe findings for the recorded routes, but exhaustive keyboard, screen-reader, WCAG, and all-route axe verification is not evidenced. |
| Performance budgets | **Not measured** | The current materials do not establish landing LCP, INP, CLS, Lighthouse scores, app JS gzip, 3D gzip, or Live-board 200-update behavior. |
| Skills/audit process | **Partial** | Local skill notes are present, but account-level imports and complete read-through of all requested skills are not confirmed. |

## Measured contrast from source tokens

The following table was generated by parsing `client/src/styles/tokens.css` and calculating WCAG relative-luminance ratios from the exact six-digit token values. It is a representative semantic-pair check, not a claim that every possible text/background combination has been audited.

| Pair | Light | Dark | AA normal text | AA large text |
|---|---:|---:|:---:|:---:|
| `--ink` on `--canvas` | 17.22:1 | 16.26:1 | Pass | Pass |
| `--ink` on `--surface` | 18.26:1 | 15.16:1 | Pass | Pass |
| `--ink-2` on `--canvas` | 5.86:1 | 8.19:1 | Pass | Pass |
| `--ink-2` on `--surface` | 6.21:1 | 7.63:1 | Pass | Pass |
| `--on-primary` on `--primary` | 6.31:1 | 7.15:1 | Pass | Pass |
| `--human` on `--surface` | 8.61:1 | 8.31:1 | Pass | Pass |
| `--resolved` on `--surface` | 5.95:1 | 8.55:1 | Pass | Pass |
| `--waiting` on `--surface` | 5.19:1 | 9.47:1 | Pass | Pass |
| `--alert` on `--surface` | 6.57:1 | 6.46:1 | Pass | Pass |
| `--primary` on `--canvas` | 5.95:1 | 7.34:1 | Pass | Pass |

The style-guide implementation computes a smaller in-browser subset (`ink/canvas`, `ink-2/surface`, `on-primary/primary`, `human/surface`, `resolved/surface`, `waiting/surface`, and `alert/surface`). The broader table above is the source-token measurement for this documentation task.

## Required follow-up before calling design conformance complete

1. Build and measure the landing ScrollTrigger story and confirm the 3D chunk is below 220 KB gzip, or document an approved replacement.
2. Complete the style-guide state matrix in both themes, including focus-visible, hover, active, disabled, loading, empty, and error states for all required primitives.
3. Resume and publish the full responsive/theme/worst-case visual audit (the current 43-seeded-case run was interrupted by navigation), keyboard and screen-reader pass, all-route axe results, and the motion/performance traces.
4. Link the parent-authored [`TEST_REPORT.md`](TEST_REPORT.md) and [`AUDIT_REPORT.md`](AUDIT_REPORT.md) once those pending reports exist.

## Final evidence addendum — 2026-12-03

The seeded route audit completed 149 cases at 360/1440 px in both themes with zero recorded failures; axe at 360 px in both themes reported no serious/critical violations. This supersedes earlier interrupted 43-case notes, not the unexecuted four-width/empty/worst-case matrix. The final managed security recheck has zero open findings. Type/design checks and 39 automated tests pass. Knowledge-source rendering and ended-SSE reconnection pass focused browser tests. Living-guide contrast now uses semantic variables directly and updates on theme changes; `design-contrast-ui.json` records the verified light/dark values. Full production acceptance remains open as detailed in ACCEPTANCE and OUTSTANDING.

## MyDesignNexus attribution/media delta

Global credit uses existing canvas/ink/primary tokens, normal flow, wrapping and a44px link target with mobile-navigation clearance. Full-guide UI retains click-to-load native controls, English captions and readable transcript/chapter navigation; media footer branding never obscures screen controls. Recorded UI and source image aspect ratios are preserved. Full production/motion acceptance remains partial as recorded in OUTSTANDING.md.
