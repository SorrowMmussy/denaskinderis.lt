/* The project on fire. He stepped in two days before go-live and half of it was not working: here that is
   ten crates, five of them burning. Press and hold, and he works; the clock runs, the fires go out one by one.

   A short press still does something: it puts out the next fire. Holding is only quicker. */

import { clamp, easeOut, prefersLessMotion, seededRandom, TAU } from '../maths.js';
import { floor, outlined, OUTLINE, PAPER, unit, WOOD, DARK_WOOD } from '../props.js';
import { douse, fixed } from '../sound.js';

export const CRATE = 0.22;               // one crate, in man heights
const ROWS = [4, 3, 2, 1];               // a pyramid of ten
const BURNING = [9, 7, 5, 2, 0];         // the five on fire, in the order they are put out: the top one first
const PER_SECOND = 0.85;                 // fires put out per second of work
const CHEER_LASTS = 1500;                // milliseconds

export const fire = {
  open: false,
  held: false,
  out: 0,                                // fires put out so far; 2.5 is two and a half
  goal: 0,                               // work goes on until this many are out
  hurry: 1,                              // the story has moved on: what is left goes out quickly
  spun: 0,                               // how far the clock's hands have gone round
  wentOutAt: [],                         // when each fire went out, for its last wisp of smoke
};

const button = document.querySelector('#fire');
const says = document.querySelector('#fire-says');
let act = () => {};
let cheerTimer = 0;
let last = 0;

function press() {
  if (!fire.open || fire.out >= BURNING.length) return;
  fire.held = true;
  fire.goal = Math.max(fire.goal, Math.floor(fire.out) + 1);
}

function release() {
  fire.held = false;
}

export function setUpFire(tools) {
  act = tools.act;
  button.addEventListener('pointerdown', (event) => {
    button.setPointerCapture(event.pointerId);
    press();
  });
  for (const ending of ['pointerup', 'pointercancel', 'blur']) button.addEventListener(ending, release);
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();              // Space would scroll the page
    if (!event.repeat) press();
  });
  button.addEventListener('keyup', release);
}

export function openFire(open) {
  fire.open = open;
  says.classList.toggle('is-open', open);
  if (!open) {
    release();
    clearTimeout(cheerTimer);
    act(null);
    if (document.activeElement === button) button.blur();
  }
}

/* Later in the story it is done, whether or not the visitor did the work. */
export function finishFire() {
  fire.goal = BURNING.length;
  fire.hurry = 4;
}

export function fireIsOut() {
  return fire.out >= BURNING.length;
}

/* One step of the clock. `time` is the animation clock, in seconds. */
function work(time) {
  const seconds = clamp(time - last, 0, 0.25);      // a slow screen still gets real seconds; only a long pause is cut short
  last = time;
  const limit = fire.held ? BURNING.length : fire.goal;
  if (fire.out >= limit) {
    if (fire.open && !fireIsOut()) act(null);
    return;
  }

  const before = Math.floor(fire.out);
  fire.out = Math.min(limit, fire.out + PER_SECOND * fire.hurry * seconds);
  fire.spun += seconds * 7;
  if (fire.open) act('work');

  const done = Math.floor(fire.out);
  if (done === before) return;
  fire.wentOutAt[done - 1] = time;
  douse();
  if (done < BURNING.length) {
    says.textContent = `${done} of ${BURNING.length} fixed. Keep going.`;
    return;
  }
  says.textContent = 'All of it works. That took nearly two months.';
  fixed();
  release();
  if (!fire.open) return;
  act('cheer');
  cheerTimer = setTimeout(() => act(null), CHEER_LASTS);
}

/* Where crate number `index` is: its bottom left corner, from the middle of the pyramid's base. */
function crateAt(index) {
  let row = 0;
  let first = 0;
  while (index >= first + ROWS[row]) {
    first += ROWS[row];
    row += 1;
  }
  const column = index - first;
  return [(column - ROWS[row] / 2) * CRATE, row * CRATE];
}

