// The automated sentiment suggestion for one feedback entry, with its reason, in the same rules
// and wording as the November 2026 dataset: thread descriptions are context, a review's state
// decides first, then critical wording, then explicit thanks or approval. Anything else is
// Neutral. Quoted lines ("> …") are someone else's words and are ignored. It is a suggestion:
// corrections made in Admin are kept on every re-import.

export const REASONS = {
  description: "Thread description provides context; classified as Neutral.",
  approved: "GitHub review approval.",
  changesRequested: "GitHub review explicitly requests changes; assessment of the contribution, not the person.",
  positive: "Explicit thanks, praise, acceptance, or positive confirmation.",
  neutral: "No explicit positive or negative signal; classified as Neutral.",
  critical: phrase => `Critical or corrective wording: ${phrase}`,
};

const CRITICAL = /\b(blocking issue|blocker|does not cover|doesn't cover|fails? the test|needs? to be fixed|we won't merge|spam)\b/i;
const POSITIVE =
  /\b(thanks|thank you|lgtm|looks good|looks great|great|awesome|excellent|perfect|appreciated?|well done|good catch|love (it|this))\b|:\+1:|👍|🎉|🙏/i;

const unquoted = body =>
  String(body ?? "")
    .split("\n")
    .filter(line => !/^\s*>/.test(line))
    .join("\n");

export function classify({ feedbackType, reviewState, body }) {
  if (/_description$/.test(feedbackType)) return { sentiment: "Neutral", reason: REASONS.description };
  if (feedbackType === "review" && reviewState === "APPROVED") return { sentiment: "Positive", reason: REASONS.approved };
  if (feedbackType === "review" && reviewState === "CHANGES_REQUESTED") return { sentiment: "Negative", reason: REASONS.changesRequested };
  const text = unquoted(body);
  const critical = CRITICAL.exec(text);
  if (critical) return { sentiment: "Negative", reason: REASONS.critical(critical[1]) };
  if (POSITIVE.test(text)) return { sentiment: "Positive", reason: REASONS.positive };
  return { sentiment: "Neutral", reason: REASONS.neutral };
}
