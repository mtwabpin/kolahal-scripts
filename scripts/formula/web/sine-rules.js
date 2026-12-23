// The sine wave's numbers, words and questions. Nothing here touches the page.
const TURN = 2 * Math.PI;
const SECONDS = 4; // how much time the drawing shows

/** y = A sin(2πft + φ), with φ (state.p) in degrees. */
const angleAt = (state, t) => TURN * state.f * t + state.p * TURN / 360;
const heightAt = (state, t) => state.A * Math.sin(angleAt(state, t));

/** The whole turns that fit in the drawing. After them the point is where it started, so time can begin again without a jump. */
const turnsShown = (state) => Math.max(1, Math.floor(state.f * SECONDS + 1e-6));

/** [turns] kept between 0 and the turns shown. */
function within(state, turns) {
  const n = turnsShown(state);
  return ((turns % n) + n) % n;
}

/** The shortest way from one angle to another, as a part of a turn between -0.5 and 0.5. */
function turnBetween(from, to) {
  const part = (to - from) / TURN;
  return part - Math.round(part);
}

const short = (n, digits) => String(Number(n.toFixed(digits)));

const WORDS = {
  A: (A) => `goes up to ${A.toFixed(1)}`,
  f: (f) => f === 1 ? '1 turn a second' : `${short(f, 2)} turns a second`,
  p: (p) => `starts at ${p}°${{ 0: ', the middle', 90: ', the top', 180: ', the middle', 270: ', the bottom', 360: ', the same as 0°' }[p] || ''}`,
};

// "Twice" is of the value as the question comes up. Where the slider has no room for that, it asks for half.
// Half of a value may lie between two steps of the slider: the step on either side of it is right.
const near = (value, wanted, step) => Math.abs(value - wanted) <= step / 2 + 1e-6;

const QUESTIONS = [
  (start) => {
    const more = start.A * 2 <= 2 + 1e-6, wanted = more ? start.A * 2 : start.A / 2;
    return {
      ask: `Make the wave ${more ? 'twice' : 'half'} as high.`,
      solved: (state) => near(state.A, wanted, 0.1),
      why: 'The wave goes as high as the circle does.',
    };
  },
  (start) => {
    const more = start.f * 2 <= 1.5 + 1e-6, wanted = more ? start.f * 2 : start.f / 2;
    return {
      ask: `Make the point turn ${more ? 'twice' : 'half'} as fast.`,
      solved: (state) => near(state.f, wanted, 0.05),
      why: `Each turn draws one wave, so ${more ? 'more' : 'fewer'} waves fit in the same time.`,
    };
  },
  (start) => {
    const top = start.p !== 90;
    return {
      ask: `Make the wave start at the ${top ? 'top' : 'bottom'}.`,
      solved: (state) => state.p === (top ? 90 : 270),
      why: `At ${top ? 90 : 270}° the point starts at the ${top ? 'top' : 'bottom'} of the circle.`,
    };
  },
];
