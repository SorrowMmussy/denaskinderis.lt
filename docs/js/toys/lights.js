/* The bay at DK IT. He is moving 4,000+ servers, in several data centres, to modern Linux. Here every
   server is a lamp on the water and every lighthouse is a data centre.

   Press a lamp and one server is moved, by hand: 1 of 4,000+. Then pull the lever, which is the automation,
   and the light spreads from where he stands until all of them are done. */

import { clamp, prefersLessMotion, seededRandom } from '../maths.js';
import { PAINTING_SHAPE } from '../view.js';

export const HOUSES = [[0.14, 0.598], [0.33, 0.6], [0.665, 0.585], [0.87, 0.598]];   // the lighthouses' lamps, in the painting
export const WATER = { left: 0.03, right: 0.97, top: 0.622, bottom: 0.775 };
const COUNT = 4000;
const SPREADS_IN = 3.4;                  // seconds for the light to cross the screen
const STARTS_AFTER = 0.4;                // the lever has to come down first
const OLD = '#262c54';                   // not moved yet: unlit
const OLD_RIM = 'rgb(247 243 232 / .62)';   // a pale rim, or a dark lamp is lost among the dots of the print
const MOVED = '#fff6cf';
const HALO = 'rgb(255 226 150 / .2)';
const FADES_IN = 0.3;                    // the print fades in over its left third (style.css), and what is drawn on it does too
const SHADES = 5;                        // in this many steps

/* Each lamp is a place in the painting, as fractions of it. They heap up around the lighthouses. */
const lamps = scatter();

export const bay = {
  open: false,
  byHand: [],                            // the lamps the visitor moved one at a time
  pulledAt: null,                        // when the lever was pulled, on the animation clock
  from: [0.5, 0.78],                     // where the light spreads from: the lever, as a place in the painting
  reach: 0,                              // how far it has spread, in painting widths
  done: false,
};

const field = document.querySelector('#bay');
const says = document.querySelector('#bay-says');
let toPainting = () => [0, 0];           // screen pixels to fractions of the painting; the stop supplies it
let onDone = () => {};
let now = 0;

function scatter() {
  const random = seededRandom(4000);
  return Array.from({ length: COUNT }, (_, index) => {
    const [house] = HOUSES[index % HOUSES.length];
    // Two random numbers added together make a soft heap, not a box.
    const x = clamp(house + (random() + random() - 1) * 0.1, WATER.left, WATER.right);
    const y = WATER.top + random() ** 0.8 * (WATER.bottom - WATER.top);
    return { x, y, lit: false, shade: Math.min(SHADES, Math.ceil(inkAt(x) * SHADES)) };
  });
}

/* How much of the print is there at this place across it: 0 at its left edge, 1 from a third of the way in. */
export function inkAt(x) {
  return clamp(x / FADES_IN, 0, 1);
}

export function setUpBay({ fromScreen, whenDone }) {
  toPainting = fromScreen;
  onDone = whenDone;
  field.addEventListener('click', (event) => {
    // A click from the keyboard has no place: it moves a lamp in the middle of the screen.
    const fromKeys = event.detail === 0;
    const [x, y] = fromKeys ? toPainting(innerWidth / 2, 0) : toPainting(event.clientX, event.clientY);
    moveOne(x, fromKeys ? (WATER.top + WATER.bottom) / 2 : y);
  });
}

/* By hand: the lamp nearest to where the visitor pressed that has not been moved yet. */
function moveOne(x, y) {
  if (bay.done) return;
  let nearest = null;
  let best = Infinity;
  for (const lamp of lamps) {
    if (lamp.lit) continue;
    const gap = Math.hypot((lamp.x - x) * PAINTING_SHAPE, lamp.y - y);    // x and y are fractions of a painting that is wider than tall
    if (gap < best) [nearest, best] = [lamp, gap];
  }
  if (!nearest) return;
  nearest.lit = true;
  bay.byHand.push(nearest);
  says.textContent = `${bay.byHand.length} of 4,000+ moved by hand. Or pull the lever.`;
}

/* The lever: the automation does the rest. `from` is where the lever stands, as a place in the painting. */
export function runTheAutomation(from) {
  if (bay.pulledAt !== null) return;
  bay.pulledAt = now;
  bay.from = from;
  says.textContent = 'The automation is running.';
}

export function openBay(open) {
  bay.open = open;
  says.classList.toggle('is-open', open);
  if (!open && document.activeElement === field) field.blur();
}

/* How far the light has spread past a place in the painting: above 0, it is lit. */
export function lightAt(x, y) {
  return bay.reach - Math.hypot(x - bay.from[0], (y - bay.from[1]) / PAINTING_SHAPE);
}

function spread(seenLeft, seenRight) {
  if (bay.pulledAt === null || bay.done) return;
  const speed = (seenRight - seenLeft) / SPREADS_IN;
  bay.reach = prefersLessMotion.matches ? 2 : Math.max(0, now - bay.pulledAt - STARTS_AFTER) * speed;
  for (const lamp of lamps) lamp.lit = lamp.lit || lightAt(lamp.x, lamp.y) > 0;
  if (bay.reach < seenRight - seenLeft) return;

  // It has crossed everything the visitor can see. The rest of the bay follows at once.
  bay.done = true;
  bay.reach = 2;
  for (const lamp of lamps) lamp.lit = true;
  says.textContent = 'All 4,000+ moved, in one pull.';
  onDone();
}

/* Drawn on the painting. `at(x, y)` turns fractions of the painting into pixels;
   seenLeft and seenRight are the ends of the part of it that is on the screen. */
export function drawBay(ctx, at, time, seenLeft, seenRight) {
  now = time;
  spread(seenLeft, seenRight);
  const [, top] = at(0, WATER.top);
  const [, bottom] = at(0, WATER.bottom);
  const dot = Math.max(1.6, (bottom - top) * 0.014);
  const seen = lamps.filter((lamp) => lamp.x > seenLeft - 0.01 && lamp.x < seenRight + 0.01);

  // A few passes, one colour each: the old lamps on their pale rims, then a halo and a bright middle for the moved ones.
  const pass = (colour, size, wanted) => {
    ctx.fillStyle = colour;
    for (let shade = 1; shade <= SHADES; shade++) {
      ctx.globalAlpha = shade / SHADES;
      ctx.beginPath();
      for (const lamp of seen) {
        if (lamp.lit !== wanted || lamp.shade !== shade) continue;
        const [x, y] = at(lamp.x, lamp.y);
        ctx.rect(x - size / 2, y - size / 2, size, size);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  pass(OLD_RIM, dot * 2.1, false);
  pass(OLD, dot * 1.25, false);
  pass(HALO, dot * 3.4, true);
  pass(MOVED, dot * 1.25, true);

  // The ones moved by hand get a pen ring, so the visitor can find their own.
  ctx.strokeStyle = MOVED;
  ctx.lineWidth = 1.4;
  for (const lamp of bay.byHand) {
    const [x, y] = at(lamp.x, lamp.y);
    ctx.beginPath();
    ctx.arc(x, y, dot * 3, 0.4, 6.1);
    ctx.stroke();
  }
}
