import { profileLinks } from "../src/profile-links.js";
// Renders every entry in src/experience-pages.js to experience/<slug>/index.html.
// Same layout and stylesheet as the project pages (scripts/detail-page.mjs, project-page.css),
// trimmed for a work/education entry: the story is its sections, and `links` is often empty.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { detailBody, escape, pad, resumeButton, TEXT_ARROW } from "./detail-page.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://atishaykasliwal.com";
const PERSON = `${SITE}/#person`;

const pageUrl = slug => `${SITE}/experience/${slug}/`;

function structuredData(entry) {
  const url = pageUrl(entry.slug);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: entry.seo.title,
        description: entry.seo.description,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": PERSON },
        mainEntity: { "@id": PERSON },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        author: { "@id": PERSON },
        ...(entry.lastModified ? { dateModified: entry.lastModified } : {}),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Atishay Kasliwal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: entry.name, item: url },
        ],
      },
      { "@type": "Person", "@id": PERSON, name: "Atishay Kasliwal", url: `${SITE}/`, sameAs: profileLinks },
    ],
  };
}

// The photo spans the content width (up to 1232px); a 720px variant serves phones and the
// "More experience" cards, and the original stays in the srcset for larger screens.
const SCREEN_VARIANT_WIDTH = 720;
// Larger originals are served as a 1920px variant instead (the slot is at most 1232px wide), which
// keeps every srcset candidate under the 2000px "oversized image" threshold.
const SCREEN_MAX_WIDTH = 1920;
const SCREEN_SIZES = "(max-width: 700px) calc(100vw - 32px), min(1232px, calc(100vw - 64px))";

async function addScreenVariants(entry) {
  for (const item of entry.media.items) {
    if (!item.src.endsWith(".webp")) continue;
    const source = path.join(ROOT, "public", item.src);
    const { width } = await sharp(source).metadata();
    if (width <= SCREEN_VARIANT_WIDTH) continue;
    const variant = item.src.replace(/\.webp$/, `-${SCREEN_VARIANT_WIDTH}.webp`);
    const output = path.join(ROOT, "public", variant);
    const stale = !fs.existsSync(output) || fs.statSync(output).mtimeMs < fs.statSync(source).mtimeMs;
    if (stale) {
      await sharp(source).resize({ width: SCREEN_VARIANT_WIDTH }).webp({ quality: 82 }).toFile(output);
    }
    let largest = { src: item.src, width };
    if (width > SCREEN_MAX_WIDTH) {
      const capped = item.src.replace(/\.webp$/, `-${SCREEN_MAX_WIDTH}.webp`);
      const cappedOutput = path.join(ROOT, "public", capped);
      if (!fs.existsSync(cappedOutput) || fs.statSync(cappedOutput).mtimeMs < fs.statSync(source).mtimeMs) {
        await sharp(source).resize({ width: SCREEN_MAX_WIDTH }).webp({ quality: 82 }).toFile(cappedOutput);
      }
      largest = { src: capped, width: SCREEN_MAX_WIDTH };
      item.src = capped;
    }
    item.srcset = `${variant} ${SCREEN_VARIANT_WIDTH}w, ${largest.src} ${largest.width}w`;
  }
}

