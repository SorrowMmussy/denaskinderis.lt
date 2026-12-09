/* DK IT Solutions, 2026 to now: his own company. One global client, 4,000+ servers in several data centres,
   all to be moved to modern Linux, and nobody does that by hand.

   The bay in the painting is the estate: a lamp for every server (toys/lights.js). On the platform stands
   a signal-box lever, which is the automation. */

import { noteAt, penArrow, penWrite, writingWidth } from '../ink.js';
import { journey, paintingPointAt, paintingX, paintingY, platformX } from '../journey.js';
import { approach, prefersLessMotion } from '../maths.js';
import { placeCaption, placeOver } from '../over.js';
import { captionY, floor, frame, glow, NAVY, outlined, outOfSight, unit, yearPost } from '../props.js';
import { fixed, thump } from '../sound.js';
import { bay, drawBay, HOUSES, inkAt, lightAt, openBay, runTheAutomation, setUpBay, WATER } from '../toys/lights.js';
import { view } from '../view.js';

const SPOTS = { arrive: 0.9, bay: 2.6, lever: 4.4 };
const LEVER_AT = SPOTS.lever + 0.78;
const PULL_LASTS = 1100;                 // milliseconds his arms are busy

const field = document.querySelector('#bay');
const says = document.querySelector('#bay-says');
const leverButton = document.querySelector('#lever');
const lever = { pulled: false, lean: 0.25 };   // lean: radians from upright; it leans away until he pulls it
let myStop = null;
let act = () => {};

function pull() {
  if (!bay.open || lever.pulled) return;
  lever.pulled = true;
  thump();
  act('pull');
  setTimeout(() => act(null), PULL_LASTS);
  const [x] = paintingPointAt(myStop, leverButton.getBoundingClientRect().left, 0);
  runTheAutomation([x, WATER.bottom]);
}

export const dkit = {
  spots: SPOTS,
  hour: [[70, 50, 120], 0.34],           // dusk

  setUp(tools) {
    act = tools.act;
    setUpBay({ fromScreen: (x, y) => paintingPointAt(myStop, x, y), whenDone: fixed });
    leverButton.addEventListener('click', pull);
  },

  open(toy) {
    openBay(toy === 'lights');
  },

  far(ctx, stop, time) {
    myStop = stop;
    const at = (x, y) => [paintingX(stop, x), paintingY(y)];
    const [seenLeft] = paintingPointAt(stop, 0, 0);
    const [seenRight] = paintingPointAt(stop, view.width, 0);
    drawBay(ctx, at, time, seenLeft, seenRight);

    // Each lighthouse is a data centre. Its lamp comes on when the light has reached it.
    const height = paintingY(1) - paintingY(0);
    for (const [x, y] of HOUSES) {
      const on = lightAt(x, y) > 0;
      glow(ctx, ...at(x, y), height * (on ? 0.075 : 0.028), on ? '255 236 170' : '255 170 110', (on ? 1.5 : 0.9) * inkAt(x));
    }

    // The note points at the lamps heaped round one lighthouse: the one a phone's close-up can see, or the one a wide screen has room beside.
    const [houseX] = HOUSES[view.small ? 1 : 2];
    const noteX = paintingX(stop, houseX - (view.small ? 0.012 : 0.085));
    const noteY = paintingY(view.small ? 0.44 : 0.462);
    const size = height * 0.026;
    const lamps = at(houseX - (view.small ? 0.02 : 0.03), WATER.top + 0.012);
    noteAt(ctx, stop, 'servers', [Math.min(noteX, lamps[0] - height * 0.02), noteX + writingWidth('4,000+ servers', size)], () => {
      penWrite(ctx, '4,000+ servers', noteX, noteY, { size, colour: NAVY });
      penArrow(ctx, [noteX + height * 0.07, noteY + height * 0.014], lamps, { bend: -height * 0.03, seed: 9, width: 2, colour: NAVY });
    });

    // The bay can be pressed while the toy is out, wherever it is on the screen.
    const [left, top] = at(Math.max(WATER.left, seenLeft), WATER.top);
    const [right, bottom] = at(Math.min(WATER.right, seenRight), WATER.bottom);
    placeOver(field, { x: left, y: top, width: right - left, height: bottom - top, onPainting: true }, bay.open);
  },

  platform(ctx, stop) {
    const at = (manHeights) => platformX(stop, manHeights);
    yearPost(ctx, at(1.75), '2026');
    const x = at(LEVER_AT);
    const size = unit();
    placeOver(leverButton, { x: x - size * 0.3, y: floor() - size * 1.15, width: size * 0.6, height: size * 1.15 }, bay.open);
    placeCaption(says, x - size * 0.4, captionY(1.72));
    if (!outOfSight(x)) drawLever(ctx, x);
  },

  /* After dusk the lever's handle is the brightest thing on the platform, so it can be found. */
  lights(ctx, stop) {
    const x = platformX(stop, LEVER_AT);
    if (outOfSight(x) || journey.here !== stop) return;
    const size = unit();
    const long = size * 1.05;
    glow(ctx, x + Math.sin(lever.lean) * long, floor() - Math.cos(lever.lean) * long, size * 0.22, '255 214 140', lever.pulled ? 0.5 : 1);
  },
};

/* A signal-box lever: an iron frame on the ground and one long handle. It leans away until it is pulled. */
function drawLever(ctx, x) {
  const size = unit();
  const base = floor();
  const wanted = lever.pulled ? -0.32 : 0.25;
  lever.lean = prefersLessMotion.matches ? wanted : approach(lever.lean, wanted, 11, frame.seconds);
  const long = size * 1.05;

  outlined(ctx, '#3a3f4a', () => ctx.roundRect(x - size * 0.2, base - size * 0.16, size * 0.4, size * 0.16, size * 0.03));
  ctx.save();
  ctx.translate(x, base - size * 0.06);
  ctx.rotate(lever.lean);
  outlined(ctx, '#c8402f', () => ctx.rect(-size * 0.03, -long * 0.86, size * 0.06, long * 0.86));
  outlined(ctx, '#e9e6da', () => ctx.roundRect(-size * 0.045, -long, size * 0.09, size * 0.2, size * 0.04));   // the grip
  ctx.restore();
  outlined(ctx, '#55606b', () => ctx.roundRect(x - size * 0.26, base - size * 0.07, size * 0.52, size * 0.07, size * 0.02));
}
