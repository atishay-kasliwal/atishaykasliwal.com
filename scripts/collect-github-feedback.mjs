#!/usr/bin/env node
// Collects GitHub collaboration feedback into the CSV that github:feedback:import reads: every
// issue and pull request thread you took part in, and every description, comment, review and
// inline review comment written in it during the period, by anyone (your own entries included
// and marked, as in the November 2026 dataset). Sentiment is the automated suggestion from
// src/github-feedback-core/classify.js; corrections made in Admin survive re-imports.
//
//   npm run github:feedback:collect -- --since 2026-11-19
//   npm run github:feedback:collect -- --since 2026-11-19 --until 2026-12-08 --out file.csv
//
// Writes .wrangler/github-feedback/collected-<since>-<until>.csv (dates, with the UTC time unless
// it is midnight) and collection_notes.json beside it (the period), both git-ignored: the text can
// come from private repositories. Then:
//
//   npm run github:feedback:import -- <file.csv> --dry-run    check it
//   npm run github:feedback:import -- <file.csv> --remote     load it into production D1
//
// Entries are matched by URL, so overlapping periods are safe. Discussions aren't collected
// (the REST search doesn't return them); there was one in the November dataset.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { stringifyCsv } from "../src/github-feedback-core/csv.js";
import { CSV_COLUMNS, FEEDBACK_TYPES, isBotLogin } from "../src/github-feedback-core/records.js";
import { classify } from "../src/github-feedback-core/classify.js";

const WORK_DIR = path.resolve(".wrangler/github-feedback");

function parseArgs(argv) {
  const args = { since: null, until: new Date().toISOString().replace(/\.\d+Z$/, "Z"), out: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--since") args.since = argv[++i];
    else if (arg === "--until") args.until = argv[++i];
    else if (arg === "--out") args.out = argv[++i];
    else throw new Error(`unknown argument ${arg}`);
  }
  const iso = value => {
    const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? `${value}T00:00:00Z` : value);
    if (Number.isNaN(date.getTime())) throw new Error(`not a date: ${value}`);
    return date.toISOString().replace(/\.\d+Z$/, "Z");
  };
  if (!args.since) throw new Error("usage: collect-github-feedback.mjs --since <date> [--until <date>] [--out file.csv]");
  return { ...args, since: iso(args.since), until: iso(args.until) };
}

function githubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
  } catch {
    throw new Error("set GITHUB_TOKEN or sign in with `gh auth login`");
  }
}

