// Sizes the homepage headline (index.html, .hero-lead) and the small line under it (.soft) so
// each one's widest line ends where the facts row below ends: the right edge of the open source
// logos and their ↗. Wide screens only; phones keep the stylesheet's sizes. Short windows cap the
// headline by height so it never runs into the masthead or the facts row, and the small line stays
// between 13px and 26px. Without JavaScript the stylesheet's sizes stand.
const WIDE = "(min-width: 701px)";
const LINES = [
  { selector: ".hero-lead", max: () => innerHeight * 0.095, min: 0 },
  { selector: ".hero-copy .soft", max: () => 26, min: 13 },
];

// The widest line box of an element, from its text's client rects grouped by line.
function widestLine(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines = new Map();
  for (const rect of range.getClientRects()) {
    if (!rect.width) continue;
    const key = Math.round(rect.top);
    const line = lines.get(key) ?? { left: Infinity, right: -Infinity };
    line.left = Math.min(line.left, rect.left);
    line.right = Math.max(line.right, rect.right);
    lines.set(key, line);
  }
  let widest = 0;
  for (const { left, right } of lines.values()) widest = Math.max(widest, right - left);
  return widest;
}

export function setupHeroFit() {
  const end = document.querySelector(".hero-facts > div:last-child a");
  const lines = LINES.map(line => ({ ...line, el: document.querySelector(line.selector) })).filter(line => line.el);
  if (!end || !lines.length) return;
  const wide = matchMedia(WIDE);

  const fitOne = ({ el, max, min }) => {
    el.style.removeProperty("font-size");
    if (!wide.matches) return;
    const target = end.getBoundingClientRect().right - el.getBoundingClientRect().left;
    if (target <= 0) return;
    // Twice: the first pass gets close, the second corrects for rounding in the font's metrics.
    for (let pass = 0; pass < 2; pass += 1) {
      const current = parseFloat(getComputedStyle(el).fontSize);
      const widest = widestLine(el);
      if (!widest) return;
      const size = Math.max(min, Math.min((current * target) / widest, max()));
      el.style.fontSize = `${size.toFixed(2)}px`;
    }
  };
  const fit = () => lines.forEach(fitOne);

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };
  document.fonts?.ready.then(schedule);
  new ResizeObserver(schedule).observe(end);
  addEventListener("resize", schedule);
  wide.addEventListener("change", schedule);
  schedule();
}
