# Responsive conversations notes

**Scope:** `client/src/features/inbox.css`, `live.css`, `chat.css`, and `auth.css` only. No React, backend, global stylesheet, feature additions, commit, or publish was required.

## Exact fixes

- **Inbox panes:** changed the base grid to use intrinsic `minmax()` columns with a zero-minimum conversation pane, added zero-width guards to grid/flex children, and retained the three-pane view at wide widths. The context pane remains available beside the conversation at wide widths, changes to a fixed overlay below 1200px, and gets a bottom safe area when the mobile navigation is present. The mobile list/detail transition remains driven by the existing `conversation-open` route class.
- **Inbox content:** added shrink and wrapping behavior for customer names, channel/status pills, agent-bar text, composer content, order context, shipment data, and conversation details so long names, multilingual text, IDs, and intents do not widen a pane.
- **Inbox mobile controls:** conversation back/context controls and composer mode/send controls preserve 44px touch targets at the mobile breakpoint; composer mode actions wrap instead of forcing horizontal overflow.
- **Live board:** kept the four/ two/ one-column lane grid but added zero-minimum lane/card sizing, shrinkable customer metadata, wrapped message/order content, ellipsized metadata pills, and safe action links. Lane overflow is handled by content wrapping rather than page-level clipping.
- **Public chat:** made both grid children, the public chat, header metadata, messages, order card, and composer intrinsically shrinkable. The composer input now owns remaining width and its send button is a 44px target. Mobile channel controls are 44px high; quick replies can wrap; simulator controls stack below 480px to keep the 360/390px layouts readable.
- **Auth forms:** guarded both auth columns and form controls against intrinsic-width expansion, wrapped demo chips and errors, preserved password/button sizing, added 44px mobile targets for password/recovery links and demo chips, and allowed the footer to wrap cleanly on narrow screens with safe-area bottom padding.
- **Visual system:** all changes continue using the existing warm semantic tokens, with no gradients, hard-coded color literals, or blanket `body { overflow: hidden; }` workaround.

## Viewport intent

The styles explicitly cover the requested widths through their breakpoint ranges: 360, 390, 480, and 640px use the mobile layouts; 650/700px transitions prevent cramped controls; 768px and 1024px use the two-column board / reduced inbox panes; 1280px uses the reduced-width three-pane rules where available; and 1440/1920px retain the full wide layouts. The 480px chat override intentionally stacks simulator fields; it is not a new feature.

## Validation and limits

The following checks passed after the edit: `pnpm check` (TypeScript), `pnpm lint:design` (semantic colour/token and motion checks), `git diff --check`, `pnpm test` (5 files, 39 tests), and `pnpm build` (Vite client plus server bundle). The build still prints the repository's existing warnings about the external platform config script, Zod pure annotations, and large chunks; none is caused by these scoped styles.

The parent agent owns the deterministic browser route audit and was asked not to be duplicated here, so this note does not claim screenshot, computed-overflow, keyboard, touch, theme, or axe results that were not run by this scoped edit. The repository had unrelated in-progress working-tree changes from other work; they were not edited by this task.

This change does not alter the shared shell/index responsive rules, marketing pages, backend behavior, data fixtures, route behavior, or browser audit artifacts.
