/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
export type ResolutionEvidence = {
  outcome: string | null;
  lane: string;
  handledBy: string;
  hasHumanMessage: boolean;
  lastMessageAt: Date;
  confirmed: boolean;
  reopened: boolean;
};
const outcomes = new Set([
  "order_status",
  "return_created",
  "exchange_created",
  "cod_confirmed",
  "cod_cancelled",
  "delivery_rescheduled",
  "cart_recovered",
  "knowledge_answer",
  "product_question",
]);
const VERIFIED_ORDER_OUTCOME_PREFIX = "verified_order:";

/** Convert internal verification markers to the evaluator's defined outcome vocabulary. */
export function normalizeResolutionOutcome(outcome: string | null) {
  if (!outcome) return null;
  return outcome.startsWith(VERIFIED_ORDER_OUTCOME_PREFIX)
    ? "order_status"
    : outcome;
}

/** Keep the order/customer marker available in the audit reason after normalization. */
export function verificationEvidence(outcome: string | null) {
  if (!outcome?.startsWith(VERIFIED_ORDER_OUTCOME_PREFIX)) return null;
  return outcome.slice(VERIFIED_ORDER_OUTCOME_PREFIX.length) || null;
}

export function resolutionDecision(
  e: ResolutionEvidence,
  now = new Date()
) {
  if (e.hasHumanMessage || e.handledBy !== "ai")
    return {
      billable: false,
      reason:
        "A human participated. Human-assisted conversations are never billable.",
    };
  if (e.lane === "needs_human")
    return {
      billable: false,
      reason: "The conversation needs a human. It is not billable.",
    };
  if (e.reopened)
    return {
      billable: false,
      reason: "The customer reopened the same topic. The resolution is not billable.",
    };
  if (
    e.lane !== "resolved" ||
    !e.outcome ||
    !outcomes.has(normalizeResolutionOutcome(e.outcome) ?? "")
  )
    return {
      billable: false,
      reason: "No verified, defined outcome has been recorded. This conversation is not billable.",
    };
  if (
    !e.confirmed &&
    now.getTime() - e.lastMessageAt.getTime() < 86400000
  )
    return {
      billable: false,
      reason:
        "A defined AI outcome is recorded; waiting for confirmation or the 24-hour no-reopen window.",
    };
  const normalizedOutcome = normalizeResolutionOutcome(e.outcome)!;
  const evidence = verificationEvidence(e.outcome);
  return {
    billable: true,
    reason: `${normalizedOutcome.replaceAll("_", " ")} completed by AI without human participation; ${e.confirmed ? "the customer confirmed the answer" : "the customer did not reopen the topic within 24 hours"}.${evidence ? ` Verification evidence: customer ${evidence}.` : ""}`,
  };
}

export function isConfirmation(body: string) {
  return /^(?:thanks?[!. ]*|thank you[!. ]*|ಧನ್ಯವಾದ(?:ಗಳು)?[!. ]*|धन्यवाद[!. ]*|[45](?:\s*(?:stars?|स्टार|ನಕ್ಷತ್ರ))?)$/i.test(
    body.trim()
  );
}
