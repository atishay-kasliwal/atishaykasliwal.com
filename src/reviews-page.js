// /reviews/. The static page (scripts/build-reviews-page.mjs) lists every card in one list, and the
// page scrolls. This packs the cards into columns and locks the page to one screen. The columns
// drift, odd ones up and even ones down: hovering or focusing a column pauses it, and the Pause
// button stops them all. With reduced motion they stand still and the card area scrolls.
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./case-study.css";
import "./reviews-page.css";
import "./site-footer.css";
import "./site-nav.css";

const SPEED = 20; // pixels per second
const wall = document.querySelector(".rv-wall");
const pause = document.querySelector(".rv-pause");
const still = window.matchMedia("(prefers-reduced-motion: reduce)");

const columnsFor = width => (width >= 1500 ? 5 : width >= 1150 ? 4 : width >= 800 ? 3 : 2);

if (wall) {
  const moving = !still.matches;
  const cards = [...wall.children];
  const cols = document.createElement("div");
  cols.className = moving ? "rv-cols" : "rv-cols is-still";
  cols.setAttribute("role", "region");
  cols.setAttribute("aria-label", wall.getAttribute("aria-label"));
  let count = 0;

  // Fills each column from the shortest first, by text length, so they end up about as tall.
  const layout = () => {
    const next = columnsFor(window.innerWidth);
    if (next === count) return;
    count = next;
    cols.replaceChildren();
    cols.style.setProperty("--cols", String(count));
    const lists = Array.from({ length: count }, () => {
      const list = document.createElement("ul");
      list.className = "rv-track";
      return { list, weight: 0 };
    });
    for (const card of cards) {
      const target = lists.reduce((a, b) => (b.weight < a.weight ? b : a));
      target.list.append(card);
      target.weight += card.textContent.length + 160;
    }
    for (const { list } of lists) {
      // The second copy (only when moving) is only there for the loop: hidden from assistive tech and the tab order.
      for (const card of moving ? [...list.children] : []) {
        const copy = card.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.querySelectorAll("a").forEach(a => (a.tabIndex = -1));
        list.append(copy);
      }
      const col = document.createElement("div");
      col.className = "rv-col";
      col.append(list);
      cols.append(col);
    }
    if (moving) requestAnimationFrame(timing);
  };

  // Same speed in every column whatever its height, a little different per column so they
  // don't move in step.
  const timing = () => {
    cols.querySelectorAll(".rv-track").forEach((track, i) => {
      const loop = track.scrollHeight / 2;
      track.style.setProperty("--dur", `${(loop / (SPEED * (1 + ((i * 7) % 5) * 0.06))).toFixed(1)}s`);
      // Start each column at a different point of its loop.
      track.style.animationDelay = `-${(((i * 37) % 100) / 100) * (loop / SPEED)}s`;
    });
  };

  wall.replaceWith(cols);
  document.body.classList.add("is-fixed");
  layout();
  if (pause && moving) {
    pause.hidden = false;
    pause.addEventListener("click", () => {
      const paused = cols.classList.toggle("is-paused");
      pause.setAttribute("aria-pressed", String(paused));
      pause.textContent = paused ? "Play" : "Pause";
    });
  }
  let frame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const before = count;
      layout();
      if (count === before && moving) timing();
    });
  });
  // Card heights change once the web font arrives.
  if (moving) document.fonts?.ready.then(timing);
}
