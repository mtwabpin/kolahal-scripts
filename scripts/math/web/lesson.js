// What every lesson does: motion that costs nothing at rest, points and sliders to drag, and questions.
//
// A lesson is one .html file: its look, its drawing, its numbers and questions in <script id="rules">, which
// touches nothing of the page, and then the code that draws.

const $ = (id) => document.getElementById(id);
/** Sets places and sizes of a part of the drawing: place('dot', { cx: 3, cy: 4 }). */
const place = (id, places) => { for (const name in places) $(id).setAttribute(name, places[name].toFixed(1)); };
const show = (id, on) => { $(id).style.display = on ? '' : 'none'; };

// Numbers in words. A rounded one is never shown as exact: is(1/3) is "≈ 0.33", and is(0.5) is "= 0.5".
const round = (n, digits = 2) => Number(n.toFixed(digits)) + 0;
const say = (n, digits = 2) => String(round(n, digits)).replace('-', '−');
const exact = (n, digits = 2) => Math.abs(n - round(n, digits)) < 1e-9;
const is = (n, digits = 2) => `${exact(n, digits) ? '=' : '≈'} ${say(n, digits)}`;
const limit = (n, low, high) => Math.min(high, Math.max(low, n));
/** The step of a slider or a grid that is nearest to [n]. Without the dust of 0.1 + 0.2. */
const snap = (n, step) => round(Math.round(n / step) * step, 6);

/**
 * Fills [id] with text. Each part is a text, or [letter, text] for one in the letter's color, slanted if it is
 * the letter itself. The parts are put in as text, so nothing in them is read as HTML.
 */
function write(id, ...parts) {
  $(id).replaceChildren(...parts.map((part) => {
    if (typeof part === 'string') return part;
    const e = document.createElement(/^[A-Za-z]$/.test(part[1]) ? 'i' : 'b');
    e.className = part[0];
    e.textContent = part[1];
    return e;
  }));
}

/** Writes the numbers of the axes into #numbers: places(n) gives where each goes, a list of [x, y, text-anchor]. */
function numbers(list, places) {
  for (const n of list) {
    for (const [x, y, anchor] of places(n)) {
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      for (const [name, value] of Object.entries({ x, y, 'text-anchor': anchor })) text.setAttribute(name, value);
      text.textContent = say(n);
      $('numbers').append(text);
    }
  }
}

/** The places on the straight line between two points, no further than 3 apart. */
function along([x, y], [toX, toY]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(toX - x, toY - y) / 3));
  return Array.from({ length: steps + 1 }, (_, i) => [x + (toX - x) * i / steps, y + (toY - y) * i / steps]);
}

/**
 * Leaves out the numbers of the axes that something covers. [covers] is a list of { at, room }: places of the
 * drawing, [x, y], and how much room each takes around it. A number comes back once there are 3 more free, so that
 * it doesn't flicker as a finger trembles.
 */
function uncover(covers) {
  for (const text of $('numbers').children) {
    const place = (name) => Number(text.getAttribute(name)), anchor = text.getAttribute('text-anchor');
    const wide = text.textContent.length * 6.5, left = place('x') - wide * { start: 0, middle: 0.5, end: 1 }[anchor], bottom = place('y');
    const free = text.classList.contains('covered') ? 3 : 0;
    const covered = covers.some(({ at, room }) => at.some(([x, y]) => Math.hypot(x - limit(x, left, left + wide), y - limit(y, bottom - 8, bottom)) < room + free));
    text.classList.toggle('covered', covered);
  }
}

/** Lights the [letters] ("m b") in the formula and in the drawing, while a finger changes them: data-letter="m". */
function light(letters, on) {
  for (const letter of letters.split(' ')) {
    for (const e of document.querySelectorAll(`[data-letter="${letter}"]`)) e.classList.toggle('lit', on);
  }
}

/**
 * Calls act() for a tap on [button]. Right after a flick of a slider the browser takes the next tap as the end of a
 * fling and sends no click, so a finger that lifts on the button counts by itself. A click without one is from a
 * screen reader or a keyboard.
 */
