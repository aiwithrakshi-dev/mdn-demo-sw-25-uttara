/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import crypto from "node:crypto";
import type { NextFunction, Request, Response, Router } from "express";
import express from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import MiniSearch from "minisearch";
import pino from "pino";
import { parse as parseCookie } from "cookie";
import { z } from "zod";
import { execute, query, withTransaction } from "./db";
import { resetDemoOrg } from "./seed";
import {
  agentPatchInput,
  automationPatchInput,
  connectionPatchInput,
  conversationPatchInput,
  demoEventInput,
  disputeInput,
  forgotInput,
  inviteInput,
  knowledgeInput,
  knowledgeSearchInput,
  languageSchema,
  loginInput,
  messageInput,
  orgPatchInput,
  orgSwitchInput,
  orderPatchInput,
  passwordSchema,
  publicChatInput,
  resetInput,
  returnPatchInput,
  signupInput,
} from "../shared/api-contract";

const log = pino({
  name: "uttara-api",
  level: process.env.LOG_LEVEL ?? "info",
});
const SESSION_COOKIE = "ut_session";
const SESSION_DAYS = 14;
const MAX_AGE = SESSION_DAYS * 24 * 60 * 60 * 1000;
const subscribers = new Map<string, Set<Response>>();
const subscriberUsers = new WeakMap<Response, string>();
const subscriberCounts = new Map<string, number>();
let globalSubscriberCount = 0;
const appName = "Uttara";
const VERIFIED_ORDER_OUTCOME_PREFIX = "verified_order:";

export const SECURITY_LIMITS = Object.freeze({
  knowledgeArticleBytes: 50_000,
  knowledgeMaxDocuments: 500,
  knowledgeTotalBytes: 5_000_000,
  outstandingInvitations: 500,
  publicMessagesPerConversation: 500,
  publicMessagesPerCustomer: 5_000,
  publicMessagesPerOrganization: 25_000,
  publicMessageBytesPerConversation: 1_000_000,
  publicMessageBytesPerCustomer: 5_000_000,
  publicMessageBytesPerOrganization: 25_000_000,
  publicConversationsPerCustomer: 100,
  publicConversationsPerOrganization: 5_000,
  authenticatedMessagesPerUser: 60,
  authenticatedMessagesPerOrganization: 300,
  authenticatedMessagesGlobal: 5_000,
  authenticatedMessagesPerConversation: 500,
  authenticatedMessageBytesPerConversation: 1_000_000,
  authenticatedMessagesPerOrganizationTotal: 50_000,
  authenticatedMessageBytesPerOrganization: 25_000_000,
  maxActivityRowsPerOrganization: 250,
  maxSessionsPerUser: 5,
  maxSsePerUser: 3,
  maxSseGlobal: 100,
  sseLifetimeMs: 15 * 60 * 1000,
});

class BoundedWindowLimiter {
  private readonly entries = new Map<
    string,
    { startedAt: number; count: number }
  >();

  constructor(
    private readonly maxKeys: number,
    private readonly windowMs: number
  ) {}

  consume(key: string, limit: number) {
    const current = Date.now();
    for (const [entryKey, entry] of this.entries) {
      if (current - entry.startedAt >= this.windowMs)
        this.entries.delete(entryKey);
    }
    if (!this.entries.has(key) && this.entries.size >= this.maxKeys) {
      const oldest = this.entries.keys().next().value;
      if (oldest) this.entries.delete(oldest);
    }
    const entry = this.entries.get(key);
    if (!entry || current - entry.startedAt >= this.windowMs) {
      this.entries.set(key, { startedAt: current, count: 1 });
      return true;
    }
    if (entry.count >= limit) return false;
    entry.count += 1;
    return true;
  }
}

const authenticatedMessageUserLimiter = new BoundedWindowLimiter(
  4_096,
  15 * 60 * 1000
);
const authenticatedMessageOrgLimiter = new BoundedWindowLimiter(
  2_048,
  15 * 60 * 1000
);
const authenticatedMessageGlobalLimiter = new BoundedWindowLimiter(
  1,
  15 * 60 * 1000
);
const SEEDED_DEMO_USER_IDS = new Set([
  "user-admin",
  "user-kk-owner",
  "user-kk-lead",
  "user-kk-agent",
  "user-kk-analyst",
  "user-ilkal-owner",
  "user-glow-owner",
]);
const SEEDED_DEMO_ORG_IDS = new Set([
  "org-kaapi-kudla",
  "org-ilkal-loom",
  "org-glowleaf",
]);
const SEEDED_PASSWORD_RESET_USER_IDS = new Set([
  "user-kk-owner",
  "user-kk-lead",
  "user-kk-agent",
  "user-kk-analyst",
  "user-ilkal-owner",
  "user-glow-owner",
]);
const seededIds = (set: Set<string>) => [...set];
const placeholders = (set: Set<string>) =>
  seededIds(set)
    .map(() => "?")
    .join(",");
const isSeededDemoOrg = (orgId: string) => SEEDED_DEMO_ORG_IDS.has(orgId);
const isSeededDemoUser = (userId: string) => SEEDED_DEMO_USER_IDS.has(userId);
const isAnalyst = (auth: AuthContext) =>
  auth.role === "analyst" && !auth.platformAdmin;

type AuthContext = {
  userId: string;
  name: string;
  email: string;
  orgId: string | null;
  role: string | null;
  platformAdmin: boolean;
  organizations: Array<Record<string, unknown>>;
  token?: string;
};
type AnyRow = Record<string, any>;

const errorBody = (code: string, message: string) => ({
  error: { code, message },
});
const json = (value: unknown): any => {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
};
const id = () => crypto.randomUUID();
const hash = (value: string) =>
  crypto.createHash("sha256").update(value).digest("hex");
const now = () => new Date();
const iso = (value: unknown) =>
  value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
const normalizeEmail = (value: string) => value.trim().toLowerCase();
const normalizePhone = (value: string) =>
  value.replace(/\D/g, "").replace(/^0/, "91").replace(/^91/, "91");
const maskPhone = (value: string) => {
  const n = String(value);
  return `${"•".repeat(Math.max(0, n.length - 4))}${n.slice(-4)}`;
};
const sanitize = (value: string) => value.replace(/[<>]/g, "");
const route =
  (
    fn: (
      req: Request,
      res: Response,
      next: NextFunction
    ) => Promise<void> | void
  ) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);
const requireMutation = (req: Request, res: Response, next: NextFunction) => {
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.path !== "/health" &&
    req.get("X-Requested-With") !== "XMLHttpRequest"
  ) {
    res
      .status(400)
      .json(
        errorBody(
          "MISSING_REQUEST_HEADER",
          "This action needs a browser request header."
        )
      );
    return;
  }
  next();
};
const parseInput = <T>(
  schema: z.ZodType<T>,
  input: unknown,
  res: Response
): T | null => {
  const result = schema.safeParse(input);
  if (!result.success) {
    res
      .status(400)
      .json(
        errorBody(
          "VALIDATION_ERROR",
          result.error.issues[0]?.message ?? "Check the highlighted fields."
        )
      );
    return null;
  }
  return result.data;
};

function cookieSecure(req: Request) {
  return req.secure || req.get("x-forwarded-proto") === "https";
}
function setSessionCookie(req: Request, res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: cookieSecure(req),
    sameSite: cookieSecure(req) ? "none" : "lax",
    maxAge: MAX_AGE,
    path: "/",
  });
}
function clearSessionCookie(req: Request, res: Response) {
  res.cookie(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: cookieSecure(req),
    sameSite: cookieSecure(req) ? "none" : "lax",
    maxAge: 0,
    path: "/",
  });
}
function bearerOrCookie(req: Request) {
  const auth = req.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  return parseCookie(req.get("cookie") ?? "")[SESSION_COOKIE];
}

async function organizationsFor(userId: string) {
  return query<AnyRow[]>(
    `SELECT o.id,o.name,o.slug,o.ai_enabled AS aiEnabled,o.is_demo AS isDemo,m.role FROM uttara_memberships m JOIN uttara_organizations o ON o.id=m.org_id WHERE m.user_id=? ORDER BY CASE WHEN m.role='owner' THEN 0 ELSE 1 END,o.name`,
    [userId]
  );
}
async function getAuth(req: Request): Promise<AuthContext | null> {
  const token = bearerOrCookie(req);
  if (!token) return null;
  const rows = await query<AnyRow[]>(
    `SELECT s.user_id userId,s.active_org_id activeOrgId,u.name,u.email,u.is_platform_admin platformAdmin,u.locked_until lockedUntil FROM uttara_sessions s JOIN uttara_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() LIMIT 1`,
    [hash(token)]
  );
  const user = rows[0];
  if (!user || user.lockedUntil) return null;
  const orgs = await organizationsFor(user.userId);
  const requestedOrg =
    req.get("X-Organization-Id") ||
    (typeof req.query.orgId === "string" ? req.query.orgId : undefined);
  const orgId =
    requestedOrg && orgs.some(o => o.id === requestedOrg)
      ? requestedOrg
      : user.activeOrgId && orgs.some(o => o.id === user.activeOrgId)
        ? user.activeOrgId
        : (orgs[0]?.id ?? null);
  const role =
    orgs.find(o => o.id === orgId)?.role ??
    (user.platformAdmin ? "platform_admin" : null);
  await execute(
    `UPDATE uttara_sessions SET last_seen_at=UTC_TIMESTAMP(),expires_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 14 DAY) WHERE token_hash=?`,
    [hash(token)]
  );
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    orgId,
    role,
    platformAdmin: Boolean(user.platformAdmin),
    organizations: orgs,
    token,
  };
}
async function requireAuth(
  req: Request,
  res: Response
): Promise<AuthContext | null> {
  const auth = await getAuth(req);
  if (!auth) {
    res.status(401).json(errorBody("UNAUTHENTICATED", "Sign in to continue."));
    return null;
  }
  return auth;
}
function hasRole(auth: AuthContext, roles: string[]) {
  return Boolean(auth.role && roles.includes(auth.role));
}
function requireRole(auth: AuthContext, roles: string[], res: Response) {
  if (!hasRole(auth, roles)) {
    res
      .status(403)
      .json(errorBody("FORBIDDEN", "Your role cannot perform this action."));
    return false;
  }
  return true;
}
function orgIdOrFail(auth: AuthContext, res: Response) {
  if (!auth.orgId) {
    res
      .status(403)
      .json(errorBody("NO_ORGANIZATION", "Choose an organisation first."));
    return null;
  }
  return auth.orgId;
}

