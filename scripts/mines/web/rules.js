// The rules of the game, and where the mines go. Nothing here touches the page.
// The fields are numbered row by row. A game is { wide, fields }, each field { mine, open, flag }.

/** The levels: how much of the board they take, and which part of the fields are mines. */
const LEVELS = {
  e: { name: 'Easy', part: 0.6, mines: 0.12 },
  m: { name: 'Medium', part: 0.8, mines: 0.16 },
  h: { name: 'Hard', part: 1, mines: 0.2 },
};
const FIELD = 48; // no field is smaller than this, in dp

/** The board of [level] that fits into [wide] by [tall] dp: { wide, high, mines }. */
function sizeOf(level, wide, tall) {
  const { part, mines } = LEVELS[level], limit = (n, low, high) => Math.min(high, Math.max(low, n));
  const across = limit(Math.floor(wide / FIELD), 5, 10), most = limit(Math.floor(tall / FIELD), 6, 12);
  const high = Math.max(6, Math.round(most * part));
  return { wide: across, high, mines: Math.round(across * high * mines) };
}

const neighbors = [];
/** The up to 8 fields around [i], on a board of [size] fields, [wide] across. */
function around(i, wide, size) {
  const known = (neighbors[wide * 1000 + size] ??= Array.from({ length: size }, (_, at) => {
    const list = [], x = at % wide;
    for (let dy = -wide; dy <= wide; dy += wide) for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && x + dx >= 0 && x + dx < wide && at + dy >= 0 && at + dy < size) list.push(at + dy + dx);
    }
    return list;
  }));
  return known[i];
}

/** Which fields open with [i]: itself, and all around each one that has no mine around it. */
function opens(mine, wide, i, isOpen = () => false) {
  const all = new Set([i]);
  for (const at of all) {
    const near = around(at, wide, mine.length);
    if (!near.some((n) => mine[n])) for (const n of near) if (!isOpen(n)) all.add(n);
  }
  return [...all];
}

/**
 * Whether the board can be solved from a first tap on [first] with no guess: by the number of a field, by two numbers
 * where one's closed fields are all the other's too, and by how many mines are left.
 */
function isFair(mine, wide, first) {
  const size = mine.length, total = mine.filter(Boolean).length;
  const open = Array(size).fill(false), found = Array(size).fill(false);
  const uncover = (i) => { for (const at of opens(mine, wide, i, (n) => open[n])) open[at] = true; };
  uncover(first);
  for (;;) {
    let next = false;
    const safe = (list) => { for (const i of list) if (!open[i]) { uncover(i); next = true; } };
    const mined = (list) => { for (const i of list) if (!found[i]) { found[i] = true; next = true; } };
    const closed = open.map((_, i) => i).filter((i) => !open[i] && !found[i]);
    if (!closed.length) return true;
    const hidden = total - found.filter(Boolean).length;
    if (hidden === 0) { safe(closed); continue; }
    if (hidden === closed.length) return true;
    // What each open number says: [n] mines are among [list].
    const says = [];
    for (let i = 0; i < size; i++) {
      if (!open[i]) continue;
      const near = around(i, wide, size), list = near.filter((n) => !open[n] && !found[n]);
      if (list.length) says.push({ list, n: near.filter((k) => mine[k] && !found[k]).length });
    }
    for (const { list, n } of says) if (n === 0) safe(list); else if (n === list.length) mined(list);
    if (next) continue;
    for (const a of says) for (const b of says) {
      if (a === b || a.list.length >= b.list.length || !a.list.every((i) => b.list.includes(i))) continue;
      const rest = b.list.filter((i) => !a.list.includes(i));
      if (b.n === a.n) safe(rest); else if (b.n - a.n === rest.length) mined(rest);
      if (next) break;
    }
    if (!next) return false;
  }
}

/**
 * Lays [mines] mines on a board once its first field was tapped: none there or right around it, and so that no guess is
 * ever needed. With no such board in 300 tries it takes one mine less.
 */
function lay(wide, high, mines, first, random = Math.random) {
  const size = wide * high, near = around(first, wide, size);
  const free = Array.from({ length: size }, (_, i) => i).filter((i) => i !== first && !near.includes(i));
  for (let n = Math.min(mines, free.length), tries = 1; ; tries++) {
    const mine = Array(size).fill(false);
    for (let k = 0; k < n; k++) {
      const j = k + Math.floor(random() * (free.length - k));
      [free[k], free[j]] = [free[j], free[k]];
      mine[free[k]] = true;
    }
    if (isFair(mine, wide, first)) return mine;
    if (tries % 300 === 0) n--;
  }
}

const newGame = ({ wide, high }) => ({ wide, fields: Array.from({ length: wide * high }, () => ({ mine: false, open: false, flag: false })) });
const minesAround = ({ wide, fields }, i) => around(i, wide, fields.length).filter((n) => fields[n].mine).length;
const isLaid = ({ fields }) => fields.some((f) => f.mine);
const isLost = ({ fields }) => fields.some((f) => f.mine && f.open);
const isWon = (game) => isLaid(game) && game.fields.every((f) => f.mine !== f.open);

/**
 * A tap on field [i] opens it, and more with it where no mine is near. On an open number with as many flags around it,
 * it opens the others around. Null when nothing opens.
 */
function open(game, i) {
  const { wide, fields } = game, mine = fields.map((f) => f.mine);
  let list = [i];
  if (fields[i].open) {
    const near = around(i, wide, fields.length), flags = near.filter((n) => fields[n].flag).length;
    if (!flags || flags !== minesAround(game, i)) return null;
    list = near;
  }
  list = list.filter((n) => !fields[n].flag && !fields[n].open);
  if (!list.length) return null;
  const all = new Set();
  for (const n of list) for (const at of mine[n] ? [n] : opens(mine, wide, n, (k) => fields[k].open || fields[k].flag)) all.add(at);
  return { wide, fields: fields.map((f, n) => (all.has(n) ? { ...f, open: true } : f)) };
}

const flag = ({ wide, fields }, i) => (fields[i].open ? null : { wide, fields: fields.map((f, n) => (n === i ? { ...f, flag: !f.flag } : f)) });

// As text, for the plugin to keep, a letter a field: "o" open, "x" the mine that was hit, "m" a closed mine, "F" a flag
// on a mine, "f" a flag on none, "." closed.
const toText = ({ fields }) => fields.map((f) => (f.open ? (f.mine ? 'x' : 'o') : f.flag ? (f.mine ? 'F' : 'f') : f.mine ? 'm' : '.')).join('');
function fromText(text, wide) {
  if (!/^[oxmFf.]{30,120}$/.test(text ?? '') || !(wide >= 5 && wide <= 10) || text.length % wide) return null;
  return { wide, fields: [...text].map((c) => ({ mine: 'xmF'.includes(c), open: 'ox'.includes(c), flag: 'Ff'.includes(c) })) };
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
