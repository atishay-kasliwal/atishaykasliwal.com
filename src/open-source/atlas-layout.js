// Atlas geometry, in a fixed virtual space centred on (0, 0) so the drawing scales with the
// viewport through the zoom transform alone.
//   angle   → field (domain sector), repositories of one organisation side by side
//   radius  → when the first pull request to that repository was opened (earliest nearest me)
//   disc    → one dot per pull request, in phyllotaxis order (oldest at the centre)
import { mean, sum } from "d3-array";
import { forceCollide, forceSimulation, forceX, forceY } from "d3-force";

export const R = 360; // outer radius of the repository field
const R0 = 104; // first ring, clear of the "me" label
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export function layoutAtlas(model) {
  // Room for one GitHub icon per pull request (sizes are in layout units; the view scales them).
  const spacing = model.prs.length > 300 ? 8.4 : model.prs.length < 30 ? 16 : 13;
  const dotR = model.prs.length > 300 ? 7.6 : model.prs.length < 30 ? 14 : 12; // icon size

  // Radius from first-contribution rank, equal-area so the outer rings do not thin out.
  const byFirst = [...model.repos].sort((a, b) => a.first - b.first);
  const n = byFirst.length;
  const radiusOf = new Map(byFirst.map((repo, i) => {
    const t = n === 1 ? 0.35 : i / (n - 1);
    return [repo.id, Math.sqrt(R0 * R0 + t * (R * R - R0 * R0))];
  }));

  // Domain sectors sized by how much space their discs need.
  const gap = model.domains.length > 1 ? 0.16 : 0;
  const need = d => d.repos.reduce((s, r) => s + Math.sqrt(r.prs.length) + 1.4, 0);
  const total = sum(model.domains, need);
  // Leave a gap at twelve o'clock, where the month rings carry their labels.
  let cursor = -Math.PI / 2 + Math.max(gap, 0.22) / 2;
  const usable = Math.PI * 2 - gap * (model.domains.length - 1) - Math.max(gap, 0.22);
  const sectors = model.domains.map(d => {
    const span = usable * (need(d) / total);
    const sector = { ...d, a0: cursor, a1: cursor + span, mid: cursor + span / 2 };
    cursor += span + gap;
    return sector;
  });

  const nodes = [];
  for (const sector of sectors) {
    const repos = [...sector.repos].sort((a, b) => a.org.localeCompare(b.org) || a.first - b.first);
    repos.forEach((repo, i) => {
      const angle = sector.a0 + ((i + 0.5) / repos.length) * (sector.a1 - sector.a0);
      const radius = radiusOf.get(repo.id);
      const discR = spacing * Math.sqrt(repo.prs.length) + 1;
      nodes.push({
        id: repo.id, repo, angle, radius, discR,
        tx: Math.cos(angle) * radius, ty: Math.sin(angle) * radius,
        x: Math.cos(angle) * radius, y: Math.sin(angle) * radius,
      });
    });
  }

  forceSimulation(nodes)
    .force("x", forceX(d => d.tx).strength(0.18))
    .force("y", forceY(d => d.ty).strength(0.18))
    .force("collide", forceCollide(d => d.discR + 7).iterations(3))
    .stop()
    .tick(320);

  for (const node of nodes) {
    node.dots = node.repo.prs.map((pr, i) => {
      const d = spacing * Math.sqrt(i + (node.repo.prs.length === 1 ? 0 : 0.5));
      const a = i * GOLDEN;
      return { pr, x: Math.cos(a) * d, y: Math.sin(a) * d };
    });
    node.side = node.x >= 0 ? 1 : -1;
  }
  const nodeById = new Map(nodes.map(n => [n.id, n]));

  // Organisations with more than one repository get a hub between me and their repositories.
  const hubs = model.orgs
    .filter(org => org.repos.length > 1)
    .map(org => {
      const members = org.repos.map(r => nodeById.get(r.id));
      const cx = mean(members, m => m.x);
      const cy = mean(members, m => m.y);
      const pull = Math.max(0.55, 1 - 48 / Math.hypot(cx, cy));
      return { id: org.id, org, x: cx * pull, y: cy * pull, members };
    });
  const hubOf = new Map();
  for (const hub of hubs) for (const m of hub.members) hubOf.set(m.id, hub);

  // Languages on the outer ring, at the weighted mean angle of their repositories, spread apart.
  const RL = R + 74;
  const languages = model.languages.map(lang => {
    const members = lang.repos.map(r => nodeById.get(r.id));
    const sx = sum(members, m => Math.cos(Math.atan2(m.y, m.x)) * m.repo.prs.length);
    const sy = sum(members, m => Math.sin(Math.atan2(m.y, m.x)) * m.repo.prs.length);
    return { id: lang.id, lang, members, angle: Math.atan2(sy, sx), width: lang.id.length * 7 + 34 };
  });
  spreadAngles(languages, RL);
  for (const l of languages) { l.x = Math.cos(l.angle) * RL; l.y = Math.sin(l.angle) * RL; }

  // Month rings: the radius at which each month's first new repository sits.
  const months = [];
  let lastKey = null;
  for (const repo of byFirst) {
    const key = `${repo.first.getUTCFullYear()}-${repo.first.getUTCMonth()}`;
    if (key !== lastKey) {
      months.push({ key, date: repo.first, r: radiusOf.get(repo.id) });
      lastKey = key;
    }
  }
  // Drop rings too close to the previous one to read.
  const rings = months.filter((m, i) => i === 0 || m.r - months[i - 1].r > 22);

  return { nodes, nodeById, hubs, hubOf, languages, sectors, rings, dotR, RL };
}

function spreadAngles(items, radius) {
  items.sort((a, b) => a.angle - b.angle);
  for (let pass = 0; pass < 200; pass++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      const b = items[(i + 1) % items.length];
      if (items.length < 2) break;
      let delta = b.angle - a.angle;
      if (i === items.length - 1) delta += Math.PI * 2;
      const min = ((a.width + b.width) / 2) / radius * 0.95;
      if (delta < min) {
        const push = (min - delta) / 2;
        a.angle -= push;
        b.angle += push;
        moved = true;
      }
    }
    if (!moved) break;
  }
}