function press(button, act) {
  let lifted = -1000;
  button.addEventListener('pointerup', (event) => {
    const b = button.getBoundingClientRect(), { clientX: x, clientY: y } = event;
    if (event.pointerType !== 'touch' || x < b.left || x > b.right || y < b.top || y > b.bottom) return;
    lifted = event.timeStamp;
    act();
  });
  button.addEventListener('click', (event) => { if (event.timeStamp - lifted > 500) act(); });
}

/** What shows a value again after another control changed it: every slider and handle. */
const controls = [];
const refresh = () => { for (const again of controls) again(); };

/**
 * Calls step(seconds) about 30 times a second while its motion is on, and never otherwise. The button
 * #play turns it on and off. Someone who switched animations off on the phone gets it off.
 * hold(true) stops it while a finger has the drawing, and hold(false) lets it go on.
 */
function motion(step) {
  const PLAY = 'M8 5v14l11-7z', PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z';
  const button = document.getElementById('play');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let on = !calm.matches, held = false, seen = true, timer = 0, frame = 0, last = 0;

  // A timer, then a frame: a screen with 120 frames a second isn't woken for each of them.
  const wait = () => { timer = setTimeout(() => { frame = requestAnimationFrame(draw); }, 28); };
  function draw(now) {
    const passed = last ? Math.min(now - last, 100) / 1000 : 0;
    last = now;
    wait();
    step(passed);
  }
  function update() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    last = 0;
    if (on && !held && seen && !document.hidden) wait();
    button.setAttribute('aria-label', on ? 'Pause' : 'Play');
    button.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? PAUSE : PLAY}"/></svg>`;
  }
  const set = (value) => { on = value; update(); };

  press(button, () => set(!on));
  calm.addEventListener('change', () => { if (calm.matches) set(false); });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver((all) => { seen = all[all.length - 1].isIntersecting; update(); }).observe(document.querySelector('.drawing'));
  update();
  return { hold(value) { held = value; update(); }, stop() { set(false); } };
}

/**
 * The sliders: each input's id is a key of [state], and [words] has a function for each that says its
 * value. moved() is called as one moves, settled() once the finger is off it. While one is touched, what
 * has its letter in the page is lit.
 */
function sliders(state, words, moved, settled) {
  for (const input of document.querySelectorAll('.slider input')) {
    const again = () => {
      const text = words[input.id](state[input.id]);
      input.value = state[input.id];
      input.style.setProperty('--filled', `${(input.value - input.min) / (input.max - input.min) * 100}%`);
      input.setAttribute('aria-valuetext', text);
      document.querySelector(`output[for="${input.id}"]`).textContent = text;
    };
    again();
    controls.push(again);
    input.addEventListener('input', () => { state[input.id] = Number(input.value); light(input.id, true); again(); moved(); });
    input.addEventListener('change', () => { light(input.id, false); settled(); });
    input.addEventListener('pointerdown', () => light(input.id, true));
    for (const end of ['pointerup', 'pointercancel', 'blur']) input.addEventListener(end, () => light(input.id, false));
    steady.observe(input.parentElement.querySelector('label'));
  }
}

/**
 * A point of the drawing that a finger moves, anywhere within 24 px of it. The point keeps its distance to
 * the finger, so it can be seen beside it.
 * - at() gives its place in the drawing, [x, y] in units of the viewBox, and to(x, y) takes the finger's.
 * - sideways: it only goes left and right, and a drag up or down scrolls the page.
 * - axes: a slider for each way it moves, for a screen reader and a keyboard:
 *   { label, min, max, step, get(), set(value), say(value) }.
 * - letters: what lights up meanwhile. moved() and settled() are as for sliders().
 */
