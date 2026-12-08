# Uttara implementation plan and evidence ledger

Uttara is a functional managed demo for Indian D2C support teams. The product specification remains the source of requirements; this plan records only outcomes evidenced in the current repository. It is not a production-readiness declaration.

## Working constraints

- Use the provisioned managed MySQL database through Drizzle; do not add an external database.
- Use custom email/password sessions, tenant-scoped REST routes under `/api/v1`, simulated providers, integer paise, and no payments or executed refunds.
- Preserve the warm-counter design system in `DESIGN.md`, with semantic tokens, shared UI components, multilingual customer-facing surfaces, and reduced-motion support.
- Do not check an aggregate outcome when only a route, screen, or partial flow is present. Pending test and audit reports are linked but not treated as evidence until the parent writes them.

## Delivery ledger

### 1. Skills and plan

- [x] Product specification, README, design source, API contract, and current source evidence reviewed for this audit.
- [x] This evidence ledger and the acceptance/conformance reports are maintained in `docs/`.
- [ ] Account-level import and complete read-through of every requested design skill confirmed.

### 2. Design system

- [x] Light and dark semantic tokens are implemented in `client/src/styles/tokens.css`.
- [x] Shared UI and a living `/app/design-system` route are present.
- [x] Token-derived representative contrast measurements are recorded in `DESIGN.md` and `docs/DESIGN_CONFORMANCE.md`.
- [x] Reduced-motion branches exist in shared motion and scene code.
- [ ] Every required component state is shown in both themes.
- [ ] The full landing ScrollTrigger story is implemented and verified.
- [ ] The 3D engine/scene payload is within the 220 KB gzip target; the current reported payload is 254.19 KB.

### 3. Data and seed

- [x] Managed MySQL migrations and a real seed/reset path are present.
- [x] Three demo brands and seven seeded accounts are defined.
- [x] The compact current seed is evidenced as 36 orders, 30 conversations, and 10 KB articles per brand.
- [ ] Specification-scale products/variants, thousands-scale orders/conversations, abandoned carts, NDR events, and the remaining domain models are complete.

### 4. Authentication, roles, and isolation

- [x] Custom password sessions, seeded roles, organization switching, logout-other-sessions, invites, and demo reset routes are present in source.
- [x] The API walkthrough records seven account login passes, wrong-password rejection, role denial, and cross-brand order isolation.
- [x] Security fixes are implemented in source for the managed recheck.
- [ ] The complete lockout, privacy, and route-wide security recheck is evidenced in the pending parent report.

### 5. Simulated connections and events

- [x] Simulated store/courier connection surfaces and owner demo-event controls are present.
- [x] The onboarding route exposes simulated store, courier, policy, agent, and launch steps.
- [ ] Durable connector jobs, replay-safe webhook/NDR ingestion, and full event-to-automation behavior are complete.

### 6. Agent engine, tools, knowledge, and public simulator

- [x] Deterministic rule-based language detection and multilingual reply surfaces exist for English, Hindi, and Kannada.
- [x] Public chat verification gates and source-backed knowledge search surfaces exist.
- [x] Handoff classification and the customer chat simulator are present.
- [ ] Verified order replies, human reply/takeover, return/exchange, COD, NDR/delivery, cart, and all requested agent-tool journeys pass end to end.
- [ ] KB suggestions, translations, and complete article versioning are complete.

### 7. Inbox and Live board

- [x] Inbox, conversation detail, Live lanes, SSE route, human lane, and shared message components are present.
- [x] The walkthrough records handoff reaching the human lane.
- [ ] Human reply, Take over from AI pause, Flip behavior, and full notification flow are evidenced end to end.

### 8. Commerce records

- [x] Current orders, customers, returns, shipment scans, order detail, and virtualized order lookup surfaces exist.
- [x] Return list/status mutation and order status/COD mutation endpoints are present.
- [ ] Products, variants, carts, NDR, complete return/exchange eligibility, pickup scheduling, and durable outbox domain behavior are complete.

