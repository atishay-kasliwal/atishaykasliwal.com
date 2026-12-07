// Small pieces the Atlas draws with. The static page (scripts/build-open-source-page.mjs) writes
// the same markup as strings for the list under the map, so both share one stylesheet.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { STATE_ICON } from "./icons.js";
import { STATE_LABEL, fmtDate, fmtDay, fmtRange, plural } from "./model.js";

export const Glyph = ({ state, size = 12 }) => (
  <svg className={`oc ${state}`} width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={STATE_LABEL[state]}>
    <path d={STATE_ICON[state]} />
  </svg>
);

export function Legend() {
  return (
    <div className="legend label">
      <span><Glyph state="merged" /> Merged</span>
      <span><Glyph state="open" /> Open</span>
      <span><Glyph state="closed" /> Closed</span>
    </div>
  );
}

// SVG mark for one pull request: the GitHub icon on a small backing disc so threads never run
// through it. The <symbol>s (#oc-merged and so on) are in the static page.
export function PrMark({ pr, x, y, size = 12, className = "", ...rest }) {
  return (
    <g className={`mark ${pr.state} ${className}`} transform={`translate(${x},${y})`} {...rest}>
      <circle r={size * 0.72} className="back" />
      <use href={`#oc-${pr.state}`} x={-size / 2} y={-size / 2} width={size} height={size} />
    </g>
  );
}

// Organisation avatars, saved in public/open-source/logos/. Without one, a lettered disc.
export function Logo({ repo, size = 16, className = "" }) {
  if (!repo.logo) {
    return <span className={`logo mono ${className}`} style={{ width: size, height: size, fontSize: size * 0.5 }} aria-hidden>{repo.org[0].toUpperCase()}</span>;
  }
  return <img className={`logo ${className}`} src={repo.logo} width={size} height={size} alt="" loading="lazy" decoding="async" />;
}
export function SvgLogo({ repo, x, y, size = 14 }) {
  if (!repo.logo) {
    return (
      <g transform={`translate(${x},${y})`} className="svg-logo mono">
        <circle r={size / 2} />
        <text y={size * 0.18} textAnchor="middle" style={{ fontSize: size * 0.5 }}>{repo.org[0].toUpperCase()}</text>
      </g>
    );
  }
  return <image className="svg-logo" href={repo.logo} x={x - size / 2} y={y - size / 2} width={size} height={size} clipPath="url(#logo-clip)" />;
}

// ---------- Floating caption ----------
export function Annotation({ at, children }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (!at || !ref.current) return;
    const { width, height } = ref.current.getBoundingClientRect();
    const pad = 16;
    let left = at.x + 18;
    let top = at.y + 18;
    if (left + width > innerWidth - pad) left = at.x - width - 18;
    if (top + height > innerHeight - pad) top = at.y - height - 18;
    setPos({ left: Math.max(pad, left), top: Math.max(pad, top) });
  }, [at, children]);
  return (
    <div ref={ref} className={`annotation ${at ? "on" : ""}`} style={pos} role="status" aria-live="polite">
      {children}
    </div>
  );
}

export const PrCaption = ({ pr, repo }) => (
  <>
    <div className="a-repo label">{repo ? <Logo repo={repo} size={14} /> : null}{pr.repo} #{pr.number}</div>
    <div className="a-title">{pr.title}</div>
    <div className="a-meta label"><Glyph state={pr.state} /> {STATE_LABEL[pr.state]} · {fmtDate(pr.date)}</div>
  </>
);

export const RepoCaption = ({ repo }) => (
  <>
    <div className="a-repo label"><Logo repo={repo} size={14} />{repo.org} · {repo.language}</div>
    <div className="a-title">{repo.name}</div>
    {repo.description ? <div className="a-desc">{repo.description}</div> : null}
    <div className="a-meta label">
      {repo.merged ? <span><Glyph state="merged" /> {repo.merged}</span> : null}
      {repo.open ? <span><Glyph state="open" /> {repo.open}</span> : null}
      {repo.closed ? <span><Glyph state="closed" /> {repo.closed}</span> : null}
      <span>{fmtRange(repo.first, repo.last)}</span>
    </div>
  </>
);

// Problem, change, impact, then every pull request.
export function StoryBody({ repo, model }) {
  const lead = repo.story && repo.prs.find(pr => pr.number === repo.story.lead);
  const link = model.links.find(l => l.source === repo.id || l.target === repo.id);
  return (
    <div className="oss-story">
      {repo.story ? (
        <div className="story-columns">
          <div><h3 className="label">The problem</h3><p>{repo.story.problem}</p></div>
          <div><h3 className="label">What I changed</h3><p>{repo.story.change}</p></div>
          <div><h3 className="label">What it fixed</h3><p>{repo.story.impact}</p></div>
        </div>
      ) : (
        <p className="story-plain">{plural(repo.prs.length, "pull request")}: {repo.summary}. Each title below says what it fixes.</p>
      )}
      {link ? <p className="story-link">↔ Linked with {link.source === repo.id ? link.target : link.source}. {link.note}</p> : null}
      <PrList prs={repo.prs} lead={lead} />
    </div>
  );
}

export function PrList({ prs, lead }) {
  return (
    <ul className="pr-list">
      {prs.map((pr, i) => (
        <li key={pr.id} className={pr.state}>
          <a href={pr.url} target="_blank" rel="noreferrer">
            <span className="n">{String(i + 1).padStart(2, "0")}</span>
            <Glyph state={pr.state} />
            <span className="t">
              {pr.scope ? <em>{pr.scope}</em> : null}
              {pr.title}
              {pr === lead ? <em className="tag">lead</em> : null}
              {pr.issues.length ? <em className="tag">closes #{pr.issues.join(", #")}</em> : null}
            </span>
            <span className="d">{fmtDay(pr.date)} ↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function useSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize(prev => (Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1 ? prev : { width, height }));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

export function useEscape(handler) {
  useEffect(() => {
    const onKey = e => e.key === "Escape" && handler();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [handler]);
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
