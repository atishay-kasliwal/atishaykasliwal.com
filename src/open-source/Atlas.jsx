// The Atlas on /open-source/: every repository I have sent pull requests to, turning slowly
// around me. Angle is the field, distance is when I started there (earliest nearest the middle),
// and each GitHub icon is one pull request. The static page under it lists the same work as HTML.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { rollup } from "d3-array";
import { easeCubicInOut } from "d3-ease";
import { select } from "d3-selection";
import "d3-transition";
import { zoom as d3zoom, zoomIdentity } from "d3-zoom";
import { R, layoutAtlas } from "./atlas-layout.js";
import { DOMAINS } from "./catalog.js";
import { langColor, langIcon } from "./icons.js";

// A thread from a to b that leaves a heading away from the centre and settles into b, so the
// threads from one point fan out in soft curves rather than straight spokes. From the centre
// itself there is no "away", so those threads bow to one side instead. The thread stops `gap`
// short of b, where a small dot marks its end.
function flow(ax, ay, bx, by, gap) {
  const d = Math.hypot(bx - ax, by - ay) || 1;
  const ra = Math.hypot(ax, ay);
  const rb = Math.hypot(bx, by) || 1;
  const [c1x, c1y] = ra > 1
    ? [ax + (ax / ra) * d * 0.5, ay + (ay / ra) * d * 0.5]
    : [bx * 0.45 - by * 0.12, by * 0.45 + bx * 0.12];
  const [c2x, c2y] = [bx - (bx / rb) * d * 0.3, by - (by / rb) * d * 0.3];
  // Pull the end back along the curve's arriving direction.
  const ex = bx - c2x;
  const ey = by - c2y;
  const el = Math.hypot(ex, ey) || 1;
  const x = bx - (ex / el) * gap;
  const y = by - (ey / el) * gap;
  return { d: `M${ax},${ay}C${c1x},${c1y} ${c2x},${c2y} ${x},${y}`, x, y };
}
import { HEADLINE, fmtDate, fmtMonth, fmtRange, headlineSub, plural } from "./model.js";
import { Annotation, Legend, Logo, PrCaption, PrMark, RepoCaption, StoryBody, SvgLogo, prefersReducedMotion, useEscape, useSize } from "./ui.jsx";

const DOMAIN_LABEL = Object.fromEntries(DOMAINS.map(d => [d.id, d.label]));
const SPIN = (0.8 * Math.PI) / 180; // radians per second: one full turn every seven and a half minutes