### 9. Automations

- [x] Four automation configuration cards and simulated COD/NDR/cart/delivery event controls are present.
- [ ] Durable scheduler execution, quiet hours, opt-out, per-customer quotas, delivery simulation, and complete automation outcomes are implemented and measured.

### 10. Resolution, Usage, analytics, and dashboard

- [x] Pure resolution eligibility logic and plain-language reasons are present.
- [x] The only active scheduled job is the transaction-locked 15-minute resolution meter while the container is active.
- [x] Usage and resolution dispute surfaces are present; the walkthrough records dispute count removal.
- [ ] Full production-scale outcome coverage, durable job-run records, and an exhaustive Usage reconciliation are complete.

### 11. Landing and authentication visuals

- [x] Marketing/auth/onboarding routes and a procedural parcel scene with poster fallback are present.
- [x] `SceneGate` prevents importing the 3D engine for reduced motion, Save-Data, or devices at or below 4 GB; `ParcelScene` adds the WebGL fallback plus demand rendering and visibility pause.
- [ ] The specified pinned four-stage scroll story and the 220 KB gzip performance budget are complete.

### 12. Tests, hardening, and measurement

- [x] The repository contains automated test files and the brief reports 34 automated tests passed earlier.
- [x] Existing visual and API evidence artifacts are preserved without rewriting their results.
- [ ] The parent-authored `docs/TEST_REPORT.md` is complete.
- [ ] The parent-authored `docs/AUDIT_REPORT.md` is complete.
- [ ] Exhaustive 360/768/1280/1920 light/dark, worst-case, screen-reader, Lighthouse, CWV, axe, and 200-updates-per-minute measurements are complete; the current 43-seeded-case run is clean so far but was interrupted by navigation and is not final.

### 13. Audit loop and handoff

- [x] This task records explicit deviations instead of silently waiving specification clauses.
- [x] `docs/ACCEPTANCE.md` leaves partly met aggregate acceptance items unchecked.
- [x] `docs/DESIGN_CONFORMANCE.md` records measured representative contrast and open design gaps.
- [ ] Final production-readiness sign-off is complete.

## Evidence pointers

- Functional walkthrough: `docs/api-walkthrough-results.json`.
- Visual artifact: `docs/visual-audit-results.json` and `docs/screenshots/`.
- Design requirements and measured contrast: `DESIGN.md` and `docs/DESIGN_CONFORMANCE.md`.
- Pending parent-authored reports: [`TEST_REPORT.md`](TEST_REPORT.md) and [`AUDIT_REPORT.md`](AUDIT_REPORT.md).
- Current implementation boundary: `README.md`, `shared/api-contract.md`, `server/jobs.ts`, `server/seed.ts`, and `client/src/three/ParcelScene.tsx`.

## Final evidence addendum — 2026-12-03

The seeded route audit completed 149 cases at 360/1440 px in both themes with zero recorded failures; axe at 360 px in both themes reported no serious/critical violations. This supersedes earlier interrupted 43-case notes, not the unexecuted four-width/empty/worst-case matrix. The final managed security recheck has zero open findings. Type/design checks and 39 automated tests pass. Knowledge-source rendering and ended-SSE reconnection pass focused browser tests. Living-guide contrast now uses semantic variables directly and updates on theme changes; `design-contrast-ui.json` records the verified light/dark values. Full production acceptance remains open as detailed in ACCEPTANCE and OUTSTANDING.

## Completed scoped attribution/media update

- [x] Global exact-URL developer footer and109 non-executable source/config credits, preserving licenses and non-comment formats.
- [x] Branded20-chapter full guide plus all previous delivery recordings; measured narration/caption/frame timing and real-action integrity checked.
- [x] Type/design/build checks and39 tests passed;28 loaded-page attribution cases pass. Broader existing touch-target findings and original production requirements remain open as recorded in BRANDING_VALIDATION.md.
