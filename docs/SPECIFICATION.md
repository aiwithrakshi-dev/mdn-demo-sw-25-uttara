# MASTER PROMPT: Build "Uttara", a production-ready AI support agent for D2C brands, priced per resolved conversation

You are the full engineering, product, design and motion team for this project. Read this whole prompt before writing code. Then plan, build, test, audit and polish until every item in the Final Acceptance Checklist (Section 17) passes. This is production code, not a prototype: no placeholder screens, dead buttons, "coming soon" labels, lorem ipsum, TODO comments or mock functions left in the shipped app.

**Product:** Uttara ("Uttara", ಉತ್ತರ, means "answer" in Kannada). Keep the name in one constant (`APP_NAME`).

**Pitch:** Indian D2C brands drown in "Where is my order?", returns, sizing and COD questions on WhatsApp and Instagram, and lose money to cash-on-delivery orders that are refused at the door. Uttara connects to the store and courier, answers those questions in the customer's language, confirms COD orders before dispatch, rescues failed deliveries, recovers abandoned carts, and hands off to a human when needed. Brands pay only for conversations Uttara actually resolves, so the product meters resolutions precisely and shows exactly why each one counts.

---

## 0. How to work

1. Read Sections 1 to 18 fully. Do Section 2 (skills) and Section 6 (design system) before any feature code.
2. Write `docs/PLAN.md` mapping each phase in Section 15 to tasks; tick them off as you go.
3. Build in the Section 15 order. After each phase, run the app, click through it, run the design conformance check (Section 6.9), fix what is broken, then continue.
4. When something is ambiguous, choose what a careful senior engineer at a well-run commerce SaaS would choose, log it in one line in `docs/DECISIONS.md`, and keep going. Only stop to ask if something is truly impossible.
5. When feature-complete, run the Section 13 audit loop until clean, then deliver Section 18.

---

## 1. Non-negotiable constraints

These win over anything else in this prompt.

