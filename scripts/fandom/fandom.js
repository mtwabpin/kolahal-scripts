// fandom.js — summary of an article from a Fandom wiki (the wiki's own API, no key).
// @command
// @desc Fandom wiki summary: fandom [<wiki>] <topic> (no topic: a random article)
// @usage [<wiki>] [<topic>]
// @title Fandom
// @icon book
// @author Kolahal
// @version 1.1
// @requires 1.0.0
// @tags wiki, books, films, games
// @option wikis "dune, three-body-problem" The wikis you read, by the first part of their address (dune in dune.fandom.com). The first one is used when you name none
// @option facts 6 How many facts from the article's info box to show, 0 for none
// @option pictures on|off The article's picture under its title; off saves data
// @uses internet
// @connects *.fandom.com static.wikia.nocookie.net
// @service Fandom
// @terms https://www.fandom.com/terms-of-use
// @content people
//
// Usage:
//   fandom arrakis          from the first wiki in the option wikis
//   fandom three luo ji     from another one of them; the start of its name is enough
//   fandom starwars: yoda   from any wiki, with a colon after its name
//   fandom                  a random article
//
// The summary is the article's opening text. When that is very short, its first section follows.
// The article's picture shows under its title; tap the title to open the article.
// The text on Fandom's wikis is CC BY-SA. A picture has its own license, on its page in the wiki.

const MAX_CHARS = 700;
const SHORT = 250; // an opening shorter than this gets the first section after it
const MAX_FACT = 90;

// A failure: what didn't work, in the theme's bad colour, and why under it.
const fail = (what, why) => log(fmt.color("bad", what), why);
const cut = (t, max) => (t.length > max ? t.slice(0, max).replace(/[\s,;]+\S*$/, "") + "…" : t);

// ---- Which wiki, and which topic ----

const wikis = (options.wikis || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
let wiki = wikis[0] || "dune";
let topic = (argline || "").trim();

const named = /^([a-z0-9][a-z0-9-]*)\s*:\s*/i.exec(topic);
if (named) {
  wiki = named[1].toLowerCase();
  topic = topic.slice(named[0].length).trim();
} else {
  const first = topic.split(/\s+/)[0].toLowerCase();
  const mine = wikis.find((w) => w === first) || (first.length >= 3 && wikis.find((w) => w.startsWith(first)));
  if (mine) {
    wiki = mine;
    topic = topic.slice(first.length).trim();
  }
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(wiki)) return fail("No article", `'${wiki}' isn't a wiki's name, such as dune`);

const base = `https://${wiki}.fandom.com`;

async function api(params) {
  const query = Object.entries({ ...params, format: "json", formatversion: 2 })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  const r = await http.get(`${base}/api.php?${query}`);
  if (r.status === 404) throw new Error(`Fandom has no wiki named '${wiki}'`);
  if (r.status === 403) throw new Error("Fandom refused the request (HTTP 403)");
  if (!r.ok) throw new Error(`Fandom answered HTTP ${r.status}`);
  try {
    return JSON.parse(r.body);
  } catch (e) {
    throw new Error("Fandom sent a web page instead of data");
  }
}

// ---- From the article's HTML to text ----

const letter = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "");

function text(html) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&#(\d{1,7});/g, (_, n) => letter(parseInt(n, 10)))
    .replace(/&#x([\da-f]{1,6});/gi, (_, n) => letter(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([,.;:)])/g, "$1")
    .trim();
}

// The HTML without its <tag> parts, the ones inside each other too.
function without(html, tag) {
  const marks = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  let out = "";
  let depth = 0;
  let from = 0;
  for (let m; (m = marks.exec(html)); ) {
    if (!m[1]) {
      if (depth === 0) out += html.slice(from, m.index);
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0) from = marks.lastIndex;
    }
  }
  return depth === 0 ? out + html.slice(from) : out;
}

