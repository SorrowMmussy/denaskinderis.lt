/* Adroiti, 2021 to 2026: release train engineer for 6 Ops teams and 9 Engineering teams, and the man sent
   into the project that was on fire.

   The release train is a real one here: fifteen wagons crossing the viaduct in the painting, for as long
   as the signal on the platform is clear. The signal is a find: press it and the whole train waits. */

import { find, hide } from '../finds.js';
import { noteAt, penArrow, penWrite, writingWidth } from '../ink.js';
import { journey, paintingX, paintingY, platformX } from '../journey.js';
import { approach, prefersLessMotion, TAU } from '../maths.js';
import { placeCaption, placeOver } from '../over.js';
import { captionY, floor, frame, outlined, outOfSight, PAPER, unit, WOOD, yearPost } from '../props.js';
import { drawClock, drawFire, fireBox, finishFire, openFire, setUpFire } from '../toys/fire.js';
import { view } from '../view.js';

const SPOTS = { arrive: 0.9, signal: 2.7, crates: 5.1, books: 7.7 };
const CRATES_AT = SPOTS.crates + 0.95;
const DONE_FROM = 5;                     // from this line on (counted from 0) the fire is out, played or not

/* The viaduct in the painting, as fractions of it: where its deck runs and how long a wagon is. */
const DECK = { left: 0.392, right: 0.6, y: 0.437 };
const WAGON = 0.0076;
const OPS = '#b5462f';
const ENGINEERING = '#1f3f77';
const CRUISE = 0.016;                    // painting widths per second

const fireButton = document.querySelector('#fire');
const fireSays = document.querySelector('#fire-says');
const signalButton = document.querySelector('#signal');

const signal = { clear: true, arm: 1 };  // arm: 1 raised (go), 0 level (stop)
const farTrain = { at: 0.3, speed: CRUISE };

export const adroiti = {
  spots: SPOTS,
  hour: [[255, 150, 60], 0.14],          // golden hour

  setUp(tools) {
    setUpFire(tools);
    hide('signal');
    signalButton.addEventListener('click', () => {
      signal.clear = !signal.clear;
      find('signal', 'the signal. The whole train waits for it');
    });
  },

  open(toy) {
    openFire(toy === 'fire');
  },

  far(ctx, stop, time) {
    const { seconds } = frame;
    farTrain.speed = approach(farTrain.speed, signal.clear ? CRUISE : 0, 1.6, seconds);
    if (!prefersLessMotion.matches) farTrain.at = (farTrain.at + farTrain.speed * seconds) % 1;
    drawReleaseTrain(ctx, stop);

    // The note, in pen: on the sky above it, or on a phone under the arches, where the kept lines are not in its way.
    const height = paintingY(1) - paintingY(0);
    const noteX = paintingX(stop, 0.452);
    const noteY = paintingY(view.small ? 0.565 : 0.365);
    const deckY = paintingY(view.small ? DECK.y + 0.012 : DECK.y - 0.022);
    const words = '6 Ops + 9 Engineering';
    const size = height * 0.024;
    noteAt(ctx, stop, 'teams', [noteX, noteX + writingWidth(words, size)], () => {
      penWrite(ctx, words, noteX, noteY, { size });
      penArrow(ctx, [noteX + height * 0.1, noteY + height * (view.small ? -0.034 : 0.012)], [noteX + height * 0.13, deckY], { bend: -height * 0.012, seed: 4, width: 2 });
    });
  },

  platform(ctx, stop, time) {
    const at = (manHeights) => platformX(stop, manHeights);
    const said = journey.here === stop ? journey.saying?.index ?? 0 : 0;
    if (said >= DONE_FROM) finishFire();

    yearPost(ctx, at(1.75), '2021');
    drawSignal(ctx, at(SPOTS.signal + 1.25));
    drawClock(ctx, at(SPOTS.crates - 0.72));
    const cratesX = at(CRATES_AT);
    if (!outOfSight(cratesX)) drawFire(ctx, cratesX, time);
    drawPapers(ctx, at(SPOTS.books + 0.9));
    yearPost(ctx, at(SPOTS.books + 1.75), '2026');

    const toyOut = fireSays.classList.contains('is-open');
    placeOver(fireButton, fireBox(cratesX), toyOut);
    placeCaption(fireSays, cratesX, captionY(1.56));
  },
};

/* An engine and fifteen wagons, small and far away. It comes out from behind one hill and goes in behind
   the other, so it is cut off at the ends of the viaduct. */
