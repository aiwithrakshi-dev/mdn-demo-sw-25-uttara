# Uttara responsive UI audit — 2026-12-04

## Scope

This update addresses the existing landing, legal, authentication, public chat, dashboard, inbox, Live, workspace and admin UI. The deterministic matrix covers all 39 route patterns in `client/public/manus-routes.json` at 360, 390, 480, 640, 768, 1024, 1280, 1440 and 1920 CSS pixels, in light and dark themes. Each route gets an actual content-ready wait, document-overflow check, page-error check and screenshot. Axe serious/critical checks are run on every route at 360 and 1440 pixels in both themes. Dynamic entity routes use real stored IDs; reset/invitation routes use invalid tokens to validate their safe error views.

The matrix is seeded-demo layout coverage, not an exhaustive proof of all production behavior. Business-hours and handoff-settings routes still render the existing generic settings fallback; their layout is included without pretending dedicated feature implementation is complete.

## Fixes

| ID | Surface | Finding and fix | Status |
|---|---|---|---|
| R01 | Shared shell | Intrinsic flex/grid children could widen the document. Added zero-minimum tracks/children and wrapping action groups. | Fixed |
| R02 | Dashboard | Wide table/chart views needed local scrolling and wrapping legends/headings instead of body overflow. | Fixed |
| R03 | Mobile shell | Fixed navigation/padding did not fully account for safe-area insets. Added matching content and navigation spacing; 44px search/toggle hit areas. | Fixed |
| R04 | Workspace | Extra mobile horizontal padding and three-column grids reduced readable width. Removed duplicate padding; collapsed grids; wrapped toolbars and article rows. | Fixed |
| R05 | Inbox | Three-pane intrinsic sizing, narrow drawer positioning and composer actions needed robust transitions. Added zero-minimum pane sizing, safe wrapping and overlay/mobile rules. | Fixed |
| R06 | Live / chat / auth | Long labels, multilingual content and controls could compete for width. Added shrink-safe content, wrapping metadata, stacked simulator fields and mobile touch sizing. | Fixed |
| R07 | Landing / legal | Intermediate header/footer/action layouts needed wrapping, grid adaptation and intrinsic guards. Added scoped flex/grid improvements and preserved internal proof-board scrolling. | Fixed |
| R08 | Review video | Added the requested review immediately after hero, with click-to-load native playback, English captions, transcript and honest demo/AI disclosure. | Implemented |
| R09 | Review button | Initial axe scan found an accessible/visible label mismatch caused by redundant aria/preview labeling. Use the visible text as the accessible name and treat the redundant poster as decorative within its labeled button. | Fixed; final recheck recorded below |
| R10 | Analytics / admin | Newly contained non-interactive ledgers needed keyboard-accessible scroll regions. Added named `role="region"` containers with `tabIndex=0` and the existing focus outline. | Fixed; final recheck recorded below |
| R11 | Landing-to-Live navigation | Lazy marketing CSS leaked bare `.lane-card*` styles into Live cards after SPA navigation. Scoped all corresponding landing selectors to `.marketing-shell`, including grouped rules. | Fixed; direct-versus-SPA regression recorded below |
| R12 | Desktop search | The icon-only mobile view passed, but desktop visible text/shortcut differed from the accessible name on 52 workspace cases. Align the name with visible text and keep a descriptive search tooltip. | Fixed; affected desktop cases rechecked |
| R13 | Inbox linked order | A desktop context-pane icon link had no accessible name. Add “View linked order” without changing its destination or behavior. | Fixed; affected desktop cases rechecked |

## Evidence

- `docs/responsive-results.json`: final matrix results, with exact routes, widths, themes, readiness, errors, overflow and axe findings.
- `docs/responsive-screenshots/`: route screenshots and review/table/drawer evidence.
- `docs/responsive-baseline.json`: retained partial first-pass results before the final accessibility/SPA corrections; not a clean final audit and not a full pre-change baseline.
- `docs/responsive-interactions.json`: keyboard video activation, no pre-activation MP4 request, actual playback, native controls/inline support, nine loaded English caption cues, transcript keyboard toggle, dashboard table containment, mobile navigation/Escape, inbox drawer containment, and landing-to-Live style isolation.
- `docs/PRODUCT_REVIEW.md` and `docs/PRODUCT_REVIEW_MANIFEST.json`: media source, narration, timing, encoding checks and editorial limits.

## Validation status

The final route matrix and interaction-regression totals are appended after their completion. TypeScript, semantic design lint, `git diff --check`, all 39 existing automated tests, and the production build passed after the source fixes. Existing large-chunk/config-script/Zod build warnings remain; these are not reported as performance-budget success.

Representative mobile landing, dashboard, inbox/list/detail and Live screenshots, plus mobile/tablet/desktop review sections and video frames, were visually inspected. The video is a narrated tour of actual approved demo screenshots, held for reading; it is not a fabricated testimonial or a new action recording. ffprobe confirms approximately 43.04 seconds at 1280 × 720, H.264/AAC with fast-start; peak audio is below clipping.

## Limits and publication

No new database schema or commerce behavior was added. Tests did not reset the shared production/demo workspace or submit real customer messages. Demo login/session creation and read-only navigation were used. Existing production gaps remain in `docs/OUTSTANDING.md`: full commerce/automation flows, dedicated settings implementations, expanded seed volumes, the complete 3D scroll story/budget, empty and extreme-data fixtures, screen-reader execution, browser/device diversity, Lighthouse/Core Web Vitals and sustained 200-update performance. A clean finite-width geometry/axe matrix does not establish those outcomes or correctness at every possible viewport.

The updated code is intended for a saved managed checkpoint and Preview. Auto-publish is disabled; this UI request does not republish the existing live version.

## Final results

- **702 / 702 responsive cases pass:** 39 route patterns × nine viewport widths × two themes; no recorded document overflow, page exceptions or content-load errors.
- **156 / 156 route/theme/viewport axe scans pass:** all 39 routes at 360 and 1440 pixels in both themes; zero serious or critical violations after targeted fixes.
- **30 / 30 targeted interaction checks pass**, including poster and player accessibility, keyboard activation, captions, lazy MP4 loading, transcript, table containment, mobile navigation, inbox drawer, and direct-versus-SPA Live style isolation.
- Existing automated tests: **39 / 39 pass**; TypeScript, semantic design lint, diff whitespace checks and production build pass.

The first complete matrix found 52 desktop cases affected by the same shared search-label mismatch, including four inbox cases with an unnamed linked-order icon. These were corrected and only the affected cases rerun. Earlier mobile review-button and scroll-region findings were also corrected. Final aggregate results are clean within the scope above.