1. **Frontend:** React 18+ with TypeScript and Vite, Tailwind CSS driven only by the design tokens in Section 6, shadcn/ui (Radix) primitives restyled to the tokens, React Router, TanStack Query and TanStack Table (virtualised), React Hook Form with Zod, Recharts, lucide-react icons, **GSAP 3 with `@gsap/react`** (ScrollTrigger, Flip, SplitText, DrawSVG) for motion, **React Three Fiber with drei** for 3D, and Lenis for smooth scrolling on the landing page only. GSAP and all its plugins are free for commercial use; install the standard `gsap` package.
2. **Backend:** Node.js 20+, Express with TypeScript, REST JSON API under `/api/v1`, Zod validation on every input, pino logging, node-cron jobs, server-sent events for live inbox updates, MiniSearch (BM25) for knowledge-base retrieval, money as integer paise.
3. **Database: use the database that Manus provisions and manages for this web app (Manus's built-in database).** Do not use Supabase. Do not use Firebase, MongoDB Atlas, PlanetScale, Neon or any other external database service. Never ask the user to create a database account, paste a connection string or connect anything. Use Drizzle ORM with the dialect matching the SQL engine Manus provides, with real migrations and a real seed script.
4. **Works with dummy data from the first minute:** realistic seeded brands, catalogs, orders, shipments and conversations (Section 8), so every screen is meaningful on first login and every button does something real.
5. **Working login:** email-and-password authentication built into this app (Section 10) with seeded demo accounts. No third-party login provider is needed for the demo accounts. New sign-ups create a fresh brand workspace with guided onboarding.
6. **No payments:** no Stripe, Razorpay or any payment, billing, checkout or subscription code, and no payment links inside conversations. Per-resolution pricing is **metered and displayed** on a Usage page (count, rate and estimated amount); nothing is charged. Refunds are recorded as requests for the brand's team, never executed.
7. **No API keys required:** WhatsApp, Instagram, the store platforms (Shopify, WooCommerce) and couriers (Shiprocket, Delhivery) are simulated through adapters (Section 9.7). If Manus's built-in LLM integration is available, it may improve reply wording, but every fact (order status, tracking, policy, price, stock) comes from the database and the brand's own knowledge base, and everything works without it.
8. **Production quality:** strict TypeScript, no console errors, no unhandled rejections, responsive from 360 px to 1920 px, keyboard accessible, WCAG 2.2 AA, light and dark themes, loading, empty and error states everywhere, 60 fps motion, Core Web Vitals in the "good" range.
9. **Multi-tenant:** every brand is an organisation; every business row carries `org_id`; every query is scoped on the server. Editing IDs in a request must never expose another brand's data, and the public chat for one brand can only read that brand's orders for the verified customer.
10. **One repository:** `client/`, `server/`, `shared/` (Zod schemas and types), npm workspaces; Express serves the built client and the API from one origin in production.

---

## 2. Install and use the design skills (first)

Use the open-source skill library **https://github.com/aiwithrakshi-dev/claude-design-skills**. Each skill is a folder with a `SKILL.md`, at `plugins/<plugin>/skills/<skill>/SKILL.md`.

### 2.1 Install into the Manus Skills library

1. On the Skills page, click **+ Add → Import from GitHub** and paste each skill folder URL: `https://github.com/aiwithrakshi-dev/claude-design-skills/tree/main/plugins/<plugin>/skills/<skill>`
2. If a folder URL is not accepted, clone the repository, zip each skill folder on its own (with `SKILL.md` at the top of the zip), and add it with **+ Add → Upload a Skill**.
3. Review each `SKILL.md` and any scripts before use; never run a script you have not read.
4. Also clone the repo into your sandbox and read each listed `SKILL.md` in full before the phase that uses it.

### 2.2 Skills to install, by phase (paths relative to `plugins/`)

**Design foundations:** `website-dev-ux-product/skills/ux-design-from-scratch`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` (all in `website-dev-ux-product/skills/`), `website-dev-design-taste/skills/design-taste-frontend`, `website-dev-mengto-collection/skills/no-ai-design-slop` (a quality gate on every screen), `website-dev-mengto-collection/skills/beautiful-shadows`.

**Motion and 3D:** from `website-dev-gsap/skills/`: `gsap-core`, `gsap-react`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`; from `website-dev-mengto-collection/skills/`: `animation-systems`, `cinematic-gsap-lenis-motion-system`, `gsap-scrolltrigger-storytelling`, `masked-reveal`, `3d-feature-objects`, `build-threejs-scroll-worlds`, `optimize-web-animations`; from `website-dev-emil-motion/skills/`: `emil-design-eng`, `animation-performance`, `choreograph`, `remove-animations`.

**Screens and components** (in `website-dev-ux-product/skills/`): `ux-login-signup`, `ux-onboarding`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-selection-controls`, `ux-buttons`, `ux-navigation`, `ux-menus`, `ux-search`, `ux-modals-and-dialogs`, `ux-tooltips`, `ux-empty-states`, `ux-loaders-and-progress`, `ux-error-recovery`, `ux-notifications-and-toasts`, `ux-activity-feed`, `ux-settings`, `ux-microcopy`, `ux-contact-support`, `ux-landing-page`; plus `website-dev-mengto-collection/skills/product-proof-saas`.

**Audit and verification:** `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-aesthetics-audit`, `ux-mobile-responsiveness-audit`, `ux-microcopy-audit`, `ux-information-architecture-audit`, `ux-dark-patterns-audit`, `ux-design-review` (in `website-dev-ux-product/skills/`); `website-dev-interface-guidelines/skills/web-interface-guidelines`; `website-dev-mengto-collection/skills/audit-ai-design-slop`; `improve-ui`, `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance` (in `website-dev-ui-polish/skills/`); `website-dev-emil-motion/skills/break-ui`; and `website-dev-mengto-collection/skills/iterate-until-verified` for the final loop.

Skip `ux-checkout-payment`. Record in `docs/SKILLS_USED.md` each skill, how it was installed, and which screens or systems it shaped.

---

## 3. The product

**Problem:** a growing D2C brand gets hundreds of WhatsApp and Instagram messages a day, most of them the same five questions. Agents copy tracking numbers by hand, returns get lost in chat threads, and 20 to 30% of cash-on-delivery orders come back undelivered because nobody confirmed them. Generic chatbots answer from scripts and cannot see the order.

**Modules:** live inbox with AI and human lanes; AI agent with skills for order status, returns and exchanges, sizing and product questions, COD confirmation, failed-delivery (NDR) rescue, cart recovery and FAQs; knowledge base (policies, FAQs, size charts, product details); automations (outbound COD confirmation, NDR, cart recovery, post-delivery feedback); public chat simulator per brand; resolution metering and the Usage page; analytics; store and courier connections (simulated); team; settings; living design system page; platform admin console.

### 3.1 What counts as a resolution (the billable unit)

A conversation is **resolved by Uttara** when all of these hold: (1) the AI handled it end to end with no human message; (2) it ended in a defined outcome (order status given, return or exchange request created, COD confirmed or cancelled, delivery rescheduled, cart recovered to an order, question answered from the knowledge base); and (3) the customer did not reopen the same topic within 24 hours, or confirmed with "thanks" or a 4 to 5 star rating. Conversations with any human message, a "Needs human" flag, or an unanswered question are not billable. Store the decision and its reason per conversation; owners can dispute a resolution, which removes it from the count with an audit entry.

### 3.2 Roles and permissions (enforce on the server for every endpoint)

| Permission | Platform admin | Owner | Support lead | Agent | Analyst |
|---|---|---|---|---|---|
| Admin console | Yes | No | No | No | No |
| Dashboard, analytics, usage | No | Yes | Yes | Own stats | Yes, read-only |
| Inbox: read and reply | No | Yes | Yes | Yes | No |
| Approve refunds and goodwill credits (recorded only) | No | Yes | Yes | No | No |
| Knowledge base and AI skills | No | Yes | Yes | Suggest edits | No |
| Automations | No | Yes | Yes | No | No |
| Connections, team, settings, dispute resolutions, reset demo data, delete workspace | No | Yes | Team only | No | No |

Hide controls a role cannot use, or disable them with a tooltip that says why.

---

## 4. Routes

**Public:** `/` landing (Section 12.1), `/login`, `/signup`, `/forgot-password`, `/reset-password/:token`, `/invite/:token`, `/chat/:brandSlug` (customer chat simulator with WhatsApp and Instagram modes), `/privacy`, `/terms`, 404.

**App:** `/app` dashboard, `/app/onboarding`, `/app/inbox` and `/app/inbox/:conversationId`, `/app/live` (lane board), `/app/orders` and `/app/orders/:orderId`, `/app/returns`, `/app/customers` and `/app/customers/:id`, `/app/knowledge`, `/app/agent` (skills, tone, languages, guardrails, test console), `/app/automations` and `/app/automations/:id`, `/app/analytics`, `/app/usage`, `/app/activity`, `/app/design-system` (Section 6.9), settings for brand, connections, business hours, handoff rules, team, account and data.

**Platform admin:** `/admin`, `/admin/organizations`, `/admin/users`, `/admin/system` (health, job runs, simulated outbox, webhook log).

**App shell:** collapsible left sidebar; bottom bar plus "More" on phones. Order: Dashboard, Inbox (unread), Live, Orders, Returns, Customers, divider, Knowledge, Agent, Automations, Analytics, Usage, Settings. Top bar: brand switcher, command menu (Ctrl or Cmd + K) over orders, AWB numbers, customers and conversations, an AI on or off switch for the whole brand (with confirmation), notifications, user menu. Demo workspaces show a slim dismissible banner: "Demo workspace. Reset it any time in Settings → Data."

---

## 5. Core flows that must work end to end

1. **Demo sign-in:** "Try a demo account" chips fill the form and land on a full dashboard.
2. **Sign-up and onboarding:** brand details, connect store (simulated Shopify or WooCommerce, which imports a sample catalog and orders), connect courier (simulated), import policies (paste text or upload a PDF), set tone and languages, then "Chat with your agent".
3. **Where is my order:** in `/chat/kaapi-kudla`, "where is my order" leads the agent to verify the customer (phone match or order number plus PIN code), look up the order and shipment, and reply with status, courier, AWB, last scan and expected date in the customer's language; resolved.
4. **Return or exchange:** "the size doesn't fit" checks the return window and item eligibility, offers exchange sizes in stock or a return, creates the request with a pickup slot (simulated), and sends a summary.
5. **COD confirmation:** a new COD order triggers an outbound message with Confirm and Cancel buttons; confirmed orders move to "Ready to ship", cancelled ones are marked, and silence after 12 hours flags the order for a call.
6. **Failed delivery rescue:** a simulated courier NDR event triggers a message offering a new date, an address correction or cancellation; the choice updates the shipment.
7. **Cart recovery:** an abandoned cart triggers a reminder with the cart contents (no discount unless the brand configured one) and a restore link; a resulting order marks the cart recovered.
8. **Handoff:** "talk to a person", anger or a refund request flags Needs human, moves the card to the human lane with Flip, and notifies the team; the agent replies from the inbox with full order context.
9. **Knowledge update:** an agent suggests a KB edit from a conversation; the lead approves; the next answer uses it.
10. **Usage:** the owner sees resolutions this month, the rate, the estimated amount, and each resolution's reason, and can dispute one.
11. **Invite, password reset and reset demo data** work end to end in demo mode (Section 10, item 4).

---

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

## 7. Data model (Manus database through Drizzle ORM)

String UUID or ULID keys; `created_at` and `updated_at` (UTC) everywhere; `org_id` on every business table; money as integer paise; status enums or check-constrained text.

**Identity:** `organizations` (brand name, slug, category, timezone Asia/Kolkata, human support hours, ai_enabled, resolution_rate_paise for display, is_demo, onboarding_completed_at); `users` (unique lower-cased email, password_hash, name, is_platform_admin, theme, lockout fields); `memberships` (role: owner, support_lead, agent, analyst); `invitations`, `sessions` and `password_reset_tokens` storing only token hashes.

**Commerce mirror (filled by simulated connectors)**
- `connections`: kind (store, courier), provider (shopify, woocommerce, shiprocket, delhivery), status (connected_simulated, disconnected), last_sync_at.
- `products` (title, category, description, care, ingredients, images) and `variants` (sku, size, colour, price_paise, stock); `size_charts` (product or category, rows as JSON).
- `customers`: name, phone (E.164, unique per org), email, language (en, hi, kn), city, pincode, tags, orders_count, rto_count, marketing_opt_in.
- `orders`: number (for example `#KK10234`), customer_id, placed_at, payment_mode (cod, prepaid), cod_status (not_applicable, pending, confirmed, cancelled, no_response), total_paise, discount_paise, status (placed, confirmed, packed, shipped, delivered, cancelled, rto, returned), address (JSON with pincode), and `order_items` (variant, qty, price).
- `shipments`: order_id, courier, awb, status (packed, shipped, in_transit, out_for_delivery, delivered, delivery_failed, rto_initiated, rto_delivered), expected_delivery, last_scan_at; `shipment_scans` (status, location, scanned_at); `ndr_events` (reason: customer_unavailable, address_incomplete, refused, pincode_unserviceable; attempt; action_taken: reattempt, address_updated, cancelled, none).
- `returns`: order_id, type (return, exchange), items (JSON), reason, status (requested, approved, pickup_scheduled, picked_up, received, exchange_shipped, refund_requested, rejected), pickup_slot, exchange_variant_id, refund_amount_paise (a recorded request only), decided_by.
- `carts`: customer_id, items (JSON), value_paise, abandoned_at, status (open, reminded, recovered, expired), recovered_order_id.
- `webhook_events`: provider, type (order_created, order_updated, shipment_scan, ndr, delivered, cart_abandoned), payload, processed_at, error.

**Conversations and resolutions**
- `conversations`: channel (whatsapp, instagram, web), lane (ai_handling, waiting_customer, needs_human, resolved), handled_by (ai, human, mixed), ai_paused, assigned_user_id, language, primary_intent, outcome, verified_customer_id, linked_order_ids, csat (1 to 5, nullable), last_message_at, unread_count. Index (org_id, lane, last_message_at).
- `messages`: conversation_id, direction (inbound, outbound, internal), author_type (customer, ai, human, system, note), author_user_id, body, language, quick_replies (JSON), meta (JSON: intent, confidence, entities, kb_article_ids, tools called with inputs and results), delivery_status (simulated). Index (conversation_id, created_at).
- `resolutions`: conversation_id, period (yyyymm), billable (boolean), outcome, reason (plain language), rate_paise_snapshot, decided_at, disputed_by, disputed_at, dispute_note.

**Knowledge, agent and automations**
- `kb_articles`: title, category (shipping, returns, cod, sizing, product, care, faq), body (Markdown), body_hi and body_kn (optional translations), status (draft, published), version, updated_by; `kb_suggestions` (conversation_id, article_id, proposed_text, status, reviewed_by).
- `agent_settings` (one per brand): display_name (for example "Meera from Kaapi Kudla"), tone (warm, crisp, playful), languages, skills enabled (JSON), guardrails (return_window_days, exchange_allowed, max_goodwill_paise, cod_confirm_wait_hours, discount_code_allowed and code), handoff keywords, greeting per language.
- `automations`: type (cod_confirmation, ndr_rescue, cart_recovery, post_delivery_feedback), active, delay_minutes, quiet_hours, templates per language; `automation_runs` (entity, scheduled_for, sent_at, status, outcome).
- `outbox_messages`, `notifications`, `audit_logs` (with before and after JSON), `job_runs`.

---

## 8. Seed data

`npm run db:seed` must be **idempotent**, **deterministic** (`faker.seed(21)` plus hand-written names) and **relative to today**, with a per-brand version for "Reset demo data". Migrations and seed run automatically on first deploy. Phone numbers use +91 90000 3XXXX; emails use `.demo` domains; AWB numbers carry a `DEMO` prefix.

**Brands (all `is_demo = true`):**
1. **Kaapi Kudla Coffee Roasters** (slug `kaapi-kudla`, Chikkamagaluru): filter coffee blends, single-estate beans, cold brew bags, brewers; about 35% COD.
2. **Ilkal Loom Co.** (slug `ilkal-loom`, Bengaluru): handloom sarees, kurtas with sizes S to XXL, dupattas; about 55% COD; most returns and exchanges.
3. **GlowLeaf Ayurveda** (slug `glowleaf`, Mysuru): face oils, cleansers, hair oils; ingredient and suitability questions; about 45% COD.

**Demo accounts** (password for all: `Demo@12345`):

| Email | Role | Brand |
|---|---|---|
| `admin@uttara.demo` | Platform admin | All |
| `owner@kaapikudla.demo` | Owner (also Support lead at Ilkal Loom, to show the switcher) | Kaapi Kudla |
| `lead@kaapikudla.demo` | Support lead | Kaapi Kudla |
| `agent@kaapikudla.demo` | Agent | Kaapi Kudla |
| `analyst@kaapikudla.demo` | Analyst | Kaapi Kudla |
| `owner@ilkalloom.demo` | Owner | Ilkal Loom Co. |
| `owner@glowleaf.demo` | Owner | GlowLeaf Ayurveda |

With `DEMO_MODE=true` (default), `/login` shows chips (Owner, Support lead, Agent, Analyst, Fashion brand, Platform admin) that fill the form.

**Volumes per brand over 90 days:** 40 to 120 products with variants and stock; 2,500 to 5,000 orders across Indian cities and pincodes; shipments with realistic scans; failed deliveries on 6 to 9% of shipments and RTO on 4 to 8%; returns on 3% (coffee) to 10% (fashion) of orders; 1,500 abandoned carts with about 12% recovered; 3,000 to 5,000 conversations of 2 to 14 messages with this intent mix: order status 38%, returns and exchanges 18%, product and sizing 15%, COD confirmation replies 12%, failed delivery 6%, cart 4%, other 7%. About 68% resolved by the AI (billable, with reasons), 22% needing a human, 10% abandoned. Languages: about 50% English, 25% Hindi and Hinglish, 25% Kannada and Kanglish. CSAT on about 30% of conversations. A live slice: 15 to 30 conversations in the last hour across all four lanes so the Live board is busy on first login.

**Knowledge base:** 25 to 40 published articles per brand (shipping times by zone, return and exchange policy with a 7-day window, COD policy, size charts, care instructions, ingredients, brewing guides), with Hindi and Kannada translations for the 10 most used.

**Also:** default automations active for every brand, an agent persona per brand, a resolution rate of ₹6 per resolution (display only), webhook events for the last 48 hours, notifications, audit entries and job runs.

---

## 9. The agent engine, automations and simulated channels

Every fact the agent states comes from deterministic tools over the database or from a retrieved knowledge-base passage. An optional LLM (Manus's built-in integration, `AI_PROVIDER=llm`) may only classify intent and phrase replies; its output is validated with Zod, it falls back to templates on any error or after a 4-second timeout, and it can never invent an order status, date, price, policy or discount.

### 9.1 Architecture (`server/src/agent/`)

- **`AgentBrain`** interface: `respond(context) => BrainResult` with reply, language, intent, confidence, tool calls, quick replies, lane change and handoff. **`RuleBrain`** (default) does intent detection, entity extraction (order numbers like `#KK10234` or `10234`, AWB numbers, phone numbers, pincodes, sizes, product names) and runs skills as small state machines. **`LlmBrain`** is optional as described above.
- **Tools** (pure functions with tests, logged into `messages.meta`): `verifyCustomer`, `listRecentOrders`, `getOrder`, `getShipment`, `checkReturnEligibility`, `createReturn`, `listExchangeVariants`, `confirmCod`, `cancelCod`, `rescheduleDelivery`, `updateAddress`, `getSizeChart`, `searchKnowledge`, `restoreCart`, `handoff`.
- **`ActionExecutor`** applies tool results and lane changes in one transaction with audit logs and live updates over server-sent events.

### 9.2 Intents

| Intent | Examples (en / hi / kn) | Skill |
|---|---|---|
| order_status | "where is my order", "mera order kab aayega", "ನನ್ನ ಆರ್ಡರ್ ಎಲ್ಲಿದೆ" | Verify, find the order (ask which if several), reply with status, courier, AWB, last scan and expected date |
| return_exchange | "size doesn't fit", "return karna hai", "ಬದಲಾಯಿಸಬೇಕು" | Check window and eligibility, offer in-stock exchange sizes or a return, create the request with a pickup slot |
| product_question | "is this good for oily skin", "kitna strong hai" | Answer from product data and the knowledge base, showing the source article |
| sizing | "which size for 38 chest" | Use the size chart; suggest a size with the measurement it is based on |
| cod_reply | "1", "confirm", "haan", "ಹೌದು", "cancel" | Confirm or cancel the pending COD order |
| delivery_issue | "courier came when I was out", "address galat hai" | Offer reattempt dates or an address update; update the shipment |
| cart | "complete my order" | Restore the cart link; apply a discount only if guardrails allow it |
| cancel_order | "cancel my order" | Cancel if not shipped; otherwise explain and offer refusal or return |
| refund | "I want my money back" | Never promise; create a refund request for the team and hand off |
| human | "talk to a person", anger or abuse | Hand off immediately with a short apology |
| greeting, thanks | "hi", "thanks", "dhanyavaad", "ಧನ್ಯವಾದ" | Greet with quick replies, or close politely |
| unknown | anything else | One clarifying question with quick replies; hand off after two unknowns in a row |

Detect language per message by script (Kannada U+0C80 to U+0CFF, Devanagari U+0900 to U+097F) and common transliterated words ("kab", "nahi", "beku", "illa"). Reply in the customer's language using templates in `server/src/agent/i18n/{en,hi,kn}.ts`; note in `docs/DECISIONS.md` that native speakers should review Hindi and Kannada copy before launch.

### 9.3 Customer verification and privacy

Before sharing any order detail, verify the customer: on WhatsApp the sender's phone must match the order's phone; otherwise ask for the order number plus the delivery pincode. After three failed attempts, hand off. Never show a full address or full phone number in chat (mask all but the last 4 digits and show only the city and pincode). The public chat simulator shows which identity it is simulating.

### 9.4 Knowledge answers

Index published articles in MiniSearch (BM25) by paragraph, with title boost and Hindi and Kannada fields where translated. An answer is allowed only when the top passage clears a score threshold and covers the question's key terms; the reply quotes or closely follows that passage and records its article ID, shown in the inbox as a KBSnippet. Below the threshold, ask one clarifying question or hand off; never improvise policy.

### 9.5 Resolution engine

A job every 15 minutes evaluates conversations whose last message is over 24 hours old, applies the rule in Section 3.1, and writes a `resolutions` row with a plain-language reason (for example "Order #KK10234 status shared with AWB and expected date; customer replied thanks"). A reopened topic within 24 hours removes the resolution. Usage totals always equal the sum of billable resolutions in the period minus disputed ones, everywhere they appear.

### 9.6 Automations

All automations respect quiet hours (9 pm to 9 am, organisation time), at most two automated messages per customer per day, an opt-out keyword ("STOP", "band karo", "ಬೇಡ") that is honoured immediately, and they stop as soon as the customer acts.

- **COD confirmation:** on a new COD order, send the order summary with Confirm and Cancel; no reply after `cod_confirm_wait_hours` (default 12) sets `no_response` and adds the order to a call list.
- **Failed delivery rescue:** on an NDR event, offer the next three delivery dates, an address correction or cancellation; the choice updates the shipment and records the action.
- **Cart recovery:** 30 minutes and 24 hours after abandonment, with cart contents and a restore link; a discount only if the guardrail allows it; stops when an order is placed.
- **Post-delivery feedback:** 24 hours after delivery, a 1 to 5 rating request; ratings of 1 or 2 open a Needs human conversation.

### 9.7 Simulated connectors and channels

- **Store and courier adapters** (`SimulatedShopify`, `SimulatedWooCommerce`, `SimulatedShiprocket`, `SimulatedDelhivery`) emit webhook events into `webhook_events`. A courier job advances in-transit shipments through realistic scans every few minutes and raises NDRs at the seeded rate.
- **Demo control panel** (demo mode, owners and leads): "Simulate store event" buttons for a new COD order, an abandoned cart, a failed delivery and a delivery, so any flow can be shown in seconds.
- **Channel adapters** for WhatsApp, Instagram and web chat write to `outbox_messages` and advance delivery ticks after short delays. Document in `server/src/channels/README.md` how real providers would plug in later; add no provider SDK now.
- **Public chat simulator** `/chat/:brandSlug`: a polished, mobile-first chat in Uttara's own styling with a mode switch (WhatsApp or Instagram, labelled as simulated), a "Simulating customer" picker (a seeded customer or a new number), a language switcher, quick replies, and visitor tokens kept in `localStorage` (inside try/catch); rate limited.

### 9.8 Jobs

node-cron: automations scheduler (every minute), courier scan progression (every 5 minutes), resolution evaluation (every 15 minutes), outbox delivery simulation (every 10 seconds), nightly statistics rollups. Every job is idempotent, claims work with atomic updates, and records `job_runs`.

---

## 10. Authentication and security

1. **Passwords:** bcrypt (cost 12) or argon2id; at least 8 characters with a letter and a number; reject common passwords.
2. **Sessions:** random 32-byte token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie `ut_session`, 14 days with sliding renewal; only its SHA-256 hash is stored; sign out other sessions from Settings → Account.
3. **Lockout:** 15 minutes after 5 failed attempts; all sign-ins audit-logged.
4. **Reset and invites:** random, hashed, single-use tokens (reset 30 minutes, invites 7 days), sent to the simulated outbox; with `DEMO_MODE=true` the link is also shown on screen, labelled "Demo mode: this link would be emailed."
5. **Isolation:** `requireOrg` scopes every query by `org_id`; the public chat only reads orders of the verified customer of that brand. Integration tests try cross-brand and unverified access and expect 404.
6. **Authorisation** matches Section 3.2; refunds and goodwill credits are recorded requests that need a lead or owner.
7. **Headers and limits:** helmet with a strict Content Security Policy (app assets, Google Fonts, blob: for 3D textures); a required `X-Requested-With` header on state-changing requests; rate limits on sign-in, reset, public chat (30 messages per 5 minutes per visitor) and webhooks; messages capped at 1,000 characters; text stored plain and rendered escaped; CSV exports protected against formula injection.
8. **Privacy:** masked phone numbers and addresses in lists and chat; exports audit-logged; "Delete workspace" requires typing the brand name; `/privacy` says plainly that the demo uses sample data, sends no real messages and charges nothing.

---

## 11. API (`/api/v1`)

JSON only, Zod-validated, paginated, amounts in paise, every mutation audit-logged; errors as `{ "error": { "code": "NOT_VERIFIED", "message": "Please confirm your order number and pincode first." } }`. Cover every screen in Section 12, the public chat endpoints, server-sent events for the inbox and Live board, simulated webhooks and the demo control panel, platform admin, and `/health` plus `/health/ready`.

---

## 12. Screens

Every data view has a content-shaped skeleton, an empty state with one action, an error state with "Try again", and toasts for completed actions. Filters live in the URL.

1. **Sign-in and sign-up:** form on the left, the 3D parcel scene idling on the right (poster on phones), demo chips.
2. **Onboarding:** six steps with progress (brand, store, courier, policies, tone and languages, try it); finishing plays "Your agent is live" once, then opens the chat simulator beside the inbox.
3. **Dashboard:** headline figure "Resolved by Uttara this month" with the change vs last month; KPIs: AI resolution rate, median first response time, COD orders confirmed and RTO avoided (estimated, ₹), carts recovered (₹), CSAT; conversations by lane right now; top intents this week; a 30-day chart of AI-resolved vs human-handled conversations. Agents see their own stats.
4. **Inbox:** three panes (list, conversation, context) on desktop, stacked on phones. Filters: lanes, channel, language, intent, assigned to me. Bubbles show author identity, delivery ticks and the IntentTag; AI replies show the tools used and KBSnippets on demand. Composer with templates, internal notes, "Take over from AI" (pauses the AI in that conversation) and "Return to AI". Context pane: verified customer, orders with OrderCards and ShipmentTimelines, returns, carts, lifetime value, RTO count and past conversations.
5. **Live board:** four lanes (AI handling, Waiting on customer, Needs human, Resolved today) updating in real time over server-sent events, with the Flip moves from Section 6.6, filters, and keyboard navigation between cards.
6. **Orders and Returns:** virtualised tables with COD status, shipment status, NDR flags and conversation links; order detail with timeline; returns board by status with approve, reject, schedule pickup and record refund request actions.
7. **Customers:** table and profile with orders, conversations, returns, language and opt-outs.
8. **Knowledge:** article list by category, editor with Markdown preview and translations, version history, the suggestion queue, and "Test a question" showing which passage would be used and its score.
9. **Agent:** persona and tone, languages, skills on or off, guardrails, handoff rules, and the test console with a per-turn debug panel (language, intent, confidence, entities, tools called with inputs and outputs, passages, lane change).
10. **Automations:** cards for the four automations with on and off, delay, quiet hours, templates in three languages with live previews, and results (sent, replied, outcome, ₹ impact).
11. **Analytics:** 7, 30 or 90 days or custom vs the previous period: resolution rate over time, intents, languages, channels, first response and resolution times, COD confirmation and RTO trend, NDR rescue rate, cart recovery, CSAT, handoff reasons. Chart titles state the finding; each has "Show as table".
12. **Usage:** this month's billable resolutions, rate, estimated amount (display only, "No charges are made in this demo"), a daily chart, and a searchable list of every resolution with its reason and a Dispute action; past months with totals.
13. **Activity log, settings, design system page and admin console**, all following Sections 6 and 10.

### 12.1 Landing page

Built with `ux-landing-page`, `product-proof-saas`, the GSAP skills and `build-threejs-scroll-worlds`; Lenis smooth scrolling here only.

1. **Hero:** `display` headline revealed with SplitText masked lines ("Answers every 'where is my order' in seconds"), one supporting sentence, "Start free" and "Try the live demo" (signs in as the demo owner), and the 3D parcel scene at 45 to 55% of the first screen.
2. **Scroll story** (pinned, ScrollTrigger scrub over about three screen heights): "Ask" (a Kannada message arrives), "Answer" (an OrderCard and its ShipmentTimeline draw in), "Rescue" (the failed parcel turns back and is delivered), "Resolve" (the card flies into Resolved and the counter ticks). On phones and with reduced motion it becomes four static cards with the poster.
3. **Product proof:** an interactive, read-only Live board built from the real components.
4. **Pay per resolution:** how a resolution is defined (Section 3.1) in plain words, with an example list.
5. **Plans** (Starter, Growth, Scale) listing what each includes, every button going to sign-up, noted "Free during early access"; **FAQ**; **footer** with privacy and terms.

No fake testimonials, logos, brand counts or statistics. SEO metadata, Open Graph tags, favicons, `robots.txt` and `sitemap.xml` via `fixing-metadata`.

---

## 13. UI/UX, motion and design-system audit loop

1. Screenshot every route at 360, 768, 1280 and 1920 px, light and dark, with seeded data, an empty new brand, and `break-ui` worst cases (very long product names, Kannada and Hindi text, 500-message conversations, 100,000-row order tables, zero items).
2. Audit with the audit skills in Section 2.2, plus a motion and 3D audit with `optimize-web-animations`, `animation-performance` and `fixing-motion-performance` (performance traces of the scroll story and the Live board under 200 updates a minute: no long tasks over 50 ms, steady 60 fps).
3. Run the design conformance check (Section 6.9) on every screen, and `ux-dark-patterns-audit` on every automation template.
4. Log findings in `docs/AUDIT_REPORT.md` (ID, screen, issue, rule, severity, fix, status); fix every Critical, High and Medium one.
5. Verify by keyboard only, with a screen reader on sign-in, the inbox, the Live board and the chat simulator, and with axe-core in Playwright on every route (zero serious or critical violations).
6. Repeat with `iterate-until-verified` until a full pass is clean; add before-and-after screenshots of the ten biggest fixes.

---

## 14. Production readiness

- **Tests:** Vitest for intent detection and entities in three languages, every tool, verification and masking, knowledge retrieval thresholds, the resolution rule, automation timing with quiet hours and opt-out, and RBAC. Supertest for auth, isolation, the public chat, webhooks and disputes. Playwright for demo sign-in, onboarding, order status in Kannada, an exchange, COD confirm and cancel, an NDR rescue, handoff and reply, a dispute changing Usage, password reset, and visual regression. All pass; results in `docs/TEST_REPORT.md`.
- **Performance budgets:** initial app JS under 230 KB gzip; 3D chunk under 220 KB gzip and lazy; landing LCP under 2.5 s, INP under 200 ms, CLS under 0.1 on a mid-range phone profile; agent reply computed in under 300 ms server-side with the rule brain; Live board handles 200 updates a minute smoothly; Lighthouse 90+ on the landing page and 95+ Accessibility in the app.
- **Reliability and config:** React error boundary; error handler with request IDs and no leaked stack traces; graceful shutdown; transactions for multi-step writes; idempotent jobs and webhook handlers; validated environment variables (`NODE_ENV`, `PORT`, `SESSION_SECRET`, `APP_URL`, `DEMO_MODE` true, `AI_PROVIDER` rules, `DEFAULT_TIMEZONE` Asia/Kolkata); the database comes from Manus automatically, never hard-coded.
- **Code quality:** ESLint, Prettier and `lint:design` clean; zero TypeScript errors; no unused dependencies; folders `client/src/{app,components/ui,features,motion,three,styles,lib}` and `server/src/{routes,services,db,agent,automations,connectors,channels,jobs,middleware}`.
- **Deploy** on Manus hosting with migrations and seed on first deploy; the live URL works from a fresh browser with the demo accounts.

---

## 15. Build phases

1. Skills and plan. 2. Design system (tokens, fonts, components, motion primitives, 3D scene and fallbacks, style guide, `lint:design`). 3. Data and seed. 4. Auth, roles, isolation. 5. Connectors, webhooks and the demo control panel. 6. Agent engine, tools, knowledge retrieval and the chat simulator. 7. Inbox and Live board with live updates and motion moments. 8. Orders, returns, customers. 9. Automations. 10. Resolutions, Usage, analytics, dashboard. 11. Landing page. 12. Tests, performance, hardening. 13. Audit loop until clean. 14. Checklist and deliverables.

---

## 16. Do not

Use Supabase or any external database, or ask the user to connect one. Add payments, payment links or real refunds. Require any API key. Let the agent state facts not found in the data or knowledge base, promise refunds, or offer discounts the guardrails do not allow. Copy WhatsApp or Instagram branding. Message customers during quiet hours or after an opt-out. Use values outside the tokens, put 3D inside working screens, run app motion over 0.6 s (except timeline drawing), or ignore reduced motion. Ship placeholders, fake buttons, "coming soon" or lorem ipsum. Invent testimonials, logos or statistics. Use emoji icons, purple gradients, glassmorphism or decorative 01/02/03 markers.

---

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
- [ ] Cross-brand isolation holds (tests prove it).
- [ ] `lint:design` passes; the style guide shows every token and component; visual regression passes.
- [ ] Motion respects reduced motion and runs at 60 fps; 3D appears only in the three allowed places, lazy-loaded, with the poster fallback working without WebGL.
- [ ] Performance budgets and Lighthouse targets are met; all tests pass; `docs/AUDIT_REPORT.md` has no open Critical, High or Medium findings; axe shows zero serious or critical violations.
- [ ] The repository contains no Supabase, payment or third-party database code or dependency.

---

## 18. Deliverables

Report back with: (1) the live URL and demo accounts; (2) screenshots of the landing hero, dashboard, inbox with an AI-resolved order status in Kannada, the Live board, Usage, and the design system page; (3) short screen recordings of the scroll story and of a card resolving on the Live board; (4) `README.md` (setup, environment variables, scripts including `lint:design`, architecture, the resolution rule, how real WhatsApp, Instagram, store and courier providers would plug in); (5) `DESIGN.md` and every `docs/` file named above; (6) anything not completed, why, and the exact next step, or a statement that nothing is outstanding.