export default function Atlas({ model }) {
  const layout = useMemo(() => layoutAtlas(model), [model]);
  const wrap = useRef(null);
  const headRef = useRef(null);
  const svgRef = useRef(null);
  const zoomRef = useRef(null);
  const { width, height } = useSize(wrap);
  const [transform, setTransform] = useState(null);
  const [spin, setSpin] = useState(0);
  const [hover, setHover] = useState(null);
  const [focus, setFocus] = useState(null);
  const [lang, setLang] = useState(null);
  const [upto, setUpto] = useState(model.prs.length);
  const [playing, setPlaying] = useState(false);
  const holdUntil = useRef(0);
  const mobile = width < 760;
  const stacked = width > 0 && width < 1100; // headline on top, map full width below
  const panelW = mobile ? width : Math.min(560, width * 0.42);
  const dense = model.prs.length > 300;

  // Where the headline ends, so the stacked map can start under it.
  const [headBottom, setHeadBottom] = useState(0);
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const measure = () => setHeadBottom(el.offsetTop + el.offsetHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [width]);

  // Big by default. On wide screens the repository field fills the height beside the headline and
  // the language ring is allowed to run off the edges. On narrow screens the field takes the full
  // width under the headline, and the section grows to fit it.
  const SCRUB = 104; // room for the timeline scrubber
  const stackedK = Math.min((width - 20) / (2 * R), 980 / (2 * R));
  const stackedH = stacked && headBottom ? Math.round(headBottom + (layout.RL + 24) * stackedK + R * stackedK + 24 + SCRUB) : undefined;
  const fit = useMemo(() => {
    if (!width || !height) return null;
    if (stacked) {
      if (!headBottom) return null;
      const k = stackedK;
      return zoomIdentity.translate(width / 2, headBottom + (layout.RL + 24) * k).scale(k);
    }
    const headW = Math.min(400, width * 0.27);
    const k = Math.min((height - 96) / (2 * R), (width - headW - 40) / (2 * (R + 50)));
    return zoomIdentity.translate(headW + (width - headW) / 2, (height - 96) / 2 + 4).scale(k);
  }, [width, height, layout, stacked, stackedK, headBottom]);

  // Where the map opens and returns to. On wide screens that is one zoom step (1.3×) in from the
  // whole field, about the middle of the window, so the projects read at a glance and the outer
  // rings run off the edges. Phones open on the whole field. `fit` stays the reference for sizes.
  const HOME_ZOOM = 1.3;
  const home = useMemo(() => {
    if (!fit || stacked) return fit;
    const cx = width / 2;
    const cy = height / 2;
    return zoomIdentity.translate(cx + (fit.x - cx) * HOME_ZOOM, cy + (fit.y - cy) * HOME_ZOOM).scale(fit.k * HOME_ZOOM);
  }, [fit, stacked, width, height]);

  useEffect(() => {
    if (!fit || !svgRef.current) return;
    const zoom = d3zoom()
      .scaleExtent([fit.k * 0.6, fit.k * 6])
      // Plain scrolling moves the page. Pinch or ⌘/Ctrl-scroll zooms; drag pans.
      .filter(e => (e.type === "wheel" ? e.ctrlKey || e.metaKey : !e.button))
      .on("start", () => { holdUntil.current = Infinity; })
      .on("zoom", e => setTransform(e.transform))
      .on("end", () => { holdUntil.current = performance.now() + 2000; });
    zoomRef.current = zoom;
    const svg = select(svgRef.current).call(zoom).on("dblclick.zoom", null);
    svg.call(zoom.transform, home);
    return () => svg.on(".zoom", null);
  }, [fit, home]);

  // The slow turn around me. Pauses while the visitor hovers, drags or reads a story.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame;
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!focus && now > holdUntil.current && document.visibilityState === "visible") setSpin(s => s + SPIN * dt);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [focus]);
  const pause = () => { holdUntil.current = Infinity; };
  const resume = () => { holdUntil.current = performance.now() + 1200; };

  const cos = Math.cos(spin);
  const sin = Math.sin(spin);
  const rot = (x, y) => [x * cos - y * sin, x * sin + y * cos];

  const flyTo = useCallback((t, duration = 1100) => {
    if (!zoomRef.current) return;
    const svg = select(svgRef.current);
    if (prefersReducedMotion()) svg.call(zoomRef.current.transform, t);
    else svg.transition().duration(duration).ease(easeCubicInOut).call(zoomRef.current.transform, t);
  }, []);

  const open = id => {
    const node = layout.nodeById.get(id);
    if (!node || !fit) return;
    setFocus(id);
    setHover(null);
    const [x, y] = rot(node.x, node.y);
    const k = Math.min(fit.k * 5, Math.max(fit.k * 2.2, (Math.min(width - panelW, height) * 0.16) / (node.discR + 6)));
    // Centre the project in the part of the window the panel leaves free.
    const top = wrap.current ? -wrap.current.getBoundingClientRect().top : 0;
    const viewH = Math.min(height, window.innerHeight);
    const px = mobile ? width / 2 : (width - panelW) / 2;
    const py = stacked ? Math.max(0, top) + (mobile ? viewH * 0.22 : viewH / 2) : height / 2;
    flyTo(zoomIdentity.translate(px - x * k, py - y * k).scale(k));
  };
  const close = useCallback(() => {
    if (!focus) return;
    setFocus(null);
    holdUntil.current = performance.now() + 1200;
    if (home) flyTo(home, 900);
  }, [focus, home, flyTo]);
  useEscape(close);

  // Replay: the map fills in one pull request at a time.
  useEffect(() => {
    if (!playing) return;
    const total = model.prs.length;
    const duration = Math.min(9000, 2400 + total * 18);
    const start = performance.now() - (upto >= total ? 0 : (upto / total) * duration);
    let frame;
    const step = now => {
      const t = Math.min(1, (now - start) / duration);
      setUpto(Math.max(1, Math.round(easeCubicInOut(t) * total)));
      if (t < 1) frame = requestAnimationFrame(step);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, model]);

  const visible = useMemo(() => new Set(model.prs.slice(0, upto).map(pr => pr.id)), [model, upto]);
  const live = useMemo(() => {
    const prs = model.prs.slice(0, upto);
    const merged = prs.filter(pr => pr.state === "merged");
    const byRepo = rollup(merged, v => v.length, pr => pr.repo);
    const top = [...byRepo].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => model.repoById[id].name);
    return {
      merged: merged.length, reposMerged: byRepo.size, top,
      open: prs.filter(pr => pr.state === "open").length,
      asOf: prs.length ? prs[prs.length - 1].created : model.totals.first,
    };
  }, [model, upto]);

  const lit = useMemo(() => {
    const key = hover ?? (lang ? { kind: "lang", id: lang } : null);
    if (focus && !key) return new Set([focus]);
    if (!key) return null;
    if (key.kind === "repo" || key.kind === "pr") return new Set([key.repo ?? key.id]);
    if (key.kind === "lang") return new Set(layout.languages.find(l => l.id === key.id)?.members.map(m => m.id));
    if (key.kind === "hub") return new Set(layout.hubs.find(h => h.id === key.id)?.members.map(m => m.id));
    if (key.kind === "domain") return new Set(model.repos.filter(r => r.domain === key.id).map(r => r.id));
    return null;
  }, [hover, lang, focus, layout, model]);

  if (!fit) {
    return (
      <section className={`atlas ${stacked ? "stacked" : ""}`} ref={wrap} style={{ height: stackedH }}>
        <header className="at-head" ref={headRef}><p className="eyebrow">Open source</p><h1>{HEADLINE}</h1></header>
      </section>
    );
  }
  const t = transform ?? home;
  const rel = t.k / fit.k;
  const px = v => v / t.k; // a size that stays constant on screen
  const icon = layout.dotR * Math.pow(rel, -0.45);
  const nodes = layout.nodes.map(n => {
    const [x, y] = rot(n.x, n.y);
    return { n, x, y, shown: n.repo.prs.some(pr => visible.has(pr.id)) };
  });
  const at = new Map(nodes.map(d => [d.n.id, d]));
  const hubs = layout.hubs.map(h => { const [x, y] = rot(h.x, h.y); return { h, x, y }; });
  // Labels stay on screen, clear of the headline and the scrubber.
  const head = headRef.current;
  const obstacles = [];
  if (head && !stacked) obstacles.push({ x0: head.offsetLeft - 12 - t.x, x1: head.offsetLeft + head.offsetWidth + 16 - t.x, y0: head.offsetTop - t.y, y1: head.offsetTop + head.offsetHeight + 12 - t.y });
  const bounds = { x0: 8 - t.x, x1: width - 8 - t.x, y0: (stacked ? headBottom + 8 : 8) - t.y, y1: height - SCRUB + 20 - t.y };
  // Project logos match the pull request icons on screen, and never shrink below 13px.
  const logoS = Math.max(13, icon * t.k * 1.1);
  const labels = placeLabels(nodes, hubs, t.k, rel, lit, mobile, bounds, obstacles, logoS);
  const activeLang = hover?.kind === "lang" ? hover.id : lang;
  const hoveredRepo = hover && (hover.kind === "repo" || hover.kind === "pr") ? model.repoById[hover.repo ?? hover.id] : null;

  return (
    <section className={`atlas ${focus ? "has-focus" : ""} ${dense ? "dense" : ""} ${stacked ? "stacked" : ""}`} ref={wrap}
      style={{ height: stackedH }} aria-label="Open source map">
      <header className="at-head" ref={headRef}>
        <p className="eyebrow">Open source</p>
        <h1>{HEADLINE}</h1>
        <p className="at-sub">{headlineSub(live)}</p>
        <Legend />
      </header>

      <svg ref={svgRef} className="at-svg" width={width} height={height} role="img"
        aria-label={`Map of ${model.repos.length} repositories. The full list follows below.`}
        onClick={e => { if (e.target === svgRef.current) { close(); setLang(null); } }}>
        <g transform={t.toString()}>
          {/* month rings: circles, so they do not need to turn */}
          <g className="at-rings">
            {layout.rings.map(ring => (
              <g key={ring.key}>
                <circle r={ring.r} />
                <text x={px(6)} y={-ring.r - px(5)} style={{ fontSize: px(9.5) }}>{fmtMonth(ring.date).toUpperCase()}</text>
              </g>
            ))}
          </g>

          {/* fields, as arcs with their names set along them */}
          <g className="at-domains">
            {layout.sectors.map(s => {
              const mid = s.mid + spin;
              const lower = Math.sin(mid) > 0.15;
              const r = R + 34;
              const a0 = s.a0 + spin;
              const a1 = s.a1 + spin;
              const [a, b] = lower ? [a1, a0] : [a0, a1];
              const arc = `M${Math.cos(a) * r},${Math.sin(a) * r}A${r},${r} 0 ${s.a1 - s.a0 > Math.PI ? 1 : 0} ${lower ? 0 : 1} ${Math.cos(b) * r},${Math.sin(b) * r}`;
              return (
                <g key={s.id} className={`at-domain ${hover?.kind === "domain" && hover.id === s.id ? "on" : ""}`}
                  onPointerEnter={e => { pause(); setHover({ kind: "domain", id: s.id, at: { x: e.clientX, y: e.clientY } }); }}
                  onPointerLeave={() => { resume(); setHover(null); }}>
                  <path id={`arc-${s.id}`} d={arc} />
                  <path d={arc} className="hit" />
                  <text dy={lower ? px(12) : px(-7)} style={{ fontSize: px(9.5) }}>
                    <textPath href={`#arc-${s.id}`} startOffset="50%" textAnchor="middle">
                      {(DOMAIN_LABEL[s.id] ?? s.label).toUpperCase()} · {s.repos.length}
                    </textPath>
                  </text>
                </g>
              );
            })}
          </g>

          {/* threads: me → organisation → repository */}
          <g className="at-threads">
            {hubs.map(({ h, x, y }) => {
              const on = lit && h.members.some(m => lit.has(m.id));
              const f = flow(0, 0, x, y, 0);
              return (
                <g key={h.id} className={`at-thread ${on ? "on" : ""}`} style={{ opacity: h.members.some(m => at.get(m.id).shown) ? undefined : 0 }}>
                  <path d={f.d} />
                </g>
              );
            })}
            {nodes.map(({ n, x, y, shown }) => {
              const hub = layout.hubOf.get(n.id);
              const [hx, hy] = hub ? rot(hub.x, hub.y) : [0, 0];
              const f = flow(hx, hy, x, y, n.discR + px(3));
              return (
                <g key={n.id} className={`at-thread ${lit?.has(n.id) ? "on" : ""}`} style={{ opacity: shown ? undefined : 0 }}>
                  <path d={f.d} />
                  <circle cx={f.x} cy={f.y} r={px(1.7)} />
                </g>
              );
            })}
            {model.links.map(l => {
              const a = at.get(l.source);
              const b = at.get(l.target);
              const on = lit && (lit.has(l.source) || lit.has(l.target));
              return <path key={l.source + l.target} className={`at-link ${on ? "on" : ""}`} d={`M${a.x},${a.y}Q${((a.x + b.x) / 2) * 0.62},${((a.y + b.y) / 2) * 0.62} ${b.x},${b.y}`} />;
            })}
            {activeLang ? (() => {
              const l = layout.languages.find(x => x.id === activeLang);
              const [lx, ly] = rot(l.x, l.y);
              return l.members.map(m => {
                const f = flow(lx, ly, at.get(m.id).x, at.get(m.id).y, m.discR + px(3));
                return (
                  <g key={m.id} className="at-lang-thread" style={{ "--c": langColor(l.id) ?? undefined }}>
                    <path d={f.d} />
                    <circle cx={f.x} cy={f.y} r={px(1.7)} />
                  </g>
                );
              });
            })() : null}
          </g>

          {/* organisation hubs */}
          <g className="at-hubs">
            {hubs.map(({ h, x, y }) => {
              const side = labels.get(`hub:${h.id}`);
              return (
                <g key={h.id} transform={`translate(${x},${y})`} className={lit && !h.members.some(m => lit.has(m.id)) ? "dim" : ""}
                  onPointerEnter={e => { pause(); setHover({ kind: "hub", id: h.id, at: { x: e.clientX, y: e.clientY } }); }}
                  onPointerLeave={() => { resume(); setHover(null); }}>
                  <rect x={-px(3)} y={-px(3)} width={px(6)} height={px(6)} transform="rotate(45)" />
                  <circle r={px(10)} className="hit" />
                  {side ? <text x={side * px(8)} y={px(3.5)} textAnchor={side > 0 ? "start" : "end"} style={{ fontSize: px(9.5) }}>{h.id}</text> : null}
                </g>
              );
            })}
          </g>

          {/* repositories: one GitHub icon per pull request */}
          <g className="at-nodes">
            {nodes.map(({ n, x, y, shown }, i) => {
              const dim = lit && !lit.has(n.id);
              const side = labels.get(n.id);
              return (
                <g key={n.id} transform={`translate(${x},${y})`}
                  className={`at-node ${dim ? "dim" : ""} ${focus === n.id ? "focus" : ""} ${shown ? "" : "gone"}`}
                  style={{ "--d": `${Math.min(1400, i * 14)}ms` }}
                  tabIndex={shown ? 0 : -1} role="button" aria-label={`${n.repo.id}: ${n.repo.merged} merged, ${n.repo.open} open. Open story.`}
                  onPointerEnter={e => { pause(); setHover({ kind: "repo", id: n.id, at: { x: e.clientX, y: e.clientY } }); }}
                  onPointerMove={e => hover?.kind === "repo" && setHover(h => ({ ...h, at: { x: e.clientX, y: e.clientY } }))}
                  onPointerLeave={() => { resume(); setHover(null); }}
                  onFocus={e => { pause(); const b = e.currentTarget.getBoundingClientRect(); setHover({ kind: "repo", id: n.id, at: { x: b.right, y: b.top } }); }}
                  onBlur={() => { resume(); setHover(null); }}
                  onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open(n.id))}
                  onClick={e => { e.stopPropagation(); open(n.id); }}>
                  <g className="pop">
                    <circle className="halo" r={n.discR + 6} />
                    {n.dots.map(d => (
                      <PrMark key={d.pr.id} pr={d.pr} x={d.x} y={d.y} size={icon} className={visible.has(d.pr.id) ? "" : "gone"}
                        onPointerEnter={e => { e.stopPropagation(); pause(); setHover({ kind: "pr", id: d.pr.id, repo: n.id, at: { x: e.clientX, y: e.clientY } }); }}
                        onPointerLeave={() => setHover({ kind: "repo", id: n.id, at: null })} />
                    ))}
                  </g>
                  {side ? (
                    <g className="at-label" transform={`translate(${side * (n.discR + px(6))},0)`}>
                      <SvgLogo repo={n.repo} x={side * px(logoS / 2)} y={0} size={px(logoS)} />
                      <text x={side * px(logoS + 5)} y={px(3.8)} textAnchor={side > 0 ? "start" : "end"} style={{ fontSize: px(11) }}>{n.repo.name}</text>
                    </g>
                  ) : null}
                </g>
              );
            })}
          </g>

          {/* languages on the outer ring */}
          <g className="at-langs">
            {layout.languages.map(l => {
              const angle = l.angle + spin;
              const c = Math.cos(angle);
              const anchor = c > 0.3 ? "start" : c < -0.3 ? "end" : "middle";
              const on = activeLang === l.id;
              const shown = l.members.some(m => at.get(m.id).shown);
              const x = Math.cos(angle) * layout.RL;
              const y = Math.sin(angle) * layout.RL;
              return (
                <g key={l.id} className={`at-lang ${on ? "on" : ""} ${activeLang && !on ? "dim" : ""}`} style={{ opacity: shown ? undefined : 0 }}
                  role="button" tabIndex={0} aria-pressed={lang === l.id} aria-label={`${l.id}: ${l.lang.prs} pull requests`}
                  onPointerEnter={e => { pause(); setHover({ kind: "lang", id: l.id, at: { x: e.clientX, y: e.clientY } }); }}
                  onPointerLeave={() => { resume(); setHover(null); }}
                  onKeyDown={e => e.key === "Enter" && setLang(v => (v === l.id ? null : l.id))}
                  onClick={e => { e.stopPropagation(); setLang(v => (v === l.id ? null : l.id)); }}>
                  <circle cx={Math.cos(angle) * (layout.RL - 14)} cy={Math.sin(angle) * (layout.RL - 14)} r={px(1.6)} />
                  {(() => {
                    // Logo, then name and count, laid out as one run so any anchor works.
                    const fs = px(10);
                    const s = px(12);
                    const gap = px(6);
                    const icon = langIcon(l.id);
                    const textW = (l.id.length + 1 + String(l.lang.prs).length) * fs * 0.68;
                    const total = (icon ? s + gap : 0) + textW;
                    const gx = anchor === "start" ? x : anchor === "end" ? x - total : x - total / 2;
                    return (
                      <>
                        {icon ? (
                          <svg className="at-lang-icon" x={gx} y={y - s / 2} width={s} height={s} viewBox="0 0 24 24" aria-hidden style={{ fill: langColor(l.id) ?? undefined }}>
                            <path d={icon} />
                          </svg>
                        ) : null}
                        <text x={icon ? gx + s + gap : gx} y={y + px(3.5)} style={{ fontSize: fs }}>{l.id.toUpperCase()} <tspan>{l.lang.prs}</tspan></text>
                      </>
                    );
                  })()}
                  <circle cx={x} cy={y} r={px(18)} className="hit" />
                </g>
              );
            })}
          </g>

          {/* me */}
          <g className="at-me">
            <circle r={px(12)} className="ring" />
            <circle r={px(3.5)} />
            <text y={px(26)} textAnchor="middle" style={{ fontSize: px(10) }}>atishay-kasliwal</text>
          </g>
        </g>
      </svg>

      <div className="at-zoom" role="group" aria-label="Zoom">
        <button onClick={() => zoomRef.current && select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, 1.3)} aria-label="Zoom in">+</button>
        <button onClick={() => zoomRef.current && select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, 1 / 1.3)} aria-label="Zoom out">−</button>
      </div>

      <Scrubber model={model} upto={upto} setUpto={v => { setPlaying(false); setUpto(v); }} playing={playing}
        onPlay={() => { if (upto >= model.prs.length) setUpto(1); setPlaying(p => !p); }} asOf={live.asOf} />

      <Annotation at={!focus && hover?.at ? hover.at : null}>
        {hover?.kind === "pr" ? <PrCaption pr={model.prs.find(p => p.id === hover.id)} repo={hoveredRepo} /> : null}
        {hover?.kind === "repo" && hoveredRepo ? <RepoCaption repo={hoveredRepo} /> : null}
        {hover?.kind === "lang" ? <LangCaption lang={model.languages.find(l => l.id === hover.id)} /> : null}
        {hover?.kind === "hub" ? <HubCaption org={model.orgs.find(o => o.id === hover.id)} /> : null}
        {hover?.kind === "domain" ? <DomainCaption domain={model.domains.find(d => d.id === hover.id)} /> : null}
      </Annotation>

      <aside className={`at-panel ${focus ? "on" : ""}`} style={{ width: panelW }} aria-hidden={!focus}>
        {focus ? <Panel repo={model.repoById[focus]} model={model} onClose={close} /> : null}
      </aside>
    </section>
  );
}

