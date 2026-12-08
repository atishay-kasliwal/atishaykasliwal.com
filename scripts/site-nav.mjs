// The top bar on every page but the homepage, styled by src/site-nav.css: my photo and name on the
// left (home), the page in the middle, and on the right any action the page has (Next, Pause)
// followed by Résumé. The homepage keeps its own masthead.
//
//   page    the middle: plain text, or HTML when title is true
//   title   the middle is the page's <h1>; on phones it moves under the bar instead of hiding
//   extra   HTML placed before Résumé
//   label   the nav's accessible name
const TEXT_ARROW = "↗︎";
const escape = (value = "") =>
  String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function siteNav({ page = "", title = false, extra = "", label = "Site" } = {}) {
  const classes = ["site-nav", title && "has-title", extra && "has-extra"].filter(Boolean).join(" ");
  return `<nav class="${classes}" aria-label="${escape(label)}">
        <a class="site-nav-home" href="/" aria-label="Atishay Kasliwal, home"><img src="/atishay-kasliwal-256.webp" alt="" width="26" height="26" decoding="async" /><span>Atishay Kasliwal</span></a>
        <div class="site-nav-page">${title ? page : escape(page)}</div>
        <div class="site-nav-end">${extra}<a class="site-nav-resume" href="/Atishay-Kasliwal-Resume.pdf">Résumé <b aria-hidden="true">${TEXT_ARROW}</b></a></div>
      </nav>`;
}
