import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanReviewText } from "../../src/reviews/clean.js";
import { excerpt } from "../../scripts/build-reviews-page.mjs";

test("review text keeps the reviewer's words and drops quotes, code and markup", () => {
  const body = [
    "> Could you add a test?",
    "Thanks @atishay-kasliwal! **Looks good** to me :tada:",
    "",
    "```python",
    "assert x == 1",
    "```",
    "See [the docs](https://example.com/docs) and `pytest -k foo`.",
    "![screenshot](https://example.com/a.png)",
    "<!-- hidden -->",
    "https://github.com/org/repo/pull/1",
  ].join("\r\n");
  assert.equal(cleanReviewText(body), "Thanks @atishay-kasliwal! Looks good to me 🎉\nSee the docs and pytest -k foo.");
});

test("a body with nothing readable left is empty", () => {
  assert.equal(cleanReviewText("> quoted only\n```\ncode\n```\nhttps://example.com"), "");
  assert.equal(cleanReviewText(":shipit:"), "");
});

test("long reviews are cut at a word with an ellipsis, short ones are left alone", () => {
  assert.equal(excerpt("LGTM"), "LGTM");
  const cut = excerpt("word ".repeat(100).trim(), 40);
  assert.ok(cut.length <= 40, cut);
  assert.match(cut, /^(word )*word…$/);
});
