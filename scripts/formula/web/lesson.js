// What every lesson does: motion that costs nothing at rest, sliders and questions.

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

  button.addEventListener('click', () => set(!on));
  calm.addEventListener('change', () => { if (calm.matches) set(false); });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver((all) => { seen = all[all.length - 1].isIntersecting; update(); }).observe(document.querySelector('.drawing'));
  update();
  return { hold(value) { held = value; update(); }, stop() { set(false); } };
}

/**
 * The sliders: each input's id is a key of [state], and [words] has a function for each that says its
 * value. moved() is called as one moves, settled() once the finger is off it. While one is touched, what
 * has its letter in the page is lit: data-letter="A".
 */
function sliders(state, words, moved, settled) {
  for (const input of document.querySelectorAll('.slider input')) {
    const show = () => {
      const text = words[input.id](state[input.id]);
      input.style.setProperty('--filled', `${(input.value - input.min) / (input.max - input.min) * 100}%`);
      input.setAttribute('aria-valuetext', text);
      document.querySelector(`output[for="${input.id}"]`).textContent = text;
    };
    const light = (on) => {
      for (const e of document.querySelectorAll(`[data-letter="${input.id}"]`)) e.classList.toggle('lit', on);
    };
    input.value = state[input.id];
    show();
    input.addEventListener('input', () => { state[input.id] = Number(input.value); light(true); show(); moved(); });
    input.addEventListener('change', () => { light(false); settled(); });
    input.addEventListener('pointerdown', () => light(true));
    for (const end of ['pointerup', 'pointercancel', 'blur']) input.addEventListener(end, () => light(false));
  }
}

/**
 * The questions, one after another. Each is a function that takes the state as the question comes up, and
 * gives { ask, solved(state), why }. Call the function this returns once a slider has settled.
 */
function questions(list, state) {
  const find = (s) => document.querySelector(`.question ${s}`);
  const ask = find('.ask span'), count = find('.count'), answer = find('.answer'), text = find('.answer p'), button = find('button');
  let at = 0, now, right = false;

  function show() {
    now = list[at](state);
    right = false;
    ask.textContent = now.ask;
    count.textContent = `${at + 1} of ${list.length}`;
    text.textContent = 'Which slider does that?';
    answer.classList.remove('right');
    button.hidden = true;
  }
  button.addEventListener('click', () => { at = (at + 1) % list.length; show(); });
  show();
  return () => {
    if (right || !now.solved(state)) return;
    right = true;
    text.textContent = `Right. ${now.why}`;
    answer.classList.add('right');
    button.textContent = at + 1 < list.length ? 'Next' : 'Again';
    button.hidden = false;
  };
}
