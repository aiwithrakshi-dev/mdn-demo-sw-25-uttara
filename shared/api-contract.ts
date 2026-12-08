/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email().max(320);
export const passwordSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/[0-9]/, "Password must include a number");
export const idSchema = z.string().trim().min(1).max(80);
export const messageSchema = z.string().trim().min(1).max(1000);
export const roleSchema = z.enum(["support_lead", "agent", "analyst"]);
export const languageSchema = z.enum(["en", "hi", "kn"]);

export const loginInput = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export const signupInput = z.object({
  name: z.string().trim().min(2).max(160),
  email: emailSchema,
  password: passwordSchema,
  brandName: z.string().trim().min(2).max(180),
});
export const resetInput = z.object({
  token: z.string().trim().min(20).max(200),
  password: passwordSchema,
});
export const forgotInput = z.object({ email: emailSchema });
export const orgSwitchInput = z.object({ orgId: idSchema });
export const messageInput = z.object({
  body: messageSchema,
  internal: z.boolean().optional().default(false),
});
export const conversationPatchInput = z
  .object({
    lane: z
      .enum(["ai_handling", "waiting_customer", "needs_human", "resolved"])
      .optional(),
    aiPaused: z.boolean().optional(),
  })
  .refine(v => Object.keys(v).length > 0, "Provide a conversation change");
export const orderPatchInput = z
  .object({
    status: z.string().trim().min(1).max(30).optional(),
    codStatus: z.string().trim().min(1).max(30).optional(),
  })
  .refine(v => Object.keys(v).length > 0, "Provide an order change");
export const returnPatchInput = z.object({
  status: z.string().trim().min(1).max(40),
});
export const knowledgeInput = z.object({
  title: z.string().trim().min(2).max(220),
  category: z.string().trim().min(2).max(40),
  body: z.string().trim().min(5).max(50000),
  status: z.enum(["draft", "published"]).default("draft"),
});
export const knowledgeSearchInput = z.object({
  question: z.string().trim().min(2).max(1000),
});
export const agentPatchInput = z
  .object({
    displayName: z.string().trim().min(2).max(120).optional(),
    tone: z.string().trim().min(2).max(30).optional(),
    languages: z.array(languageSchema).max(3).optional(),
    skills: z
      .array(
        z.object({
          id: idSchema,
          name: z.string().max(120),
          description: z.string().max(255),
          enabled: z.boolean(),
        })
      )
      .max(30)
      .optional(),
    guardrails: z.record(z.string(), z.unknown()).optional(),
  })
  .refine(v => Object.keys(v).length > 0, "Provide an agent setting");
export const automationPatchInput = z
  .object({
    active: z.boolean().optional(),
    delayMinutes: z.number().int().min(0).max(10080).optional(),
    template: z.string().trim().min(1).max(5000).optional(),
  })
  .refine(v => Object.keys(v).length > 0, "Provide an automation change");
export const orgPatchInput = z
  .object({
    name: z.string().trim().min(2).max(180).optional(),
    aiEnabled: z.boolean().optional(),
    category: z.string().trim().min(2).max(80).optional(),
    onboardingCompletedAt: z.string().datetime().nullable().optional(),
  })
  .refine(v => Object.keys(v).length > 0, "Provide an organisation change");
export const connectionPatchInput = z.object({
  status: z.enum(["connected_simulated", "disconnected"]),
});
export const inviteInput = z.object({ email: emailSchema, role: roleSchema });
export const publicChatInput = z.object({
  message: messageSchema,
  customerId: idSchema.optional(),
  conversationId: idSchema.optional(),
  language: languageSchema.optional(),
  channel: z.enum(["whatsapp", "instagram", "web"]).optional(),
  visitorToken: z.string().max(200).optional(),
});
export const demoEventInput = z.object({
  type: z.enum(["cod", "ndr", "cart", "delivered"]),
});
export const disputeInput = z.object({
  note: z.string().trim().min(3).max(1000),
});

export type LoginInput = z.infer<typeof loginInput>;
export type SignupInput = z.infer<typeof signupInput>;
export type PublicChatInput = z.infer<typeof publicChatInput>;
