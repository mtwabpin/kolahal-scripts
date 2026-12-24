// The rules of sudoku, and how a new one is made. Nothing here touches the page.
// The fields are 0 to 80, row by row. A grid is a list of 81 numbers, 0 for an empty field.

const ROW = [], COLUMN = [], BOX = [];
const UNITS = Array.from({ length: 27 }, () => []); // the 9 rows, the 9 columns, the 9 boxes
for (let i = 0; i < 81; i++) {
  ROW[i] = Math.floor(i / 9);
  COLUMN[i] = i % 9;
  BOX[i] = Math.floor(ROW[i] / 3) * 3 + Math.floor(COLUMN[i] / 3);
  UNITS[ROW[i]].push(i);
  UNITS[9 + COLUMN[i]].push(i);
  UNITS[18 + BOX[i]].push(i);
}
/** The 20 fields that share a row, a column or a box with a field. */
const PEERS = ROW.map((_, i) => ROW.map((_, j) => j).filter((j) => j !== i && (ROW[i] === ROW[j] || COLUMN[i] === COLUMN[j] || BOX[i] === BOX[j])));

/** The numbers that may be in a field, as bits: bit 0 is 1, bit 8 is 9. */
const ALL = 511;
const bit = (number) => 1 << (number - 1);
const count = (bits) => { let n = 0; for (; bits; bits &= bits - 1) n++; return n; };
const numberOf = (bits) => 32 - Math.clz32(bits);

function shuffled(list, random) {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/**
 * Solves [grid] as a person does, with no guess. With [hard], also with numbers that are tied to one line of a box, and
 * with pairs. Gives the solved grid, or null when it takes more than that. A grid solved so has no other solution.
 */
function reason(grid, hard) {
  const now = Array(81).fill(0), may = Array(81).fill(ALL);
  let left = 81, broken = false;
  function put(i, number) {
    if (!(may[i] & bit(number))) { broken = true; return; }
    now[i] = number;
    may[i] = 0;
    left--;
    for (const p of PEERS[i]) may[p] &= ~bit(number);
  }
  grid.forEach((number, i) => { if (number && !broken) put(i, number); });

  function singles() {
    let found = false;
    for (let i = 0; i < 81; i++) if (!now[i] && count(may[i]) === 1) { put(i, numberOf(may[i])); found = true; }
    for (const unit of UNITS) {
      for (let number = 1; number <= 9; number++) {
        const places = unit.filter((i) => may[i] & bit(number));
        if (places.length === 1) { put(places[0], number); found = true; }
      }
    }
    return found;
  }
  /** Takes [bits] out of the fields [list]. */
  function strike(list, bits) {
    let found = false;
    for (const i of list) if (may[i] & bits) { may[i] &= ~bits; found = true; }
    return found;
  }
  /** One step of the harder kind is enough: the simple ones are quicker to look for again. */
  function harder() {
    for (let u = 0; u < 27; u++) {
      const unit = UNITS[u].filter((i) => !now[i]), where = [];
      let found = false;
      for (let number = 1; number <= 9; number++) {
        const places = where[number] = unit.filter((i) => may[i] & bit(number));
        if (places.length < 2) continue;
        // All in one box, or all of a box in one line: it is nowhere else there.
        for (const [group, first] of [[ROW, 0], [COLUMN, 9], [BOX, 18]]) {
          const other = first + group[places[0]];
          if (other !== u && places.every((i) => group[i] === group[places[0]])) {
            found = strike(UNITS[other].filter((i) => !places.includes(i)), bit(number)) || found;
          }
        }
      }
      // Two fields for the same two numbers: they are in no other field.
      const pairs = unit.filter((i) => count(may[i]) === 2);
      for (const a of pairs) for (const b of pairs) {
        if (a < b && may[a] === may[b]) found = strike(unit.filter((i) => i !== a && i !== b), may[a]) || found;
      }
      // Two numbers for the same two fields: nothing else is in these.
      for (let x = 1; x < 9; x++) for (let y = x + 1; y <= 9; y++) {
        if (where[x].length === 2 && where[y].length === 2 && where[x].every((i) => where[y].includes(i))) {
          found = strike(where[x], ALL & ~(bit(x) | bit(y))) || found;
        }
      }
      if (found) return true;
    }
    return false;
  }
  while (left && !broken && (singles() || (hard && harder())));
  return left || broken ? null : now;
}

/** A full grid, by chance. */
function fullGrid(random) {
  const grid = Array(81).fill(0);
  function fill() {
    // The empty field with the fewest numbers to try.
    let at = -1, bits = 0, fewest = 10;
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue;
      let may = ALL;
      for (const p of PEERS[i]) if (grid[p]) may &= ~bit(grid[p]);
      const n = count(may);
      if (n < fewest) [at, bits, fewest] = [i, may, n];
    }
    if (at < 0) return true;
    for (const number of shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) {
      if (!(bits & bit(number))) continue;
      grid[at] = number;
      if (fill()) return true;
    }
    grid[at] = 0;
    return false;
  }
  fill();
  return grid;
}