export function drawFire(ctx, x, time) {
  work(time);
  const size = unit();
  const base = floor();
  const side = size * CRATE;

  for (let index = 0; index < 10; index++) {
    const [left, up] = crateAt(index);
    const crateX = x + left * size;
    const crateY = base - up * size - side;
    const order = BURNING.indexOf(index);
    const burning = order < 0 ? 0 : clamp(order + 1 - fire.out, 0, 1);   // 1 alight, 0 out

    outlined(ctx, order >= 0 && burning < 1 ? DARK_WOOD : WOOD, () => ctx.rect(crateX, crateY, side, side));
    ctx.beginPath();                                   // two planks
    ctx.moveTo(crateX, crateY + side * 0.34);
    ctx.lineTo(crateX + side, crateY + side * 0.34);
    ctx.moveTo(crateX, crateY + side * 0.67);
    ctx.lineTo(crateX + side, crateY + side * 0.67);
    ctx.stroke();
    outlined(ctx, burning > 0 ? '#d2452f' : '#4f9d5a', () => ctx.arc(crateX + side * 0.5, crateY + side * 0.5, side * 0.13, 0, TAU));
  }

  // The flames last, so that a fire low in the pile burns in front of the crates above it.
  BURNING.forEach((index, order) => {
    const [left, up] = crateAt(index);
    const middle = x + (left + CRATE / 2) * size;
    const top = base - up * size - side;
    const burning = clamp(order + 1 - fire.out, 0, 1);
    if (burning > 0) drawFlame(ctx, middle, top + side * 0.78, side, burning, time, index);
    else drawWisp(ctx, middle, top, side, time - fire.wentOutAt[order]);
  });
}

/* Drawn "on twos": a new shape eight times a second, the way a flame is animated by hand. */
function drawFlame(ctx, x, y, side, strength, time, seed) {
  const frame = prefersLessMotion.matches ? 0 : Math.floor(time * 8);
  const random = seededRandom(seed * 131 + frame * 17 + 3);
  const tall = side * (1.25 + random() * 0.5) * strength;
  const lean = (random() - 0.5) * side * 0.5;
  const half = side * 0.42 * (0.4 + 0.6 * strength);
  const tongue = (colour, scale, outline) => {
    ctx.beginPath();
    ctx.moveTo(x - half * scale, y);
    ctx.quadraticCurveTo(x - half * scale * 1.3, y - tall * scale * 0.55, x + lean * scale, y - tall * scale);
    ctx.quadraticCurveTo(x + half * scale * 1.1, y - tall * scale * 0.45, x + half * scale, y);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    if (!outline) return;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  };
  tongue('#e8742c', 1, true);
  tongue('#f6c445', 0.55, false);
}

/* What is left when a fire goes out: one puff that rises, thins and is gone in a second and a half. */
function drawWisp(ctx, x, y, side, since) {
  if (!(since >= 0) || since > 1.5 || prefersLessMotion.matches) return;
  const gone = since / 1.5;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(x + Math.sin(since * 4) * side * 0.12, y - easeOut(gone) * side * 1.6, side * 0.26 * (1 - gone), 0, TAU);
  ctx.fill();
  ctx.stroke();
}

/* A platform clock on a short post. While he works its hands fly round: the days were 18 hours long. */
export function drawClock(ctx, x) {
  const size = unit();
  const base = floor();
  const radius = size * 0.15;
  const middle = base - size * 0.66;
  outlined(ctx, '#3a3f4a', () => ctx.rect(x - size * 0.025, middle, size * 0.05, base - middle));
  outlined(ctx, '#3a3f4a', () => ctx.arc(x, middle, radius * 1.16, 0, TAU));
  outlined(ctx, PAPER, () => ctx.arc(x, middle, radius, 0, TAU));

  ctx.strokeStyle = OUTLINE;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let hour = 0; hour < 12; hour++) {              // the hour marks
    const angle = (hour / 12) * TAU;
    ctx.moveTo(x + Math.sin(angle) * radius * 0.8, middle - Math.cos(angle) * radius * 0.8);
    ctx.lineTo(x + Math.sin(angle) * radius * 0.92, middle - Math.cos(angle) * radius * 0.92);
  }
  ctx.stroke();
  for (const [angle, reach, width] of [[1.1 + fire.spun, 0.78, 0.016], [5.2 + fire.spun / 12, 0.5, 0.024]]) {
    ctx.lineWidth = size * width;
    ctx.beginPath();
    ctx.moveTo(x, middle);
    ctx.lineTo(x + Math.sin(angle) * radius * reach, middle - Math.cos(angle) * radius * reach);
    ctx.stroke();
  }
}

/* The box that can be pressed: the whole pyramid. In stage pixels. */
export function fireBox(x) {
  const size = unit();
  return { x: x - size * CRATE * 2, y: floor() - size * CRATE * 4.4, width: size * CRATE * 4, height: size * CRATE * 4.4 };
}
