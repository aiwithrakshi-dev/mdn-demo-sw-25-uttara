# Uttara design system

## 6. Design system (follow it exactly)

This section is the source of truth for every pixel and every motion. Write it into `DESIGN.md` at the repo root before any feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log the reason in `docs/DECISIONS.md` and update `DESIGN.md` first; never diverge silently.

### 6.1 Theme: "Warm counter, quick answers"

Uttara should feel like the best shop counter in town: warm, quick, personal and organised. Three identities are always distinguishable: the **customer** (neutral), the **AI agent** (rose ink) and the **human team** (deep blue). Conversations are the hero; order facts appear as crisp cards inside them. Do not copy WhatsApp's or Instagram's colours, logos or exact UI: channels are shown with neutral icons and their names as text. No gradients on surfaces, no glass, no neon, no purple, no emoji as icons, no stock illustrations.

### 6.2 Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--canvas` | `#FAF8F5` | `#101114` | App background |
| `--surface` | `#FFFFFF` | `#17191D` | Cards, panels, tables, customer bubbles |
| `--surface-2` | `#F2EFEA` | `#1E2126` | Hover, table header, inputs at rest |
| `--line` | `#E4DFD7` | `#2B2F36` | Hairlines and dividers |
| `--ink` | `#141518` | `#EDEEF0` | Primary text |
| `--ink-2` | `#5D6169` | `#A6ABB4` | Secondary text, timestamps |
| `--primary` | `#B4235A` | `#F27BA6` | Primary actions, focus ring, AI identity |
| `--on-primary` | `#FFFFFF` | `#2A0716` | Text on primary |
| `--ai-tint` | `#FBEAF0` | `#2A1620` | AI message bubbles |
| `--human` | `#2B4C7E` | `#93B4E6` | Human agent identity, human bubbles' edge |
| `--resolved` | `#177245` | `#5CC98F` | Resolved, confirmed, delivered |
| `--waiting` | `#A15C07` | `#F0B35A` | Waiting on customer, pending, in transit |
| `--alert` | `#B42318` | `#F07A6E` | Needs human, failed delivery, errors, destructive |

Rules: `--primary` means "the AI or the main action", never a status. One `--waiting` or `--alert` emphasis per card. Every text pair meets WCAG 2.2 AA; record measured ratios in `DESIGN.md`. Charts use a fixed series order: `--primary`, `--human`, `--resolved`, `--waiting`, `--ink-2`; never rely on colour alone.

**Lanes and statuses:** AI handling (`--primary`), Waiting on customer (`--waiting`), Needs human (`--alert`), Resolved (`--resolved`). Shipment statuses: Ordered, Packed, Shipped, Out for delivery, Delivered (`--resolved`), Delivery failed (`--alert`), RTO initiated (`--alert` outline), Returned. Each status has a fixed icon and token.

### 6.3 Typography

**Figtree** (400, 500, 600, 700, 800) for all UI and headings: friendly, clear and compact. **JetBrains Mono** (400, 500) for order numbers, AWB numbers, SKUs and phone numbers. **Noto Sans Kannada** and **Noto Sans Devanagari** as script fallbacks for chat and names. Load only these weights with `font-display: swap`; preload Figtree 400 and 600.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 56 / 60 (clamp 40 to 56) | 800 | Landing hero only |
| `h1` | 28 / 34 | 700 | Page titles |
| `h2` | 21 / 28 | 600 | Section titles |
| `h3` | 17 / 24 | 600 | Card titles |
| `chat` | 16 / 24 | 400 | Message bubbles (larger for reading at speed) |
| `body` | 15 / 24 | 400 | Default text |
| `body-sm` | 13 / 20 | 400 | Tables, meta |
| `label` | 12 / 16 | 600 | Labels, pills (sentence case) |
| `figure-xl` | 40 / 44 | 700, tabular | Hero figures |
| `mono` | 13 / 20 | 400 | Identifiers |

Tabular figures for all numbers, right-aligned in tables; money as "₹1,299" with Indian grouping; times as "4:32 pm" with relative times in lists ("2 min") and full timestamps in tooltips. Sentence case everywhere.

### 6.4 Space, shape, depth and the bubble motif

- 4 px base; spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Radius tokens: 8 px (inputs, buttons), 14 px (cards), 20 px (chat bubbles, with the corner nearest the speaker at 6 px), 24 px (sheets and dialogs).
- Three shadow tokens from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (dialogs), `shadow-lift` (a card being moved between lanes).
- The bubble shape is the visual motif: empty states, onboarding steps and landing sections use it; nothing else gets decorative shapes.
- Layout: 12 columns, 24 px gutters; the inbox uses three panes (list 340 px, conversation flexible with a 720 px reading max, context 360 px).

### 6.5 Components and states

Build once in `client/src/components/ui/` and reuse everywhere: Button (four variants, three sizes, loading), form controls, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, CommandMenu, Skeleton, EmptyState, ErrorState, StatusPill, KPI, ChartCard, DataTable (virtualised, sortable, bulk actions, keyboard row navigation), and product components: **Bubble** (customer, AI and human variants, delivery ticks, time, language tag), **TypingDots**, **QuickReplies**, **OrderCard** (items, totals, payment mode, shipment timeline), **ShipmentTimeline** (scans as a drawn line with stops), **ReturnCard**, **LaneCard** (conversation on the Live board), **IntentTag**, **ResolutionBadge** (with its reason on hover), **AIToggle**, **KBSnippet** (shows which article an answer used). Every interactive component has hover, active, focus-visible (2 px `--primary` ring with 2 px offset), disabled and loading states, and 44 px touch targets on phones.