const token = githubToken();
async function github(apiPath) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(apiPath.startsWith("https://") ? apiPath : `https://api.github.com/${apiPath}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "github-feedback-collect" },
    });
    // Secondary rate limits (the search API allows 30 requests a minute): wait and retry.
    if ((response.status === 403 || response.status === 429) && attempt < 5) {
      const wait = Number(response.headers.get("retry-after") ?? 0) * 1000 || 20_000 * (attempt + 1);
      console.log(`  rate limited, waiting ${Math.round(wait / 1000)}s…`);
      await new Promise(resolve => setTimeout(resolve, wait));
      continue;
    }
    if (response.status === 404 || response.status === 410) return { data: null, next: null };
    if (!response.ok) throw new Error(`GitHub ${apiPath}: ${response.status} ${await response.text()}`);
    const next = /<([^>]+)>;\s*rel="next"/.exec(response.headers.get("link") ?? "")?.[1] ?? null;
    return { data: await response.json(), next };
  }
}
async function all(apiPath) {
  const items = [];
  for (let url = apiPath; url; ) {
    const { data, next } = await github(url);
    if (!data) break;
    items.push(...(Array.isArray(data) ? data : data.items));
    url = next;
  }
  return items;
}

async function mapLimit(items, limit, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: limit }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

const args = parseArgs(process.argv.slice(2));
const { data: me } = await github("user");
const login = me.login;
const inPeriod = at => Boolean(at) && at >= args.since && at < args.until;

// Search returns at most 1,000 results per query, so a busy period is split in halves until each
// part fits.
async function threadsBetween(from, to) {
  const q = `involves:${login} updated:${from}..${to}`;
  const { data } = await github(`search/issues?q=${encodeURIComponent(q)}&per_page=1`);
  if (data.total_count > 1000) {
    const middle = new Date((Date.parse(from) + Date.parse(to)) / 2).toISOString().replace(/\.\d+Z$/, "Z");
    return [...(await threadsBetween(from, middle)), ...(await threadsBetween(middle, to))];
  }
  return all(`search/issues?q=${encodeURIComponent(q)}&per_page=100`);
}
const found = await threadsBetween(args.since, args.until);
const threads = [...new Map(found.map(item => [item.html_url, item])).values()];
console.log(`${threads.length} threads with activity between ${args.since} and ${args.until}.`);

const rows = [];
const row = ({ thread, type, user, createdAt, updatedAt, body, url, state = "", file = "", line = "" }) => {
  const author = user?.login ?? "ghost";
  // Copilot and some apps are bots without "[bot]" in the login; GitHub marks them as type Bot.
  const bot = isBotLogin(author) || user?.type === "Bot";
  const reviewState = type === "review" ? state : null;
  const { sentiment, reason } = classify({ feedbackType: type, reviewState, body });
  rows.push({
    Sentiment: sentiment,
    "Date (UTC)": createdAt,
    Repository: thread.repository,
    "Repository owner": thread.repository.split("/")[0],
    Type: FEEDBACK_TYPES[type],
    Author: author,
    Accountability: bot ? "Organization" : "Human",
    "Your own entry": author.toLowerCase() === login.toLowerCase() ? "Yes" : "No",
    "Review state": state,
    "Thread title": thread.title,
    Feedback: body ?? "",
    URL: url,
    "Thread URL": thread.url,
    File: file,
    Line: line,
    "Updated (UTC)": updatedAt && updatedAt !== createdAt ? updatedAt : "",
    "Base sentiment": sentiment,
    "Sentiment reason": reason,
  });
};

let done = 0;
await mapLimit(threads, 6, async item => {
  const isPull = Boolean(item.pull_request);
  const repository = item.repository_url.replace("https://api.github.com/repos/", "");
  const thread = { repository, title: item.title, url: item.html_url };
  const base = `repos/${repository}`;

  if (inPeriod(item.created_at)) {
    row({
      thread,
      type: isPull ? "pull_request_description" : "issue_description",
      user: item.user,
      createdAt: item.created_at,
      updatedAt: null,
      body: item.body,
      url: item.html_url,
      state: item.state,
    });
  }
  for (const comment of await all(`${base}/issues/${item.number}/comments?since=${args.since}&per_page=100`)) {
    if (!inPeriod(comment.created_at)) continue;
    row({ thread, type: "comment", user: comment.user, createdAt: comment.created_at, updatedAt: comment.updated_at, body: comment.body, url: comment.html_url });
  }
  if (isPull) {
    for (const review of await all(`${base}/pulls/${item.number}/reviews?per_page=100`)) {
      if (review.state === "PENDING" || !inPeriod(review.submitted_at)) continue;
      row({ thread, type: "review", user: review.user, createdAt: review.submitted_at, updatedAt: null, body: review.body, url: review.html_url, state: review.state });
    }
    for (const comment of await all(`${base}/pulls/${item.number}/comments?since=${args.since}&per_page=100`)) {
      if (!inPeriod(comment.created_at)) continue;
      row({
        thread,
        type: "review_comment",
        user: comment.user,
        createdAt: comment.created_at,
        updatedAt: comment.updated_at,
        body: comment.body,
        url: comment.html_url,
        file: comment.path ?? "",
        line: comment.line ?? comment.original_line ?? "",
      });
    }
  }
  if (++done % 25 === 0) console.log(`  ${done}/${threads.length} threads read`);
});

rows.sort((a, b) => a["Date (UTC)"].localeCompare(b["Date (UTC)"]) || a.URL.localeCompare(b.URL));
// The date, plus the UTC hour and minute unless it is midnight, so two runs on one day keep separate files.
const stamp = value => (value.endsWith("T00:00:00Z") ? value.slice(0, 10) : value.slice(0, 16).replace("T", "-").replace(":", ""));
const out = path.resolve(args.out ?? path.join(WORK_DIR, `collected-${stamp(args.since)}-${stamp(args.until)}.csv`));
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, stringifyCsv(CSV_COLUMNS, rows));
writeFileSync(path.join(path.dirname(out), "collection_notes.json"), `${JSON.stringify({ start: args.since, end: args.until, account: login, collectedAt: new Date().toISOString(), threads: threads.length }, null, 2)}\n`);

const count = (filter, label) => `${rows.filter(filter).length} ${label}`;
const fromOthers = r => r["Your own entry"] === "No" && r.Accountability === "Human";
console.log(`${rows.length} entries: ${[
  count(r => r.Type === FEEDBACK_TYPES.comment, "comments"),
  count(r => r.Type === FEEDBACK_TYPES.review, "reviews"),
  count(r => r.Type === FEEDBACK_TYPES.review_comment, "inline review comments"),
  count(r => r.Type.endsWith("description"), "descriptions"),
].join(", ")}.`);
console.log(`From other people (not bots, not you): ${rows.filter(fromOthers).length}; of those Positive: ${rows.filter(r => fromOthers(r) && r.Sentiment === "Positive").length}.`);
console.log(`Written to ${path.relative(process.cwd(), out)}`);
