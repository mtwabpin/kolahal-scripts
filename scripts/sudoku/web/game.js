// What every game does: taps, and keeping the game. The same file is in sudoku, 2048, mines and typing, as a plugin
// reads only its own files: change all four together.

const $ = (id) => document.getElementById(id);
/** Writes [text] into [id], and touches nothing when it is there already: a screen reader says each change. */
const write = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };

/**
 * Calls act() for a tap on [button]. Right after a flick the browser takes the next tap as the end of a fling and
 * sends no click, so a finger that lifts on the button counts by itself. A click without one is from a screen reader
 * or a keyboard. The time is one for all buttons: what the finger did can put another button under it, and the
 * browser's click would go to that one.
 */
let lifted = -1000;
function press(button, act) {
  button.addEventListener('pointerup', (event) => {
    const b = button.getBoundingClientRect(), { clientX: x, clientY: y } = event;
    if (event.pointerType !== 'touch' || x < b.left || x > b.right || y < b.top || y > b.bottom) return;
    lifted = event.timeStamp;
    act();
  });
  button.addEventListener('click', (event) => { if (event.timeStamp - lifted > 500) act(); });
}

/**
 * Keeps the game: the page has no storage, so a run of the plugin does it. A page may ask for one run for each touch,
 * within a second of it. So a change is sent once the fingers rest a moment, and quick moves are sent together.
 * - words() gives the game as the plugin's args, after "save" and the number of the save.
 * - load(data) shows the plugin's game when it is newer than the page's own.
 * Returns changed(now): call it after each move, with true to send it at once.
 */
function keeper(words, load) {
  const REST = 300, PAID = 900; // milliseconds
  let n = kolahal.data?.n ?? 0, unsent = false, soon = false, touched = -PAID, timer = 0;
  function send() {
    clearTimeout(timer);
    // Too long after the touch it would be refused: the next touch sends it.
    if (!unsent || performance.now() - touched >= PAID) return;
    unsent = soon = false;
    touched = -PAID;
    n++;
    kolahal.run(`save ${n} ${words()}`);
  }
  function touch(event) {
    touched = event.timeStamp;
    clearTimeout(timer);
    if (unsent) timer = setTimeout(send, soon ? 0 : REST);
  }
  addEventListener('pointerup', touch);
  addEventListener('click', touch);
  document.addEventListener('visibilitychange', () => { if (document.hidden) send(); });
  kolahal.ondata = (data) => {
    if (!data || data.n <= n) return;
    n = data.n;
    unsent = false;
    load(data);
  };
  return (now = false) => { unsent = true; soon ||= now; };
}

/** Shows only [id] of the rows of buttons that share a place. */
const only = (id) => { for (const row of $(id).parentElement.children) row.hidden = row.id !== id; };

document.addEventListener('contextmenu', (event) => event.preventDefault());
