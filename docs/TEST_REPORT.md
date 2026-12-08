# Test report

## Delivery status

This is a functional managed demo, not a production-acceptance pass. All results below distinguish automated checks from the much broader requested validation. Final route/security receipts are recorded in `AUDIT_REPORT.md`.

## Executed checks

| Check | Result | Evidence |
|---|---|---|
| TypeScript | Passed | `pnpm check`, final check log |
| Design lint | Passed, 35 source files at the checkpoint before final fixes | `pnpm lint:design` |
| Vitest/Supertest baseline after verified-order correction | 39 tests passed | `server/api.test.ts`, `server/security.test.ts`, `server/resolution.test.ts`, legacy auth/platform tests |
| Live API walkthrough | 31 checks passed | `api-walkthrough-results.json` |
| Vite + server production build | Passed | Production bundle generated; large-chunk warning remains |
| Seeded route screenshot/axe audit | 149 cases, zero recorded failures; axe at 360 px in both themes reports no serious/critical violations | `visual-audit-results.json` |

The live API walkthrough verifies all seven demo logins, wrong-password rejection, analyst inbox denial, owner admin denial, cross-brand order isolation, public persona privacy, unverified fact blocking and verified order replies in English/Hindi/Kannada, visitor conversation binding, handoff, persisted human reply, AI pause, support-lead invitation restrictions, generic real-account recovery, dispute count removal, tenant-scoped demo reset and sample-admin isolation. It modifies only synthetic demo data, including resetting Kaapi Kudla at the end.

The privacy regression tests use mocked database responses and Supertest. They prove those request/control paths, not every possible concurrent database interleaving. Pure resolution tests cover eligibility, human/mixed handling, reopening, unknown outcomes, standalone thanks, confirmation and time boundaries; they do not prove complete commerce tool execution.

## Performance measurements

The successful production build reported the main entry at **124.03 KB gzip**, shared index **11.69 KB**, GSAP/tokens **28.12 KB**, landing module **34.44 KB**, and the lightweight scene gate **0.60 KB**. These are build artifact sizes, not a measured cold-route network total. Charts are lazy-loaded (**113.52 KB gzip**). The 3D engine (**192.69 KB**) plus scene (**61.50 KB**) total **254.19 KB gzip**, exceeding the requested 220 KB combined lazy-3D budget. Reduced motion, Save-Data and device memory at or below 4 GB prevent the engine import through SceneGate; WebGL failure falls back inside the scene.

No Lighthouse score, phone-profile LCP/INP/CLS, server p95 reply time, 200-update/minute frame-rate trace or 100,000-row memory measurement is claimed.

## Outstanding validation

The complete Playwright journeys for exchange, COD confirm/cancel, NDR rescue and cart recovery cannot pass until the corresponding deterministic tools/domain models exist. Fresh-brand/empty/worst-case matrices, 768/1280/1920 coverage, manual screen-reader verification, 500-message chats, long-script stress cases, visual pixel-diff baselines, native-speaker copy review and exhaustive keyboard journeys remain open. Broad ESLint/Prettier conformance is not established; design lint is a targeted custom check, not the specified full plugin setup.

The captured Live recording uses the manual Resolve action. It demonstrates persisted movement, not an AI-only billable outcome. The landing recording documents the implemented scroll page, not the full specified parcel-rescue choreography.

## Focused browser regressions

`ui-regression-results.json` records successful rendering of a retrieved knowledge source object and reconnection after an ended SSE stream, with zero page errors. These are narrow regression checks, not the full requested journey matrix.

The final server hardening adds bounded/atomic document and message storage limits, bounded session/reset/audit retention and verified-order outcome normalization. Final type/design checks and all **39** tests pass. Draft/published status has an explicit schema regression. The live walkthrough was extended with a persisted draft-status assertion before scoped demo cleanup. See its JSON for the final exact check count.

## December 4 responsive/video update

All 39 declared page patterns now have nine-width light/dark seeded layout evidence: 702 cases, zero final recorded failures; 156 mobile/desktop axe cases have zero serious/critical findings. Thirty targeted media/navigation/table/drawer/SPA checks pass, as do the existing 39 automated tests, type/design checks and build. See `docs/RESPONSIVE_AUDIT.md` for findings, exact coverage, evidence and unchanged production limitations. This supersedes earlier narrower seeded layout coverage, not the unexecuted extreme-data, screen-reader or performance acceptance requirements.
