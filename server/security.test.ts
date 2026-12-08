/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { inviteInput, knowledgeInput, roleSchema } from "../shared/api-contract";

const db = vi.hoisted(() => ({
  query: vi.fn(),
  execute: vi.fn(),
  withTransaction: vi.fn(),
}));

vi.mock("./db", () => db);

import { registerApi, SECURITY_LIMITS } from "./api";

function makeApp() {
  const app = express();
  registerApi(app);
  return app;
}

function mutation(requestBuilder: request.Test) {
  return requestBuilder.set("X-Requested-With", "XMLHttpRequest");
}

describe("security boundaries", () => {
  beforeEach(() => {
    db.query.mockReset();
    db.execute.mockReset().mockResolvedValue({ affectedRows: 1 });
    db.withTransaction.mockReset().mockImplementation(async (callback: any) =>
      callback({
        query: db.query,
        execute: async (sql: string, values: unknown[]) =>
          /^\s*SELECT/i.test(sql)
            ? db.query(sql, values)
            : db.execute(sql, values),
      })
    );
  });

  it("does not expose real organizations through public persona discovery", async () => {
    db.query.mockResolvedValueOnce([{ id: "real-org", isDemo: 0 }]);

    const response = await request(makeApp()).get("/api/v1/public/real-workspace");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns no recovery credential for a real account", async () => {
    db.query.mockResolvedValueOnce([]);

    const response = await mutation(request(makeApp()).post("/api/v1/auth/forgot-password")).send({ email: "customer@example.com" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "If that account exists, we will send recovery instructions." });
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("keeps demo recovery restricted to an allowlisted non-admin seed identity", async () => {
    db.query.mockResolvedValueOnce([{ id: "user-kk-owner" }]);

    const response = await mutation(request(makeApp()).post("/api/v1/auth/forgot-password")).send({ email: "owner@kaapikudla.demo" });

    expect(response.status).toBe(200);
    expect(response.body.demoLink).toMatch(/reset-password\//);
    expect(db.execute).toHaveBeenCalled();
  });

  it("requires an authenticated matching account when accepting an existing-user invite", async () => {
    db.query
      .mockResolvedValueOnce([{ id: "invite-1", org_id: "org-kaapi-kudla", email: "owner@kaapikudla.demo", role: "agent" }])
      .mockResolvedValueOnce([{ id: "user-kk-owner", name: "Rakshith Gowda", email: "owner@kaapikudla.demo" }]);

    const response = await mutation(request(makeApp()).post("/api/v1/auth/accept-invite")).send({ token: "x".repeat(24) });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVITE_AUTH_REQUIRED");
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("rejects owner as an invitation role at the shared contract boundary", () => {
    expect(roleSchema.safeParse("owner").success).toBe(false);
    expect(inviteInput.safeParse({ email: "new@brand.demo", role: "owner" }).success).toBe(false);
  });

  it("requires a visitor session for public chat and does not use raw phone strings as proof", async () => {
    db.query.mockResolvedValueOnce([{ id: "org-kaapi-kudla", is_demo: 1 }]);
    const noVisitor = await mutation(request(makeApp()).post("/api/v1/public/kaapi-kudla/chat")).send({ message: "Where is #KK10200?" });
    expect(noVisitor.status).toBe(401);
    expect(noVisitor.body.error.code).toBe("VISITOR_TOKEN_REQUIRED");

    db.query.mockReset();
	    db.query
	      .mockResolvedValueOnce([{ id: "org-kaapi-kudla", is_demo: 1 }])
	      .mockResolvedValueOnce([{ id: "customer-1", name: "Asha", language: "en", phone: "+919000031000", pincode: "560001" }])
	      .mockResolvedValueOnce([{ id: "order-1", number: "#KK10200", status: "delivered", courier: "Demo", awb: "DEMO-1", city: "Bengaluru", scans_json: "[]" }])
	      .mockResolvedValueOnce([])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }])
	      .mockResolvedValueOnce([{ count: 0 }]);

    const response = await mutation(request(makeApp()).post("/api/v1/public/kaapi-kudla/chat")).send({
      message: "Where is #KK10200?",
      customerId: "customer-1",
      visitorToken: "phone:+919000031000",
      channel: "whatsapp",
    });

	    expect(response.status).toBe(200);
    expect(response.body.verified).toBe(false);
    expect(response.body.order).toBeUndefined();
  });

  it("does not mark a missing customer order verified from a matching pincode", async () => {
    db.query
      .mockResolvedValueOnce([{ id: "org-kaapi-kudla", is_demo: 1 }])
      .mockResolvedValueOnce([
        {
          id: "customer-1",
          name: "Asha",
          language: "en",
          pincode: "560001",
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([{ count: 0 }]);

    const response = await mutation(
      request(makeApp()).post("/api/v1/public/kaapi-kudla/chat")
    ).send({
      message: "Where is #KK99999? 560001",
      customerId: "customer-1",
      visitorToken: "visitor-missing-order",
    });

    expect(response.status).toBe(200);
    expect(response.body.verified).toBe(false);
    expect(response.body.order).toBeUndefined();
  });

  it("rejects a supplied conversation ID when its durable visitor binding is absent or mismatched", async () => {
    db.query
      .mockResolvedValueOnce([{ id: "org-kaapi-kudla", is_demo: 1 }])
      .mockResolvedValueOnce([{ id: "customer-1", name: "Asha", language: "en", pincode: "560001" }])
      .mockResolvedValueOnce([{ id: "conversation-1", customer_id: "customer-1", visitor_token_hash: null }]);

    const response = await mutation(request(makeApp()).post("/api/v1/public/kaapi-kudla/chat")).send({
      message: "Hello",
      customerId: "customer-1",
      conversationId: "conversation-1",
      visitorToken: "visitor-a",
    });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CONVERSATION_FORBIDDEN");
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("preserves explicit draft status and defaults unpublished articles safely", () => {
    const article = { title: "Return policy", category: "returns", body: "Returns require review." };
    expect(knowledgeInput.parse({ ...article, status: "draft" }).status).toBe("draft");
    expect(knowledgeInput.parse({ ...article, status: "published" }).status).toBe("published");
    expect(knowledgeInput.parse(article).status).toBe("draft");
  });

  it("enforces the 50 KB article contract and conservative resource ceilings", () => {
    expect(knowledgeInput.safeParse({ title: "A title", category: "help", body: "x".repeat(50_001) }).success).toBe(false);
    expect(SECURITY_LIMITS.knowledgeArticleBytes).toBe(50_000);
    expect(SECURITY_LIMITS.knowledgeMaxDocuments).toBe(500);
    expect(SECURITY_LIMITS.outstandingInvitations).toBe(500);
    expect(SECURITY_LIMITS.publicMessagesPerConversation).toBe(500);
    expect(SECURITY_LIMITS.publicMessagesPerCustomer).toBe(5_000);
    expect(SECURITY_LIMITS.publicMessagesPerOrganization).toBe(25_000);
    expect(SECURITY_LIMITS.publicConversationsPerOrganization).toBe(5_000);
    expect(SECURITY_LIMITS.authenticatedMessagesPerUser).toBe(60);
    expect(SECURITY_LIMITS.authenticatedMessagesGlobal).toBe(5_000);
    expect(SECURITY_LIMITS.maxSessionsPerUser).toBe(5);
    expect(SECURITY_LIMITS.maxSsePerUser).toBe(3);
    expect(SECURITY_LIMITS.maxSseGlobal).toBe(100);
    expect(SECURITY_LIMITS.sseLifetimeMs).toBe(15 * 60 * 1000);
  });
});
