// Renders /open-source/ from the GitHub snapshot (src/profile/open-source-contributions.json) and
// the hand-written context in src/open-source/catalog.js:
//   open-source/index.html        the page: headline and every pull request as static HTML, with
//                                 the same data inlined as JSON for the Atlas to draw from
//   public/api/open-source.json   the same work for agents, projects ranked by merged pull requests
// Runs from buildGenerated() on every dev start and build, like the profile page. Both outputs are
// generated and not committed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://atishaykasliwal.com";
const PAGE = `${SITE}/open-source/`;
const PERSON = `${SITE}/#person`;
const TEXT_ARROW = "↗︎";

const escape = (value = "") =>
  String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function load(stamp) {
  const at = file => `${pathToFileURL(path.join(ROOT, file)).href}?t=${stamp}`;
  const [model, icons, catalog] = await Promise.all([import(at("src/open-source/model.js")), import(at("src/open-source/icons.js")), import(at("src/open-source/catalog.js"))]);
  return { ...model, ...icons, ...catalog };
}

function render(m, lib) {
  const { STATE_ICON, STATE_LABEL, HEADLINE, headlineSub, fmtDate, fmtDay, listOf, plural } = lib;
  const t = m.totals;
  const day = m.verifiedAt.toISOString().slice(0, 10);

  // The same line the Atlas shows once it has drawn every pull request.
  const mergedBy = new Map();
  for (const pr of m.prs) if (pr.state === "merged") mergedBy.set(pr.repo, (mergedBy.get(pr.repo) ?? 0) + 1);
  const top = [...mergedBy].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => m.repoById[id].name);
  const sub = headlineSub({ merged: t.merged, reposMerged: mergedBy.size, top, open: t.open });

  const ranked = m.repos.filter(repo => repo.merged);
  const title = "Open Source Contributions - Atishay Kasliwal";
  const description = `${t.merged} merged pull requests in ${t.reposMerged} open source repositories, including ${listOf(ranked.slice(0, 4).map(r => r.name))}. Every project and pull request, mapped and linked.`;

  const glyph = (state, size = 12) =>
    `<svg class="oc ${state}" width="${size}" height="${size}" viewBox="0 0 16 16" role="img" aria-label="${STATE_LABEL[state]}"><path d="${STATE_ICON[state]}"/></svg>`;
  const logo = (repo, size) =>
    repo.logo
      ? `<img class="logo" src="${repo.logo}" width="${size}" height="${size}" alt="" loading="lazy" decoding="async" />`
      : `<span class="logo mono" style="width:${size}px;height:${size}px;font-size:${size / 2}px" aria-hidden="true">${escape(repo.org[0].toUpperCase())}</span>`;
  const counts = repo =>
    ["merged", "open", "closed"].filter(state => repo[state]).map(state => `<span>${glyph(state)} ${repo[state]}</span>`).join("");

  const prRow = (pr, i, lead) => `<li class="${pr.state}"><a href="${escape(pr.url)}" target="_blank" rel="noreferrer">
                  <span class="n">${String(i + 1).padStart(2, "0")}</span>${glyph(pr.state)}
                  <span class="t">${pr.scope ? `<em>${escape(pr.scope)}</em>` : ""}${escape(pr.title)}${pr === lead ? `<em class="tag">lead</em>` : ""}${pr.issues.length ? `<em class="tag">closes #${pr.issues.join(", #")}</em>` : ""}</span>
                  <span class="d"><time datetime="${pr.date.toISOString()}">${fmtDay(pr.date)}</time> ↗</span></a></li>`;

  const repoBlock = (repo, i) => {
    const lead = repo.story && repo.prs.find(pr => pr.number === repo.story.lead);
    const link = m.links.find(l => l.source === repo.id || l.target === repo.id);
    const story = repo.story
      ? `<div class="story-columns">
              <div><h3 class="label">The problem</h3><p>${escape(repo.story.problem)}</p></div>
              <div><h3 class="label">What I changed</h3><p>${escape(repo.story.change)}</p></div>
              <div><h3 class="label">What it fixed</h3><p>${escape(repo.story.impact)}</p></div>
            </div>`
      : "";
    return `<details class="ci-repo" id="${escape(repo.id.replace("/", "--").toLowerCase())}"${i < 4 ? " open" : ""}>
          <summary>
            ${logo(repo, 18)}
            <span class="ci-name">${escape(repo.name)}</span>
            <span class="ci-org">${escape(repo.org)}</span>
            <span class="ci-desc">${escape(repo.description)}</span>
            <span class="ci-counts label">${counts(repo)}</span>
          </summary>
          <div class="oss-story">
            ${story}
            ${link ? `<p class="story-link">↔ Linked with ${escape(link.source === repo.id ? link.target : link.source)}. ${escape(link.note)}</p>` : ""}
            <ul class="pr-list">
                ${repo.prs.map((pr, n) => prRow(pr, n, lead)).join("\n                ")}
            </ul>
          </div>
        </details>`;
  };

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${PAGE}#webpage`,
        url: PAGE,
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": PERSON },
        mainEntity: { "@id": `${PAGE}#contributions` },
        breadcrumb: { "@id": `${PAGE}#breadcrumb` },
        dateModified: day,
        encoding: { "@type": "MediaObject", contentUrl: `${SITE}/api/open-source.json`, encodingFormat: "application/json" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Atishay Kasliwal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Open source", item: PAGE },
        ],
      },
      { "@type": "Person", "@id": PERSON, name: "Atishay Kasliwal", url: `${SITE}/`, sameAs: [`https://github.com/${m.login}`] },
      {
        "@type": "ItemList",
        "@id": `${PAGE}#contributions`,
        name: "Open source repositories with merged pull requests, ranked by merged work",
        numberOfItems: ranked.length,
        itemListElement: ranked.map((repo, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "SoftwareSourceCode",
            name: repo.name,
            codeRepository: `https://github.com/${repo.id}`,
            programmingLanguage: repo.language,
            ...(repo.description ? { description: repo.description } : {}),
            contributor: { "@id": PERSON },
            url: `${PAGE}#${repo.id.replace("/", "--").toLowerCase()}`,
          },
        })),
      },
    ],
  };

  const symbols = Object.entries(STATE_ICON).map(([state, d]) => `<symbol id="oc-${state}" viewBox="0 0 16 16"><path d="${d}"/></symbol>`).join("");
  const inline = JSON.stringify(m.data).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#000000" />
    <title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}" />
    <meta name="author" content="Atishay Kasliwal" />
    <link rel="canonical" href="${PAGE}" />
    <link rel="alternate" type="application/json" href="/api/open-source.json" title="Atishay Kasliwal: open source contributions as JSON" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Atishay Kasliwal" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:url" content="${PAGE}" />
    <meta property="og:image" content="${SITE}/open-source/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="A map of every open source project Atishay Kasliwal has sent pull requests to" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escape(title)}" />
    <meta name="twitter:description" content="${escape(description)}" />
    <meta name="twitter:image" content="${SITE}/open-source/og.jpg" />
    <script type="application/ld+json">