function Panel({ repo, model, onClose }) {
  return (
    <div className="at-panel-inner">
      <button className="at-close label" onClick={onClose}>Close ✕</button>
      <p className="label">{repo.org} · {repo.language} · {DOMAIN_LABEL[repo.domain]}</p>
      <h2 className="repo-title"><Logo repo={repo} size={26} />{repo.name}</h2>
      {repo.description ? <p className="at-desc">{repo.description}</p> : null}
      <p className="label at-facts">{repo.merged} merged · {repo.open} open · {repo.closed} closed · {fmtRange(repo.first, repo.last)}</p>
      <StoryBody repo={repo} model={model} />
    </div>
  );
}

const LangCaption = ({ lang }) => lang ? (
  <>
    <div className="a-repo label">Language · click to pin</div>
    <div className="a-title">{lang.id}</div>
    <div className="a-meta label">{plural(lang.repos.length, "repository", "repositories")} · {lang.merged} merged of {lang.prs}</div>
  </>
) : null;

const HubCaption = ({ org }) => org ? (
  <>
    <div className="a-repo label"><Logo repo={org.repos[0]} size={14} />Organisation</div>
    <div className="a-title">{org.id}</div>
    <div className="a-meta label">{org.repos.map(r => r.name).join(" · ")}</div>
  </>
) : null;

