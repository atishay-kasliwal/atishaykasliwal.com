// Turns a GitHub comment body (markdown) into the plain text shown on /reviews/.
// Quoted lines are someone else's words, and code blocks, images, tables and HTML are not
// readable as a quote, so they go. Links keep their text, emphasis and inline code lose their marks.
const SHORTCODES = { tada: "🎉", pray: "🙏", "+1": "👍", thumbsup: "👍", rocket: "🚀", heart: "❤️", hugs: "🤗", smile: "😄", sparkles: "✨", clap: "👏", fire: "🔥", raised_hands: "🙌" };

export function cleanReviewText(body = "") {
  let text = String(body).replace(/\r\n?/g, "\n");
  text = text.replace(/<!--[\s\S]*?-->/g, "");
  text = text.replace(/<details[\s\S]*?<\/details>/gi, "");
  text = text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, "");
  text = text
    .split("\n")
    .filter(line => !/^\s*>/.test(line) && !/^\s*\|.*\|\s*$/.test(line) && !/^\s*[-*_]{3,}\s*$/.test(line))
    .join("\n");
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  text = text.replace(/<img[^>]*>/gi, "");
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  text = text.replace(/<\/?[a-z][^>]*>/gi, "");
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, "");
  text = text.replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/gm, "");
  text = text.replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1$2");
  text = text.replace(/`([^`\n]+)`/g, "$1");
  text = text.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  text = text.replace(/https?:\/\/\S+/g, "");
  text = text.replace(/:([a-z0-9_+-]+):/g, (code, name) => SHORTCODES[name] ?? "");
  text = text.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").replace(/\n{2,}/g, "\n").trim();
  // A body that was only links, code or quotes leaves punctuation behind.
  return /[A-Za-zÀ-￿]/.test(text) ? text : "";
}
