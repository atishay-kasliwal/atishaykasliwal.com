// /open-source/. Everything a reader or crawler needs is static HTML from
// scripts/build-open-source-page.mjs: the headline, and every pull request grouped by project.
// This entry brings in the fonts and styles (Vite turns them into <link> tags, so they load
// without JavaScript too), then draws the Atlas over the static headline from the same data the
// list was built from, inlined in the page as JSON.
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./case-study.css";
import "./open-source-page.css";
import "./site-footer.css";
import "./site-nav.css";

const root = document.getElementById("atlas-root");
const source = document.getElementById("open-source-data");

if (root && source) {
  // React, d3 and the layout load as their own chunk, after the page has painted.
  Promise.all([import("react"), import("react-dom/client"), import("./open-source/Atlas.jsx"), import("./open-source/model.js")])
    .then(([{ createElement }, { createRoot }, { default: Atlas }, { buildModel }]) => {
      const model = buildModel(JSON.parse(source.textContent));
      createRoot(root).render(createElement(Atlas, { model }));
    })
    .catch(error => console.error("The Atlas could not load; the list below has everything.", error));
}
