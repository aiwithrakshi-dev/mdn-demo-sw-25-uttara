# Uttara

**MDN-DEMO-SW-25** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-25 |
| Live demo | https://uttara-zzkphbce.manus.space/ |
| Prompt | https://drive.google.com/file/d/1sA1JX_OCy-8lMLSUPG_7zCRmDt5AeNbV/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1fzPdWPbG6tSUbd-zfMa5D2rWgH0ogcMr/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Uttara

A managed, multi-tenant support workspace for Indian D2C brands, with a real MySQL database, custom email/password sessions, REST endpoints, a deterministic multilingual rule agent and simulated commerce/channel data. There is no checkout, payment collection or executed refund. This is a functional managed demo; not every production acceptance clause is complete.

## Setup

Use Node 22 and pnpm 10.18.0. Manus injects the secret `DATABASE_URL`; never commit it or substitute an external database.

```sh
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Express/Vite listens on port 3000. `pnpm build` compiles the frontend and server; `pnpm start` serves them from one origin. The Docker entrypoint migrates and safely initializes the seed before starting. Existing demo data and signup workspaces are preserved. Owner-only reset transactionally restores one allowlisted demo brand's business rows while preserving users, memberships and sessions.

## Commands

`pnpm check` checks TypeScript; `pnpm test` runs Vitest/Supertest regressions; `pnpm lint:design` enforces semantic colours, token font sizes, static arbitrary utilities and GSAP timing imports. `pnpm test:visual` runs the route screenshot/axe audit at 360/768/1280/1920 in both themes; a running service and seed are required. `QUICK=1 pnpm test:visual` uses two widths. `pnpm db:migrate` applies committed migrations and `pnpm db:seed` safely initializes sample data.

The managed database is shared by development and publication. API walkthrough tests may modify only synthetic demo records. Never use real customer data for these tests.

## Configuration

`DATABASE_URL` is managed and secret. `PORT` defaults to 3000. `NODE_ENV` selects Vite development or static production serving. `APP_URL`, if configured, must be the actual published origin, never Preview or a request-derived host. `DEMO_MODE=true`, `AI_PROVIDER=rules` and `DEFAULT_TIMEZONE=Asia/Kolkata` describe the operating mode. Sessions use hashed random tokens, not a fabricated frontend user. No external AI, database or provider key is required.

## Demo accounts

All fixed sample accounts use `Demo@12345`:

- `owner@kaapikudla.demo` — Kaapi Kudla owner.
- `lead@kaapikudla.demo` — support lead.
- `agent@kaapikudla.demo` — support agent.
- `analyst@kaapikudla.demo` — reporting role.
- `owner@ilkalloom.demo` — Ilkal Loom owner.
- `owner@glowleaf.demo` — GlowLeaf owner.
- `admin@uttara.demo` — isolated sample administrator.

The shared sample administrator can see only the fixed sample brands/identities, not real signups. Recovery links are returned only for exact non-admin seeded users. Real-account recovery requires verified email delivery, which is not configured. Demo invitations are restricted to `.demo` recipients in fixed demo workspaces. Accepting an invitation for an existing user requires that user to sign in first and never replaces their password. Do not enter real personal data into the shared demo.

## Architecture

`client/src/app` owns the shell; `lib/permissions.ts` defines frontend route access, complemented by server capabilities. `features` contains public and workspace modules. Shared semantic components are in `components/ui/uttara.tsx`, and `styles/tokens.css` defines both themes. GSAP primitives/timing live in `motion`. The parcel scene is lazy-loaded from `three` with a local scene-rendered WebP fallback. React Router and TanStack Query drive navigation/server state.

`server/api.ts` registers `/api/v1`, custom authentication, role/tenant checks, rule replies, mutations and SSE. `server/db.ts` owns managed MySQL transactions/Drizzle access. `drizzle` contains the schema/migrations; `shared/api-contract.ts` provides Zod inputs. `server/seed.ts` initializes three brands and safely resets a tenant. `server/resolution.ts` contains pure eligibility decisions; `server/jobs.ts` performs transaction-locked metering every 15 minutes while the container is active. A hibernating container is not a durable scheduler.

## Resolution rule

AI-only handling, a defined recorded outcome, no human participation/handoff, and customer confirmation or a 24-hour no-reopen window are required. Unknown outcomes, standalone thanks, human/mixed handling, unresolved conversations and reopened topics are excluded. Disputes remain excluded during reevaluation. Prices are integer paise; ₹6 is display-only. Pure rule tests do not prove complete tool execution or the durable topic/rating models; see acceptance limits.

## Real-provider boundary

Current channels, store/courier controls and outbound messages are simulations. Real WhatsApp/Instagram adapters require verified webhooks and channel identity, consent, opt-out and rate controls. Store adapters should transactionally mirror products, variants, customers and orders. Courier adapters should ingest replay-safe scan/NDR events. Real outbound execution needs a durable outbox with quiet hours and per-customer quotas. No wording model may invent order facts, policy exceptions, refunds or discounts, and no payment adapter belongs here.

## Evidence

Read `docs/TEST_REPORT.md`, `docs/AUDIT_REPORT.md`, `docs/DESIGN_CONFORMANCE.md` and `docs/ACCEPTANCE.md` for measured results and unresolved requirements. The complete user specification remains in `docs/SPECIFICATION.md`; unchecked clauses are not silently waived.
