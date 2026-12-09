/* The table of contents.

   view.js       how big everything is on this screen, and the two camera shots
   route.js      reads the page: which scroll position is which stop and which line
   journey.js    where the train is, where he stands, what he is saying: the brain
   boarding.js   climbing in and out of the cab
   stage.js      draws it all, in order: paintings, rails, platform, train, him
   traveller.js  his body: joints on springs        acts.js   the poses        face.js   his face
   train.js      engine, wagons, balloons, smoke
   lines.js      his words: each paragraph of the page becomes his speech bubble, then a kept strip
   stops.js      the list of stops; each has a file in stops/ with its props, and its toys are in toys/
   props.js      what the props share             ink.js    the pen for handwritten notes
   over.js       invisible buttons over things drawn on the canvas
   finds.js      the hidden things, counted       sound.js  a handful of sounds, off until asked for
   curious.js    console note, window.train, keyboard shortcuts
   dog.js        the dog                          maths.js  easing, springs, a seeded dice

   The words of the story are in index.html. Nothing here invents text, except the lines that
   answer the visitor (their score on the range, the surname they typed, what the terminal prints). */

import { setUpCurious } from './curious.js';
import { advance, headFor, journey, retake, stopHeading } from './journey.js';
import { placeLines, sayInstead } from './lines.js';
import { prefersLessMotion } from './maths.js';
import { measurePage, readPage, route } from './route.js';
import { draw, head, resizeStage } from './stage.js';
import { LEGS, STOPS } from './stops.js';
import { advanceTrain } from './train.js';
import { measure, view } from './view.js';

const switchLink = document.querySelector('#switch');
const doors = document.querySelector('#doors');
const STEP = 1 / 60;
const TOY_AFTER = 0.25;        // seconds he must have stood at a toy's spot before it comes out
let lastTime = 0;
let firstFrame = true;
let frameAsked = false;        // there is one animation loop; this says its next turn is already booked
let toyOut = null;             // "kaunas range": which stop's toy is on the table

function layOut({ fresh }) {
  measure();
  measurePage();
  resizeStage();
  if (fresh) retake();
  firstFrame = firstFrame || fresh;
}

/* Book the next turn of the loop, once. Asking twice (a tab coming back while the loop is still going,
   say) must not start a second loop: two loops would run the ride at double speed. */
function askForFrame() {
  if (frameAsked || document.hidden) return;
  frameAsked = true;
  requestAnimationFrame(frame);
}

function frame(milliseconds) {
  frameAsked = false;
  const time = milliseconds / 1000;
  const elapsed = Math.min(0.25, time - lastTime || STEP);   // a background tab can return after minutes: cap the jump
  lastTime = time;

  // A slow screen draws fewer frames, but the ride has to take the same time on every screen.
  // So the clockwork always moves in sixtieths of a second, and only the drawing gets skipped.
  const snap = firstFrame || prefersLessMotion.matches;
  for (let left = elapsed; left > 0.0005; left -= STEP) {
    const step = Math.min(left, STEP);
    advance(step, time);
    advanceTrain(step, time, snap);
  }
  firstFrame = false;
  draw(time, elapsed);
  placeLines(head.x, head.top);
  followTheStory();
  askForFrame();
}

/* Everything on the page that depends on where the story is: toys, nameboards, the switch to the CV. */
function followTheStory() {
  // A toy comes out once he is standing next to it, and goes away when he walks on.
  const beat = journey.saying;
  const ready = journey.atSpot && (journey.sinceAtSpot >= TOY_AFTER || prefersLessMotion.matches);
  const toy = ready && beat.toy ? `${beat.owner.id} ${beat.toy}` : null;
  if (toy !== toyOut) {
    if (toyOut) STOPS[toyOut.split(' ')[0]].open?.(null);
    if (toy) STOPS[beat.owner.id].open?.(beat.toy);
    toyOut = toy;
    document.documentElement.classList.toggle('has-toy', Boolean(toy));
  }

  // The nameboard of a stop hangs in the corner for as long as he is out on its platform.
  for (const stop of route.stops) stop.element.classList.toggle('is-here', journey.here === stop);

  // The two door signs are far behind by now. Tab should go to what is on stage, not scroll the page back to them.
  const where = journey.wanted.stop ?? route.stops[Math.round(journey.wanted.line)];
  doors.inert = where.index > 0;
  document.documentElement.classList.toggle('on-the-line', where.index > 0);   // the small name in the top strip takes over

  // The last words wait for him: they appear when he steps out at the end of the line, not while the train is still on its way.
  document.documentElement.classList.toggle('still-riding', journey.here !== route.stops.at(-1));

  // The switch to the CV lands on the same part of his life.
  switchLink.href = where.index > 0 && where.index < route.stops.length - 1 ? `cv.html#${where.id}` : 'cv.html';
}

readPage(Object.fromEntries(Object.entries(STOPS).map(([id, stop]) => [id, stop.spots])));
for (const stop of [...Object.values(STOPS), ...Object.values(LEGS)]) {
  stop.setUp?.({ say: sayInstead, act: (name) => { journey.act = name; } });
}
setUpCurious();
layOut({ fresh: true });

// A phone hides and shows its address bar while you scroll, which changes the height many times a second.
// Only a new width means a new layout worth re-staging; a new height just needs new measurements.
let knownWidth = view.width;
window.addEventListener('resize', () => {
  const widthChanged = document.documentElement.clientWidth !== knownWidth;
  knownWidth = document.documentElement.clientWidth;
  layOut({ fresh: widthChanged });
});

// Arriving by a link to a stop (index.html#kaunas), by Back or by Reload, the browser moves the page by
// itself just after it loads. Whoever arrives like that finds the train already standing at their stop,
// instead of watching it ride in from the doors. The first touch of the page ends this.
const navigation = performance.getEntriesByType('navigation')[0];
let arriving = Boolean(location.hash) || navigation?.type !== 'navigate';
let settled = 0;
function arrived() {
  arriving = false;
  document.documentElement.classList.add('glides');      // from here on, links inside the page scroll smoothly
}
if (!arriving) arrived();
for (const touch of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
  window.addEventListener(touch, arrived, { once: true, passive: true });
}
window.addEventListener('scroll', () => {
  if (!arriving) return;
  layOut({ fresh: true });
  clearTimeout(settled);
  settled = setTimeout(arrived, 250);
}, { passive: true });
window.addEventListener('load', () => {
  settled = setTimeout(arrived, 600);
});

// Fonts arriving change the height of the text, and with it where each line of the story starts.
document.fonts.ready.then(() => layOut({ fresh: false }));

// A link inside the page (the red sign, "Ride again") glides there. The journey is told the
// destination at the click, so the train sets off at once. The link itself is left alone.
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href^="#"]');
  const target = link && document.getElementById(link.hash.slice(1));
  if (!target) return;
  const landsAbove = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;   // a stop's link lands a little above it
  headFor(target.getBoundingClientRect().top + window.scrollY - landsAbove);
});
for (const takingOver of ['wheel', 'touchstart']) {
  window.addEventListener(takingOver, stopHeading, { passive: true });
}

// The loop rests while the tab is hidden and picks up when it is shown again.
document.addEventListener('visibilitychange', askForFrame);
askForFrame();