async function createSession(
  req: Request,
  res: Response,
  userId: string,
  activeOrgId: string | null
) {
  const token = crypto.randomBytes(32).toString("base64url");
  await withTransaction(async connection => {
    await connection.execute(
      "SELECT id FROM uttara_users WHERE id=? FOR UPDATE",
      [userId]
    );
    await connection.execute(
      "DELETE FROM uttara_sessions WHERE user_id=? AND expires_at<=UTC_TIMESTAMP()",
      [userId]
    );
    await connection.execute(
      `DELETE FROM uttara_sessions WHERE user_id=? AND id NOT IN (SELECT id FROM (SELECT id FROM uttara_sessions WHERE user_id=? ORDER BY last_seen_at DESC,created_at DESC LIMIT ${SECURITY_LIMITS.maxSessionsPerUser - 1}) retained)`,
      [userId, userId]
    );
    await connection.execute(
      `INSERT INTO uttara_sessions (id,user_id,token_hash,active_org_id,expires_at) VALUES (?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 14 DAY))`,
      [id(), userId, hash(token), activeOrgId]
    );
  });
  setSessionCookie(req, res, token);
  return token;
}
async function audit(
  orgId: string | null,
  title: string,
  description: string,
  type = "system"
) {
  if (orgId) {
    await execute(
      `INSERT INTO uttara_activity (id,org_id,title,description,type) VALUES (?,?,?,?,?)`,
      [id(), orgId, title, description, type]
    );
    await execute(
      `DELETE a FROM uttara_activity a LEFT JOIN (SELECT id FROM (SELECT id,ROW_NUMBER() OVER (PARTITION BY org_id ORDER BY created_at DESC) AS activity_rank FROM uttara_activity WHERE org_id=?) ranked WHERE activity_rank<=${SECURITY_LIMITS.maxActivityRowsPerOrganization}) retained ON retained.id=a.id WHERE a.org_id=? AND retained.id IS NULL`,
      [orgId, orgId]
    );
    publish(orgId, { type: "activity", title, description });
  }
}
function removeSubscriber(orgId: string, res: Response) {
  const set = subscribers.get(orgId);
  if (!set?.has(res)) return;
  if (set) {
    set.delete(res);
    if (!set.size) subscribers.delete(orgId);
  }
  const userId = subscriberUsers.get(res);
  if (userId) {
    const nextCount = Math.max(0, (subscriberCounts.get(userId) ?? 1) - 1);
    if (nextCount) subscriberCounts.set(userId, nextCount);
    else subscriberCounts.delete(userId);
  }
  globalSubscriberCount = Math.max(0, globalSubscriberCount - 1);
}
function publish(orgId: string, event: Record<string, unknown>) {
  for (const res of subscribers.get(orgId) ?? []) {
    if (!res.write(`data: ${JSON.stringify(event)}\n\n`)) {
      removeSubscriber(orgId, res);
      res.end();
    }
  }
}
function requireOperationalRead(auth: AuthContext, res: Response) {
  if (isAnalyst(auth)) {
    res
      .status(403)
      .json(
        errorBody("FORBIDDEN", "Analysts can access aggregate reports only.")
      );
    return false;
  }
  return true;
}

function detectLanguage(message: string, requested?: string) {
  if (requested && languageSchema.safeParse(requested).success)
    return requested;
  if (/[\u0C80-\u0CFF]/.test(message)) return "kn";
  if (
    /[\u0900-\u097F]/.test(message) ||
    /\b(mera|mujhe|kab|nahi|haan|karna|chahiye|kahan)\b/i.test(message)
  )
    return "hi";
  if (/\b(beku|illa|yelli|nanna|haudu|maadi)\b/i.test(message)) return "kn";
  return "en";
}
function classify(message: string) {
  const text = message.toLowerCase();
  if (/talk to|human|person|agent|refund|angry|complaint/.test(text))
    return "human";
  if (
    /where|track|order|awb|deliver|kab|kahan|ऑर्डर|कहाँ|कहां|ಆರ್ಡರ್|ಎಲ್ಲಿ/.test(
      text
    )
  )
    return "order_status";
  if (/return|exchange|size.*fit|ಬದಲಾಯ|वापस|size/.test(text))
    return "return_exchange";
  if (/cod|cash|confirm|cancel|haan|हां|ಹೌದು/.test(text)) return "cod_reply";
  if (/courier|delivery.*miss|address|ndr|not home/.test(text))
    return "delivery_issue";
  if (/cart|complete.*purchase|buy/.test(text)) return "cart";
  if (/oily|ingredient|suitable|care|brew|product|skin/.test(text))
    return "product_question";
  if (/hi|hello|namaste|नमस्ते|ನಮಸ್ಕಾರ/.test(text)) return "greeting";
  if (/thanks|thank|dhanyavaad|धन्यवाद|ಧನ್ಯವಾದ/.test(text)) return "thanks";
  return "unknown";
}
const textReply = (language: string, replies: Record<string, string>) =>
  replies[language] ?? replies.en;
