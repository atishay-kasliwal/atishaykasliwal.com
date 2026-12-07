// The one model behind /open-source/. scripts/build-open-source-page.mjs builds it in Node to write
// the static page, and src/open-source-page.js builds it again in the browser from the same JSON
// (inlined in the page) to draw the Atlas, so the map and the plain list can never disagree.
import { DOMAINS, LINKS, REPOS, STORIES } from "./catalog.js";

const KIND = { feat: "feature", fix: "fix", bug: "fix", docs: "docs", doc: "docs", test: "test", tst: "test", perf: "performance",
  chore: "maintenance", refactor: "maintenance", example: "docs", ci: "maintenance" };

// "fix(orchestration): keep an earlier attempt's output" → { scope, kind, text }
export function parseTitle(raw) {
  let title = raw.trim();
  const issues = [...title.matchAll(/#(\d+)/g)].map(m => Number(m[1]));
  title = title
    .replace(/\s*\((?:fixes\s*)?#\d+\)\s*$/i, "")
    .replace(/[.\s]*fixes\s*#\d+\.?\s*$/i, "")
    .replace(/\s*\(#\d+\)/g, "")
    .replace(/\s+in #\d+$/i, "");
  let kind = null;
  let scope = null;
  const conventional = title.match(/^([A-Za-z]+)(?:\(([^)]+)\))?!?:\s*(.+)$/);
  const bracket = title.match(/^\[([^\]]+)\]\s*(.+)$/);
  if (conventional && (KIND[conventional[1].toLowerCase()] || conventional[2])) {
    kind = KIND[conventional[1].toLowerCase()] ?? null;
    scope = conventional[2] ?? (kind ? null : conventional[1]);
    title = conventional[3];
  } else if (bracket) {
    scope = bracket[1];
    title = bracket[2];
  }
  // "lib: …", "systemd: …", "BUG: stats.rice: …": a component prefix left after the kind.
  const area = !scope && title.match(/^([a-z0-9_.-]+)\s?:\s+(.+)$/i);
  if (area) { scope = area[1]; title = area[2]; }
  if (!kind) {
    if (/^(add|allow|let|expose|show|complete|implement|support|filter|list|compare|explain one|start)/i.test(title)) kind = "feature";
    else if (/^(document|explain why|say what)/i.test(title)) kind = "docs";
    else if (/^(optimi[sz]e|speed)/i.test(title)) kind = "performance";
    else kind = "fix";
  }
  const code = /^[`\w]*[._`/]/.test(title.split(" ")[0]);
  return { text: code ? title : title.charAt(0).toUpperCase() + title.slice(1), scope, kind, issues };
}

const DAY = 864e5;
export const dayOf = date => Math.floor(date.getTime() / DAY);

// The slice of src/profile/open-source-contributions.json the page needs. `logos` lists the
// organisations with an avatar in public/open-source/logos/; the rest get a lettered disc.
export function pageData(snapshot, logos = []) {
  const repos = new Set(snapshot.pullRequests.map(pr => pr.repository));
  return {
    login: snapshot.login,
    verifiedAt: snapshot.verifiedAt,
    reviews: snapshot.reviews.length,
    languages: Object.fromEntries(Object.entries(snapshot.repositoryLanguages).filter(([repo]) => repos.has(repo))),
    logos: [...logos].sort(),
    pullRequests: snapshot.pullRequests.map(({ repository, number, title, url, state, createdAt, mergedAt }) => ({
      repository, number, title, url, state, createdAt, mergedAt,
    })),
  };
}

export function buildModel(data) {
  const logos = new Set(data.logos);
  const prs = data.pullRequests
    .map(pr => {
      const parsed = parseTitle(pr.title);
      return {
        id: `${pr.repository}#${pr.number}`,
        repo: pr.repository,
        org: pr.repository.split("/")[0],
        number: pr.number,
        rawTitle: pr.title,
        title: parsed.text,
        scope: parsed.scope,
        kind: parsed.kind,
        issues: pr.state === "merged" ? parsed.issues : [],
        url: pr.url,
        state: pr.state,
        created: new Date(pr.createdAt),
        date: new Date(pr.mergedAt ?? pr.createdAt),
      };
    })
    .sort((a, b) => a.created - b.created || a.number - b.number);

  const repoMap = new Map();
  for (const pr of prs) {
    if (!repoMap.has(pr.repo)) {
      const [domain, description] = REPOS[pr.repo] ?? ["apps", ""];
      const org = pr.org.toLowerCase();
      repoMap.set(pr.repo, {
        id: pr.repo,
        org: pr.org,
        name: pr.repo.split("/")[1],
        language: data.languages[pr.repo] ?? "Other",
        domain,
        description,
        story: STORIES[pr.repo] ?? null,
        logo: logos.has(org) ? `/open-source/logos/${org}.webp` : null,
        prs: [],
      });
    }
    repoMap.get(pr.repo).prs.push(pr);
  }

  const repos = [...repoMap.values()].map(repo => {
    const count = state => repo.prs.filter(pr => pr.state === state).length;
    return {
      ...repo,
      merged: count("merged"),
      open: count("open"),
      closed: count("closed"),
      first: repo.prs[0].created,
      last: repo.prs.reduce((max, pr) => (pr.date > max ? pr.date : max), repo.prs[0].date),
      summary: repo.story ? null : autoSummary(repo.prs),
    };
  });
  repos.sort((a, b) => b.merged - a.merged || b.prs.length - a.prs.length || a.first - b.first);
  repos.forEach((repo, index) => (repo.rank = index + 1));

  const group = key => {
    const out = new Map();
    for (const repo of repos) {
      const id = repo[key];
      if (!out.has(id)) out.set(id, { id, repos: [], prs: 0, merged: 0 });
      const entry = out.get(id);
      entry.repos.push(repo);
      entry.prs += repo.prs.length;
      entry.merged += repo.merged;
    }
    return [...out.values()].sort((a, b) => b.prs - a.prs);
  };

  const domains = DOMAINS.map(d => ({ ...d, repos: repos.filter(r => r.domain === d.id) })).filter(d => d.repos.length);
  const ids = new Set(repos.map(r => r.id));
  const links = LINKS.filter(l => ids.has(l.source) && ids.has(l.target));
  const count = state => prs.filter(pr => pr.state === state).length;

  return {
    login: data.login,
    verifiedAt: new Date(data.verifiedAt),
    prs,
    repos,
    repoById: Object.fromEntries(repos.map(r => [r.id, r])),
    orgs: group("org"),
    languages: group("language"),
    domains,
    links,
    totals: {
      prs: prs.length,
      merged: count("merged"),
      open: count("open"),
      closed: count("closed"),
      repos: repos.length,
      reposMerged: repos.filter(r => r.merged).length,
      reviews: data.reviews,
      first: prs[0].created,
      last: prs.reduce((max, pr) => (pr.date > max ? pr.date : max), prs[0].date),
    },
  };
}

function autoSummary(prs) {
  const kinds = {};
  for (const pr of prs) kinds[pr.kind] = (kinds[pr.kind] ?? 0) + 1;
  return Object.entries(kinds)
    .sort((a, b) => b[1] - a[1])
    .map(([kind, n]) => `${n} ${KIND_LABEL[kind]?.[n === 1 ? 0 : 1] ?? kind}`)
    .join(", ");
}
const KIND_LABEL = {
  fix: ["fix", "fixes"], feature: ["feature", "features"], docs: ["docs change", "docs changes"],
  test: ["test", "tests"], performance: ["performance change", "performance changes"], maintenance: ["maintenance change", "maintenance changes"],
};

// ---------- formatting ----------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmtDay = d => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
export const fmtDate = d => `${fmtDay(d)}, ${d.getUTCFullYear()}`;
export const fmtMonth = d => `${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export const fmtRange = (a, b) => {
  if (dayOf(a) === dayOf(b)) return fmtDate(a);
  if (a.getUTCFullYear() === b.getUTCFullYear()) return `${fmtDay(a)} – ${fmtDay(b)}, ${b.getUTCFullYear()}`;
  return `${fmtDate(a)} – ${fmtDate(b)}`;
};
export const STATE_LABEL = { merged: "Merged", open: "Open", closed: "Closed" };
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export const HEADLINE = "Code I’ve landed in other people’s projects";

// The headline's live line, shared by the static page and the Atlas so they read the same.
export const listOf = names => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
export function headlineSub({ merged, reposMerged, top, open }) {
  return `${merged} have merged, in ${plural(reposMerged, "repository", "repositories")}${top.length ? ` that include ${listOf(top)}` : ""}.${open ? ` ${open} more are waiting on review.` : ""}`;
}
