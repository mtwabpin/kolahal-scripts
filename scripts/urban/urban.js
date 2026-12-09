// @title Urban Dictionary
// @icon dictionary
// @desc Slang from Urban Dictionary, written by anyone and sometimes crude: urban <term>
// @author Kolahal
// @version 1.0
// @command
// @usage <term>
// @tags dictionary, slang, words
// @requires 0.4.1
// @connects api.urbandictionary.com
// @service Urban Dictionary
// @terms https://urbandictionary.help/tos/
// @content people
//
// Talks to: api.urbandictionary.com (Urban Dictionary's public API, no key).
// `urban no cap`: the term, its most liked definition with an example muted under it, then its
// votes and who wrote it. Tap a line to open the definition on Urban Dictionary.

// A failure: what didn't work, in the theme's bad colour, and why under it.
const fail = (what, why) => log(fmt.color("bad", what), why);

// Urban Dictionary marks links to other entries as [word]: keep the words, drop the brackets.
const clean = (s) => (s || "").replace(/\r\n?/g, "\n").replace(/\[([^\]]*)\]/g, "$1").trim();
// 1204 → "1,204".
const count = (n) => String(Math.max(0, Math.floor(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const term = (argline || "").trim().replace(/\s+/g, " ");
if (!term) return log(fmt.color("muted", "Usage: urban <term>"));
if (term.length > 100) return fail("No definition", "The term is too long: at most 100 characters");

let r;
try {
  r = await http.get(`https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(term)}`);
} catch (e) {
  return fail("No definition", `Network error: ${e.message || e}`);
}
if (!r.ok) return fail("No definition", `Urban Dictionary answered HTTP ${r.status}`);

let list;
try {
  list = JSON.parse(r.body).list;
} catch (e) {
  return fail("No definition", "Urban Dictionary sent something unexpected");
}
if (!Array.isArray(list) || list.length === 0) return log(fmt.color("muted", `No Urban Dictionary entry for '${term}'`));

// The most liked definition; on a tie, the one Urban Dictionary lists first.
const top = list.reduce((best, d) => ((Number(d.thumbs_up) || 0) > (Number(best.thumbs_up) || 0) ? d : best));
const headword = clean(top.word) || term;
const url = top.permalink || `https://www.urbandictionary.com/define.php?term=${encodeURIComponent(term)}`;
const definition = clean(top.definition);
const example = clean(top.example);

log(fmt.bold(headword), null, { url, copy: headword });
// A small space above the definition (gap, from Kolahal 0.5.0; older ones ignore it).
log(definition, example ? `“${example}”` : null, { url, copy: definition, gap: true });

// Votes, when it has any, then who wrote it and when: "1,204 up · 98 down · by someone, 2018".
const up = Number(top.thumbs_up) || 0;
const down = Number(top.thumbs_down) || 0;
const year = /^\d{4}/.test(top.written_on || "") ? top.written_on.slice(0, 4) : "";
const author = (top.author || "").trim();
const parts = [];
if (up > 0 || down > 0) parts.push(`${count(up)} up · ${count(down)} down`);
if (author) parts.push(`by ${author}` + (year ? `, ${year}` : ""));
if (parts.length > 0) log(fmt.color("muted", parts.join(" · ")), null, { url });
