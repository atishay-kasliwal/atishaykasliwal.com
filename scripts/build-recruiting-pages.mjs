// Renders one page per role in src/profile/recruiting.js, at /profile/<role>/: the projects, roles
// and skills chosen for that role, drawn with the same components as /profile/. Called from
// build-generated.mjs after buildProfilePage(), which empties profile/ first. profile/ is
// generated and not committed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { personJsonLd } from "../src/profile/build.js";
import { TEXT_ARROW, escape, place, projectArticle, roleArticle, status, subjectLink } from "./build-profile-page.mjs";
import { siteFooter } from "./site-footer.mjs";
import { siteNav } from "./site-nav.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function skillList(skills, projectIds) {
  return `<ul class="skills">${skills
    .map(
      skill => `<li id="skill-${skill.id}"><p class="skill-head"><span class="skill-name">${escape(skill.name)}</span>${status(skill.verificationStatus)}</p>
              <ul class="skill-uses">${skill.usedIn
                .filter(use => projectIds.includes(use.id))
                .map(use => `<li>${subjectLink(use)} <span class="soft">${escape(use.implementation)}</span></li>`)
                .join("")}</ul></li>`,
    )
    .join("")}</ul>`;
}

function render(profile, role) {
  const p = profile.profile;
  const skillsById = new Map(profile.skills.map(skill => [skill.id, skill]));
  const projects = role.projects.map(id => profile.projects.find(project => project.id === id));
  const experience = role.experience.map(id => profile.experience.find(item => item.id === id));
  const skills = role.skills.map(id => skillsById.get(id));
  const title = `Atishay Kasliwal - ${role.title}: Projects and Experience`;
  const description = `${role.title} work by Atishay Kasliwal. ${role.summary}`;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${role.url}#webpage`,
        url: role.url,
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${p.urls.homepage}#website` },
        about: { "@id": "https://atishaykasliwal.com/#person" },
        mainEntity: { "@id": "https://atishaykasliwal.com/#person" },
        breadcrumb: { "@id": `${role.url}#breadcrumb` },
        dateModified: profile.lastUpdated,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${role.url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Atishay Kasliwal", item: p.urls.homepage },
          { "@type": "ListItem", position: 2, name: "Profile", item: p.urls.profilePage },
          { "@type": "ListItem", position: 3, name: role.title, item: role.url },
        ],
      },
      personJsonLd(profile),
      {
        "@type": "ItemList",
        "@id": `${role.url}#projects`,
        name: `${role.title} projects`,
        itemListElement: projects.map((project, i) => ({ "@type": "ListItem", position: i + 1, name: project.name, url: project.links.caseStudy })),
      },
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
    <link rel="canonical" href="${role.url}" />
    <link rel="alternate" type="application/json" href="/api/profile.json" title="Atishay Kasliwal: profile as JSON" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="Atishay Kasliwal" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:url" content="${role.url}" />
    <meta property="og:image" content="https://atishaykasliwal.com/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Atishay Kasliwal, software and AI engineer" />
    <meta property="profile:first_name" content="${escape(p.givenName)}" />
    <meta property="profile:last_name" content="${escape(p.familyName)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escape(title)}" />
    <meta name="twitter:description" content="${escape(description)}" />
    <meta name="twitter:image" content="https://atishaykasliwal.com/og.jpg" />
    <script type="application/ld+json">
${JSON.stringify(graph, null, 2)}
    </script>
    <script type="module" src="/src/profile-page.js"></script>
  </head>
  <body>
    <div class="wrap">
      ${siteNav({ page: role.title })}

      <main class="content profile">
        <header class="hero">
          <h1><span class="eyebrow">${escape(role.title)}</span><span class="name">${escape(p.name)}</span><span class="line">${escape(p.headline)}<span class="soft"> · ${escape(place(p.location))}</span></span></h1>
          ${p.openToWork ? `<p class="open"><span class="dot" aria-hidden="true"></span>Open to work</p>` : ""}
          <div class="summary"><p>${escape(role.summary)}</p></div>
          <div class="actions">
            <a class="btn primary" href="/Atishay-Kasliwal-Resume.pdf">Résumé (PDF) <b aria-hidden="true">${TEXT_ARROW}</b></a>
            <!--email_off--><a class="btn" href="mailto:${escape(p.contact.email)}">${escape(p.contact.email)}</a><!--/email_off-->
            <a class="btn" href="/profile/">Full profile <b aria-hidden="true">→</b></a>
          </div>
        </header>

        <nav class="toc" aria-label="Profile by role">
          <ul>${profile.recruitingProfiles
            .map(item => `<li><a href="${new URL(item.url).pathname}"${item.id === role.id ? ' aria-current="page"' : ""}>${escape(item.title)}</a></li>`)
            .join("")}</ul>
        </nav>

        <section class="block" id="projects" aria-labelledby="projects-title">
          <h2 id="projects-title">Projects</h2>
          ${projects.map(project => projectArticle(project, skillsById)).join("\n          ")}
        </section>

        <section class="block" id="experience" aria-labelledby="experience-title">
          <h2 id="experience-title">Experience</h2>
          ${experience.map(item => roleArticle(item, "experience", skillsById)).join("\n          ")}
        </section>

        <section class="block" id="skills" aria-labelledby="skills-title">
          <h2 id="skills-title">Skills, with where each one was used</h2>
          ${skillList(skills, role.projects)}
        </section>

        <section class="block" id="more" aria-labelledby="more-title">
          <h2 id="more-title">More</h2>
          <p>The <a href="/profile/">full profile</a> has every role, my education, open source contributions and all projects. The same data is published as <a href="/api/profile.json">JSON</a>.</p>
        </section>
      </main>

      <nav class="thumb-bar" aria-label="Profile links">
        <a class="thumb-button primary" href="/Atishay-Kasliwal-Resume.pdf">Résumé ${TEXT_ARROW}</a>
        <a class="thumb-button" href="/profile/">Profile →</a>
        <a class="thumb-button go-next" href="/" aria-label="Home">←</a>
      </nav>

      ${siteFooter()}
    </div>
  </body>
</html>
`;
}

export function buildRecruitingPages(profile) {
  const inputs = {};
  const entries = [];
  for (const role of profile.recruitingProfiles) {
    const file = path.join(ROOT, "profile", role.id, "index.html");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, render(profile, role));
    inputs[`profile/${role.id}/index`] = file;
    entries.push(`  <url>\n    <loc>${role.url}</loc>\n    <lastmod>${profile.lastUpdated}</lastmod>\n  </url>`);
  }
  return { inputs, sitemap: entries.join("\n") };
}
