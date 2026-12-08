import { loadChosen } from "../_lib/card-thumbnails.js";
import { SITE_HEADERS } from "../_lib/public-headers.js";

// The card thumbnails chosen in Admin, for pages other than the homepage (which gets them inlined
// by functions/index.js). Project pages read this to show the same picture on their "More work"
// cards (src/project-page.js). Same 30-second cache and checks as the homepage: only cards that
// exist and photos-domain URLs. If D1 can't be read, nothing is chosen and the built images stay.
const HEADERS = {
  ...SITE_HEADERS,
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "public, max-age=30",
};

export async function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  let chosen = {};
  try {
    chosen = await loadChosen(env);
  } catch (error) {
    console.error("card-thumbnails.json: D1 unavailable; nothing chosen.", error);
  }
  return new Response(request.method === "HEAD" ? null : JSON.stringify(chosen), { headers: HEADERS });
}
