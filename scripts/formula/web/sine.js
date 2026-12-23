// The sine wave's drawing: a point on a circle, and beside it the point's height against time.
// The numbers of the wave are in sine-rules.js, and what all lessons do is in lesson.js.
const state = { A: 1, f: 0.5, p: 0 };
let turns = 0.12; // how far the point has gone since the start, in turns

const $ = (id) => document.getElementById(id);
const place = (id, places) => { for (const name in places) $(id).setAttribute(name, places[name].toFixed(1)); };

// In the units of the drawing's viewBox.
const X = 70, Y = 72, UNIT = 31;     // the circle's middle, and the length of 1
const LEFT = 148, WIDTH = 144;       // the wave's start and width
const across = (t) => LEFT + WIDTH * t / SECONDS;
const onCircle = (angle, radius) => [X + radius * Math.cos(angle), Y - radius * Math.sin(angle)];

$('ticks').setAttribute('d', [1, 2, 3, 4].map((t) => `M${across(t)} 69v6`).join(''));

/** What changes with the sliders. */
function drawWave() {
  const radius = state.A * UNIT, phase = angleAt(state, 0), start = onCircle(phase, radius);
  let line = '';
  for (let x = 0; x <= WIDTH; x++) line += `${x ? 'L' : 'M'}${LEFT + x} ${(Y - UNIT * heightAt(state, x / WIDTH * SECONDS)).toFixed(1)}`;
  for (const id of ['wave', 'later']) $(id).setAttribute('d', line);
  $('round').setAttribute('r', radius);
  $('limits').setAttribute('d', `M${LEFT} ${Y - radius}h${WIDTH}M${LEFT} ${Y + radius}h${WIDTH}`);
  place('startRound', { cx: start[0], cy: start[1] });
  place('startWave', { cy: start[1] });

  // The angle at the start. A whole turn has no arc of its own, so it is drawn a little short.
  const end = Math.min(phase, TURN - 0.01), [ax, ay] = onCircle(end, 11), [tx, ty] = onCircle(phase / 2, 21);
  $('arc').setAttribute('d', phase ? `M${X + 11} ${Y}A11 11 0 ${end > Math.PI ? 1 : 0} 0 ${ax.toFixed(2)} ${ay.toFixed(2)}` : '');
  $('arcText').style.display = phase ? '' : 'none';
  place('arcText', { x: tx, y: ty + 4 });

  // How long one turn takes.
  $('span').setAttribute('d', `M${LEFT} 145v6H${across(1 / state.f).toFixed(1)}v-6`);
  $('spanText').textContent = `one turn: ${short(1 / state.f, 1)} s`;
  drawPoint();
}

/** What changes with time. */
function drawPoint() {
  const t = turns / state.f, angle = angleAt(state, t);
  const [px, py] = onCircle(angle, state.A * UNIT), x = across(t);
  place('radius', { x2: px, y2: py });
  // Its letter is beside the middle of the radius.
  const half = state.A * UNIT / 2;
  $('radiusText').style.display = half < 10 ? 'none' : '';
  place('radiusText', { x: X + half * Math.cos(angle) - 11 * Math.sin(angle), y: Y - half * Math.sin(angle) - 11 * Math.cos(angle) + 4 });
  place('point', { cx: px, cy: py });
  place('pen', { cx: x, cy: py });
  place('across', { x1: px, x2: x, y1: py, y2: py });
  place('heightRound', { x1: px, x2: px, y2: py });
  place('heightWave', { x1: x, x2: x, y2: py });
  place('heightText', { x: x + (x > 276 ? -13 : 6), y: (Y + py) / 2 + 4 });
  $('heightText').style.display = Math.abs(py - Y) < 14 ? 'none' : ''; // no room for the letter
  $('passed').setAttribute('width', (x - LEFT).toFixed(1)); // the part of the wave that is drawn already
}

const turning = motion((seconds) => {
  turns = within(state, turns + state.f * seconds);
  drawPoint();
});

// The point by hand.
const circle = $('circle');
let finger = null;
function follow(event) {
  const box = document.querySelector('.drawing svg').getBoundingClientRect(), scale = 296 / box.width;
  const dx = (event.clientX - box.left) * scale - X, dy = Y - (event.clientY - box.top) * scale;
  if (Math.hypot(dx, dy) < 6) return; // too near the middle to say an angle
  turns = within(state, turns + turnBetween(angleAt(state, turns / state.f), Math.atan2(dy, dx)));
  drawPoint();
}
circle.addEventListener('pointerdown', (event) => {
  if (finger !== null) return;
  finger = event.pointerId;
  circle.setPointerCapture(finger);
  turning.hold(true);
  follow(event);
});
circle.addEventListener('pointermove', (event) => { if (event.pointerId === finger) follow(event); });
for (const end of ['pointerup', 'pointercancel']) {
  circle.addEventListener(end, (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    turning.hold(false);
  });
}

// The point with a screen reader or a keyboard: it stops where it is put. Its value is that of the moment it gets the focus.
const angle = circle.querySelector('input');
function sayAngle() {
  const t = turns / state.f, degrees = ((Math.round(angleAt(state, t) / TURN * 72) * 5) % 360 + 360) % 360;
  angle.value = degrees;
  angle.setAttribute('aria-valuetext', `${degrees}°, height ${heightAt(state, t).toFixed(1)}`);
}
angle.addEventListener('focus', sayAngle);
angle.addEventListener('input', () => {
  turning.stop();
  turns = within(state, turns + turnBetween(angleAt(state, turns / state.f), angle.value * TURN / 360));
  drawPoint();
  sayAngle();
});

const check = questions(QUESTIONS, state);
sliders(state, WORDS, () => { turns = within(state, turns); drawWave(); sayAngle(); }, check);
drawWave();
sayAngle();