function drawReleaseTrain(ctx, stop) {
  const wide = view.paintingWidth;
  const left = paintingX(stop, DECK.left);
  const right = paintingX(stop, DECK.right);
  const deck = paintingY(DECK.y);
  const length = WAGON * wide;
  const tall = length * 0.46;
  const whole = 16 * length * 1.14;                    // the train, nose to tail
  const nose = left + farTrain.at * (right - left + whole);

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, deck - tall * 6, right - left, tall * 6);
  ctx.clip();
  for (let car = 0; car < 16; car++) {
    const x = nose - (car + 1) * length * 1.14;
    if (car === 0) {
      ctx.fillStyle = '#2a211f';
      ctx.fillRect(x, deck - tall * 1.15, length, tall * 1.15);
      ctx.fillRect(x + length * 0.62, deck - tall * 1.75, length * 0.2, tall * 0.7);   // the funnel
      continue;
    }
    ctx.fillStyle = car <= 6 ? OPS : ENGINEERING;      // six Ops wagons, then nine Engineering
    ctx.fillRect(x, deck - tall, length, tall);
  }
  ctx.restore();
}

/* A semaphore signal. The arm up at an angle means the line is clear. */
function drawSignal(ctx, x) {
  const size = unit();
  const base = floor();
  const top = base - size * 1.36;
  signal.arm = prefersLessMotion.matches ? Number(signal.clear) : approach(signal.arm, Number(signal.clear), 9, frame.seconds);
  placeOver(signalButton, { x: x - size * 0.48, y: top - size * 0.3, width: size * 0.6, height: size * 0.6 }, journey.here !== null && !outOfSight(x, 0));
  if (outOfSight(x)) return;

  outlined(ctx, '#e9e6da', () => ctx.rect(x - size * 0.03, top, size * 0.06, base - top));
  outlined(ctx, '#3a3f4a', () => ctx.rect(x - size * 0.09, base - size * 0.07, size * 0.18, size * 0.07));
  outlined(ctx, '#3a3f4a', () => {                    // the cap
    ctx.moveTo(x - size * 0.05, top);
    ctx.lineTo(x, top - size * 0.09);
    ctx.lineTo(x + size * 0.05, top);
    ctx.closePath();
  });

  ctx.save();                                          // the arm, hinged on the post, pointing left
  ctx.translate(x, top + size * 0.1);
  ctx.rotate(signal.arm * 0.75);
  outlined(ctx, '#c8402f', () => ctx.rect(-size * 0.44, -size * 0.05, size * 0.44, size * 0.1));
  outlined(ctx, PAPER, () => ctx.rect(-size * 0.36, -size * 0.05, size * 0.06, size * 0.1));
  ctx.restore();
  outlined(ctx, signal.clear ? '#4f9d5a' : '#d2452f', () => ctx.arc(x, top + size * 0.1, size * 0.04, 0, TAU));
}

/* What he picked up along the way, pinned to a board: a degree and two certificates. */
function drawPapers(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const top = base - size * 0.92;
  for (const leg of [-0.4, 0.4]) outlined(ctx, WOOD, () => ctx.rect(x + size * leg - size * 0.025, top, size * 0.05, base - top));
  outlined(ctx, '#c9b089', () => ctx.rect(x - size * 0.5, top, size, size * 0.52));
  // A long name is written on two lines: the papers are narrow.
  const papers = [[['MSc'], '2023', -0.3, -0.05], [['PMI', 'ACP'], '2021', 0, 0.04], [['SAFe', 'RTE'], 'to 2025', 0.3, -0.03]];
  for (const [name, year, place, tilt] of papers) {
    ctx.save();
    ctx.translate(x + size * place, top + size * 0.26);
    ctx.rotate(tilt);
    outlined(ctx, PAPER, () => ctx.rect(-size * 0.135, -size * 0.19, size * 0.27, size * 0.38));
    const firstLine = name.length > 1 ? -0.058 : -0.02;
    name.forEach((line, index) => penWrite(ctx, line, 0, size * (firstLine + index * 0.062), { size: size * 0.058, tilt: 0, align: 'center' }));
    penWrite(ctx, year, 0, size * (name.length > 1 ? 0.098 : 0.08), { size: size * 0.05, tilt: 0, align: 'center', colour: '#b5362a' });
    outlined(ctx, '#c8402f', () => ctx.arc(0, -size * 0.15, size * 0.018, 0, TAU));   // the pin
    ctx.restore();
  }
}