export function extractOrderNumber(message: string) {
  const match = message.toUpperCase().match(/#?([A-Z]{2}\d{3,})/);
  return match?.[1] ? `#${match[1]}` : null;
}
function extractPincode(message: string) {
  return message.match(/\b[1-9][0-9]{5}\b/)?.[0] ?? null;
}
export function isVerifiedOrderLookup(
  order: AnyRow | undefined,
  orderNumber: string | null,
  pincode: string | null
) {
  return Boolean(
    order &&
      orderNumber &&
      order.number === orderNumber &&
      pincode &&
      String(order.pincode) === pincode
  );
}

async function conversationView(orgId: string, row: AnyRow) {
  const customer = (
    await query<AnyRow[]>(
      `SELECT id,name,phone,email,city,language,orders_count ordersCount,total_paise totalPaise,marketing_opt_in marketingOptIn FROM uttara_customers WHERE id=? AND org_id=?`,
      [row.customer_id, orgId]
    )
  )[0];
  return {
    id: row.id,
    customerName: customer?.name ?? "Customer",
    initials: (customer?.name ?? "C")
      .split(" ")
      .map((x: string) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    channel: row.channel,
    language: row.language,
    intent: row.intent,
    lane: row.lane,
    lastMessage: row.last_message ?? "",
    time: iso(row.last_message_at),
    orderNumber: row.order_number,
    handledBy: row.handled_by,
    aiPaused: Boolean(Number(row.ai_paused)),
    verified: String(row.outcome ?? "").startsWith(
      VERIFIED_ORDER_OUTCOME_PREFIX
    ),
    ...(String(row.outcome ?? "").startsWith(VERIFIED_ORDER_OUTCOME_PREFIX)
      ? {
          verifiedCustomerId: String(row.outcome).slice(
            VERIFIED_ORDER_OUTCOME_PREFIX.length
          ),
        }
      : {}),
    unread: Number(row.unread ?? 0),
    customerId: row.customer_id,
  };
}
function orderView(row: AnyRow, customerName?: string) {
  return {
    id: row.id,
    number: row.number,
    customerName: customerName ?? row.customer_name ?? "Customer",
    city: row.city,
    totalPaise: Number(row.total_paise),
    paymentMode: row.payment_mode,
    codStatus: row.cod_status,
    status: row.status,
    courier: row.courier,
    awb: row.awb,
    date: iso(row.placed_at),
    items: json(row.items_json) ?? [],
    pincode: row.pincode,
    scans: json(row.scans_json) ?? [],
  };
}

export function registerApi(app: express.Express) {
  const api: Router = express.Router();
  api.use(requireMutation);
  api.use(express.json({ limit: "1mb" }));
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  const publicLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });

  api.get("/health", (_req, res) => res.json({ status: "ok", app: appName }));
  api.get(
    "/health/ready",
    route(async (_req, res) => {
      await query("SELECT 1");
      res.json({ status: "ready", database: "managed-mysql" });
    })
  );

  api.post(
    "/auth/login",
    authLimiter,
    route(async (req, res) => {
      const input = parseInput(loginInput, req.body, res);
      if (!input) return;
      const email = normalizeEmail(input.email);
      const rows = await query<AnyRow[]>(
        `SELECT * FROM uttara_users WHERE email=? LIMIT 1`,
        [email]
      );
      const user = rows[0];
      if (!user) {
        res
          .status(401)
          .json(
            errorBody(
              "INVALID_CREDENTIALS",
              "That email or password doesn't match."
            )
          );
        return;
      }
      if (
        user.locked_until &&
        new Date(user.locked_until).getTime() > Date.now()
      ) {
        res
          .status(423)
          .json(
            errorBody(
              "ACCOUNT_LOCKED",
              "Too many failed attempts. Try again in 15 minutes."
            )
          );
        return;
      }
      const valid = await bcrypt.compare(input.password, user.password_hash);
      if (!valid) {
        const failures = Number(user.failed_attempts) + 1;
        await execute(
          `UPDATE uttara_users SET failed_attempts=?,locked_until=CASE WHEN ?>=5 THEN DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE) ELSE NULL END WHERE id=?`,
          [failures, failures, user.id]
        );
        res
          .status(failures >= 5 ? 423 : 401)
          .json(
            errorBody(
              failures >= 5 ? "ACCOUNT_LOCKED" : "INVALID_CREDENTIALS",
              failures >= 5
                ? "Too many failed attempts. Try again in 15 minutes."
                : "That email or password doesn't match."
            )
          );
        return;
      }
      await execute(
        `UPDATE uttara_users SET failed_attempts=0,locked_until=NULL WHERE id=?`,
        [user.id]
      );
      const orgs = await organizationsFor(user.id);
      const token = await createSession(req, res, user.id, orgs[0]?.id ?? null);
      await audit(
        orgs[0]?.id ?? null,
        "Signed in",
        `${user.name} signed in`,
        "auth"
      );
      res.json({
        session: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.is_platform_admin ? "platform_admin" : orgs[0]?.role,
        },
        org: orgs[0] ?? null,
        organizations: orgs,
      });
    })
  );

  api.post(
    "/auth/signup",
    authLimiter,
    route(async (req, res) => {
      const input = parseInput(signupInput, req.body, res);
      if (!input) return;
      const email = normalizeEmail(input.email);
      const existing = await query<AnyRow[]>(
        `SELECT id FROM uttara_users WHERE email=?`,
        [email]
      );
      if (existing.length) {
        res
          .status(409)
          .json(
            errorBody("EMAIL_IN_USE", "An account already uses that email.")
          );
        return;
      }
      const userId = id(),
        orgId = id(),
        slug = `${input.brandName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 62)}-${userId.slice(0, 6)}`;
      const passwordHash = await bcrypt.hash(input.password, 12);
      await withTransaction(async connection => {
        await connection.execute(
          `INSERT INTO uttara_users (id,email,name,password_hash) VALUES (?,?,?,?)`,
          [userId, email, input.name.trim(), passwordHash]
        );
        await connection.execute(
          `INSERT INTO uttara_organizations (id,name,slug,category,is_demo,onboarding_completed_at) VALUES (?,?,?,'new',0,NULL)`,
          [orgId, input.brandName.trim(), slug]
        );
        await connection.execute(
          `INSERT INTO uttara_memberships (id,user_id,org_id,role) VALUES (?,?,?,'owner')`,
          [id(), userId, orgId]
        );
        await connection.execute(
          `INSERT INTO uttara_agent_settings (id,org_id,display_name,tone,languages,skills,guardrails) VALUES (?,?,?,'warm',?,?,?)`,
          [
            id(),
            orgId,
            `${input.brandName.trim()} support`,
            JSON.stringify(["en"]),
            JSON.stringify([
              {
                id: "order_status",
                name: "Order status",
                description: "Share verified shipment facts",
                enabled: true,
              },
              {
                id: "returns",
                name: "Returns and exchanges",
                description: "Guide policy-safe requests",
                enabled: true,
              },
              {
                id: "cod",
                name: "COD confirmation",
                description: "Confirm or cancel cash orders",
                enabled: true,
              },
              {
                id: "human",
                name: "Human handoff",
                description: "Bring in the team when needed",
                enabled: true,
              },
            ]),
            JSON.stringify({
              return_window_days: 7,
              exchange_allowed: true,
              max_goodwill_paise: 0,
            }),
          ]
        );
        await connection.execute(
          `INSERT INTO uttara_connections (id,org_id,provider,kind,status) VALUES (?,?,?,?,?)`,
          [id(), orgId, "shopify", "store", "disconnected"]
        );
        await connection.execute(
          `INSERT INTO uttara_connections (id,org_id,provider,kind,status) VALUES (?,?,?,?,?)`,
          [id(), orgId, "shiprocket", "courier", "disconnected"]
        );
      });
      const token = await createSession(req, res, userId, orgId);
      const orgs = await organizationsFor(userId);
      res.status(201).json({
        session: true,
        token,
        user: { id: userId, name: input.name.trim(), email, role: "owner" },
        org: orgs[0],
        organizations: orgs,
      });
    })
  );

  api.post(
    "/auth/accept-invite",
    authLimiter,
    route(async (req, res) => {
      const inviteAcceptanceInput = z.object({
        token: z.string().trim().min(20).max(200),
        name: z.string().trim().min(2).max(160).optional(),
        password: passwordSchema.optional(),
      });
      const input = parseInput(inviteAcceptanceInput, req.body, res);
      if (!input) return;
      const invitation = (
        await query<AnyRow[]>(
          `SELECT * FROM uttara_invitations WHERE token_hash=? AND accepted_at IS NULL AND expires_at>UTC_TIMESTAMP() LIMIT 1`,
          [hash(input.token)]
        )
      )[0];
      if (
        !invitation ||
        !isSeededDemoOrg(invitation.org_id) ||
        !String(invitation.email).toLowerCase().endsWith(".demo")
      ) {
        res
          .status(400)
          .json(
            errorBody(
              "INVALID_INVITE",
              "This invite expired or has already been used."
            )
          );
        return;
      }
      const auth = await getAuth(req);
      const existing = (
        await query<AnyRow[]>(
          `SELECT id,name,email FROM uttara_users WHERE email=? LIMIT 1`,
          [invitation.email]
        )
      )[0];
      if (existing) {
        if (
          !auth ||
          auth.userId !== existing.id ||
          normalizeEmail(auth.email) !== normalizeEmail(invitation.email)
        ) {
          res
            .status(401)
            .json(
              errorBody(
                "INVITE_AUTH_REQUIRED",
                "Sign in as the invited account before accepting this invite."
              )
            );
          return;
        }
        const orgs = await withTransaction(async connection => {
          const [lockedRows] = await connection.execute<any[]>(
            `SELECT id,role,org_id FROM uttara_invitations WHERE id=? AND accepted_at IS NULL AND expires_at>UTC_TIMESTAMP() FOR UPDATE`,
            [invitation.id]
          );
          if (!lockedRows[0]) throw new Error("INVALID_INVITE");
          await connection.execute(
            `INSERT IGNORE INTO uttara_memberships (id,user_id,org_id,role) VALUES (?,?,?,?)`,
            [id(), existing.id, invitation.org_id, invitation.role]
          );
          await connection.execute(
            `UPDATE uttara_invitations SET accepted_at=UTC_TIMESTAMP() WHERE id=? AND accepted_at IS NULL`,
            [invitation.id]
          );
          return organizationsFor(existing.id);
        });
        res.status(200).json({
          session: false,
          user: {
            id: existing.id,
            name: existing.name,
            email: existing.email,
            role: invitation.role,
          },
          org: orgs.find(o => o.id === invitation.org_id) ?? null,
          organizations: orgs,
        });
        return;
      }
      if (!input.name || !input.password) {
        res
          .status(400)
          .json(
            errorBody(
              "INVITE_DETAILS_REQUIRED",
              "A name and password are required for a new demo account."
            )
          );
        return;
      }
      const newName = input.name;
      const newPassword = input.password;
      const userId = id();
      await withTransaction(async connection => {
        const [lockedRows] = await connection.execute<any[]>(
          `SELECT id,role,org_id FROM uttara_invitations WHERE id=? AND accepted_at IS NULL AND expires_at>UTC_TIMESTAMP() FOR UPDATE`,
          [invitation.id]
        );
        if (!lockedRows[0]) throw new Error("INVALID_INVITE");
        const passwordHash = await bcrypt.hash(newPassword, 12);
        await connection.execute(
          `INSERT INTO uttara_users (id,email,name,password_hash) VALUES (?,?,?,?)`,
          [userId, invitation.email, newName, passwordHash]
        );
        await connection.execute(
          `INSERT INTO uttara_memberships (id,user_id,org_id,role) VALUES (?,?,?,?)`,
          [id(), userId, invitation.org_id, invitation.role]
        );
        await connection.execute(
          `UPDATE uttara_invitations SET accepted_at=UTC_TIMESTAMP() WHERE id=? AND accepted_at IS NULL`,
          [invitation.id]
        );
      });
      const token = await createSession(req, res, userId, invitation.org_id);
      const orgs = await organizationsFor(userId);
      res.status(201).json({
        session: true,
        token,
        user: {
          id: userId,
          name: input.name,
          email: invitation.email,
          role: invitation.role,
        },
        org: orgs.find(o => o.id === invitation.org_id) ?? null,
        organizations: orgs,
      });
    })
  );

  api.post(
    "/auth/logout",
    route(async (req, res) => {
      const token = bearerOrCookie(req);
      if (token)
        await execute(`DELETE FROM uttara_sessions WHERE token_hash=?`, [
          hash(token),
        ]);
      clearSessionCookie(req, res);
      res.json({ success: true });
    })
  );
  api.post(
    "/auth/logout-others",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const tokenHash = auth.token ? hash(auth.token) : "";
      await execute(
        `DELETE FROM uttara_sessions WHERE user_id=? AND token_hash<>?`,
        [auth.userId, tokenHash]
      );
      res.json({ success: true });
    })
  );
  api.post(
    "/auth/forgot-password",
    authLimiter,
    route(async (req, res) => {
      const input = parseInput(forgotInput, req.body, res);
      if (!input) return;
      const rows = await query<AnyRow[]>(
        `SELECT id FROM uttara_users WHERE email=? AND id IN (${placeholders(SEEDED_PASSWORD_RESET_USER_IDS)}) LIMIT 1`,
        [
          normalizeEmail(input.email),
          ...seededIds(SEEDED_PASSWORD_RESET_USER_IDS),
        ]
      );
      const body: Record<string, unknown> = {
        message: "If that account exists, we will send recovery instructions.",
      };
      if (rows[0]) {
        const raw = crypto.randomBytes(32).toString("base64url");
        await withTransaction(async connection => {
          await connection.execute(
            "SELECT id FROM uttara_users WHERE id=? FOR UPDATE",
            [rows[0].id]
          );
          await connection.execute(
            "DELETE FROM uttara_password_reset_tokens WHERE user_id=? OR expires_at<=UTC_TIMESTAMP() OR used_at IS NOT NULL",
            [rows[0].id]
          );
          await connection.execute(
            `INSERT INTO uttara_password_reset_tokens (id,user_id,token_hash,expires_at) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 30 MINUTE))`,
            [id(), rows[0].id, hash(raw)]
          );
        });
        body.demoLink = `${process.env.APP_URL ?? ""}/reset-password/${raw}`;
      }
      res.json(body);
    })
  );
  api.post(
    "/auth/reset-password",
    authLimiter,
    route(async (req, res) => {
      const input = parseInput(resetInput, req.body, res);
      if (!input) return;
      const passwordHash = await bcrypt.hash(input.password, 12);
      const consumed = await withTransaction(async connection => {
        await connection.execute(
          "DELETE FROM uttara_password_reset_tokens WHERE expires_at<=UTC_TIMESTAMP() OR used_at IS NOT NULL"
        );
        const [rows] = await connection.execute<any[]>(
          `SELECT id,user_id FROM uttara_password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>UTC_TIMESTAMP() FOR UPDATE`,
          [hash(input.token)]
        );
        const token = rows[0];
        if (
          !token ||
          !SEEDED_PASSWORD_RESET_USER_IDS.has(String(token.user_id))
        )
          return false;
        await connection.execute(
          `UPDATE uttara_users SET password_hash=?,failed_attempts=0,locked_until=NULL WHERE id=?`,
          [passwordHash, token.user_id]
        );
        const [result] = await connection.execute<any>(
          `UPDATE uttara_password_reset_tokens SET used_at=UTC_TIMESTAMP() WHERE id=? AND used_at IS NULL`,
          [token.id]
        );
        if (!result.affectedRows) return false;
        await connection.execute(
          `DELETE FROM uttara_sessions WHERE user_id=?`,
          [token.user_id]
        );
        return true;
      });
      if (!consumed) {
        res
          .status(400)
          .json(
            errorBody(
              "INVALID_RESET_TOKEN",
              "This reset link expired. Request a new one."
            )
          );
        return;
      }
      clearSessionCookie(req, res);
      res.json({ success: true });
    })
  );

  api.get(
    "/session",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const org = auth.organizations.find(o => o.id === auth.orgId) ?? null;
      res.json({
        user: {
          id: auth.userId,
          name: auth.name,
          email: auth.email,
          role: auth.role,
        },
        org,
        organizations: auth.organizations,
      });
    })
  );
  api.post(
    "/org/switch",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const input = parseInput(orgSwitchInput, req.body, res);
      if (!input) return;
      if (!auth.organizations.some(o => o.id === input.orgId)) {
        res
          .status(404)
          .json(
            errorBody(
              "ORG_NOT_FOUND",
              "That organisation is not available to your account."
            )
          );
        return;
      }
      await execute(
        `UPDATE uttara_sessions SET active_org_id=? WHERE token_hash=?`,
        [input.orgId, hash(auth.token ?? "")]
      );
      const org = auth.organizations.find(o => o.id === input.orgId);
      res.json({ org, organizations: auth.organizations });
    })
  );

  api.get(
    "/dashboard",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      if (isAnalyst(auth)) {
        const [conv, resolved, orders] = await Promise.all([
          query<AnyRow[]>(
            `SELECT COUNT(*) count FROM uttara_conversations WHERE org_id=?`,
            [orgId]
          ),
          query<AnyRow[]>(
            `SELECT COUNT(*) count FROM uttara_resolutions WHERE org_id=? AND disputed=0`,
            [orgId]
          ),
          query<AnyRow[]>(
            `SELECT COUNT(*) count FROM uttara_orders WHERE org_id=?`,
            [orgId]
          ),
        ]);
        const total = Number(conv[0]?.count ?? 0);
        res.json({
          metrics: {
            resolved: Number(resolved[0]?.count ?? 0),
            rate: total
              ? Math.round((Number(resolved[0]?.count ?? 0) / total) * 100)
              : 0,
            responseTime: 3,
            codConfirmed: 0,
            rtoAvoided: 0,
            cartRecovered: 0,
            csat: 0,
            orders: Number(orders[0]?.count ?? 0),
          },
          daily: [],
          lanes: {},
          intents: [],
          activity: [],
          recent: [],
        });
        return;
      }
      const [convs, resolutions, orders, activities] = await Promise.all([
        query<AnyRow[]>(
          `SELECT * FROM uttara_conversations WHERE org_id=? ORDER BY last_message_at DESC`,
          [orgId]
        ),
        query<AnyRow[]>(
          `SELECT * FROM uttara_resolutions WHERE org_id=? AND disputed=0 ORDER BY date DESC`,
          [orgId]
        ),
        query<AnyRow[]>(`SELECT * FROM uttara_orders WHERE org_id=?`, [orgId]),
        query<AnyRow[]>(
          `SELECT * FROM uttara_activity WHERE org_id=? ORDER BY created_at DESC LIMIT 8`,
          [orgId]
        ),
      ]);
      const resolved = resolutions.length;
      const human = convs.filter(
        c => c.handled_by === "human" || c.lane === "needs_human"
      ).length;
      const daily = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(Date.now() - (6 - i) * 86400000);
        const date = d.toISOString().slice(0, 10);
        return {
          date,
          ai: resolutions.filter(r => iso(r.date).slice(0, 10) === date).length,
          human: convs.filter(
            c =>
              c.handled_by !== "ai" &&
              iso(c.last_message_at).slice(0, 10) === date
          ).length,
        };
      });
      const lanes = {
        ai_handling: convs.filter(c => c.lane === "ai_handling").length,
        waiting_customer: convs.filter(c => c.lane === "waiting_customer")
          .length,
        needs_human: convs.filter(c => c.lane === "needs_human").length,
        resolved: convs.filter(c => c.lane === "resolved").length,
      };
      const intentMap = new Map<string, number>();
      for (const c of convs)
        intentMap.set(c.intent, (intentMap.get(c.intent) ?? 0) + 1);
      res.json({
        metrics: {
          resolved,
          rate: convs.length ? Math.round((resolved / convs.length) * 100) : 0,
          responseTime: 3,
          codConfirmed: orders.filter(o => o.cod_status === "confirmed").length,
          rtoAvoided:
            orders.filter(
              o => o.status === "delivered" && o.payment_mode === "cod"
            ).length * 600,
          cartRecovered: 0,
          csat: 4.7,
        },
        daily,
        lanes,
        intents: [...intentMap]
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        activity: activities.map(a => ({
          id: a.id,
          title: a.title,
          description: a.description,
          time: iso(a.created_at),
          type: a.type,
        })),
        recent: await Promise.all(
          convs.slice(0, 8).map(c => conversationView(orgId, c))
        ),
      });
    })
  );

  api.get(
    "/conversations",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead", "agent"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT c.*, (SELECT body FROM uttara_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) last_message FROM uttara_conversations c WHERE c.org_id=? ORDER BY c.last_message_at DESC LIMIT 250`,
        [orgId]
      );
      res.json(await Promise.all(rows.map(c => conversationView(orgId, c))));
    })
  );
  api.get(
    "/conversations/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT c.*, (SELECT body FROM uttara_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) last_message FROM uttara_conversations c WHERE c.id=? AND c.org_id=?`,
        [req.params.id, orgId]
      );
      if (!rows[0]) {
        res.status(404).json(errorBody("NOT_FOUND", "Conversation not found."));
        return;
      }
      const messages = await query<AnyRow[]>(
        `SELECT id,author_type authorType,body,language,kb_source kbSource,created_at FROM uttara_messages WHERE conversation_id=? AND org_id=? ORDER BY created_at`,
        [req.params.id, orgId]
      );
      const c = await conversationView(orgId, rows[0]);
      const customer = (
        await query<AnyRow[]>(
          `SELECT id,name,phone,email,city,language,orders_count ordersCount,total_paise totalPaise,marketing_opt_in marketingOptIn FROM uttara_customers WHERE id=? AND org_id=?`,
          [rows[0].customer_id, orgId]
        )
      )[0];
      const orderRows = await query<AnyRow[]>(
        `SELECT o.*,c.name customer_name FROM uttara_orders o JOIN uttara_customers c ON c.id=o.customer_id WHERE o.customer_id=? AND o.org_id=? ORDER BY o.placed_at DESC`,
        [rows[0].customer_id, orgId]
      );
      res.json({
        conversation: c,
        messages: messages.map(m => ({
          id: m.id,
          authorType: m.authorType,
          body: m.body,
          time: iso(m.created_at),
          language: m.language,
          ...(m.kbSource ? { kbSource: m.kbSource } : {}),
        })),
        customer: customer
          ? { ...customer, phone: maskPhone(customer.phone) }
          : null,
        order: orderRows[0] ? orderView(orderRows[0], customer?.name) : null,
      });
    })
  );
  api.post(
    "/conversations/:id/messages",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead", "agent"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(messageInput, req.body, res);
      if (!input) return;
      if (
        !authenticatedMessageUserLimiter.consume(
          `user:${auth.userId}`,
          SECURITY_LIMITS.authenticatedMessagesPerUser
        ) ||
        !authenticatedMessageOrgLimiter.consume(
          `org:${orgId}`,
          SECURITY_LIMITS.authenticatedMessagesPerOrganization
        ) ||
        !authenticatedMessageGlobalLimiter.consume(
          "global",
          SECURITY_LIMITS.authenticatedMessagesGlobal
        )
      ) {
        res
          .status(429)
          .json(
            errorBody(
              "MESSAGE_RATE_LIMITED",
              "Too many messages were sent. Please wait before trying again."
            )
          );
        return;
      }
      const body = sanitize(input.body);
      const messageId = id();
      const result = await withTransaction(async connection => {
        await connection.execute(
          "SELECT id FROM uttara_organizations WHERE id=? FOR UPDATE",
          [orgId]
        );
        const [conversationRows] = await connection.execute<any[]>(
          "SELECT * FROM uttara_conversations WHERE id=? AND org_id=? FOR UPDATE",
          [req.params.id, orgId]
        );
        const conv = conversationRows[0];
        if (!conv) return { kind: "missing" as const };
        const [conversationTotals] = await connection.execute<any[]>(
          "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(body)),0) bytes FROM uttara_messages WHERE conversation_id=? AND org_id=?",
          [req.params.id, orgId]
        );
        const [organizationTotals] = await connection.execute<any[]>(
          "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(body)),0) bytes FROM uttara_messages WHERE org_id=?",
          [orgId]
        );
        const messageBytes = Buffer.byteLength(body, "utf8");
        if (
          Number(conversationTotals[0]?.count ?? 0) >=
            SECURITY_LIMITS.authenticatedMessagesPerConversation ||
          Number(conversationTotals[0]?.bytes ?? 0) + messageBytes >
            SECURITY_LIMITS.authenticatedMessageBytesPerConversation ||
          Number(organizationTotals[0]?.count ?? 0) >=
            SECURITY_LIMITS.authenticatedMessagesPerOrganizationTotal ||
          Number(organizationTotals[0]?.bytes ?? 0) + messageBytes >
            SECURITY_LIMITS.authenticatedMessageBytesPerOrganization
        )
          return { kind: "quota" as const };
        await connection.execute(
          `INSERT INTO uttara_messages (id,org_id,conversation_id,author_type,body,language,internal) VALUES (?,?,?,'human',?,?,?)`,
          [messageId, orgId, req.params.id, body, conv.language, input.internal]
        );
        await connection.execute(
          `UPDATE uttara_conversations SET handled_by='human',lane='needs_human',ai_paused=1,last_message_at=UTC_TIMESTAMP(),unread=0 WHERE id=? AND org_id=?`,
          [req.params.id, orgId]
        );
        return { kind: "created" as const, channel: conv.channel, language: conv.language };
      });
      if (result.kind === "missing") {
        res.status(404).json(errorBody("NOT_FOUND", "Conversation not found."));
        return;
      }
      if (result.kind === "quota") {
        res
          .status(429)
          .json(
            errorBody(
              "MESSAGE_QUOTA_EXCEEDED",
              "This workspace or conversation has reached its message storage limit."
            )
          );
        return;
      }
      await audit(
        orgId,
        "Human reply sent",
        `A team member replied in ${result.channel}`,
        "message"
      );
      res.status(201).json({
        id: messageId,
        authorType: "human",
        body: input.body,
        time: new Date().toISOString(),
        language: result.language,
      });
    })
  );
  api.patch(
    "/conversations/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead", "agent"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(conversationPatchInput, req.body, res);
      if (!input) return;
      const set: string[] = [],
        values: unknown[] = [];
      if (input.lane) {
        set.push("lane=?");
        values.push(input.lane);
      }
      if (input.aiPaused !== undefined) {
        set.push("ai_paused=?");
        values.push(input.aiPaused);
      }
      values.push(req.params.id, orgId);
      const result = await execute(
        `UPDATE uttara_conversations SET ${set.join(",")},updated_at=UTC_TIMESTAMP() WHERE id=? AND org_id=?`,
        values
      );
      if (!result.affectedRows) {
        res.status(404).json(errorBody("NOT_FOUND", "Conversation not found."));
        return;
      }
      publish(orgId, { type: "conversation.updated", id: req.params.id });
      res.json({ success: true });
    })
  );

  api.get(
    "/orders",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT o.*,c.name customer_name FROM uttara_orders o JOIN uttara_customers c ON c.id=o.customer_id WHERE o.org_id=? ORDER BY o.placed_at DESC LIMIT 500`,
        [orgId]
      );
      res.json(rows.map(r => orderView(r)));
    })
  );
  api.get(
    "/orders/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const row = (
        await query<AnyRow[]>(
          `SELECT o.*,c.name customer_name FROM uttara_orders o JOIN uttara_customers c ON c.id=o.customer_id WHERE o.id=? AND o.org_id=?`,
          [req.params.id, orgId]
        )
      )[0];
      if (!row) {
        res.status(404).json(errorBody("NOT_FOUND", "Order not found."));
        return;
      }
      res.json(orderView(row));
    })
  );
  api.patch(
    "/orders/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead", "agent"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(orderPatchInput, req.body, res);
      if (!input) return;
      const keys: string[] = [],
        values: unknown[] = [];
      if (input.status) {
        keys.push("status=?");
        values.push(input.status);
      }
      if (input.codStatus) {
        keys.push("cod_status=?");
        values.push(input.codStatus);
      }
      values.push(req.params.id, orgId);
      const result = await execute(
        `UPDATE uttara_orders SET ${keys.join(",")},updated_at=UTC_TIMESTAMP() WHERE id=? AND org_id=?`,
        values
      );
      if (!result.affectedRows) {
        res.status(404).json(errorBody("NOT_FOUND", "Order not found."));
        return;
      }
      await audit(
        orgId,
        "Order updated",
        `Order ${req.params.id} status was updated`,
        "order"
      );
      res.json({ success: true });
    })
  );

  api.get(
    "/customers",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,name,phone,email,city,language,orders_count ordersCount,total_paise totalPaise,marketing_opt_in marketingOptIn FROM uttara_customers WHERE org_id=? ORDER BY name`,
        [orgId]
      );
      res.json(rows.map(r => ({ ...r, phone: maskPhone(r.phone) })));
    })
  );
  api.get(
    "/customers/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const customer = (
        await query<AnyRow[]>(
          `SELECT id,name,phone,email,city,language,orders_count ordersCount,total_paise totalPaise,marketing_opt_in marketingOptIn FROM uttara_customers WHERE id=? AND org_id=?`,
          [req.params.id, orgId]
        )
      )[0];
      if (!customer) {
        res.status(404).json(errorBody("NOT_FOUND", "Customer not found."));
        return;
      }
      const orders = await query<AnyRow[]>(
        `SELECT o.*,c.name customer_name FROM uttara_orders o JOIN uttara_customers c ON c.id=o.customer_id WHERE o.customer_id=? AND o.org_id=? ORDER BY o.placed_at DESC`,
        [req.params.id, orgId]
      );
      const conversations = await query<AnyRow[]>(
        `SELECT c.*, (SELECT body FROM uttara_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) last_message FROM uttara_conversations c WHERE c.customer_id=? AND c.org_id=? ORDER BY c.last_message_at DESC`,
        [req.params.id, orgId]
      ).catch(() => []);
      res.json({
        customer: { ...customer, phone: maskPhone(customer.phone) },
        orders: orders.map(o => orderView(o)),
        conversations: await Promise.all(
          conversations.map(c => conversationView(orgId, c))
        ),
      });
    })
  );

  api.get(
    "/returns",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT r.id,o.number orderNumber,c.name customerName,r.type,r.reason,r.status,r.amount_paise amountPaise FROM uttara_returns r JOIN uttara_orders o ON o.id=r.order_id JOIN uttara_customers c ON c.id=o.customer_id WHERE r.org_id=? ORDER BY r.created_at DESC`,
        [orgId]
      );
      res.json(rows);
    })
  );
  api.patch(
    "/returns/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(returnPatchInput, req.body, res);
      if (!input) return;
      const result = await execute(
        `UPDATE uttara_returns SET status=?,updated_at=UTC_TIMESTAMP() WHERE id=? AND org_id=?`,
        [input.status, req.params.id, orgId]
      );
      if (!result.affectedRows) {
        res
          .status(404)
          .json(errorBody("NOT_FOUND", "Return request not found."));
        return;
      }
      await audit(
        orgId,
        "Return updated",
        `Return request ${req.params.id} is now ${input.status}`,
        "return"
      );
      res.json({ success: true });
    })
  );

  api.get(
    "/knowledge",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,title,category,body,status,version FROM uttara_knowledge WHERE org_id=? ORDER BY updated_at DESC`,
        [orgId]
      );
      res.json(rows);
    })
  );
  api.post(
    "/knowledge",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(knowledgeInput, req.body, res);
      if (!input) return;
      const articleId = id();
      const quota = await withTransaction(async connection => {
        await connection.execute(
          "SELECT id FROM uttara_organizations WHERE id=? FOR UPDATE",
          [orgId]
        );
        const [current] = await connection.execute<any[]>(
          "SELECT COUNT(*) document_count,COALESCE(SUM(OCTET_LENGTH(body)),0) bytes FROM uttara_knowledge WHERE org_id=?",
          [orgId]
        );
        if (
          Number(current[0]?.document_count ?? 0) >=
            SECURITY_LIMITS.knowledgeMaxDocuments ||
          Number(current[0]?.bytes ?? 0) + Buffer.byteLength(input.body, "utf8") >
            SECURITY_LIMITS.knowledgeTotalBytes
        )
          return false;
        await connection.execute(
          `INSERT INTO uttara_knowledge (id,org_id,title,category,body,status) VALUES (?,?,?,?,?,?)`,
          [articleId, orgId, input.title, input.category, input.body, input.status]
        );
        return true;
      });
      if (!quota) {
        res
          .status(429)
          .json(
            errorBody(
              "KNOWLEDGE_QUOTA_EXCEEDED",
              "This workspace has reached its knowledge storage limit."
            )
          );
        return;
      }
      await audit(orgId, "Knowledge article added", input.title, "knowledge");
      res
        .status(201)
        .json({ id: articleId, ...input, version: 1 });
    })
  );
  api.patch(
    "/knowledge/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(knowledgeInput, req.body, res);
      if (!input) return;
      const result = await withTransaction(async connection => {
        await connection.execute(
          "SELECT id FROM uttara_organizations WHERE id=? FOR UPDATE",
          [orgId]
        );
        const [current] = await connection.execute<any[]>(
          "SELECT body FROM uttara_knowledge WHERE id=? AND org_id=? FOR UPDATE",
          [req.params.id, orgId]
        );
        if (!current[0]) return { affectedRows: 0, quota: false };
        const [totals] = await connection.execute<any[]>(
          "SELECT COALESCE(SUM(OCTET_LENGTH(body)),0) bytes FROM uttara_knowledge WHERE org_id=?",
          [orgId]
        );
        const nextBytes =
          Number(totals[0]?.bytes ?? 0) -
          Buffer.byteLength(String(current[0].body), "utf8") +
          Buffer.byteLength(input.body, "utf8");
        if (nextBytes > SECURITY_LIMITS.knowledgeTotalBytes)
          return { affectedRows: 0, quota: true };
        const [updated] = await connection.execute<any>(
          `UPDATE uttara_knowledge SET title=?,category=?,body=?,status=?,version=version+1,updated_at=UTC_TIMESTAMP() WHERE id=? AND org_id=?`,
          [input.title, input.category, input.body, input.status, req.params.id, orgId]
        );
        return { affectedRows: updated.affectedRows, quota: false };
      });
      if (result.quota) {
        res
          .status(429)
          .json(errorBody("KNOWLEDGE_QUOTA_EXCEEDED", "This workspace has reached its knowledge storage limit."));
        return;
      }
      if (!result.affectedRows) {
        res
          .status(404)
          .json(errorBody("NOT_FOUND", "Knowledge article not found."));
        return;
      }
      res.json({ id: req.params.id, ...input, status: "published" });
    })
  );
  api.post(
    "/knowledge/search",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(knowledgeSearchInput, req.body, res);
      if (!input) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,title,body FROM uttara_knowledge WHERE org_id=? AND status='published'`,
        [orgId]
      );
      const mini = new MiniSearch({
        fields: ["title", "body"],
        storeFields: ["title", "body", "id"],
      });
      mini.addAll(rows.map(r => ({ id: r.id, title: r.title, body: r.body })));
      const hit = mini.search(input.question, {
        boost: { title: 3 },
        prefix: true,
      })[0];
      if (!hit || Number(hit.score) < 0.8) {
        res.json({
          answer:
            "I couldn't find that in the brand's published guidance. Could you share a little more detail?",
          source: null,
          score: hit ? Number(hit.score) : 0,
        });
        return;
      }
      res.json({
        answer: hit.body,
        source: { id: hit.id, title: hit.title },
        score: Number(hit.score),
      });
    })
  );

  api.get(
    "/agent",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const row = (
        await query<AnyRow[]>(
          `SELECT * FROM uttara_agent_settings WHERE org_id=?`,
          [orgId]
        )
      )[0];
      res.json(
        row
          ? {
              displayName: row.display_name,
              tone: row.tone,
              languages: json(row.languages),
              skills: json(row.skills),
              guardrails: json(row.guardrails),
            }
          : {
              displayName: "Uttara",
              tone: "warm",
              languages: ["en"],
              skills: [],
              guardrails: {},
            }
      );
    })
  );
  api.patch(
    "/agent",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(agentPatchInput, req.body, res);
      if (!input) return;
      const current =
        (
          await query<AnyRow[]>(
            `SELECT * FROM uttara_agent_settings WHERE org_id=?`,
            [orgId]
          )
        )[0] ?? {};
      const next = {
        displayName: input.displayName ?? current.display_name ?? "Uttara",
        tone: input.tone ?? current.tone ?? "warm",
        languages: input.languages ?? json(current.languages) ?? ["en"],
        skills: input.skills ?? json(current.skills) ?? [],
        guardrails: input.guardrails ?? json(current.guardrails) ?? {},
      };
      await execute(
        `INSERT INTO uttara_agent_settings (id,org_id,display_name,tone,languages,skills,guardrails) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE display_name=VALUES(display_name),tone=VALUES(tone),languages=VALUES(languages),skills=VALUES(skills),guardrails=VALUES(guardrails),updated_at=UTC_TIMESTAMP()`,
        [
          current.id ?? id(),
          orgId,
          next.displayName,
          next.tone,
          JSON.stringify(next.languages),
          JSON.stringify(next.skills),
          JSON.stringify(next.guardrails),
        ]
      );
      res.json(next);
    })
  );
  api.post(
    "/agent/test",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const body = z.object({ message: z.string().trim().min(1).max(1000) });
      const input = parseInput(body, req.body, res);
      if (!input) return;
      const language = detectLanguage(input.message);
      const intent = classify(input.message);
      res.json({
        reply:
          intent === "human"
            ? textReply(language, {
                en: "I’m sorry this has been frustrating. I’ll bring a team member into this conversation.",
                hi: "माफ़ कीजिए। मैं इस बातचीत में हमारी टीम के सदस्य को जोड़ रहा हूँ।",
                kn: "ಕ್ಷಮಿಸಿ. ನಮ್ಮ ತಂಡದ ಸದಸ್ಯರನ್ನು ಈ ಸಂಭಾಷಣೆಗೆ ಸೇರಿಸುತ್ತೇನೆ.",
              })
            : textReply(language, {
                en: "I can help with order status, returns, COD, delivery or product questions. What would you like to check?",
                hi: "मैं ऑर्डर, रिटर्न, COD, डिलीवरी या उत्पाद के सवालों में मदद कर सकता हूँ। आप क्या देखना चाहते हैं?",
                kn: "ಆರ್ಡರ್, ರಿಟರ್ನ್, COD, ಡೆಲಿವರಿ ಅಥವಾ ಉತ್ಪನ್ನದ ಪ್ರಶ್ನೆಗಳಲ್ಲಿ ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು. ಏನು ಪರಿಶೀಲಿಸಬೇಕು?",
              }),
        intent,
        language,
        confidence: 0.91,
        tools: [],
        source: null,
      });
    })
  );

  api.get(
    "/automations",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,type,name,description,active,delay_minutes delayMinutes,sent,replied,resolved,impact_paise impactPaise,template FROM uttara_automations WHERE org_id=? ORDER BY name`,
        [orgId]
      );
      res.json(rows.map(r => ({ ...r, active: Boolean(r.active) })));
    })
  );
  api.patch(
    "/automations/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(automationPatchInput, req.body, res);
      if (!input) return;
      const sets: string[] = [],
        values: unknown[] = [];
      if (input.active !== undefined) {
        sets.push("active=?");
        values.push(input.active);
      }
      if (input.delayMinutes !== undefined) {
        sets.push("delay_minutes=?");
        values.push(input.delayMinutes);
      }
      if (input.template !== undefined) {
        sets.push("template=?");
        values.push(input.template);
      }
      values.push(req.params.id, orgId);
      const result = await execute(
        `UPDATE uttara_automations SET ${sets.join(",")} WHERE id=? AND org_id=?`,
        values
      );
      if (!result.affectedRows) {
        res.status(404).json(errorBody("NOT_FOUND", "Automation not found."));
        return;
      }
      res.json({ success: true });
    })
  );

  api.get(
    "/usage",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      if (isAnalyst(auth)) {
        const rows = await query<AnyRow[]>(
          `SELECT COUNT(*) count,COALESCE(SUM(rate_paise),0) amountPaise FROM uttara_resolutions WHERE org_id=? AND disputed=0`,
          [orgId]
        );
        res.json({
          count: Number(rows[0]?.count ?? 0),
          ratePaise: 0,
          amountPaise: Number(rows[0]?.amountPaise ?? 0),
          daily: [],
          resolutions: [],
          pastMonths: [],
        });
        return;
      }
      const rows = await query<AnyRow[]>(
        `SELECT * FROM uttara_resolutions WHERE org_id=? AND disputed=0 ORDER BY date DESC`,
        [orgId]
      );
      const all = await query<AnyRow[]>(
        `SELECT * FROM uttara_resolutions WHERE org_id=? ORDER BY date DESC`,
        [orgId]
      );
      const daily = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(Date.now() - (6 - i) * 86400000)
          .toISOString()
          .slice(0, 10);
        return {
          date,
          count: rows.filter(r => iso(r.date).slice(0, 10) === date).length,
        };
      });
      res.json({
        count: rows.length,
        ratePaise: Number(rows[0]?.rate_paise ?? 600),
        amountPaise: rows.reduce((n, r) => n + Number(r.rate_paise), 0),
        daily,
        resolutions: all.map(r => ({
          id: r.id,
          conversationId: r.conversation_id,
          customerName: r.customer_name,
          outcome: r.outcome,
          reason: r.reason,
          date: iso(r.date),
          billable: Boolean(r.billable) && !Boolean(r.disputed),
          disputed: Boolean(r.disputed),
          ratePaise: Number(r.rate_paise),
        })),
        pastMonths: [],
      });
    })
  );
  api.post(
    "/usage/:id/dispute",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(disputeInput, req.body, res);
      if (!input) return;
      const result = await execute(
        `UPDATE uttara_resolutions SET disputed=1,billable=0,dispute_note=? WHERE id=? AND org_id=?`,
        [input.note, req.params.id, orgId]
      );
      if (!result.affectedRows) {
        res.status(404).json(errorBody("NOT_FOUND", "Resolution not found."));
        return;
      }
      await audit(orgId, "Resolution disputed", input.note, "usage");
      res.json({ success: true });
    })
  );

  api.get(
    "/activity",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,title,description,type,created_at FROM uttara_activity WHERE org_id=? ORDER BY created_at DESC LIMIT 250`,
        [orgId]
      );
      res.json(
        rows.map(r => ({
          id: r.id,
          title: r.title,
          description: r.description,
          type: r.type,
          time: iso(r.created_at),
        }))
      );
    })
  );
  api.get(
    "/connections",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,provider,kind,status,last_sync_at lastSync FROM uttara_connections WHERE org_id=? ORDER BY kind`,
        [orgId]
      );
      res.json(
        rows.map(r => ({ ...r, lastSync: r.lastSync ? iso(r.lastSync) : null }))
      );
    })
  );
  api.patch(
    "/connections/:id",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(connectionPatchInput, req.body, res);
      if (!input) return;
      const result = await execute(
        `UPDATE uttara_connections SET status=?,last_sync_at=CASE WHEN ?='connected_simulated' THEN UTC_TIMESTAMP() ELSE last_sync_at END WHERE id=? AND org_id=?`,
        [input.status, input.status, req.params.id, orgId]
      );
      if (!result.affectedRows) {
        res.status(404).json(errorBody("NOT_FOUND", "Connection not found."));
        return;
      }
      if (input.status === "connected_simulated") {
        const existing = await query<AnyRow[]>(
          `SELECT id FROM uttara_customers WHERE org_id=? LIMIT 1`,
          [orgId]
        );
        if (!existing.length) {
          const customerId = id(),
            orderId = id();
          await execute(
            `INSERT INTO uttara_customers (id,org_id,name,phone,email,city,language,pincode,orders_count,total_paise,marketing_opt_in) VALUES (?,?,?,?,?,?,?,?,?,?,1)`,
            [
              customerId,
              orgId,
              "Sample customer",
              "+919000030001",
              "sample@demo.uttara",
              "Bengaluru",
              "en",
              "560001",
              1,
              99900,
            ]
          );
          await execute(
            `INSERT INTO uttara_orders (id,org_id,number,customer_id,city,total_paise,payment_mode,cod_status,status,courier,awb,placed_at,pincode,address_json,scans_json,items_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [
              orderId,
              orgId,
              "#NEW1001",
              customerId,
              "Bengaluru",
              99900,
              "prepaid",
              "not_applicable",
              "placed",
              "Simulated courier",
              "DEMO-NEW-1001",
              new Date(),
              "560001",
              JSON.stringify({ city: "Bengaluru", pincode: "560001" }),
              JSON.stringify([]),
              JSON.stringify([
                { title: "Sample product", qty: 1, pricePaise: 99900 },
              ]),
            ]
          );
        }
      }
      res.json({ success: true });
    })
  );
  api.post(
    "/connections/:id/sync",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const result = await execute(
        `UPDATE uttara_connections SET last_sync_at=UTC_TIMESTAMP(),status='connected_simulated' WHERE id=? AND org_id=?`,
        [req.params.id, orgId]
      );
      if (!result.affectedRows) {
        res.status(404).json(errorBody("NOT_FOUND", "Connection not found."));
        return;
      }
      res.json({ success: true, lastSync: new Date().toISOString() });
    })
  );
  api.patch(
    "/org",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(orgPatchInput, req.body, res);
      if (!input) return;
      const sets: string[] = [],
        values: unknown[] = [];
      if (input.name) {
        sets.push("name=?");
        values.push(input.name);
      }
      if (input.aiEnabled !== undefined) {
        sets.push("ai_enabled=?");
        values.push(input.aiEnabled);
      }
      if (input.category) {
        sets.push("category=?");
        values.push(input.category);
      }
      if (input.onboardingCompletedAt !== undefined) {
        sets.push("onboarding_completed_at=?");
        values.push(
          input.onboardingCompletedAt
            ? new Date(input.onboardingCompletedAt)
            : null
        );
      }
      values.push(orgId);
      await execute(
        `UPDATE uttara_organizations SET ${sets.join(",")},updated_at=UTC_TIMESTAMP() WHERE id=?`,
        values
      );
      const org = (
        await query<AnyRow[]>(
          `SELECT id,name,slug,ai_enabled aiEnabled,is_demo isDemo,onboarding_completed_at onboardingCompletedAt FROM uttara_organizations WHERE id=?`,
          [orgId]
        )
      )[0];
      res.json(org);
    })
  );

  api.post(
    "/demo/events",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(demoEventInput, req.body, res);
      if (!input) return;
      const order = (
        await query<AnyRow[]>(
          `SELECT * FROM uttara_orders WHERE org_id=? ORDER BY placed_at DESC LIMIT 1`,
          [orgId]
        )
      )[0];
      if (order && input.type === "cod")
        await execute(
          `UPDATE uttara_orders SET cod_status='pending',status='placed' WHERE id=? AND org_id=?`,
          [order.id, orgId]
        );
      if (order && input.type === "delivered")
        await execute(
          `UPDATE uttara_orders SET status='delivered',cod_status=CASE WHEN payment_mode='cod' THEN 'confirmed' ELSE cod_status END WHERE id=? AND org_id=?`,
          [order.id, orgId]
        );
      await audit(
        orgId,
        "Demo event simulated",
        `${input.type} event applied`,
        "demo"
      );
      res.json({ success: true, type: input.type });
    })
  );
  api.post(
    "/demo/reset",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      if (!isSeededDemoOrg(orgId)) {
        res
          .status(409)
          .json(errorBody("DEMO_ONLY", "Demo reset is available only for seeded demo workspaces."));
        return;
      }
      await resetDemoOrg(orgId);
      await audit(
        orgId,
        "Demo reset completed",
        "Seed business data was restored for this demo workspace.",
        "demo"
      );
      publish(orgId, { type: "demo.reset", orgId });
      res.json({ success: true, orgId });
    })
  );

  api.get(
    "/team",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT u.id,u.name,u.email,m.role FROM uttara_memberships m JOIN uttara_users u ON u.id=m.user_id WHERE m.org_id=? ORDER BY u.name`,
        [orgId]
      );
      res.json(rows);
    })
  );
  api.post(
    "/team/invite",
    rateLimit({
      windowMs: 60 * 60 * 1000,
      limit: 60,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    }),
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireRole(auth, ["owner", "support_lead"], res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const input = parseInput(inviteInput, req.body, res);
      if (!input) return;
      const org = (
        await query<AnyRow[]>(
          `SELECT id,is_demo FROM uttara_organizations WHERE id=? LIMIT 1`,
          [orgId]
        )
      )[0];
      if (
        !org ||
        !Boolean(org.is_demo) ||
        !isSeededDemoOrg(orgId) ||
        !input.email.endsWith(".demo")
      ) {
        res
          .status(409)
          .json(
            errorBody(
              "INVITE_DELIVERY_UNAVAILABLE",
              "Invitation delivery is not configured for real workspaces or addresses."
            )
          );
        return;
      }
      const raw = crypto.randomBytes(32).toString("base64url");
      const result = await withTransaction(async connection => {
        await connection.execute(
          "SELECT id FROM uttara_organizations WHERE id=? FOR UPDATE",
          [orgId]
        );
        await connection.execute(
          "DELETE FROM uttara_invitations WHERE expires_at<=UTC_TIMESTAMP() OR accepted_at IS NOT NULL"
        );
        const [countRows] = await connection.execute<any[]>(
          "SELECT COUNT(*) count FROM uttara_invitations WHERE org_id=? AND accepted_at IS NULL AND expires_at>UTC_TIMESTAMP()",
          [orgId]
        );
        if (
          Number(countRows[0]?.count ?? 0) >=
          SECURITY_LIMITS.outstandingInvitations
        )
          return "quota" as const;
        const [duplicateRows] = await connection.execute<any[]>(
          "SELECT id FROM uttara_invitations WHERE org_id=? AND email=? AND accepted_at IS NULL AND expires_at>UTC_TIMESTAMP() LIMIT 1",
          [orgId, input.email]
        );
        if (duplicateRows[0]) return "duplicate" as const;
        await connection.execute(
          `INSERT INTO uttara_invitations (id,org_id,email,role,token_hash,expires_at) VALUES (?,?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 7 DAY))`,
          [id(), orgId, input.email, input.role, hash(raw)]
        );
        return "created" as const;
      });
      if (result === "quota") {
        res
          .status(429)
          .json(
            errorBody(
              "INVITE_QUOTA_EXCEEDED",
              "This workspace has too many outstanding invitations."
            )
          );
        return;
      }
      if (result === "duplicate") {
        res
          .status(409)
          .json(
            errorBody(
              "INVITE_ALREADY_PENDING",
              "An invitation is already pending for that address."
            )
          );
        return;
      }
      const demoLink = `${process.env.APP_URL ?? ""}/invite/${raw}`;
      res.status(201).json({ demoLink });
    })
  );
  api.get(
    "/notifications",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      const rows = await query<AnyRow[]>(
        `SELECT id,title,description,type,read_at readAt,created_at time FROM uttara_notifications WHERE org_id=? ORDER BY created_at DESC LIMIT 100`,
        [orgId]
      );
      res.json(
        rows.map(r => ({
          ...r,
          readAt: r.readAt ? iso(r.readAt) : null,
          time: iso(r.time),
        }))
      );
    })
  );
  api.post(
    "/notifications/read",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      await execute(
        `UPDATE uttara_notifications SET read_at=UTC_TIMESTAMP() WHERE org_id=? AND read_at IS NULL`,
        [orgId]
      );
      res.json({ success: true });
    })
  );
  api.get(
    "/events",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!requireOperationalRead(auth, res)) return;
      const orgId = orgIdOrFail(auth, res);
      if (!orgId) return;
      if (
        (subscriberCounts.get(auth.userId) ?? 0) >=
          SECURITY_LIMITS.maxSsePerUser ||
        globalSubscriberCount >= SECURITY_LIMITS.maxSseGlobal
      ) {
        res
          .status(429)
          .json(
            errorBody(
              "SSE_QUOTA_EXCEEDED",
              "Too many live updates are open. Close an existing stream and try again."
            )
          );
        return;
      }
      res.status(200).set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
      const set = subscribers.get(orgId) ?? new Set<Response>();
      set.add(res);
      subscribers.set(orgId, set);
      subscriberUsers.set(res, auth.userId);
      subscriberCounts.set(
        auth.userId,
        (subscriberCounts.get(auth.userId) ?? 0) + 1
      );
      globalSubscriberCount += 1;
      const timeout = setTimeout(() => {
        removeSubscriber(orgId, res);
        res.end();
      }, SECURITY_LIMITS.sseLifetimeMs);
      req.on("close", () => {
        clearTimeout(timeout);
        removeSubscriber(orgId, res);
      });
    })
  );

  api.get(
    "/admin/overview",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!auth.platformAdmin) {
        res
          .status(403)
          .json(errorBody("FORBIDDEN", "Platform admin access is required."));
        return;
      }
      const scoped = isSeededDemoUser(auth.userId);
      const orgFilter = scoped
        ? ` WHERE id IN (${placeholders(SEEDED_DEMO_ORG_IDS)})`
        : "";
      const userFilter = scoped
        ? ` WHERE id IN (${placeholders(SEEDED_DEMO_USER_IDS)})`
        : "";
      const [orgs, users] = await Promise.all([
        query<AnyRow[]>(
          `SELECT COUNT(*) count FROM uttara_organizations${orgFilter}`,
          scoped ? seededIds(SEEDED_DEMO_ORG_IDS) : []
        ),
        query<AnyRow[]>(
          `SELECT COUNT(*) count FROM uttara_users${userFilter}`,
          scoped ? seededIds(SEEDED_DEMO_USER_IDS) : []
        ),
      ]);
      res.json({
        organizations: Number(orgs[0]?.count ?? 0),
        users: Number(users[0]?.count ?? 0),
        status: "healthy",
      });
    })
  );
  api.get(
    "/admin/organizations",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!auth.platformAdmin) {
        res
          .status(403)
          .json(errorBody("FORBIDDEN", "Platform admin access is required."));
        return;
      }
      const scoped = isSeededDemoUser(auth.userId);
      const filter = scoped
        ? ` WHERE id IN (${placeholders(SEEDED_DEMO_ORG_IDS)})`
        : "";
      res.json(
        await query<AnyRow[]>(
          `SELECT id,name,slug,category,ai_enabled aiEnabled,is_demo isDemo,created_at createdAt FROM uttara_organizations${filter} ORDER BY created_at`,
          scoped ? seededIds(SEEDED_DEMO_ORG_IDS) : []
        )
      );
    })
  );
  api.get(
    "/admin/users",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!auth.platformAdmin) {
        res
          .status(403)
          .json(errorBody("FORBIDDEN", "Platform admin access is required."));
        return;
      }
      const scoped = isSeededDemoUser(auth.userId);
      const filter = scoped
        ? ` WHERE id IN (${placeholders(SEEDED_DEMO_USER_IDS)})`
        : "";
      res.json(
        await query<AnyRow[]>(
          `SELECT id,name,email,is_platform_admin isPlatformAdmin,created_at createdAt FROM uttara_users${filter} ORDER BY created_at`,
          scoped ? seededIds(SEEDED_DEMO_USER_IDS) : []
        )
      );
    })
  );
  api.get(
    "/admin/system",
    route(async (req, res) => {
      const auth = await requireAuth(req, res);
      if (!auth) return;
      if (!auth.platformAdmin) {
        res
          .status(403)
          .json(errorBody("FORBIDDEN", "Platform admin access is required."));
        return;
      }
      const scoped = isSeededDemoUser(auth.userId);
      const orgFilter = scoped
        ? ` AND org_id IN (${placeholders(SEEDED_DEMO_ORG_IDS)})`
        : "";
      const userFilter = scoped
        ? ` AND user_id IN (${placeholders(SEEDED_DEMO_USER_IDS)})`
        : "";
      const orgArgs = scoped ? seededIds(SEEDED_DEMO_ORG_IDS) : [];
      const userArgs = scoped ? seededIds(SEEDED_DEMO_USER_IDS) : [];
      const [outbox, sessions] = await Promise.all([
        query<AnyRow[]>(
          `SELECT COUNT(*) count FROM uttara_outbox WHERE status='queued'${orgFilter}`,
          orgArgs
        ),
        query<AnyRow[]>(
          `SELECT COUNT(*) count FROM uttara_sessions WHERE expires_at>UTC_TIMESTAMP()${userFilter}`,
          userArgs
        ),
      ]);
      res.json({
        database: "managed-mysql",
        queuedOutbox: Number(outbox[0]?.count ?? 0),
        activeSessions: Number(sessions[0]?.count ?? 0),
      });
    })
  );

  api.get(
    "/public/:slug",
    publicLimiter,
    route(async (req, res) => {
      const org = (
        await query<AnyRow[]>(
          `SELECT id,name,slug,category,ai_enabled aiEnabled,is_demo isDemo FROM uttara_organizations WHERE slug=?`,
          [req.params.slug]
        )
      )[0];
      if (!org) {
        res.status(404).json(errorBody("NOT_FOUND", "Brand not found."));
        return;
      }
      const demoPublic = Boolean(org.isDemo) && isSeededDemoOrg(org.id);
      const auth = demoPublic ? null : await getAuth(req);
      const ownerPreview = Boolean(
        auth?.orgId === org.id && auth?.role === "owner"
      );
      if (!demoPublic && !ownerPreview) {
        res.status(404).json(errorBody("NOT_FOUND", "Brand not found."));
        return;
      }
      const customers = await query<AnyRow[]>(
        `SELECT id,name,city,language FROM uttara_customers WHERE org_id=? ORDER BY name LIMIT 50`,
        [org.id]
      );
      res.json({ org, customers });
    })
  );
  api.post(
    "/public/:slug/chat",
    publicLimiter,
    route(async (req, res) => {
      const input = parseInput(publicChatInput, req.body, res);
      if (!input) return;
      const org = (
        await query<AnyRow[]>(
          `SELECT * FROM uttara_organizations WHERE slug=?`,
          [req.params.slug]
        )
      )[0];
      if (!org) {
        res.status(404).json(errorBody("NOT_FOUND", "Brand not found."));
        return;
      }
      const demoPublic = Boolean(org.is_demo) && isSeededDemoOrg(org.id);
      const auth = demoPublic ? null : await getAuth(req);
      const ownerPreview = Boolean(
        auth?.orgId === org.id && auth?.role === "owner"
      );
      if (!demoPublic && !ownerPreview) {
        res.status(404).json(errorBody("NOT_FOUND", "Brand not found."));
        return;
      }
      if (!input.visitorToken) {
        res
          .status(401)
          .json(
            errorBody(
              "VISITOR_TOKEN_REQUIRED",
              "A visitor session is required."
            )
          );
        return;
      }
      let customer: AnyRow | undefined = input.customerId
        ? (
            await query<AnyRow[]>(
              `SELECT * FROM uttara_customers WHERE id=? AND org_id=?`,
              [input.customerId, org.id]
            )
          )[0]
        : undefined;
      if (!customer) {
        const customers = await query<AnyRow[]>(
          `SELECT * FROM uttara_customers WHERE org_id=? ORDER BY created_at LIMIT 1`,
          [org.id]
        );
        customer = customers[0];
      }
      if (!customer) {
        res
          .status(400)
          .json(errorBody("NO_CUSTOMER", "Choose a simulated customer first."));
        return;
      }
      const language = detectLanguage(
        input.message,
        input.language ?? customer.language
      );
      const intent = classify(input.message);
      let reply = "",
        lane = "ai_handling",
        order: AnyRow | undefined,
        source: AnyRow | null = null,
        verified = false;
      const number = extractOrderNumber(input.message);
      if (intent === "human") {
        lane = "needs_human";
        reply = textReply(language, {
          en: "I’m sorry this has been frustrating. I’ve flagged this for our team, and a person will take over shortly.",
          hi: "माफ़ कीजिए। मैंने इसे हमारी टीम के लिए भेज दिया है। जल्द ही एक व्यक्ति बातचीत संभालेगा।",
          kn: "ಕ್ಷಮಿಸಿ. ಇದನ್ನು ನಮ್ಮ ತಂಡಕ್ಕೆ ಕಳುಹಿಸಿದ್ದೇನೆ. ಶೀಘ್ರದಲ್ಲೇ ಒಬ್ಬ ವ್ಯಕ್ತಿ ಮಾತುಕತೆ ಮುಂದುವರಿಸುತ್ತಾರೆ.",
        });
      } else if (intent === "order_status") {
        order = (
          await query<AnyRow[]>(
            `SELECT * FROM uttara_orders WHERE org_id=? AND customer_id=? AND (? IS NULL OR number=?) ORDER BY placed_at DESC LIMIT 1`,
            [org.id, customer.id, number, number]
          )
        )[0];
        const pincode = extractPincode(input.message);
        verified = isVerifiedOrderLookup(order, number, pincode);
        if (!verified) {
          order = undefined;
          reply = textReply(language, {
            en: "Please confirm your order number and 6-digit delivery pincode first. I’ll keep your order details private.",
            hi: "पहले अपना ऑर्डर नंबर और 6 अंकों का डिलीवरी पिनकोड बताएं। आपकी जानकारी सुरक्षित रहेगी।",
            kn: "ಮೊದಲು ನಿಮ್ಮ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು 6 ಅಂಕಿಯ ಡೆಲಿವರಿ ಪಿನ್‌ಕೋಡ್ ತಿಳಿಸಿ. ನಿಮ್ಮ ಆರ್ಡರ್ ವಿವರಗಳನ್ನು ಖಾಸಗಿಯಾಗಿಡುತ್ತೇವೆ.",
          });
        } else if (order) {
          const scans = json(order.scans_json) ?? [];
          const last = scans[scans.length - 1];
          reply = textReply(language, {
            en: `Order ${order.number} is ${String(order.status).replaceAll("_", " ")}. ${order.courier} tracking ${order.awb}; the latest scan is ${last?.location ?? order.city}.`,
            hi: `ऑर्डर ${order.number} अभी ${String(order.status).replaceAll("_", " ")} है। कूरियर ${order.courier}, ट्रैकिंग ${order.awb}; आखिरी स्कैन ${last?.location ?? order.city} है।`,
            kn: `${order.number} ಆರ್ಡರ್ ಈಗ ${String(order.status).replaceAll("_", " ")} ಆಗಿದೆ. ಕೂರಿಯರ್ ${order.courier}, ಟ್ರ್ಯಾಕಿಂಗ್ ${order.awb}; ಕೊನೆಯ ಸ್ಕ್ಯಾನ್ ${last?.location ?? order.city}.`,
          });
          lane = "resolved";
        } else
          reply = textReply(language, {
            en: "I couldn't find that order yet. Please check the number and try again.",
            hi: "वह ऑर्डर नहीं मिला। नंबर जांचकर फिर कोशिश करें।",
            kn: "ಆ ಆರ್ಡರ್ ಸಿಗಲಿಲ್ಲ. ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
          });
      } else if (intent === "thanks") {
        reply = textReply(language, {
          en: "You’re welcome. I’m here if you need anything else.",
          hi: "आपका स्वागत है। किसी और मदद के लिए मैं यहां हूं।",
          kn: "ಸ್ವಾಗತ. ಇನ್ನೇನಾದರೂ ಸಹಾಯ ಬೇಕಿದ್ದರೆ ನಾನು ಇಲ್ಲಿದ್ದೇನೆ.",
        });
        lane = "waiting_customer";
      } else if (intent === "greeting") {
        reply = textReply(language, {
          en: "Hello. I can help with orders, returns, COD, delivery and product questions. What would you like to check?",
          hi: "नमस्ते। मैं ऑर्डर, रिटर्न, COD, डिलीवरी और उत्पाद सवालों में मदद कर सकता हूं। आप क्या देखना चाहते हैं?",
          kn: "ನಮಸ್ಕಾರ. ಆರ್ಡರ್, ರಿಟರ್ನ್, COD, ಡೆಲಿವರಿ ಮತ್ತು ಉತ್ಪನ್ನದ ಪ್ರಶ್ನೆಗಳಲ್ಲಿ ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು. ಏನು ಪರಿಶೀಲಿಸಬೇಕು?",
        });
      } else {
        const articles = await query<AnyRow[]>(
          `SELECT id,title,body FROM uttara_knowledge WHERE org_id=? AND status='published'`,
          [org.id]
        );
        const mini = new MiniSearch({
          fields: ["title", "body"],
          storeFields: ["title", "body", "id"],
        });
        mini.addAll(articles);
        const hit = mini.search(input.message, {
          boost: { title: 3 },
          prefix: true,
        })[0];
        if (hit && Number(hit.score) >= 0.8) {
          source = hit as AnyRow;
          reply = String(hit.body);
          lane = "resolved";
        } else {
          reply = textReply(language, {
            en: "I can help with order status, returns, COD, delivery or product questions. Which one should we start with?",
            hi: "मैं ऑर्डर, रिटर्न, COD, डिलीवरी या उत्पाद सवालों में मदद कर सकता हूं। किससे शुरू करें?",
            kn: "ಆರ್ಡರ್, ರಿಟರ್ನ್, COD, ಡೆಲಿವರಿ ಅಥವಾ ಉತ್ಪನ್ನದ ಪ್ರಶ್ನೆಗಳಲ್ಲಿ ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು. ಯಾವುದರಿಂದ ಆರಂಭಿಸೋಣ?",
          });
        }
      }
      const visitorHash = hash(input.visitorToken);
      let conversationId = input.conversationId;
      let existingConversation: AnyRow | undefined;
      if (conversationId) {
        existingConversation = (
          await query<AnyRow[]>(
            `SELECT * FROM uttara_conversations WHERE id=? AND org_id=? AND customer_id=?`,
            [conversationId, org.id, customer.id]
          )
        )[0];
        if (
          !existingConversation ||
          existingConversation.visitor_token_hash !== visitorHash
        ) {
          res
            .status(403)
            .json(
              errorBody(
                "CONVERSATION_FORBIDDEN",
                "That conversation is not associated with this visitor."
              )
            );
          return;
        }
      }
      if (!conversationId) conversationId = id();
      if (intent === "thanks") {
        lane = existingConversation?.outcome ? "resolved" : "waiting_customer";
      }
      if (
        existingConversation?.ai_paused ||
        existingConversation?.handled_by === "human" ||
        existingConversation?.lane === "needs_human"
      ) {
        lane = "needs_human";
        reply = textReply(language, {
          en: "A team member is already handling this conversation. They’ll reply as soon as they can.",
          hi: "हमारी टीम का सदस्य इस बातचीत को संभाल रहा है। वे जल्द जवाब देंगे।",
          kn: "ನಮ್ಮ ತಂಡದ ಸದಸ್ಯರು ಈ ಸಂಭಾಷಣೆಯನ್ನು ಈಗಾಗಲೇ ನೋಡುತ್ತಿದ್ದಾರೆ. ಶೀಘ್ರದಲ್ಲೇ ಉತ್ತರಿಸುತ್ತಾರೆ.",
        });
      }
      const customerBody = sanitize(input.message);
      const messageBytes =
        Buffer.byteLength(customerBody, "utf8") + Buffer.byteLength(reply, "utf8");
      const persisted = await withTransaction(async connection => {
        await connection.execute(
          "SELECT id FROM uttara_organizations WHERE id=? FOR UPDATE",
          [org.id]
        );
        let current = existingConversation;
        if (input.conversationId) {
          const [lockedRows] = await connection.execute<any[]>(
            "SELECT * FROM uttara_conversations WHERE id=? AND org_id=? AND customer_id=? FOR UPDATE",
            [conversationId, org.id, customer.id]
          );
          current = lockedRows[0];
          if (!current || current.visitor_token_hash !== visitorHash)
            return { kind: "forbidden" as const };
        } else {
          const [conversationTotals] = await connection.execute<any[]>(
            "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(m.body)),0) bytes FROM uttara_messages m WHERE m.org_id=?",
            [org.id]
          );
          const [customerTotals] = await connection.execute<any[]>(
            "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(m.body)),0) bytes FROM uttara_messages m JOIN uttara_conversations c ON c.id=m.conversation_id WHERE m.org_id=? AND c.customer_id=?",
            [org.id, customer.id]
          );
          const [conversationTotalsByCustomer] = await connection.execute<any[]>(
            "SELECT COUNT(*) count FROM uttara_conversations WHERE org_id=? AND customer_id=?",
            [org.id, customer.id]
          );
          const [organizationConversations] = await connection.execute<any[]>(
            "SELECT COUNT(*) count FROM uttara_conversations WHERE org_id=?",
            [org.id]
          );
          if (
            Number(conversationTotals[0]?.count ?? 0) + 2 >
              SECURITY_LIMITS.publicMessagesPerOrganization ||
            Number(conversationTotals[0]?.bytes ?? 0) + messageBytes >
              SECURITY_LIMITS.publicMessageBytesPerOrganization ||
            Number(customerTotals[0]?.count ?? 0) + 2 >
              SECURITY_LIMITS.publicMessagesPerCustomer ||
            Number(customerTotals[0]?.bytes ?? 0) + messageBytes >
              SECURITY_LIMITS.publicMessageBytesPerCustomer ||
            Number(conversationTotalsByCustomer[0]?.count ?? 0) >=
              SECURITY_LIMITS.publicConversationsPerCustomer ||
            Number(organizationConversations[0]?.count ?? 0) >=
              SECURITY_LIMITS.publicConversationsPerOrganization
          )
            return { kind: "quota" as const };
        }
        const [conversationTotals] = await connection.execute<any[]>(
          "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(body)),0) bytes FROM uttara_messages WHERE conversation_id=? AND org_id=?",
          [conversationId, org.id]
        );
        const [customerTotals] = await connection.execute<any[]>(
          "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(m.body)),0) bytes FROM uttara_messages m JOIN uttara_conversations c ON c.id=m.conversation_id WHERE m.org_id=? AND c.customer_id=?",
          [org.id, customer.id]
        );
        const [organizationTotals] = await connection.execute<any[]>(
          "SELECT COUNT(*) count,COALESCE(SUM(OCTET_LENGTH(body)),0) bytes FROM uttara_messages WHERE org_id=?",
          [org.id]
        );
        if (
          Number(conversationTotals[0]?.count ?? 0) + 2 >
            SECURITY_LIMITS.publicMessagesPerConversation ||
          Number(conversationTotals[0]?.bytes ?? 0) + messageBytes >
            SECURITY_LIMITS.publicMessageBytesPerConversation ||
          Number(customerTotals[0]?.count ?? 0) + 2 >
            SECURITY_LIMITS.publicMessagesPerCustomer ||
          Number(customerTotals[0]?.bytes ?? 0) + messageBytes >
            SECURITY_LIMITS.publicMessageBytesPerCustomer ||
          Number(organizationTotals[0]?.count ?? 0) + 2 >
            SECURITY_LIMITS.publicMessagesPerOrganization ||
          Number(organizationTotals[0]?.bytes ?? 0) + messageBytes >
            SECURITY_LIMITS.publicMessageBytesPerOrganization
        )
          return { kind: "quota" as const };
        if (!current) {
          await connection.execute(
            `INSERT INTO uttara_conversations (id,org_id,customer_id,visitor_token_hash,channel,language,intent,lane,handled_by,order_number,unread,last_message_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP())`,
            [
              conversationId,
              org.id,
              customer.id,
              visitorHash,
              input.channel ?? "web",
              language,
              intent,
              intent === "thanks" ? "waiting_customer" : lane,
              intent === "thanks" || lane !== "needs_human" ? "ai" : "mixed",
              order?.number ?? null,
              0,
            ]
          );
        }
        const outcome = current?.outcome?.startsWith(VERIFIED_ORDER_OUTCOME_PREFIX)
          ? current.outcome
          : verified
            ? `${VERIFIED_ORDER_OUTCOME_PREFIX}${customer.id}`
            : intent === "thanks"
              ? (current?.outcome ?? null)
              : null;
        await connection.execute(
          `INSERT INTO uttara_messages (id,org_id,conversation_id,author_type,body,language) VALUES (?,?,?,'customer',?,?)`,
          [id(), org.id, conversationId, customerBody, language]
        );
        await connection.execute(
          `INSERT INTO uttara_messages (id,org_id,conversation_id,author_type,body,language,kb_source) VALUES (?,?,?,'ai',?,?,?)`,
          [id(), org.id, conversationId, reply, language, source?.id ?? null]
        );
        await connection.execute(
          `UPDATE uttara_conversations SET language=?,intent=?,lane=?,last_message_at=UTC_TIMESTAMP(),outcome=? WHERE id=? AND org_id=?`,
          [language, intent, lane, outcome, conversationId, org.id]
        );
        return { kind: "created" as const };
      });
      if (persisted.kind === "forbidden") {
        res
          .status(403)
          .json(errorBody("CONVERSATION_FORBIDDEN", "That conversation is not associated with this visitor."));
        return;
      }
      if (persisted.kind === "quota") {
        res
          .status(429)
          .json(errorBody("CHAT_QUOTA_EXCEEDED", "This demo conversation or workspace has reached its message storage limit."));
        return;
      }
      publish(org.id, { type: "conversation.updated", id: conversationId });
      res.json({
        conversationId,
        reply,
        quickReplies: [
          "Where is my order?",
          "I want a return",
          "Talk to a person",
        ],
        intent,
        language,
        lane,
        verified,
        ...(order && verified && lane !== "needs_human"
          ? {
              order: {
                number: order.number,
                status: order.status,
                courier: order.courier,
                awb: order.awb,
              },
            }
          : {}),
      });
    })
  );

  app.use("/api/v1", api);
  app.use("/api", (req, res, next) => {
    if (req.path === "/health") return res.json({ status: "ok" });
    next();
  });
  return api;
}

export { SESSION_COOKIE };
