# Responsive shared-shell audit

Date: 2026-12-04

Scope: `client/src/index.css`, `client/src/features/workspace.css`, and the existing Dashboard markup. `Dashboard.tsx` did not need a change: its `PageHead`, panel actions, dashboard grids, chart/table toggle, and table wrappers already provide the required structural hooks.

## Findings and fixes

### Shared shell and Dashboard

- Shared shell containers did not consistently declare `min-width: 0`, so flex/grid children could contribute intrinsic widths and widen the document instead of wrapping within the viewport. Added containment to the shell, page content, topbar/action groups, page heads, panels, and dashboard grid children.
- Dashboard chart and recent-conversation tables now have an explicit internal scroll region (`overflow: auto`, max-width and touch scrolling) with a practical content minimum. This keeps wide table content inside its panel rather than creating body-level horizontal overflow. The chart’s table view can scroll vertically inside its fixed chart region as well.
- Dashboard chart legends can wrap. Panel headings can wrap their action without squeezing the title at narrow widths.
- Dashboard metric labels and impact content can wrap long text without forcing a card wider than its grid track.
- At mobile widths, page actions use a wrapping flex basis instead of a single rigid row. The report-period select and export/agent actions can occupy multiple rows with full usable widths at 360–650px.
- The shared mobile shell now accounts for `safe-area-inset-*`: the fixed bottom nav grows to include the bottom inset, main content reserves the same space, and topbar/mobile page padding respects left/right insets.
- The search trigger receives a 44px mobile hit area, and the shared toggle keeps its original 32x20 visual track while receiving a 44px hit area. Existing mobile buttons/icon buttons/tabs retain their established 44px/48px sizing.

### Workspace pages

- Workspace pages had an additional narrow-screen padding layer on top of the shared page-content padding. At <=680px the workspace wrapper now uses the shared horizontal padding once, reclaiming usable width without changing the desktop rhythm.
- Workspace `grid-three` now collapses to one column at <=680px; the prior rule only collapsed some grid families, leaving three narrow columns at 360–480px.
- Workspace toolbars wrap and their children can shrink safely. Article rows stack on mobile so titles/body copy and edit actions do not compete in one narrow flex row.
- Long content blocks in skill/settings/danger rows now have `min-width: 0`, allowing descriptions and labels to wrap beside controls.
- The virtualized Orders table remains wide by design, but its horizontal scroll is now on the table wrapper, with the virtual scroll surface aligned to the table’s 860px minimum. This keeps the scrollbar local to the ledger instead of widening the page.
- Mobile choice chips use a 44px minimum height for touch access. Existing mobile form/action stacking remains intact.

## Breakpoint intent

| Viewport | Expected behavior |
| --- | --- |
| 360px | Mobile shell; safe-area-aware bottom nav; Dashboard stat cards remain two compact `minmax(0, 1fr)` tracks; dashboard main/bottom panels stack; page actions wrap; workspace three-column grids collapse; tables scroll inside their wrappers. |
| 390px | Same mobile structure with slightly more room for paired stat cards and action controls; no body-level table overflow expected. |
| 480px | Mobile structure remains stacked for dashboard panels; action controls can share a row when their 140px basis allows, otherwise wrap cleanly. Workspace grids remain touch-friendly. |
| 640px | Mobile rules still apply; workspace horizontal padding is single-layer; tables remain locally scrollable. |
| 768px | Mobile shell/nav is active (`<=900px`); Dashboard keeps its two-column main/bottom layout until the <=650px stack breakpoint; workspace two-column content grids have already collapsed at <=980px. |
| 1024px | Desktop sidebar is visible at the reduced 200px width; Dashboard uses its reduced two-column ratios and two-column stats; content remains min-width-contained. |
| 1280px | Full desktop sidebar/content rhythm; Dashboard and workspace grids use their desktop columns without added narrow-screen overrides. |
| 1440px | Full desktop layout with max-width content behavior and local table widths. |
| 1920px | Shared page content remains capped at 1800px and uses the existing larger padding token; no forced full-viewport stretch. |

## Validation

- `pnpm check` passed (`tsc --noEmit`).
- `pnpm lint:design` passed (`Design lint passed (37 source files)`).
- `git diff --check` passed.

## Limits / follow-up

- This was a CSS-structural audit only; no backend, data, auth, chat, inbox, live, or marketing styles were changed.
- No full multi-route browser sweep was run here. The parent agent should run the deterministic responsive sweep at 360, 390, 480, 640, 768, 1024, 1280, 1440, and 1920px, including Dashboard table mode and representative workspace pages with long labels/data.
- CSS cannot predict unusually long runtime values, translated strings, or browser-specific native select rendering; those remain useful visual-sweep checks.
- No blanket `overflow: hidden` was added to the body or shell. Existing intentional clipping (progress tracks and other component-specific cases) was not globally rewritten.
