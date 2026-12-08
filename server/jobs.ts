/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import cron from "node-cron";
import { createHash } from "node:crypto";
import pino from "pino";
import { withTransaction } from "./db";
import {
  normalizeResolutionOutcome,
  resolutionDecision,
  verificationEvidence,
} from "./resolution";

const logger = pino({ name: "uttara-jobs" });
let running = false;

/** Remove expired credentials and keep durable append-only tables bounded. */
export async function cleanupRetention() {
  await withTransaction(async connection => {
    await connection.execute(
      "DELETE FROM uttara_sessions WHERE expires_at<=UTC_TIMESTAMP()"
    );
    await connection.execute(
      "DELETE FROM uttara_password_reset_tokens WHERE expires_at<=UTC_TIMESTAMP() OR used_at IS NOT NULL"
    );
    await connection.execute(
      "DELETE FROM uttara_invitations WHERE expires_at<=UTC_TIMESTAMP() OR accepted_at IS NOT NULL"
    );
    // Keep recent sessions per account even when a client signs in repeatedly.
    await connection.execute(
      `DELETE s FROM uttara_sessions s LEFT JOIN (SELECT id,user_id FROM (SELECT id,user_id,ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY last_seen_at DESC,created_at DESC) AS session_rank FROM uttara_sessions) ranked WHERE session_rank<=5) retained ON retained.id=s.id WHERE retained.id IS NULL`
    );
    // Empty public conversations are not useful retention and can otherwise be created forever.
    await connection.execute(
      `DELETE c FROM uttara_conversations c LEFT JOIN uttara_messages m ON m.conversation_id=c.id WHERE m.id IS NULL AND c.created_at<DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 HOUR)`
    );
    // Activity is an audit trail, but not an unbounded event log.
    await connection.execute(
      `DELETE a FROM uttara_activity a LEFT JOIN (SELECT id,org_id FROM (SELECT id,org_id,ROW_NUMBER() OVER (PARTITION BY org_id ORDER BY created_at DESC) AS activity_rank FROM uttara_activity) ranked WHERE activity_rank<=250) retained ON retained.id=a.id WHERE retained.id IS NULL`
    );
  });
}

export async function meterResolutions() {
  if (running) return;
  running = true;
  try {
    await cleanupRetention();
    await withTransaction(async connection => {
      const [lock]: any = await connection.query(
        "SELECT GET_LOCK('uttara-resolution-meter',0) acquired"
      );
      if (!lock[0]?.acquired) return;
      try {
        const [rows]: any = await connection.query(`SELECT c.*,u.name customer_name,o.resolution_rate_paise,
    EXISTS(SELECT 1 FROM uttara_messages m WHERE m.conversation_id=c.id AND m.org_id=c.org_id AND m.author_type='human') has_human,
    EXISTS(SELECT 1 FROM uttara_messages m WHERE m.conversation_id=c.id AND m.org_id=c.org_id AND m.kb_source IS NOT NULL) has_source
    FROM uttara_conversations c JOIN uttara_customers u ON u.id=c.customer_id AND u.org_id=c.org_id JOIN uttara_organizations o ON o.id=c.org_id LIMIT 10000`);
        for (const c of rows) {
          const rawOutcome = c.outcome ?? null;
          const outcome =
            rawOutcome === "product_question" && !c.has_source
              ? null
              : normalizeResolutionOutcome(rawOutcome);
          const d = resolutionDecision({
            outcome,
            lane: c.lane,
            handledBy: c.handled_by,
            hasHumanMessage: Boolean(c.has_human),
            lastMessageAt: new Date(c.last_message_at),
            confirmed: c.intent === "thanks",
            reopened: c.lane !== "resolved",
          });
          const evidence = verificationEvidence(rawOutcome);
          const reason = evidence
            ? `${d.reason} Verification evidence: customer ${evidence}.`
            : d.reason;
          const [existing]: any = await connection.query(
            "SELECT id,disputed FROM uttara_resolutions WHERE org_id=? AND conversation_id=? FOR UPDATE",
            [c.org_id, c.id]
          );
          if (existing.length) {
            for (const row of existing)
              if (!row.disputed)
                await connection.execute(
                  "UPDATE uttara_resolutions SET billable=?,reason=?,outcome=? WHERE id=? AND org_id=?",
                  [d.billable, reason, outcome, row.id, c.org_id]
                );
          } else if (d.billable) {
            const rid = `res-${createHash("sha256")
              .update(c.id)
              .digest("hex")
              .slice(0, 32)}`;
            await connection.execute(
              "INSERT INTO uttara_resolutions (id,org_id,conversation_id,customer_name,outcome,reason,date,billable,disputed,rate_paise) VALUES (?,?,?,?,?,?,UTC_TIMESTAMP(),1,0,?)",
              [rid, c.org_id, c.id, c.customer_name, outcome, reason, c.resolution_rate_paise]
            );
          }
        }
        logger.info({ checked: rows.length }, "Resolution eligibility checked");
      } finally {
        await connection.query("SELECT RELEASE_LOCK('uttara-resolution-meter')");
      }
    });
  } catch (error) {
    logger.error(
      { error: error instanceof Error ? error.message : "Job failed" },
      "Resolution meter failed"
    );
  } finally {
    running = false;
  }
}

export function startJobs() {
  const task = cron.schedule("*/15 * * * *", () => void meterResolutions(), {
    timezone: "Asia/Kolkata",
  });
  return () => task.stop();
}
