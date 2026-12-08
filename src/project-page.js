import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./project-page.css";
import "./site-footer.css";
import "./site-nav.css";
import "./stage.js";
import { validThumbnail } from "./card-thumbnails.js";

// A "More work" card shows the thumbnail chosen in Admin when there is one, the same picture as
// its homepage card. The cards are at the bottom and lazy, so this lands before they load.
// Experience cards have no data-card and are left alone.
const cards = document.querySelectorAll(".card[data-card]");
if (cards.length) {
  fetch("/api/card-thumbnails.json")
    .then(response => (response.ok ? response.json() : {}))
    .then(chosen => {
      for (const card of cards) {
        const thumbnail = chosen[card.dataset.card];
        const img = card.querySelector("img");
        if (!img || !validThumbnail(thumbnail)) continue;
        img.srcset = `${thumbnail.small} 640w, ${thumbnail.src} 1080w`;
        img.sizes = "(max-width: 700px) calc(100vw - 32px), 616px";
        img.src = thumbnail.src;
      }
    })
    .catch(() => {});
}
