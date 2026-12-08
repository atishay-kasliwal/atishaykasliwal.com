// The body shared by project pages (build-case-studies.mjs) and experience pages
// (build-experience-pages.mjs), styled by src/project-page.css. Words first: the name, one line,
// the links and a few facts, then the photos or product, the numbers, and the story as numbered
// chapters read top to bottom with nothing folded away. It ends on two more pages and a short note
// on who I am, because most visitors land on these pages from search, not from the homepage.

export const escape = (value = "") =>
  String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const pad = n => String(n).padStart(2, "0");
export const TEXT_ARROW = "↗︎";

export const resumeButton = `<a class="btn" href="/Atishay-Kasliwal-Resume.pdf">Résumé <b aria-hidden="true">${TEXT_ARROW}</b></a>`;

export function detailBody({
  navLabel,
  topbarMiddle,
  nextLink,
  category,
  name,
  headline,
  headlineSoft,
  actions,
  facts,
  stage,
  thumbs,
  stats,
  lede,
  chapters,
  more,
}) {
  const story = chapters
    .map(
      (c, i) => `<section class="chapter">
          <p class="label num"><i>${pad(i + 1)}</i>${c.label ? ` ${escape(c.label)}` : ""}</p>
          <div class="chapter-body">
            ${c.inner}
          </div>
        </section>`,
    )
    .join("\n        ");

  const factRows = facts.map(row => `<dt class="label">${escape(row.label)}</dt><dd>${row.html}</dd>`).join("\n            ");

  const cards = more.cards
    .map(
      card => `<a class="card" href="${escape(card.href)}"${card.id ? ` data-card="${escape(card.id)}"` : ""}>
            <img src="${escape(card.img)}"${card.srcset ? ` srcset="${escape(card.srcset)}" sizes="(max-width: 700px) calc(100vw - 32px), 616px"` : ""} alt="" width="1080" height="664" loading="lazy" decoding="async" />
            <h3>${escape(card.name)}</h3>
            <p>${escape(card.line)}</p>
          </a>`,
    )
    .join("\n          ");

  return `<div class="wrap">
      <nav class="topbar" aria-label="${escape(navLabel)}">
        <a href="/"><span aria-hidden="true">←</span> All work</a>
        <span class="m-hide">${escape(topbarMiddle)}</span>
        ${nextLink}
      </nav>

      <main>
        <header class="intro">
          <div class="intro-words">
            ${category ? `<p class="label dot">${escape(category)}</p>` : ""}
            <h1>${escape(name)}</h1>
            <p class="headline">${escape(headline)} <span>${escape(headlineSoft)}</span></p>
            <div class="actions">${actions}</div>
          </div>
          <dl class="facts">
            ${factRows}
          </dl>
        </header>

        ${stage}
        ${thumbs}

        ${stats.length ? `<ul class="stats">${stats.map(s => `<li><b>${escape(s.value)}</b><span>${escape(s.label)}</span></li>`).join("")}</ul>` : ""}

        <section class="lede">
          <p class="label">In short</p>
          <p>${escape(lede)}</p>
        </section>

        ${story}

        <section class="more" aria-labelledby="more-title">
          <div class="more-head">
            <h2 class="label" id="more-title">${escape(more.title)}</h2>
            <a class="label" href="${escape(more.allHref)}">${escape(more.allLabel)} <b aria-hidden="true">→</b></a>
          </div>
          <div class="cards">
          ${cards}
          </div>
        </section>

        <section class="me" aria-label="About Atishay Kasliwal">
          <img src="/atishay-kasliwal-256.webp" alt="Atishay Kasliwal" width="64" height="64" loading="lazy" decoding="async" />
          <p>I'm Atishay, a software and AI engineer in New York. <span>Five years of engineering across distributed systems, full stack, blockchain and AI/ML. Open to relocation.</span></p>
          <nav aria-label="About me">
            <a class="btn primary" href="/Atishay-Kasliwal-Resume.pdf">Résumé <b aria-hidden="true">${TEXT_ARROW}</b></a>
            <a class="btn" href="/profile/">Full profile <b aria-hidden="true">→</b></a>
            <!--email_off--><a class="btn" href="mailto:katishay@gmail.com">Email</a><!--/email_off-->
          </nav>
        </section>
      </main>

      <footer class="site-footer">
        <span>© ${new Date().getFullYear()} Atishay Kasliwal</span>
        <a href="/">atishaykasliwal.com <b aria-hidden="true">${TEXT_ARROW}</b></a>
      </footer>
    </div>`;
}
