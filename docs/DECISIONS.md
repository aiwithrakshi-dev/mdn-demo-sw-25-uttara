# Decisions

- Managed MySQL/Drizzle, no external database.
- Preview requires SameSite=None; Secure for ut_session; local HTTP uses Lax.
- Existing pnpm starter retained rather than introducing npm workspaces mid-build.
- Hindi and Kannada templates need native-speaker review before launch.
- User-specified tokens override imported skill palette, icon and typography defaults.
- Requested skill library cloned locally; account-level Skills-page imports are not confirmed.

- 2026-12-03: Treat this delivery as a functional managed demo, not full production. Keep aggregate acceptance items unchecked when any sub-clause is partial, failed, or unmeasured.
- 2026-12-03: Retain the compact deterministic seed at 36 orders, 30 conversations, and 10 KB articles per brand; do not represent it as the specification's thousands-scale dataset.
- 2026-12-03: Record the current domain boundary explicitly: products/variants/carts/NDR/webhook/job-run detail and durable outbox models/flows are incomplete; return/exchange, COD, NDR/delivery, cart, quiet-hour/opt-out, and related agent-tool journeys are not complete end to end.
- 2026-12-03: Only the transaction-locked 15-minute resolution meter is active while the container is running. Automation, courier progression, outbox delivery, nightly rollups, and durable scheduling are not claimed as implemented.
- 2026-12-03: Business-hours and handoff-settings fallbacks, KB suggestions/translations/versioning, and confirmed account-level skill imports/read-through remain incomplete or unconfirmed.
- 2026-12-03: The design tokens, shared style guide, reduced-motion branches, and poster fallback are present, but the full landing 3D scroll story is not built and the reported engine/scene payload is 254.19 KB versus the 220 KB gzip target.
- 2026-12-03: Existing API/visual audit artifacts are preserved as evidence only. Exhaustive responsive, dark-theme, worst-case, screen-reader, Lighthouse, Core Web Vitals, axe, and 200-update measurements remain pending; the parent will write and link `docs/TEST_REPORT.md` and `docs/AUDIT_REPORT.md`.
- 2026-12-03: `SceneGate` now keeps the 3D engine from loading when reduced motion, Save-Data, or device memory at or below 4 GB requires the poster; `ParcelScene` retains the in-engine WebGL check. This improves fallback behavior but does not close the 3D story, bundle-budget, or performance acceptance gaps.
- 2026-12-03: A 43-seeded-case audit run is currently clean but was interrupted by navigation. Treat it as interim evidence only; the parent resumes it and must not mark final audit targets complete from the partial run.

## Final evidence addendum — 2026-12-03

The seeded route audit completed 149 cases at 360/1440 px in both themes with zero recorded failures; axe at 360 px in both themes reported no serious/critical violations. This supersedes earlier interrupted 43-case notes, not the unexecuted four-width/empty/worst-case matrix. The final managed security recheck has zero open findings. Type/design checks and 39 automated tests pass. Knowledge-source rendering and ended-SSE reconnection pass focused browser tests. Living-guide contrast now uses semantic variables directly and updates on theme changes; `design-contrast-ui.json` records the verified light/dark values. Full production acceptance remains open as detailed in ACCEPTANCE and OUTSTANDING.

## Responsive / review update — 2026-12-04

- Interpret “Product review video” as an honest narrated review/guide of the actual working demo, not a fabricated customer endorsement. Use real approved screenshots, AI narration explicitly disclosed, and no claims that unfinished commerce automations work.
- Keep video immediately after the hero. Lazy poster/button activation prevents an initial MP4 download; native controls, English captions and a transcript provide accessible alternatives. Do not autoplay on page load.
- Preserve intentional internal table scrolling and give non-interactive ledgers named keyboard-focusable regions rather than hiding page-level overflow. Use intrinsic flex/grid sizing, text wrapping and responsive pane transitions.
- Scope landing lane-card styles to the marketing shell because lazy-route CSS persists during SPA navigation; add a direct-to-Live versus landing-to-Live regression.
- Include all 39 declared page patterns in the current nine-width light/dark seeded matrix, including the two existing generic settings fallbacks. Layout coverage does not complete those missing backend/settings features or the original empty/stress/performance/screen-reader requirements.
- Save a managed checkpoint without publication. Auto-publish is disabled and the current UI request does not explicitly ask to republish the live site.

- 2026-12-04: Treat MyDesignNexus as user-supplied project-level design/development attribution, not replacement authorship of dependencies; preserve license notices and use a manifest for JSON/lock formats.
- 2026-12-04: Burn credit into a separate footer band while preserving the complete source aspect ratio; expand the landing guide to20 real-interface chapters with measured narration boundaries and no fabricated commerce flows.
- 2026-12-04: Retain the real human Resolve recording, remove loading, and disclose human handling as distinct from AI-only metering; preserve disabled auto-publication.