${JSON.stringify(graph, null, 2)}
    </script>
    <script type="module" src="/src/open-source-page.js"></script>
    <!-- Without JavaScript there is no map, so the space held for it closes up. -->
    <noscript><style>.atlas { height: auto !important; min-height: 0 !important; } .atlas::before { display: none; } .at-head { position: relative !important; left: auto !important; top: auto !important; width: auto !important; max-width: 620px; padding: 28px var(--gutter) 0; }</style></noscript>
  </head>
  <body class="oss">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${symbols}<clipPath id="logo-clip" clipPathUnits="objectBoundingBox"><circle cx="0.5" cy="0.5" r="0.5"/></clipPath></defs></svg>
    <div class="wrap">
      <nav class="topbar" aria-label="Site">
        <a href="/"><span aria-hidden="true">←</span> Home</a>
        <span>Open source</span>
        <a href="/Atishay-Kasliwal-Resume.pdf">Résumé <b aria-hidden="true">${TEXT_ARROW}</b></a>
      </nav>
    </div>

    <main>
      <div id="atlas-root">
        <section class="atlas" aria-label="Open source map">
          <header class="at-head">
            <p class="eyebrow">Open source</p>
            <h1>${escape(HEADLINE)}</h1>
            <p class="at-sub">${escape(sub)}</p>
            <div class="legend label"><span>${glyph("merged")} Merged</span><span>${glyph("open")} Open</span><span>${glyph("closed")} Closed</span></div>
          </header>
        </section>
      </div>

      <div class="wrap">
        <section class="ci" id="all" aria-labelledby="ci-title">
          <header class="ci-head">
            <h2 id="ci-title">Every pull request</h2>
            <p>${t.merged} merged, ${t.open} open and ${t.closed} closed, grouped by project. Each one links to the pull request on GitHub. Counts are as GitHub reported them on <time datetime="${m.verifiedAt.toISOString()}">${fmtDate(m.verifiedAt)}</time>${t.reviews ? `, alongside ${plural(t.reviews, "review")} of other people's pull requests` : ""}. <a href="/api/open-source.json">As JSON <b aria-hidden="true">${TEXT_ARROW}</b></a></p>
          </header>
          <div class="ci-list">
        ${m.repos.map(repoBlock).join("\n        ")}
          </div>
        </section>
      </div>
    </main>

    <div class="wrap">
      <footer class="site-footer">
        <span>© ${new Date().getFullYear()} Atishay Kasliwal</span>
        <a href="/">atishaykasliwal.com <b aria-hidden="true">${TEXT_ARROW}</b></a>
      </footer>
    </div>
    <script type="application/json" id="open-source-data">${inline}</script>
  </body>
