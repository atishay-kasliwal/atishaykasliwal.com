// Regenerates every page and file built from src/ data: case studies, photography, experience
// pages, /profile/ with /api/profile.json, the open-source block of public/llms.txt,
// /open-source/ with /api/open-source.json, /reviews/, and public/sitemap.xml. vite.config.js calls buildGenerated() once at startup and build.
//
// The dev server's file watcher runs this file as its own Node process instead
// (`node scripts/build-generated.mjs`). The builders re-import their entry modules with a
// timestamp, but Node caches everything those modules import, so a rebuild inside a long-running
// dev server would read data from when the server started and write it back over the committed
// llms.txt and sitemap. A fresh process reads every data file as it is now.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildCaseStudies } from "./build-case-studies.mjs";
import { buildPhotography } from "./build-photography.mjs";
import { buildExperiencePages } from "./build-experience-pages.mjs";
import { buildProfilePage } from "./build-profile-page.mjs";
import { buildRecruitingPages } from "./build-recruiting-pages.mjs";
import { buildOpenSourcePage } from "./build-open-source-page.mjs";
import { buildReviewsPage } from "./build-reviews-page.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Appends the experience/education and profile pages' <url> entries to the sitemap that
// buildCaseStudies() already wrote, rather than each script owning its own file.
export function mergeSitemapEntries(entries) {
  const file = path.join(ROOT, "public/sitemap.xml");
  const xml = fs.readFileSync(file, "utf8");
  if (!xml.includes("</urlset>")) return;
  fs.writeFileSync(file, `${xml.replace("</urlset>", `${entries}\n</urlset>`).trimEnd()}\n`);
}

export async function buildGenerated() {
  const pages = await buildCaseStudies();
  const photography = await buildPhotography();
  const experience = await buildExperiencePages();
  const profile = await buildProfilePage();
  const recruiting = buildRecruitingPages(profile.profile);
  const openSource = await buildOpenSourcePage();
  const reviews = await buildReviewsPage();
  mergeSitemapEntries(`${experience.sitemap}\n${profile.sitemap}\n${recruiting.sitemap}\n${openSource.sitemap}\n${reviews.sitemap}`);
  return { pages, photography, experience, profile, recruiting, openSource, reviews };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await buildGenerated();
