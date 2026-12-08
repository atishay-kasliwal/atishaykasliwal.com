// Renders /reviews/ from the committed snapshot src/reviews/reviews.json (npm run reviews:snapshot):
// every positive code review comment other people left on Atishay's pull requests and issues.
// The page is one screen tall and does not scroll; src/reviews-page.js lays the cards out in
// columns that drift. Every card is in the static HTML, so readers without JavaScript and crawlers
// get the full list. Runs from buildGenerated() on every dev start and build; reviews/ is generated
// and not committed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { siteFooter } from "./site-footer.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://atishaykasliwal.com";
const PAGE = `${SITE}/reviews/`;
const PERSON = `${SITE}/#person`;
const TEXT_ARROW = "↗︎";
// Long reviews are cut at a word boundary; the card links to the whole comment on GitHub.
const MAX_CHARS = 300;

const escape = (value = "") =>
  String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function excerpt(text, max = MAX_CHARS) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.search(/\s\S*$/);
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.\-–—]+$/, "")}…`;
}

// A fixed shuffle, so the order is mixed (not by date or project) but the same on every build.
function shuffled(items, seed = 20261208) {
  const out = [...items];
  let s = seed >>> 0;
  const random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function render(snapshot) {
  const reviews = shuffled(snapshot.reviews);
  const people = new Set(reviews.map(r => r.author)).size;
  const projects = new Set(reviews.map(r => r.repository)).size;
  const day = snapshot.snapshotAt.slice(0, 10);
  const title = "Code Reviews - Atishay Kasliwal";
  const description = `${reviews.length} comments from ${people} maintainers and reviewers on Atishay Kasliwal's open source pull requests and issues, across ${projects} projects. Each links to the comment on GitHub.`;

  const card = review => {
    const text = excerpt(review.text).split("\n").map(escape).join("<br />");
    return `<li class="rv">
          <figure>
            <blockquote><p>${text}</p></blockquote>
            <figcaption>
              <img src="https://avatars.githubusercontent.com/${escape(review.author)}?s=48" alt="" width="24" height="24" loading="lazy" decoding="async" />
              <span><b>${escape(review.author)}</b><a href="${escape(review.url)}" aria-label="${escape(`${review.author} on ${review.repository}, read on GitHub`)}">${escape(review.repository)} <span class="arrow" aria-hidden="true">${TEXT_ARROW}</span></a></span>
            </figcaption>
          </figure>
        </li>`;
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
        breadcrumb: { "@id": `${PAGE}#breadcrumb` },
        dateModified: day,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Atishay Kasliwal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Reviews", item: PAGE },
        ],
      },
      { "@type": "Person", "@id": PERSON, name: "Atishay Kasliwal", url: `${SITE}/`, sameAs: ["https://github.com/atishay-kasliwal"] },
    ],
  };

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
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="preconnect" href="https://avatars.githubusercontent.com" crossorigin />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Atishay Kasliwal" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:url" content="${PAGE}" />
    <meta property="og:image" content="${SITE}/reviews/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Columns of code review comments from open source maintainers" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escape(title)}" />
    <meta name="twitter:description" content="${escape(description)}" />
    <meta name="twitter:image" content="${SITE}/reviews/og.jpg" />
    <script type="application/ld+json">
${JSON.stringify(graph, null, 2)}
    </script>
    <script type="module" src="/src/reviews-page.js"></script>
  </head>
  <body class="rvp">
    <main class="rv-main">
      <header class="rv-bar">
        <a class="rv-home" href="/"><span aria-hidden="true">←</span> Home</a>
        <div class="rv-title">
          <h1>What people said in code review<span>.</span></h1>
          <p class="label">${reviews.length} comments · ${people} people · ${projects} projects</p>
        </div>
        <div class="rv-actions">
          <button class="rv-pause" type="button" aria-pressed="false" hidden>Pause</button>
          <a class="rv-resume" href="/Atishay-Kasliwal-Resume.pdf">Résumé <b aria-hidden="true">${TEXT_ARROW}</b></a>
        </div>
      </header>

      <ol class="rv-wall" aria-label="Code review comments">
        ${reviews.map(card).join("\n        ")}
      </ol>
      ${siteFooter()}
    </main>
  </body>
</html>
`;
}

export async function buildReviewsPage() {
  const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, "src/reviews/reviews.json"), "utf8"));
  const outDir = path.join(ROOT, "reviews");
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, "index.html");
  fs.writeFileSync(file, render(snapshot));
  const sitemap = `  <url>\n    <loc>${PAGE}</loc>\n    <lastmod>${snapshot.snapshotAt.slice(0, 10)}</lastmod>\n  </url>`;
  return { inputs: { "reviews/index": file }, sitemap, count: snapshot.reviews.length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { count } = await buildReviewsPage();
  console.log(`Built /reviews/: ${count} reviews.`);
}
