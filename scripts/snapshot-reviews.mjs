#!/usr/bin/env node
// Writes src/reviews/reviews.json, the data behind /reviews/: every positive code review comment
// other people left on Atishay's work, from the GitHub feedback in production D1.
//
//   npm run reviews:snapshot
//
// Run it after `npm run github:feedback:import -- <file.csv> --remote`, then commit the JSON.
// Only public repositories are kept (gh_repositories.visibility): the feedback table also holds
// text from private ones, and this file is committed and published.
//
// The feedback covers every thread he took part in, so a positive comment is often a maintainer
// thanking someone else. A comment is kept when it is on a pull request or issue he opened, or
// mentions him, and is dropped when the first person it @-mentions is someone else (it is
// talking to them). Who opened each thread
// comes from the GitHub API (GITHUB_TOKEN or `gh auth token`), cached in .wrangler/github-feedback/.
// Bots (including accounts named ...bot), his own replies, thread descriptions and approvals with
// nothing written are left out. Quoted lines, code blocks and markdown are stripped.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanReviewText } from "../src/reviews/clean.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/reviews/reviews.json");
const CACHE = path.join(ROOT, ".wrangler/github-feedback/thread-authors.json");
const ME = "atishay-kasliwal";

const SQL = `SELECT f.url, f.thread_url, f.repository, f.author_login AS author, f.feedback_type AS type, f.body, f.created_at AS date, t.title AS thread
FROM gh_feedback f
JOIN gh_repositories r ON r.full_name = f.repository
LEFT JOIN gh_threads t ON t.url = f.thread_url
WHERE r.visibility = 'public' AND f.is_own = 0 AND f.attribution = 'Human' AND f.is_thread_description = 0
  AND f.sentiment = 'Positive' AND TRIM(COALESCE(f.body, '')) <> ''
ORDER BY f.created_at DESC`;

const raw = execFileSync("npx", ["wrangler", "d1", "execute", "photography", "--remote", "--json", "--command", SQL], {
  cwd: ROOT,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
  stdio: ["ignore", "pipe", "inherit"],
});
const rows = JSON.parse(raw)[0].results;

const token = process.env.GITHUB_TOKEN || execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
const authors = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
// Pull requests are issues to the REST API, so one endpoint answers both. Discussions are left
// unknown and kept only when they mention him.
async function threadAuthor(threadUrl) {
  if (threadUrl in authors) return authors[threadUrl];
  const match = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:pull|issues)\/(\d+)/.exec(threadUrl);
  if (!match) return (authors[threadUrl] = null);
  const response = await fetch(`https://api.github.com/repos/${match[1]}/issues/${match[2]}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "reviews-snapshot" },
  });
  if (response.status === 404 || response.status === 410) return (authors[threadUrl] = null);
  if (!response.ok) throw new Error(`GitHub ${threadUrl}: ${response.status}`);
  return (authors[threadUrl] = (await response.json()).user?.login ?? null);
}

const isBot = login => /\[bot\]$|bot$/i.test(login);
const mentionsOf = text => [...text.matchAll(/(?:^|[^\w`])@([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)/g)].map(m => m[1].toLowerCase());
const threadUrls = [...new Set(rows.map(row => row.thread_url))];
for (let i = 0; i < threadUrls.length; i += 8) await Promise.all(threadUrls.slice(i, i + 8).map(threadAuthor));
fs.mkdirSync(path.dirname(CACHE), { recursive: true });
fs.writeFileSync(CACHE, `${JSON.stringify(authors, null, 2)}\n`);

const reviews = [];
const dropped = { bot: 0, empty: 0, notAboutHim: 0, toSomeoneElse: 0 };
for (const row of rows) {
  if (isBot(row.author)) { dropped.bot++; continue; }
  const text = cleanReviewText(row.body);
  if (!text) { dropped.empty++; continue; }
  const mentions = mentionsOf(row.body);
  const mentionsMe = mentions.includes(ME);
  if (!mentionsMe && authors[row.thread_url]?.toLowerCase() !== ME) { dropped.notAboutHim++; continue; }
  const addressed = mentions.find(m => m !== row.author.toLowerCase());
  if (addressed && addressed !== ME) { dropped.toSomeoneElse++; continue; }
  reviews.push({ author: row.author, repository: row.repository, url: row.url, type: row.type, date: row.date, thread: row.thread || null, text });
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const snapshot = { source: "GitHub code review on Atishay Kasliwal's pull requests and issues, public repositories only", snapshotAt: new Date().toISOString(), reviews };
fs.writeFileSync(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);

const people = new Set(reviews.map(r => r.author)).size;
const repos = new Set(reviews.map(r => r.repository)).size;
console.log(`${reviews.length} reviews from ${people} people in ${repos} public repositories.`);
console.log(`Left out of ${rows.length}: ${dropped.notAboutHim} on other people's threads, ${dropped.toSomeoneElse} addressed to someone else, ${dropped.bot} from bots, ${dropped.empty} empty once cleaned.`);
console.log(`Written to ${path.relative(process.cwd(), OUT)}`);