function handle({ letters, at, to, sideways, axes, moved, settled }) {
  const svg = document.querySelector('.drawing svg'), view = svg.viewBox.baseVal;
  const box = document.createElement('div');
  box.className = sideways ? 'handle sideways' : 'handle';
  const inputs = axes.map((axis) => {
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min: axis.min, max: axis.max, step: axis.step });
    input.setAttribute('aria-label', axis.label);
    input.addEventListener('input', () => { axis.set(Number(input.value)); moved(); });
    input.addEventListener('change', settled);
    input.addEventListener('focus', () => light(letters, true));
    input.addEventListener('blur', () => light(letters, false));
    box.append(input);
    return input;
  });
  const again = () => {
    const [x, y] = at();
    box.style.left = `${x / view.width * 100}%`;
    box.style.top = `${y / view.height * 100}%`;
    axes.forEach((axis, i) => {
      inputs[i].value = axis.get();
      inputs[i].setAttribute('aria-valuetext', axis.say(axis.get()));
    });
  };

  // Where the point and the finger were as the drag began. The way from there counts, not the finger's place on
  // the page, which may move: a number over the drawing can take a second line.
  let finger = null, from, startX, startY;
  box.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    finger = event.pointerId;
    box.setPointerCapture(finger);
    [from, startX, startY] = [at(), event.clientX, event.clientY];
    light(letters, true);
  });
  box.addEventListener('pointermove', (event) => {
    if (event.pointerId !== finger) return;
    const scale = view.width / svg.getBoundingClientRect().width;
    to(from[0] + (event.clientX - startX) * scale, from[1] + (event.clientY - startY) * scale);
    moved();
  });
  for (const end of ['pointerup', 'pointercancel']) {
    box.addEventListener(end, (event) => {
      if (event.pointerId !== finger) return;
      finger = null;
      light(letters, false);
      settled();
    });
  }
  document.querySelector('.drawing').append(box);
  controls.push(again);
  again();
}

/**
 * Keeps words that change under a drag as tall as they have been, so that what is under them doesn't jump as
 * they take one line or two. A new width starts afresh.
 */
const steady = {
  widths: new Map(),
  observe(element) {
    this.watch ??= new ResizeObserver((all) => {
      for (const { target, contentRect: { width, height } } of all) {
        const same = this.widths.get(target) === width;
        this.widths.set(target, width);
        target.style.minHeight = same ? `${Math.max(height, parseFloat(target.style.minHeight) || 0)}px` : '';
      }
    });
    this.watch.observe(element);
  },
};

/**
 * For a very large font size of the phone: the formula gets no wider than the page, and the words get smaller
 * where the page would be taller than a card can be, so that its question is never cut off.
 */
function fit() {
  const all = [...document.querySelectorAll('.top math')], size = (value) => all.forEach((math) => math.style.setProperty('--fit', value));
  size(1);
  const most = Math.max(...all.map((math) => math.getBoundingClientRect().width)), room = document.querySelector('.top').clientWidth;
  if (most > room) size(Math.floor(room / most * 98) / 100);
  document.body.style.removeProperty('--words');
  lower();
}
function lower() {
  for (let words = Number(document.body.style.getPropertyValue('--words')) || 1; words > 0.5 && document.body.getBoundingClientRect().height > 1190;) {
    words -= 0.05;
    document.body.style.setProperty('--words', words.toFixed(2));
  }
}
if (typeof document !== 'undefined') { // the rules can be tested without a page
  fit();
  addEventListener('load', lower);
  addEventListener('resize', fit);
}

/**
 * The questions, one after another. Each is a function that takes the state as the question comes up, and
 * gives { ask, hint, solved(state), why }. Call the function this returns once a slider has settled.
 */
function questions(list, state) {
  const find = (s) => document.querySelector(`.question ${s}`);
  const ask = find('.ask span'), count = find('.count'), answer = find('.answer'), text = find('.answer p'), button = find('button');
  let at = 0, now, right = false;

  function next() {
    now = list[at](state);
    right = false;
    ask.textContent = now.ask;
    count.textContent = `${at + 1} of ${list.length}`;
    text.textContent = now.hint || 'Which slider does that?';
    answer.classList.remove('right');
    button.hidden = true;
    lower();
  }
  press(button, () => { at = (at + 1) % list.length; next(); });
  next();
  return () => {
    lower();
    if (right || !now.solved(state)) return;
    right = true;
    text.textContent = `Right. ${now.why}`;
    answer.classList.add('right');
    button.textContent = at + 1 < list.length ? 'Next' : 'Again';
    button.hidden = false;
    lower();
  };
}