</html>
`;
}

// The same work for agents: projects ranked by merged pull requests, each with its story.
function api(m, lib) {
  const field = Object.fromEntries(lib.DOMAINS.map(d => [d.id, d.label]));
  return {
    source: "GitHub GraphQL API, pull requests by atishay-kasliwal to repositories he does not own",
    verifiedAt: m.verifiedAt.toISOString(),
    page: PAGE,
    totals: { pullRequests: m.totals.prs, merged: m.totals.merged, open: m.totals.open, closed: m.totals.closed, repositories: m.totals.repos, repositoriesWithMergedWork: m.totals.reposMerged, reviewsGiven: m.totals.reviews },
    projects: m.repos.map(repo => ({
      rank: repo.rank,
      repository: repo.id,
      url: `https://github.com/${repo.id}`,
      language: repo.language,
      field: field[repo.domain],
      description: repo.description || null,
      merged: repo.merged,
      open: repo.open,
      closed: repo.closed,
      story: repo.story ? { problem: repo.story.problem, change: repo.story.change, impact: repo.story.impact } : null,
      pullRequests: repo.prs.map(pr => ({ number: pr.number, title: pr.rawTitle, url: pr.url, state: pr.state, createdAt: pr.created.toISOString(), ...(pr.state === "merged" ? { mergedAt: pr.date.toISOString() } : {}) })),
    })),
  };
}

export async function buildOpenSourcePage() {
  const lib = await load(Date.now());
  const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, "src/profile/open-source-contributions.json"), "utf8"));
  const logos = fs.readdirSync(path.join(ROOT, "public/open-source/logos")).filter(f => f.endsWith(".webp")).map(f => f.slice(0, -5));
  const data = lib.pageData(snapshot, logos);
  const model = { ...lib.buildModel(data), data };

  const outDir = path.join(ROOT, "open-source");
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, "index.html");
  fs.writeFileSync(file, render(model, lib));

  const apiDir = path.join(ROOT, "public/api");
  fs.mkdirSync(apiDir, { recursive: true });
  fs.writeFileSync(path.join(apiDir, "open-source.json"), `${JSON.stringify(api(model, lib))}\n`);

  const sitemap = `  <url>\n    <loc>${PAGE}</loc>\n    <lastmod>${model.verifiedAt.toISOString().slice(0, 10)}</lastmod>\n  </url>`;
  return { inputs: { "open-source/index": file }, sitemap, model };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { model } = await buildOpenSourcePage();
  console.log(`Built /open-source/ and /api/open-source.json: ${model.totals.prs} pull requests in ${model.totals.repos} repositories.`);
}