/** The levels: how many numbers there are at the start at least, and whether it takes more than looking for the one place or number left. */
const LEVELS = {
  e: { name: 'Easy', numbers: 40, hard: false },
  m: { name: 'Medium', numbers: 30, hard: false },
  h: { name: 'Hard', numbers: 22, hard: true },
};

/**
 * A new sudoku of [level]: numbers are taken from a full grid, two across from each other at a time, as long as it can
 * still be solved by reasoning. So it has exactly one solution, and never needs a guess. A hard one that would still be
 * easy loses more numbers, one at a time.
 */
function newSudoku(level, random = Math.random) {
  const { numbers, hard } = LEVELS[level];
  for (;;) {
    const grid = fullGrid(random);
    let left = 81;
    const take = (list) => {
      if (left - list.length < numbers || !grid[list[0]]) return;
      const were = list.map((i) => grid[i]);
      list.forEach((i) => { grid[i] = 0; });
      if (reason(grid, hard)) left -= list.length;
      else list.forEach((i, k) => { grid[i] = were[k]; });
    };
    for (const i of shuffled(Array.from({ length: 41 }, (_, i) => i), random)) take(i === 40 ? [40] : [i, 80 - i]);
    if (!hard) return grid;
    for (const i of shuffled(Array.from({ length: 81 }, (_, i) => i), random)) {
      if (!reason(grid, false)) return grid;
      take([i]);
    }
  }
}

// ---- a game: 81 fields, each { given, number, notes }, notes as bits ----

const gameOf = (grid) => grid.map((number) => ({ given: number > 0, number, notes: 0 }));

/** The fields that have the same number as another in their row, column or box. */
const clashes = (fields) => new Set(fields.map((_, i) => i).filter((i) => fields[i].number && PEERS[i].some((p) => fields[p].number === fields[i].number)));
const leftIn = (fields) => fields.filter((f) => !f.number).length;
const isSolved = (fields) => leftIn(fields) === 0 && clashes(fields).size === 0;

/** The game after [number] at [i], or as a note there with [notes]. The same again takes it away, and 0 empties the field. Null when nothing changes. */
function enter(fields, i, number, notes) {
  const old = fields[i];
  if (old.given || (!number && !old.number && !old.notes)) return null;
  const next = [...fields];
  if (!number) next[i] = { given: false, number: 0, notes: 0 };
  else if (notes) {
    if (old.number) return null;
    next[i] = { ...old, notes: old.notes ^ bit(number) };
  } else if (old.number === number) next[i] = { ...old, number: 0 };
  else {
    next[i] = { given: false, number, notes: 0 };
    for (const p of PEERS[i]) if (next[p].notes & bit(number)) next[p] = { ...next[p], notes: next[p].notes & ~bit(number) };
  }
  return next;
}

// As text, for the plugin to keep: a to i is a number of the sudoku, 1 to 9 one of yours, "." an empty field, and a
// capital letter with the sign after it a field with notes. 140 characters at most.
const LOW = 'abcdefghijklmnopqrstuvwxyz123456';
const toText = (fields) => fields.map(({ given, number, notes }) => {
  if (number) return given ? 'abcdefghi'[number - 1] : String(number);
  return notes ? String.fromCharCode(65 + (notes >> 5)) + LOW[notes & 31] : '.';
}).join('');

/** The game that [text] says, or null when it says none. */
function fromText(text) {
  const fields = [];
  for (const [part] of String(text ?? '').matchAll(/[A-P][a-z1-6]|[a-i]|[1-9]|\.|[^]/g)) {
    if (part.length === 2) fields.push({ given: false, number: 0, notes: (part.charCodeAt(0) - 65) << 5 | LOW.indexOf(part[1]) });
    else if (part === '.') fields.push({ given: false, number: 0, notes: 0 });
    else if (/[a-i]/.test(part)) fields.push({ given: true, number: part.charCodeAt(0) - 96, notes: 0 });
    else if (/[1-9]/.test(part)) fields.push({ given: false, number: Number(part), notes: 0 });
    else return null;
  }
  return fields.length === 81 ? fields : null;
}