// Same layout as the project pages (scripts/detail-page.mjs): the role, one line, links and
// facts first, then the photos, the numbers and the story in numbered chapters, ending on the
// next two entries and a short note on who I am.
function render(entry, { number, total, next, more, places }) {
  const url = pageUrl(entry.slug);
  const [first] = entry.media.items;
  const og = `${SITE}/experience/media/${entry.slug}/og.jpg`;
  const place = places.get(entry.slug);

  const thumbs = entry.media.items
    .map(
      (item, i) => `
          <button class="thumb" type="button" aria-pressed="${i === 0}" data-src="${escape(item.src)}"${item.srcset ? ` data-srcset="${escape(item.srcset)}"` : ""} data-alt="${escape(item.alt)}">
            <span>${pad(i + 1)} / ${escape(item.label)}</span>
            <img src="${escape(item.thumb)}" alt="" width="360" height="222" loading="lazy" decoding="async" />
          </button>`,
    )
    .join("");

  // With no outside link (Shriffle), the résumé is the one button and takes the primary style.
  const actions = entry.links.length
    ? [
        ...entry.links.map(
          (l, i) =>
            `<a class="btn${i === 0 ? " primary" : ""}" href="${escape(l.href)}" target="_blank" rel="noreferrer">${escape(l.label)} <b aria-hidden="true">${TEXT_ARROW}</b></a>`,
        ),
        resumeButton,
      ].join("")
    : resumeButton.replace('class="btn"', 'class="btn primary"');

  const nextLink = next
    ? `<a href="/experience/${next.slug}/" aria-label="Next: ${escape(next.name)}">Next<span class="site-nav-long">: ${escape(next.name)}</span> <b aria-hidden="true">→</b></a>`
    : `<a href="/">All work <b aria-hidden="true">→</b></a>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#000000" />
    <title>${escape(entry.seo.title)}</title>
    <meta name="description" content="${escape(entry.seo.description)}" />
    <meta name="author" content="Atishay Kasliwal" />
    <link rel="canonical" href="${url}" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Atishay Kasliwal" />
    <meta property="og:title" content="${escape(entry.seo.title)}" />
    <meta property="og:description" content="${escape(entry.seo.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${og}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escape(entry.seo.title)}" />
    <meta name="twitter:description" content="${escape(entry.seo.description)}" />
    <meta name="twitter:image" content="${og}" />
    <script type="application/ld+json">
${JSON.stringify(structuredData(entry), null, 2)}
    </script>
    <script type="module" src="/src/project-page.js"></script>
  </head>
  <body>
    ${detailBody({
      navLabel: "Experience navigation",
      topbarMiddle: `${entry.kicker} ${pad(number)} / ${pad(total)}`,
      nextLink,
      category: place ? `${entry.kicker} · ${place.place}` : entry.kicker,
      name: entry.name,
      headline: entry.headline,
      headlineSoft: entry.headlineSoft,
      actions,
      facts: entry.spec,
      stage: `<section class="stage" aria-label="${escape(entry.name)} photos">
          <div class="screen" id="screen" data-no-video>
            <img id="screen-img" src="${escape(first.src)}"${first.srcset ? ` srcset="${escape(first.srcset)}" sizes="${SCREEN_SIZES}"` : ""} alt="${escape(first.alt)}" width="1080" height="664" fetchpriority="high" />
          </div>
        </section>`,
      thumbs: entry.media.items.length > 1 ? `<div class="thumbs" role="group" aria-label="Photos" style="--count:${entry.media.items.length}">${thumbs}</div>` : "",
      stats: entry.stats,
      lede: entry.lede,
      chapters: entry.sections.map(section => ({ label: "", inner: `<h2>${escape(section.title)}</h2><p>${escape(section.body)}</p>` })),
      more: {
        title: "More experience",
        allLabel: "All work",
        allHref: "/",
        cards: more.map(other => {
          const where = places.get(other.slug);
          const [cover] = other.media.items;
          return {
            href: `/experience/${other.slug}/`,
            img: cover.src,
            srcset: cover.srcset,
            name: other.name,
            line: where ? `${where.place} · ${where.start} – ${where.end}` : other.headlineSoft,
          };
        }),
      },
    })}
  </body>
</html>
`;
}

function sitemapEntries(entries) {
  return entries
    .map(entry => {
      const images = entry.media.items
        .map(item => `    <image:image>\n      <image:loc>${escape(new URL(item.src, SITE).href)}</image:loc>\n    </image:image>\n`)
        .join("");
      return `  <url>\n    <loc>${pageUrl(entry.slug)}</loc>\n${entry.lastModified ? `    <lastmod>${entry.lastModified}</lastmod>\n` : ""}${images}  </url>`;
    })
    .join("\n");
}

export async function buildExperiencePages() {
  const stamp = Date.now();
  const { experiencePages } = await import(`${pathToFileURL(path.join(ROOT, "src/experience-pages.js")).href}?t=${stamp}`);
  // Place and dates come from the homepage entries (src/experience.js).
  const { experience } = await import(`${pathToFileURL(path.join(ROOT, "src/experience.js")).href}?t=${stamp}`);
  const places = new Map(experience.map(e => [e.slug, e]));
  const slugs = new Set(experiencePages.map(e => e.slug));
  if (slugs.size !== experiencePages.length) {
    throw new Error("Experience page slugs must be unique.");
  }
  const outDir = path.join(ROOT, "experience");
  fs.rmSync(outDir, { recursive: true, force: true });
  const inputs = {};
  for (const entry of experiencePages) await addScreenVariants(entry);
  experiencePages.forEach((entry, i) => {
    const next = experiencePages.length > 1 ? experiencePages[(i + 1) % experiencePages.length] : null;
    const more = [1, 2].map(step => experiencePages[(i + step) % experiencePages.length]);
    const html = render(entry, { number: i + 1, total: experiencePages.length, next, more, places });
    const file = path.join(outDir, entry.slug, "index.html");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    inputs[`experience-${entry.slug}`] = file;
  });
  return { inputs, sitemap: sitemapEntries(experiencePages) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { inputs } = await buildExperiencePages();
  console.log(`Built ${Object.keys(inputs).length} experience page(s): ${Object.keys(inputs).join(", ")}`);
}
