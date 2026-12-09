/* Small helpers that half the files need. */

export const TAU = Math.PI * 2;

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function mix(from, to, amount) {
  return from + (to - from) * amount;
}

/* 0..1 with a soft start and a soft stop. */
export function smooth(amount) {
  const x = clamp(amount, 0, 1);
  return x * x * (3 - 2 * x);
}

/* Fast at first, then settling. */
export function easeOut(amount) {
  return 1 - Math.pow(1 - clamp(amount, 0, 1), 3);
}

/* Move a value towards a target so that it has covered most of the gap after about 1 / rate seconds.
   Unlike `value += (target - value) * 0.1`, this does not depend on the frame rate. */
export function approach(value, target, rate, seconds) {
  return target + (value - target) * Math.exp(-rate * seconds);
}

/* The same "random" numbers every time for the same seed, so a pen line does not wriggle between frames. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export const prefersLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
