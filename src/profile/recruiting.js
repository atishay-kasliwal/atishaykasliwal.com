// Role views of the canonical profile: /profile/software-engineer/, /profile/ai-engineer/ and
// /profile/data-scientist/. Only the choice of projects and roles, and the one-line summary, live
// here; every project, skill and role on those pages comes from buildProfile(). Each project
// appears on one role page only, so the pages do not repeat each other.
const SITE = "https://atishaykasliwal.com";

export const recruitingRoles = [
  {
    id: "software-engineer",
    title: "Software Engineering",
    summary: "Distributed systems, event-driven backends and complete web products, each with source code and implementation notes.",
    projects: ["insureraft", "insurance-platform", "chaal-tech", "atriveo-tracker"],
    experience: ["accolite", "shriffle"],
  },
  {
    id: "ai-engineer",
    title: "AI Engineering",
    summary: "LLM applications and multi-agent systems, from local models and retrieval to the products built around them.",
    projects: ["atriaa", "atriveo-cortex", "atriveo-job-search", "medscan"],
    experience: ["stony-brook-research", "wake-forest-cair"],
  },
  {
    id: "data-scientist",
    title: "Data Science",
    summary: "Statistical modeling, forecasting and simulation: Bayesian marketing mix, wearable health scoring, market-reaction research and opponent modeling.",
    projects: ["bayesian-marketing-mix", "atriveo-bio", "fedtalk", "kaggriculture"],
    experience: ["wake-forest-cair", "stony-brook-research"],
  },
];

export function buildRecruitingProfiles(projects, skills) {
  return recruitingRoles.map(role => {
    const selected = role.projects.map(id => {
      const project = projects.find(item => item.id === id);
      if (!project) throw new Error(`Unknown project in src/profile/recruiting.js: ${id}`);
      return project;
    });
    const skillIds = new Set(selected.flatMap(project => project.skills));
    return {
      ...role,
      url: `${SITE}/profile/${role.id}/`,
      skills: skills.filter(skill => skillIds.has(skill.id)).map(skill => skill.id),
      evidence: [...new Set(selected.flatMap(project => project.evidence))],
    };
  });
}