const DomainCaption = ({ domain }) => domain ? (
  <>
    <div className="a-repo label">Field</div>
    <div className="a-title">{DOMAIN_LABEL[domain.id]}</div>
    <div className="a-meta label">{plural(domain.repos.length, "repository", "repositories")} · {domain.repos.reduce((s, r) => s + r.merged, 0)} merged</div>
  </>
) : null;

// Greedy label placement in screen pixels: busiest first, outward side then inward, skipped on
// collision. Clusters are obstacles too. Hovered or lit labels always win.
function placeLabels(nodes, hubs, k, rel, lit, mobile, bounds, obstacles = [], logoS = 13) {
  const placed = [{ x0: -60, x1: 60, y0: -16, y1: 34, own: "me" }, ...obstacles];
  for (const { n, x, y } of nodes) {
    const r = n.discR * k;
    placed.push({ x0: x * k - r, x1: x * k + r, y0: y * k - r, y1: y * k + r, own: n.id });
  }
  const items = [
    ...nodes.filter(d => d.shown).map(({ n, x, y }) => ({ id: n.id, x: x * k, y: y * k, gap: n.discR * k + 6, w: n.repo.name.length * 6.3 + logoS + 7, h: Math.max(8, logoS / 2 + 1), pri: (lit?.has(n.id) ? 1e4 : 0) + n.repo.prs.length * 3 + n.repo.merged, side: x >= 0 ? 1 : -1, own: n.id })),
    ...hubs.map(({ h, x, y }) => ({ id: `hub:${h.id}`, x: x * k, y: y * k, gap: 8, w: h.id.length * 5.9, pri: (lit && h.members.some(m => lit.has(m.id)) ? 1e4 : 0) + h.members.length * 4 - 2, side: x >= 0 ? 1 : -1 })),
  ].sort((a, b) => b.pri - a.pri);
  const budget = rel > 1.6 ? Infinity : mobile ? 16 : nodes.length > 100 ? 40 : 70;
  const inside = b => !bounds || (b.x0 >= bounds.x0 && b.x1 <= bounds.x1 && b.y0 >= bounds.y0 && b.y1 <= bounds.y1);
  const out = new Map();
  let count = 0;
  for (const it of items) {
    if (count >= budget && it.pri < 1e4) break;
    for (const side of [it.side, -it.side]) {
      const x0 = side > 0 ? it.x + it.gap : it.x - it.gap - it.w;
      const box = { x0: x0 - 2, x1: x0 + it.w + 2, y0: it.y - (it.h ?? 8), y1: it.y + (it.h ?? 8) };
      const blocked = placed.some(b => b.own !== it.own && box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0);
      if ((!blocked && inside(box)) || it.pri >= 1e4) {
        placed.push(box);
        out.set(it.id, side);
        count++;
        break;
      }
    }
  }
  return out;
}

