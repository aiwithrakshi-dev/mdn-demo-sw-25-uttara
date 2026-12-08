## 17. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All seven demo accounts sign in; wrong passwords fail clearly; a sixth wrong attempt locks the account for 15 minutes.
- [ ] A new brand completes onboarding with the simulated store and courier and gets a working agent.
- [ ] Every route loads without console errors in light and dark at 360 px and 1440 px.
- [ ] Order status, return or exchange, sizing, COD reply, delivery issue and cart flows each work in English, Hindi and Kannada in `/chat/:brandSlug`.
- [ ] Unverified visitors never see order details; addresses and phones are masked.
- [ ] Knowledge answers show their source passage; below-threshold questions are clarified or handed off.
- [ ] COD confirmation, NDR rescue, cart recovery and feedback automations run on simulated events and respect quiet hours and opt-outs.
- [ ] Handoff moves the card to Needs human with Flip and notifies the team; "Take over from AI" pauses the agent.
- [ ] Billable resolutions follow Section 3.1 exactly, with reasons; disputes update Usage everywhere.
- [x] Cross-brand isolation holds (tests prove it).
- [ ] `lint:design` passes; the style guide shows every token and component; visual regression passes.
- [ ] Motion respects reduced motion and runs at 60 fps; 3D appears only in the three allowed places, lazy-loaded, with the poster fallback working without WebGL.
- [ ] Performance budgets and Lighthouse targets are met; all tests pass; `docs/AUDIT_REPORT.md` has no open Critical, High or Medium findings; axe shows zero serious or critical violations.
- [ ] The repository contains no Supabase, payment or third-party database code or dependency.

---

## Evidence addendum

Final scoped evidence is recorded in docs/TEST_REPORT.md and docs/AUDIT_REPORT.md. Production acceptance remains partial; see docs/OUTSTANDING.md.

## December 4 responsive UI update

- [x] Audit UI and all responsive breakpoints across the landing page and all existing app/auth/legal/chat/admin pages, with appropriate flex/grid sizing and wrapping. Evidence: 39 routes at nine widths in both themes; scoped limits in docs/RESPONSIVE_AUDIT.md.
- [x] Add a product-review video immediately after the landing hero, showing the real application as an honest guide rather than a fake testimonial; native playback controls, captions and transcript. Evidence: initially43-second MP4; superseded by the aligned242.44-second full guide with20 functional chapters and58 captions.

## MyDesignNexus attribution and aligned recordings

- [x] Add linked “Designed and developed by https://www.mydesignnexus.in/” attribution across pages and project source, preserving third-party license notices.
- [x] Watermark every delivery video with “mydesignnexus”, explain the existing feature modules clearly, and align narration, captions and visuals using measured timing.