### 6.6 Motion system (GSAP)

Motion shows the conversation moving forward; it never decorates. Tokens in `client/src/motion/tokens.ts`:

| Token | Value | Use |
|---|---|---|
| `dur.xs` | 0.12 s | Hover, press, toggles |
| `dur.sm` | 0.2 s | Bubbles entering, pills, tooltips |
| `dur.md` | 0.32 s | Dialogs, sheets, lane moves |
| `dur.lg` | 0.5 s | Signature moments |
| `dur.hero` | 0.9 to 1.2 s | Landing page only |
| `ease.enter` | `power2.out` | Arriving |
| `ease.exit` | `power2.in` | Leaving |
| `ease.emphasis` | `expo.out` | Signature moments |
| `stagger` | 0.04 s, max 10 items | Lists, typing dots |
| `distance` | 6 to 12 px | Entrance offsets |

**Primitives** in `client/src/motion/` (built with `useGSAP`, scoped refs, automatic cleanup): `<Reveal>`, `<Stagger>`, `usePageTransition` (opacity plus 6 px rise, 0.2 s, never blocking input), `useFlipList` (GSAP Flip), `<DrawLine>` (DrawSVG), `useCountTo` (only for one hero figure per moment).

**Signature moments:**
1. **Message arrival:** new bubbles rise 8 px and fade in (`dur.sm`); the AI's typing dots stagger for a realistic 0.6 to 1.2 s before its reply; with many messages arriving at once only the last three animate.
2. **Resolved:** on the Live board, a card resolved by the AI lifts (`shadow-lift`), shrinks and flies into the Resolved lane with Flip (`dur.md`), and the "Resolved today" figure counts up once.
3. **Handoff:** a card moves to Needs human with one short `--alert` outline pulse (0.4 s, once).
4. **Shipment timeline:** inside an OrderCard, the timeline line draws through each scan with DrawSVG (`dur.lg`).
5. **COD confirmed:** the order's payment pill flips from "COD pending" to "Confirmed" with a 3D-style rotateX flip (0.3 s).

**Rules:** animate only `transform` and `opacity` (plus SVG strokes); never layout properties; nothing in the app runs longer than 0.6 s except DrawSVG timelines; motion never delays input or navigation; `gsap.matchMedia()` turns every tween into an instant change and disables ScrollTrigger scrubbing, Lenis and 3D animation under `prefers-reduced-motion: reduce`; no infinite loops in the app except the typing dots while someone is actually typing; kill ScrollTriggers on route change.

### 6.7 3D system (React Three Fiber)

Only on the landing page, the sign-in and sign-up side panel, and the onboarding finish screen; never inside working screens.

- **The scene, "Parcels come home":** a stylised phone (rounded slab, matte body, glass-free screen showing a real chat rendered to a texture from the Bubble components) floats at the centre; parcel boxes with rose tape orbit it. On the landing page, ScrollTrigger scrubs the story: a parcel tagged "Failed delivery" drifts away, a reschedule message appears on the phone, the parcel turns back, a `--resolved` tick appears on it, and it lands on a doorstep tile marked "Delivered". On sign-in the scene idles (slow orbit, pointer tilt up to 6°). On onboarding finish the phone shows "Your agent is live" once.
- **Build:** procedural geometry (rounded boxes, bevelled cubes) or one GLB under 400 KB with Draco or Meshopt; matte materials only; soft key and rim lights and a drei contact shadow; colours from the tokens.
- **Performance:** lazy-load the 3D chunk after first paint (under 220 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`, invalidating only while animating; pause off screen; no post-processing; 60 fps on a mid-range Android phone.
- **Fallbacks:** without WebGL, with reduced motion, Save-Data, or 4 GB of device memory or less, show a crisp static WebP poster rendered from the scene. LCP never waits for 3D.

### 6.8 Icons and imagery

lucide-react at 1.5 px stroke, 16 or 20 px, in `--ink-2` unless marking a status. Empty states use small line illustrations in the bubble motif. Product images in the demo catalog are simple generated product shots or flat SVG product drawings, never photos of real people.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` holds every variable for both themes; `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales with these tokens.
2. **Lint:** `npm run lint:design` fails on hex, `rgb()` or `hsl()` literals and pixel font sizes outside `tokens.css`, `DESIGN.md` and the 3D colour import, on Tailwind arbitrary values, and on any `gsap` call not using `motion/tokens.ts`; `eslint-plugin-tailwindcss` with no-custom-classname.
3. **Living style guide** at `/app/design-system`: colours with contrast ratios, type scale, spacing, radius, shadows, every component in every state in both themes, the motion primitives with replay buttons, and the 3D scene with its poster.
4. **Visual regression:** Playwright screenshots of the style guide and ten key screens in both themes.
5. **Design conformance check** after every phase (tokens only; `ui/` components only; one emphasis per card; motion through primitives with reduced-motion support; 3D only in the three allowed places; all states present), logged in `docs/DESIGN_CONFORMANCE.md`.

---


## Measured contrast (source-token check, 2026-12-03)

The following representative semantic-pair ratios were generated by parsing `client/src/styles/tokens.css` and calculating WCAG relative luminance from the exact six-digit token values. They are not a claim that every rendered text/background combination has been audited.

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

The full design conformance narrative, evidence boundaries, and pending audit work are in [`docs/DESIGN_CONFORMANCE.md`](docs/DESIGN_CONFORMANCE.md).
