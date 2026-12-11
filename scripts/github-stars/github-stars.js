// github-stars.js — the stars of a GitHub repository, in a widget, every hour, and a page of their course.
// @title GitHub stars
// @desc The stars of a GitHub repository, set by its repo option: a widget, and a page of their course
// @usage [repo [<owner/name>]]
// @author Kolahal
// @version 1.2
// @widget stat 2x1
// @page repo
// @every 1h
// @tags github, stars, number
// @requires 0.5.38
// @option repo "" The repository, as owner/name, such as mtwabpin/kolahal
// @connects api.github.com
// @service GitHub
// @terms https://docs.github.com/en/site-policy/github-terms/github-terms-of-service
// @content data
//
// Talks to: api.github.com, with no key. GitHub allows 60 such requests an hour from a phone, and
// this asks once an hour.
//
// Its widget, once you placed it on the widgets page, shows the stars large, with the repository
// under it. A tap opens the repository; History in its menu (a long-press) opens its page. Set it
// up in the plugin's sheet (Options), or with:
//   plugin set github-stars repo mtwabpin/kolahal
// It logs no number: the widget is what it is for.
//
// Usage:
//   gui github-stars                  the page of its repository
//   gui github-stars repo owner/name  the page of another one
//
// The page shows the stars with their change over the last 30 days, a line of one count a day
// for the last 60 days, and the repository's forks, open issues, watchers, language, last push and
// licence from the same answer, with a row that opens it on GitHub. Refresh asks GitHub again. It
// keeps the last count of each day, 60 days, from its hourly runs; the page asks nothing more.
// Pages are in Lab (Plugin pages on Settings' Lab page); without them it writes the figures in the
// log.

// The widgets page asked for this run.
const quiet = !!event && event.name === "widget";
// repo [owner/name]: the page, from gui github-stars or the card's menu.
const paged = (args[0] || "").toLowerCase() === "repo";
// The card's heading and the page's title: the same words as its @title line.
const TITLE = "GitHub stars";

// A failure: what didn't work, in the theme's bad color, and why under it. In a run for the
// widget it is an error instead, so the run counts as failed and the card says so. The card keeps
// the number it had.
// For the page it is the page's one card, so a page that opens loading says why.
const fail = (what, why) => {
  if (quiet) throw new Error(`${what}: ${why}`);
  if (paged && page.show({ title: TITLE, cards: [{ kind: "text", size: "4x1", text: `${what}: ${why}` }] })) return;
  log(fmt.color("bad", what), why);
};

// Only a placed widget is filled. Until then its timer has nothing to do, so it asks no site.
const placed = typeof widget !== "undefined" && (quiet || allowed("widget"));
if (!placed && !paged) {
  // Say once where the widget is, for a run by hand. Later runs say nothing.
  if (!store.get("told")) {
    store.set("told", "1");
    log(fmt.color("muted", "github-stars fills a widget: add it on the widgets page (+ at the top)"));
  }
  return;
}

// "owner/name", also from a pasted address: "https://github.com/owner/name". The page's words
// can name another; the card shows only its own.
const clean = (s) => (s || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$|\/+$/g, "");
const repo = clean(args[1] || options.repo);
const own = repo.toLowerCase() === clean(options.repo).toLowerCase();

// Not set up yet. This is no failure, so the card says what to set. It has no tap of its own, so
// a tap on it runs this again.
if (repo === "") {
  if (paged) return fail("No repository", "plugin set github-stars repo owner/name");
  widget.show({ title: TITLE, icon: "star", value: "–", label: "Set its repo option, then tap here" });
  return;
}
if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return fail("No stars", "Its repo option must be owner/name, such as mtwabpin/kolahal");

let r;
try {
  // Kept for 10 minutes: a tap right after a run asks GitHub nothing new. The page's Refresh asks
  // again.
  const address = `https://api.github.com/repos/${repo}`;
  r = event && event.name === "page" ? await http.get(address) : await http.cached(address, 600);
} catch (e) {
  return fail("No stars", `Network error: ${e.message || e}`);
}
if (r.status === 404) return fail("No stars", `GitHub has no public repository ${repo}`);
if (r.status === 403 || r.status === 429) return fail("No stars", "GitHub asks to wait: too many requests from this network");
if (!r.ok) return fail("No stars", `GitHub answered HTTP ${r.status}`);

