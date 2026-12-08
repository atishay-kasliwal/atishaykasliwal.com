// The site footer, taken from the homepage (index.html) so every generated page shows the same one:
// copyright, email and social links, Full profile and Résumé, then Open source, Reviews and
// Sponsor. Styled by src/site-footer.css.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function siteFooter() {
  const home = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const match = home.match(/<footer class="site-footer">[\s\S]*?<\/footer>/);
  if (!match) throw new Error("index.html has no <footer class=\"site-footer\">");
  return match[0];
}
