# Audit report

## Scope and status

Functional managed demo; production acceptance is not complete. The route audit recorded **149 cases** across **360 px and 1440 px**, light and dark, with seeded sample data. It reports **0 failing cases**, **0 serious/critical axe violations**, **0 page-error entries**, **0 detected viewport overflow** and **0 generic load-error panels**. Axe ran at 360 px in both themes. The extra case is a dynamically created verified conversation. Evidence: `visual-audit-results.json` and `screenshots/`.

This is not a screen-reader audit, a complete functional journey suite, a pixel-diff baseline, proof of all browser console messages, or the requested four-width × seeded/empty/worst-case matrix. Two incomplete settings routes (business hours and handoff rules) were excluded and remain open below. Recovery and invitation screenshots use invalid sample tokens, not every valid-token path. Routes that render do not prove all underlying features.

## Confirmed fixes

| ID | Screen/system | Severity | Finding and fix | Status |
|---|---|---|---|---|
| A01 | Admin shell | High | Null organization caused an admin-shell crash. Use a display-only platform context and admin-only navigation without fabricating authorization. | Fixed; admin routes captured |
| A02 | Authentication | High | Form validation incorrectly required irrelevant fields. Apply mode-specific schemas. | Fixed |
| A03 | Shared AI toggle | Critical accessibility | Numeric `aria-checked` was invalid. Coerce persisted values to boolean. | Fixed; axe rechecked |
| A04 | Mobile search | Critical accessibility | Icon-only search control lacked an accessible name. Add an explicit label. | Fixed; axe rechecked |
| A05 | Inbox Live link | Serious accessibility | Icon-only link had no accessible name. Add a descriptive label. | Fixed; axe rechecked |
| A06 | Public order status | High | Extracted order numbers lacked the database's leading `#`. Normalize case/prefix, require a matching order and PIN, and persist explicit proof. | Fixed; 3-language API checks pass |
| A07 | Inbox state | Medium | AI-paused state was absent from the detail representation; verified labels could be misleading. Expose persisted pause/proof, never infer verification from a selected sample persona. | Fixed; API/detail checks pass |
| A08 | Knowledge test | High functional | React attempted to render a source object directly. Render its title. | Fixed; focused browser regression passes |
| A09 | Live updates | Medium | A server-ended SSE stream never reconnected. Add one bounded stream with cancellation and capped exponential backoff. | Fixed; focused browser regression passes |
| A10 | Development lifecycle | Medium | Open SSE requests could strand shutdown and race a new process for port 3000. Bound graceful shutdown and close lingering connections. | Fixed; managed runtime restarted |
| A11 | Resolution meter | Medium | Explicit verified-order outcome markers were not normalized to a permitted resolution outcome. | Fixed; evaluator normalization regression passes |
| A12 | Style guide | Medium | Contrast probing produced repeated/stale values. Calculate directly from semantic variables and refresh on theme changes. | Fixed; light/dark values verified and screenshot recaptured |
| H01 | Audit harness | Not an app defect | Init script accessed a missing document element and accumulated per route. Use a safe, single route-aware initializer per context. | Fixed |
| H02 | Evidence capture | Not an app defect | Timed screenshots captured loading skeletons; development HMR destroyed a navigation context. Wait for real content and use a stable production snapshot for the remaining audit. | Fixed; six delivery images reviewed |

## Security review

The initial managed review identified two critical, four high and one medium issue. Corrective work isolated demo recovery and admin access, prevented invitation account takeover/owner escalation, enforced public sample boundaries and server-side analyst capabilities, bound visitor conversations and added resource limits. The first recheck closed the critical/high findings but retained one resource-exhaustion issue and added a second medium accumulated-write finding. The final correction/recheck receipt is recorded in the delivery addendum; no complete security pass is claimed before that receipt.

## Open specification gaps

These remain acceptance blockers, not clean-audit exceptions: incomplete return/exchange/COD/NDR/cart state machines and durable outbound safeguards; missing full-volume seed/domain models; incomplete KB review/translations/versioning and business-hours/handoff settings; partial component-state guide and design enforcement; incomplete requested skill installation/read-through; full scroll choreography and the 220 KB 3D budget; public initial-HTML SEO; exhaustive accessibility/performance and empty/worst-case verification. See `OUTSTANDING.md` for exact next steps and `ACCEPTANCE.md` for unchecked clauses.

## Evidence interpretation

The six delivery screenshots contain actual persisted sample data, including a newly verified Kannada order reply. The recordings show the implemented landing scroll and a manually resolved Live card. A manual resolution is not evidence that an AI-only billable outcome occurred. No real customer messages are sent and no charges or refunds are executed.

## Final security receipt and post-review checks

The final managed security recheck completed on 2026-12-03 at 12:52:46 UTC with **zero open critical/high/medium/low findings** and no new findings. All eight tracked findings were resolved. This is a scoped review, not a security certification. Subsequent functional corrections preserve explicit draft/published article status and preserve an existing bearer session when invitation acceptance returns no replacement token. Real-account recovery and invitations remain disabled without verified email delivery; this limitation is not bypassed by exposing credentials.

## December 4 responsive/video update

All 39 declared page patterns now have nine-width light/dark seeded layout evidence: 702 cases, zero final recorded failures; 156 mobile/desktop axe cases have zero serious/critical findings. Thirty targeted media/navigation/table/drawer/SPA checks pass, as do the existing 39 automated tests, type/design checks and build. See `docs/RESPONSIVE_AUDIT.md` for findings, exact coverage, evidence and unchanged production limitations. This supersedes earlier narrower seeded layout coverage, not the unexecuted extreme-data, screen-reader or performance acceptance requirements.