function Scrubber({ model, upto, setUpto, playing, onPlay, asOf }) {
  const track = useRef(null);
  const total = model.prs.length;
  const months = useMemo(() => {
    const out = [];
    let last = null;
    model.prs.forEach((pr, i) => {
      const key = `${pr.created.getUTCFullYear()}-${pr.created.getUTCMonth()}`;
      if (key !== last) { out.push({ i, date: pr.created }); last = key; }
    });
    const kept = [];
    for (const m of out) if (!kept.length || (m.i - kept[kept.length - 1].i) / total > 0.07) kept.push(m);
    return kept;
  }, [model, total]);
  const pick = e => {
    const b = track.current.getBoundingClientRect();
    setUpto(Math.max(1, Math.min(total, Math.round(((e.clientX - b.left) / b.width) * total))));
  };
  return (
    <div className="at-scrub">
      <button className="label at-play" onClick={onPlay}>{playing ? "❙❙ Pause" : "▶\uFE0E Replay"}</button>
      <div className="at-track" ref={track}
        role="slider" tabIndex={0} aria-label="Show pull requests up to" aria-valuemin={1} aria-valuemax={total} aria-valuenow={upto} aria-valuetext={fmtDate(asOf)}
        onKeyDown={e => { if (e.key === "ArrowLeft") setUpto(Math.max(1, upto - 1)); if (e.key === "ArrowRight") setUpto(Math.min(total, upto + 1)); }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
        onPointerMove={e => e.buttons && pick(e)}>
        <svg width="100%" height="22" preserveAspectRatio="none" viewBox={`0 0 ${total} 22`}>
          {model.prs.map((pr, i) => (
            <line key={pr.id} x1={i + 0.5} x2={i + 0.5} y1={pr.state === "merged" ? 3 : pr.state === "open" ? 8 : 12} y2={18} className={`${pr.state} ${i < upto ? "" : "after"}`} />
          ))}
        </svg>
        <div className="at-head-line" style={{ left: `${(upto / total) * 100}%` }} />
        {months.map(m => (
          <span key={m.i} className="at-month label" style={{ left: `${(m.i / total) * 100}%` }}>
            {fmtMonth(m.date).slice(0, 3)}{m.date.getUTCMonth() === 0 || m.i === 0 ? ` ${m.date.getUTCFullYear()}` : ""}
          </span>
        ))}
      </div>
      <p className="label at-asof">{fmtDate(asOf)} · {upto}/{total}</p>
    </div>
  );
}
