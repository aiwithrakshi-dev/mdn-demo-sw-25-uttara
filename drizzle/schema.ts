/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import {
  boolean,
  datetime,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const uttaraOrganizations = mysqlTable("uttara_organizations", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  category: varchar("category", { length: 80 }).notNull(),
  timezone: varchar("timezone", { length: 64 })
    .notNull()
    .default("Asia/Kolkata"),
  humanSupportHours: varchar("human_support_hours", { length: 120 })
    .notNull()
    .default("09:00-21:00"),
  aiEnabled: boolean("ai_enabled").notNull().default(true),
  resolutionRatePaise: int("resolution_rate_paise").notNull().default(600),
  isDemo: boolean("is_demo").notNull().default(true),
  onboardingCompletedAt: datetime("onboarding_completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const uttaraUsers = mysqlTable("uttara_users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  isPlatformAdmin: boolean("is_platform_admin").notNull().default(false),
  theme: varchar("theme", { length: 20 }).notNull().default("system"),
  failedAttempts: int("failed_attempts").notNull().default(0),
  lockedUntil: datetime("locked_until"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const uttaraMemberships = mysqlTable(
  "uttara_memberships",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    role: mysqlEnum("role", [
      "owner",
      "support_lead",
      "agent",
      "analyst",
    ]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => ({
    userOrg: uniqueIndex("uttara_memberships_user_org").on(
      table.userId,
      table.orgId
    ),
  })
);

export const uttaraSessions = mysqlTable("uttara_sessions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  activeOrgId: varchar("active_org_id", { length: 36 }),
  expiresAt: datetime("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
});

export const uttaraPasswordResetTokens = mysqlTable(
  "uttara_password_reset_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: datetime("expires_at").notNull(),
    usedAt: datetime("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  }
);

export const uttaraInvitations = mysqlTable("uttara_invitations", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  role: varchar("role", { length: 30 }).notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: datetime("expires_at").notNull(),
  acceptedAt: datetime("accepted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const uttaraConnections = mysqlTable("uttara_connections", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  provider: varchar("provider", { length: 40 }).notNull(),
  kind: varchar("kind", { length: 30 }).notNull(),
  status: varchar("status", { length: 40 })
    .notNull()
    .default("connected_simulated"),
  lastSyncAt: datetime("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const uttaraCustomers = mysqlTable(
  "uttara_customers",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 320 }),
    city: varchar("city", { length: 80 }).notNull(),
    language: varchar("language", { length: 4 }).notNull().default("en"),
    pincode: varchar("pincode", { length: 10 }).notNull(),
    ordersCount: int("orders_count").notNull().default(0),
    totalPaise: int("total_paise").notNull().default(0),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    orgPhone: uniqueIndex("uttara_customers_org_phone").on(
      table.orgId,
      table.phone
    ),
  })
);

export const uttaraOrders = mysqlTable(
  "uttara_orders",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    number: varchar("number", { length: 40 }).notNull(),
    customerId: varchar("customer_id", { length: 36 }).notNull(),
    city: varchar("city", { length: 80 }).notNull(),
    totalPaise: int("total_paise").notNull(),
    paymentMode: varchar("payment_mode", { length: 20 }).notNull(),
    codStatus: varchar("cod_status", { length: 30 }).notNull(),
    status: varchar("status", { length: 30 }).notNull(),
    courier: varchar("courier", { length: 60 }).notNull(),
    awb: varchar("awb", { length: 80 }).notNull(),
    placedAt: datetime("placed_at").notNull(),
    pincode: varchar("pincode", { length: 10 }).notNull(),
    addressJson: json("address_json").notNull(),
    scansJson: json("scans_json").notNull(),
    itemsJson: json("items_json").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    orgNumber: uniqueIndex("uttara_orders_org_number").on(
      table.orgId,
      table.number
    ),
  })
);

export const uttaraReturns = mysqlTable("uttara_returns", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  orderId: varchar("order_id", { length: 36 }).notNull(),
  type: varchar("type", { length: 20 }).notNull(),
  reason: varchar("reason", { length: 240 }).notNull(),
  status: varchar("status", { length: 40 }).notNull(),
  amountPaise: int("amount_paise").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const uttaraConversations = mysqlTable("uttara_conversations", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  customerId: varchar("customer_id", { length: 36 }).notNull(),
  visitorTokenHash: varchar("visitor_token_hash", { length: 64 }),
  channel: varchar("channel", { length: 20 }).notNull(),
  language: varchar("language", { length: 4 }).notNull(),
  intent: varchar("intent", { length: 50 }).notNull(),
  lane: varchar("lane", { length: 30 }).notNull(),
  handledBy: varchar("handled_by", { length: 20 }).notNull().default("ai"),
  orderNumber: varchar("order_number", { length: 40 }),
  aiPaused: boolean("ai_paused").notNull().default(false),
  unread: int("unread").notNull().default(0),
  outcome: varchar("outcome", { length: 120 }),
  lastMessageAt: datetime("last_message_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const uttaraMessages = mysqlTable("uttara_messages", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  conversationId: varchar("conversation_id", { length: 36 }).notNull(),
  authorType: varchar("author_type", { length: 20 }).notNull(),
  body: text("body").notNull(),
  language: varchar("language", { length: 4 }).notNull(),
  kbSource: varchar("kb_source", { length: 36 }),
  internal: boolean("internal").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const uttaraKnowledge = mysqlTable("uttara_knowledge", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  category: varchar("category", { length: 40 }).notNull(),
  body: text("body").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("published"),
  version: int("version").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const uttaraAgentSettings = mysqlTable("uttara_agent_settings", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull().unique(),
  displayName: varchar("display_name", { length: 120 }).notNull(),
  tone: varchar("tone", { length: 30 }).notNull(),
  languages: json("languages").notNull(),
  skills: json("skills").notNull(),
  guardrails: json("guardrails").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const uttaraAutomations = mysqlTable("uttara_automations", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  type: varchar("type", { length: 40 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  active: boolean("active").notNull().default(true),
  delayMinutes: int("delay_minutes").notNull().default(30),
  sent: int("sent").notNull().default(0),
  replied: int("replied").notNull().default(0),
  resolved: int("resolved").notNull().default(0),
  impactPaise: int("impact_paise").notNull().default(0),
  template: text("template").notNull(),
});

export const uttaraResolutions = mysqlTable("uttara_resolutions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  conversationId: varchar("conversation_id", { length: 36 }).notNull(),
  customerName: varchar("customer_name", { length: 160 }).notNull(),
  outcome: varchar("outcome", { length: 100 }).notNull(),
  reason: text("reason").notNull(),
  date: datetime("date").notNull(),
  billable: boolean("billable").notNull().default(true),
  disputed: boolean("disputed").notNull().default(false),
  disputeNote: text("dispute_note"),
  ratePaise: int("rate_paise").notNull().default(600),
});

export const uttaraNotifications = mysqlTable("uttara_notifications", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  type: varchar("type", { length: 30 }).notNull(),
  readAt: datetime("read_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const uttaraActivity = mysqlTable("uttara_activity", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  type: varchar("type", { length: 30 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const uttaraOutbox = mysqlTable("uttara_outbox", {
  id: varchar("id", { length: 36 }).primaryKey(),
  orgId: varchar("org_id", { length: 36 }).notNull(),
  channel: varchar("channel", { length: 20 }).notNull(),
  recipient: varchar("recipient", { length: 200 }).notNull(),
  body: text("body").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("queued"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