// The paragraphs of a page's HTML: no info box, notices, quotes, pictures or footnote numbers.
function paragraphs(html) {
  const plain = ["aside", "table", "figure", "blockquote", "style", "script", "sup"].reduce(without, html);
  const all = [...plain.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1]))
    .filter((t) => t.length > 1 && !/^(This article is about|For other uses)\b/i.test(t));
  // Short lines before the text are the wiki's own notices, such as "This page was made a Featured Article".
  const start = all.findIndex((t) => t.length >= 60);
  return start > 0 ? all.slice(start) : all;
}

// The info box's facts: [label, value], several values with commas between them.
function facts(html) {
  const found = [];
  const box = /<aside\b[\s\S]*?<\/aside>/i.exec(html);
  if (!box) return found;
  const rows = /pi-data-label[^>]*>([\s\S]*?)<\/h3>\s*<div[^>]*pi-data-value[^>]*>([\s\S]*?)<\/div>/gi;
  for (const m of box[0].matchAll(rows)) {
    const value = without(without(m[2], "sup"), "style")
      .replace(/<br\b[^>]*>|<\/?(li|p)\b[^>]*>|\n/gi, "\n")
      .split("\n")
      .map(text)
      .filter(Boolean)
      .join(", ")
      .replace(/([,;:]),/g, "$1");
    const label = text(m[1]).replace(/:$/, "");
    if (label && value) found.push([label, cut(value, MAX_FACT)]);
  }
  return found;
}

// ---- The article ----

// The best title for a topic: one that starts with it, else the first that mentions it.
async function find(query) {
  const titles = (await api({ action: "opensearch", search: query, limit: 5, namespace: 0 }))[1] || [];
  const same = titles.find((t) => t.toLowerCase() === query.toLowerCase());
  if (same || titles.length) return same || titles[0];
  const found = await api({ action: "query", list: "search", srsearch: query, srlimit: 1, srnamespace: 0 });
  const first = ((found.query || {}).search || [])[0];
  return first ? first.title : null;
}

async function random() {
  const found = await api({ action: "query", list: "random", rnnamespace: 0, rnlimit: 1 });
  const first = ((found.query || {}).random || [])[0];
  return first ? first.title : null;
}

// A page's section as HTML with its title; 0 is what comes before the first heading.
async function section(title, number) {
  const r = await api({
    action: "parse", page: title, prop: "text", section: number, redirects: 1, disableeditsection: 1, disabletoc: 1,
  });
  return r.parse || null;
}

// The article's main picture, about as wide as the log, or null. An article is fine without one.
async function picture(title) {
  if (options.pictures === "off") return null;
  try {
    const r = await api({
      action: "query", prop: "pageimages", piprop: "thumbnail", pithumbsize: 960, titles: title, redirects: 1,
    });
    const first = ((r.query || {}).pages || [])[0];
    return (first && first.thumbnail && first.thumbnail.source) || null;
  } catch (e) {
    return null;
  }
}

let title;
let image;
let article;
let words;
try {
  title = topic ? await find(topic) : await random();
  if (!title) return log(fmt.color("muted", `The ${wiki} wiki has nothing for '${topic}'`));
  [article, image] = await Promise.all([section(title, 0), picture(title)]);
  if (!article) return fail("No article", `The ${wiki} wiki didn't send '${title}'`);
  words = paragraphs(article.text).join("\n\n");
  if (words.length < SHORT) {
    const next = await section(title, 1);
    if (next) words = [words, ...paragraphs(next.text)].filter(Boolean).join("\n\n");
  }
} catch (e) {
  return fail("No article", `${e.message || e}`);
}

const url = `${base}/wiki/${encodeURIComponent(article.title.replace(/ /g, "_"))}`;
const credit = fmt.color("muted", `From the ${wiki} wiki on Fandom, CC BY-SA`);
const summary = cut(words, MAX_CHARS) || "This article has no opening text";
const ctx = { url, copy: `${article.title}\n${words}\n${url}` };
if (image) ctx.image = image;
log(article.title, `${summary}\n${credit}`, ctx);

const most = parseInt(options.facts, 10);
const shown = facts(article.text).slice(0, most >= 0 ? most : 6);
if (shown.length) log(fmt.color("muted", "Facts"), fmt.table(shown), { url });