let data;
try {
  data = JSON.parse(r.body);
} catch (e) {
  return fail("No stars", "GitHub didn't send JSON");
}
if (typeof data.stargazers_count !== "number") return fail("No stars", "GitHub sent no star count");

// 12345 -> "12,345": commas from 10,000 up, so 2026 stays "2026".
const stars = data.stargazers_count;
const value = stars >= 10000 ? String(stars).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : String(stars);

const name = data.full_name || repo;
const home = /^https:\/\//.test(data.html_url || "") ? data.html_url : `https://github.com/${repo}`;

// One count a day, the day's last, for the last 60 days: [["2026-12-11", 1234], …].
const pad = (n) => String(n).padStart(2, "0");
const dayOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = dayOf(new Date());
const daysKey = `days.${repo.toLowerCase()}`;
let days = [];
try {
  days = JSON.parse(store.get(daysKey) || "[]").filter((d) => Array.isArray(d) && typeof d[1] === "number");
} catch (e) {
  days = [];
}
days = days.filter(([d]) => d !== today).concat([[today, stars]]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-60);
store.set(daysKey, JSON.stringify(days));

// Its timer fills it every hour, and it counts as old after two hours: after a run that was missed.
// History in its menu opens the page of this repository.
if (typeof widget !== "undefined" && own) {
  widget.show({
    title: TITLE,
    icon: "star",
    value,
    label: name,
    tap: { url: home, label: "Open the repository" },
    menu: [{ label: "History", args: `repo ${repo}` }],
    staleAfter: 2 * 3600,
  });
}
if (!paged) return;

// The change on the oldest count of the last 30 days. A stat's delta holds 16 characters, so the
// card says "+41, 30 days"; the log says "+41 in 30 days".
const at = (d) => Date.parse(`${d}T12:00:00`);
const back = days.find(([d]) => d !== today && at(today) - at(d) <= 30 * 86400000);
const change = back ? stars - back[1] : null;
const span = back ? Math.round((at(today) - at(back[0])) / 86400000) : 0;
const moved = change == null ? null : `${change >= 0 ? "+" : "−"}${Math.abs(change)}`;
const over = `${span} day${span === 1 ? "" : "s"}`;
const delta = moved == null ? undefined : `${moved}, ${over}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
const pushed = typeof data.pushed_at === "string" ? `${short(data.pushed_at.slice(0, 10))} ${data.pushed_at.slice(0, 4)}` : null;
const count = (n) => (typeof n === "number" ? String(n) : "–");
const rows = [
  { title: "Forks", trailing: count(data.forks_count), icon: "call_split" },
  { title: "Open issues", detail: "Pull requests count too", trailing: count(data.open_issues_count), icon: "bug" },
  { title: "Watchers", trailing: count(data.subscribers_count), icon: "visibility" },
  ...(data.language ? [{ title: "Language", trailing: String(data.language).slice(0, 24), icon: "code" }] : []),
  ...(pushed ? [{ title: "Last push", trailing: pushed, icon: "clock" }] : []),
  ...(data.license && data.license.spdx_id && data.license.spdx_id !== "NOASSERTION"
    ? [{ title: "Licence", trailing: String(data.license.spdx_id).slice(0, 24), icon: "book" }] : []),
  { title: "Open on GitHub", icon: "link", color: "link", tap: { url: home, label: "Open the repository" } },
];
const line = days.length >= 2
  ? {
    kind: "chart", size: "4x2", style: "line", points: days.map(([, n]) => n), label: "A count a day",
    labels: [short(days[0][0]), "Today"],
    summary: `Stars from ${days[0][1]} on ${short(days[0][0])} to ${stars} today, ${days.length} days.`,
  }
  : { kind: "text", size: "4x1", text: "It keeps one count a day: the line starts tomorrow." };
const shown = page.show({
  title: TITLE,
  subtitle: name,
  cards: [
    {
      kind: "stat", size: "4x1", icon: "star", value, label: name, delta,
      trend: change == null ? undefined : change > 0 ? "up" : change < 0 ? "down" : "flat",
    },
    line,
    { kind: "list", size: "4x4", items: rows },
  ],
  buttons: [{ label: "Refresh", icon: "refresh", args: `repo ${repo}` }],
});
if (!shown) {
  log(name, fmt.stats([
    [value, moved == null ? "stars" : `stars, ${moved} in ${over}`],
    [count(data.forks_count), "forks"],
    [count(data.open_issues_count), "open issues"],
  ]), { url: home });
}
