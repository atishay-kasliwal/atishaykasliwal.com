import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildProfile } from "../../src/profile/build.js";

const profile = buildProfile({ onWarning() {} });
const built = fs.existsSync("dist/sitemap.xml");

test("role views only reference projects, roles, skills and evidence that exist", () => {
  assert.ok(profile.recruitingProfiles.length > 0);
  for (const role of profile.recruitingProfiles) {
    for (const id of role.projects) assert.ok(profile.projects.some(item => item.id === id), id);
    for (const id of role.experience) assert.ok(profile.experience.some(item => item.id === id), id);
    for (const id of role.skills) assert.ok(profile.skills.some(item => item.id === id), id);
    for (const id of role.evidence) assert.ok(profile.evidence.some(item => item.id === id), id);
  }
});

test("each project appears on one role page only", () => {
  const ids = profile.recruitingProfiles.flatMap(role => role.projects);
  assert.equal(new Set(ids).size, ids.length);
});

test("role pages are static, indexable, in the sitemap and link to their projects", { skip: !built && "run npm run build first" }, () => {
  const sitemap = fs.readFileSync("dist/sitemap.xml", "utf8");
  for (const role of profile.recruitingProfiles) {
    const html = fs.readFileSync(`dist/profile/${role.id}/index.html`, "utf8");
    assert.ok(html.includes(`<link rel="canonical" href="${role.url}"`), role.id);
    assert.ok(!html.includes("noindex"), role.id);
    assert.ok(sitemap.includes(`<loc>${role.url}</loc>`), role.id);
    for (const id of role.projects) {
      assert.ok(html.includes(`href="/projects/${id}/"`), `${role.id}: ${id}`);
      assert.ok(fs.existsSync(`dist/projects/${id}/index.html`), id);
    }
    for (const id of role.experience) assert.ok(html.includes(`href="/experience/${id}/"`), `${role.id}: ${id}`);
  }
});
