import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, REASONS } from "../../src/github-feedback-core/classify.js";

test("descriptions are context, and a review's state decides before its wording", () => {
  assert.deepEqual(classify({ feedbackType: "pull_request_description", body: "Thanks! Fixes the blocker." }), { sentiment: "Neutral", reason: REASONS.description });
  assert.deepEqual(classify({ feedbackType: "review", reviewState: "APPROVED", body: "" }), { sentiment: "Positive", reason: REASONS.approved });
  assert.deepEqual(classify({ feedbackType: "review", reviewState: "CHANGES_REQUESTED", body: "Thanks, one fix." }), { sentiment: "Negative", reason: REASONS.changesRequested });
});

test("critical wording outranks thanks; thanks and approval words are Positive; the rest is Neutral", () => {
  assert.deepEqual(classify({ feedbackType: "comment", body: "Thanks, but this is a blocker for 1.2." }), { sentiment: "Negative", reason: "Critical or corrective wording: blocker" });
  assert.equal(classify({ feedbackType: "review_comment", body: "LGTM" }).sentiment, "Positive");
  assert.equal(classify({ feedbackType: "review", reviewState: "COMMENTED", body: "Thank you for the careful test." }).sentiment, "Positive");
  assert.deepEqual(classify({ feedbackType: "comment", body: "Moved it to validate.go in 330ce11." }), { sentiment: "Neutral", reason: REASONS.neutral });
});

test("quoted lines are someone else's words and don't count", () => {
  assert.equal(classify({ feedbackType: "comment", body: "> Thanks for checking it!\nRebased on main." }).sentiment, "Neutral");
  assert.equal(classify({ feedbackType: "comment", body: "> this is spam\nNo, it's a real report." }).sentiment, "Neutral");
});
