// The rules of 2048. Nothing here touches the page.
// The board is a list of 16 powers of two, row by row: 0 is an empty place, 1 the tile 2, 2 the tile 4, and so on.

/** The places of each line, from the side the tiles go to: LINES.left[0] is the top row from the left. */
const LINES = {
  left: [0, 4, 8, 12].map((i) => [i, i + 1, i + 2, i + 3]),
  right: [3, 7, 11, 15].map((i) => [i, i - 1, i - 2, i - 3]),
  up: [0, 1, 2, 3].map((i) => [i, i + 4, i + 8, i + 12]),
  down: [12, 13, 14, 15].map((i) => [i, i - 4, i - 8, i - 12]),
};

/**
 * Pushes every tile of [board] [way]. Two of the same become one, each tile once in a move, the ones nearest that side
 * first. Gives the next board, the points it made, and where each tile went: { from, to, joins }, where joins is true
 * for the second of two. Null when nothing moves.
 */
function push(board, way) {
  const next = Array(16).fill(0), moves = [];
  let points = 0;
  for (const line of LINES[way]) {
    let to = -1, open = false; // the last place taken in the line, and whether its tile can still become a larger one
    for (const from of line) {
      if (!board[from]) continue;
      if (open && next[line[to]] === board[from]) {
        next[line[to]]++;
        points += 2 ** next[line[to]];
        open = false;
        moves.push({ from, to: line[to], joins: true });
      } else {
        next[line[++to]] = board[from];
        open = true;
        moves.push({ from, to: line[to], joins: false });
      }
    }
  }
  return moves.some(({ from, to }) => from !== to) ? { board: next, points, moves } : null;
}

/** Where the next tile comes, and which: a 2, or a 4 one time in ten. Null on a full board. */
function drop(board, random = Math.random) {
  const free = board.map((_, i) => i).filter((i) => !board[i]);
  if (!free.length) return null;
  return { at: free[Math.floor(random() * free.length)], tile: random() < 0.1 ? 2 : 1 };
}

function start(random = Math.random) {
  const board = Array(16).fill(0);
  for (let k = 0; k < 2; k++) { const { at, tile } = drop(board, random); board[at] = tile; }
  return board;
}

const isOver = (board) => Object.keys(LINES).every((way) => !push(board, way));
const largest = (board) => 2 ** Math.max(...board);

// As text, for the plugin to keep: a sign for each place. No tile can be larger than 2 to the 17th.
const toText = (board) => board.map((power) => power.toString(36)).join('');
const fromText = (text) => (/^[0-9a-h]{16}$/.test(text ?? '') ? [...text].map((sign) => parseInt(sign, 36)) : null);
