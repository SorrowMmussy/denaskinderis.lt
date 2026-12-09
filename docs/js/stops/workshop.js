/* The workshop: what he does at night, at home, in the attic. It started as one NAS and is now a full rack.

   The painting is the house from outside, with the attic window lit. On the platform stand the things from
   inside it: the glass-door rack, which fills up as he tells it; the desk, with two pills on it; and the dog. */

import { drawDogAsleep } from '../dog.js';
import { find, hide, isFound } from '../finds.js';
import { noteAt, penArrow, penWrite, writingWidth } from '../ink.js';
import { journey, paintingX, paintingY, platformX } from '../journey.js';
import { approach, clamp, prefersLessMotion, TAU } from '../maths.js';
import { placeCaption, placeCard, placeOver } from '../over.js';
import { captionY, CHALK, desk, floor, frame, glow, OUTLINE, outlined, outOfSight, PAPER, stars, unit } from '../props.js';
import { pickUp } from '../sound.js';
import { openTerm, setUpTerm, termIsOpen } from '../toys/term.js';
import { view } from '../view.js';

const SPOTS = { arrive: 0.9, rack: 2.8, desk: 5.3, dog: 7.9 };
const RACK_AT = SPOTS.rack + 0.98;
const DESK_AT = SPOTS.desk + 0.92;
const DOG_AT = SPOTS.dog + 0.62;
const WINDOW = [0.66, 0.47];             // the round attic window, in the painting
const SLOTS = 9;                         // how many machines the rack holds
const FILLED_BY_LINE = [0, 1, 3, SLOTS]; // how many are in it by each of his first four lines
const WAG_LASTS = 2.6;                   // seconds

const redPill = document.querySelector('#red-pill');
const bluePill = document.querySelector('#blue-pill');
const says = document.querySelector('#pill-says');
const term = document.querySelector('#term');
const dogButton = document.querySelector('#dog');
const inRack = new Array(SLOTS).fill(0); // how far in each machine is: 0 not there, 1 home
let pillsOut = false;
let pettedAt = -10;
let now = 0;

export const workshop = {
  spots: SPOTS,
  hour: [[16, 28, 70], 0.42],            // night

  setUp() {
    setUpTerm({ onClose: tellThePills });
    redPill.addEventListener('click', () => {
      openTerm(!termIsOpen());
      pickUp();
      tellThePills();
    });
    hide('dog');
    dogButton.addEventListener('click', () => {
      find('dog', 'the dog. The tail says hello');
      pettedAt = now;
    });
  },

  open(toy) {
    pillsOut = toy === 'pill';
    if (!pillsOut) openTerm(false);
    tellThePills();
  },

  far(ctx, stop, time) {
    stars(ctx, stop, time);
    const height = paintingY(1) - paintingY(0);
    const [x, y] = [paintingX(stop, WINDOW[0]), paintingY(WINDOW[1])];
    glow(ctx, x, y, height * 0.11, '255 190 90', 1);
    // On a wide screen the note is in the sky to the left of the roof; on a phone, on the wall under the window.
    const noteX = paintingX(stop, view.small ? 0.588 : 0.5);
    const noteY = paintingY(view.small ? 0.6 : 0.34);
    const arrowTo = view.small ? [x - height * 0.02, y + height * 0.075] : [x - height * 0.05, y - height * 0.04];
    const size = height * 0.027;
    noteAt(ctx, stop, 'workshop', [Math.min(noteX, arrowTo[0]), Math.max(noteX + writingWidth('the workshop', size), arrowTo[0])], () => {
      penWrite(ctx, 'the workshop', noteX, noteY, { size, colour: CHALK });
      penArrow(ctx, [noteX + height * 0.09, noteY + (view.small ? -height * 0.03 : height * 0.015)], arrowTo, { bend: height * 0.02, seed: 31, width: 2, colour: CHALK });
    });
  },

  platform(ctx, stop, time) {
    now = time;
    const at = (manHeights) => platformX(stop, manHeights);
    const said = journey.here === stop ? journey.saying?.index ?? 0 : 0;
    drawRack(ctx, at(RACK_AT), FILLED_BY_LINE[Math.min(said, 3)]);
    drawDesk(ctx, at(DESK_AT));
    drawBoots(ctx, at(SPOTS.dog - 0.66));
    drawRug(ctx, at(DOG_AT));
    const wag = prefersLessMotion.matches ? 0 : clamp(1 - (time - pettedAt) / WAG_LASTS, 0, 1);
    if (!outOfSight(at(DOG_AT))) drawDogAsleep(ctx, at(DOG_AT), prefersLessMotion.matches ? 0 : time, wag);

    const size = unit();
    const [red, blue] = pillPlaces(at(DESK_AT));
    placeOver(redPill, { x: red - size * 0.1, y: floor() - size * 0.8, width: size * 0.2, height: size * 0.18 }, pillsOut);
    placeOver(bluePill, { x: blue - size * 0.1, y: floor() - size * 0.8, width: size * 0.2, height: size * 0.18 }, pillsOut);
    placeCaption(says, at(DESK_AT) - size * 0.2, captionY(1.72));
    if (view.small) term.style.translate = 'calc(50vw - 50%) 112px';
    else placeCard(term, at(DESK_AT) + size * 1.5, floor() - size * 2.35);
    placeOver(dogButton, { x: at(DOG_AT) - size * 0.36, y: floor() - size * 0.3, width: size * 0.95, height: size * 0.3 }, journey.here === stop && !outOfSight(at(DOG_AT), 0));
  },

  /* What glows at night: the machines' lamps, the two screens, the pills, and the dog's dreams. */
  lights(ctx, stop, time) {
    if (journey.here !== stop && journey.parked !== stop) return;
    const size = unit();
    const rackX = platformX(stop, RACK_AT);
    inRack.forEach((home, slot) => {
      if (home < 0.9 || outOfSight(rackX)) return;
      const y = floor() - size * (0.2 + slot * 0.135);
      const awake = prefersLessMotion.matches || Math.sin(time * (1.3 + slot * 0.37) + slot) > -0.6;   // each lamp has its own slow rhythm
      ctx.fillStyle = awake ? '#9be28f' : '#3f6b46';
      ctx.fillRect(rackX - size * 0.2, y, size * 0.03, size * 0.03);
      ctx.fillStyle = slot % 3 ? '#9be28f' : '#f2c94c';
      ctx.fillRect(rackX - size * 0.15, y, size * 0.03, size * 0.03);
    });

    const deskX = platformX(stop, DESK_AT);
    if (!outOfSight(deskX)) {
      glow(ctx, deskX + size * 0.2, floor() - size * 0.95, size * 0.75, '150 200 255', 0.55);
      const [red, blue] = pillPlaces(deskX);
      if (pillsOut) {
        glow(ctx, red, floor() - size * 0.71, size * 0.16, '255 90 70', 0.9);
        glow(ctx, blue, floor() - size * 0.71, size * 0.16, '90 150 255', 0.9);
      }
    }
    drawDreams(ctx, platformX(stop, DOG_AT), time);
  },
};

function tellThePills() {
  redPill.setAttribute('aria-expanded', termIsOpen());
  says.textContent = termIsOpen() ? 'Red. The command line is yours.' : 'Your turn. Red or blue?';
  says.classList.toggle('is-open', pillsOut && !termIsOpen());   // once the terminal is open it speaks for itself
}

/* Where the two pills lie on the desk: red on the left, blue on the right. */
function pillPlaces(deskX) {
  return [deskX - unit() * 0.4, deskX - unit() * 0.12];
}

/* A glass-door rack. `wanted` machines are in it; each new one is pushed home from the front. */
function drawRack(ctx, x, wanted) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const half = size * 0.29;
  const top = base - size * 1.48;
  outlined(ctx, '#2c313c', () => ctx.rect(x - half, top, half * 2, base - top - size * 0.05));
  for (const foot of [-1, 1]) outlined(ctx, '#2c313c', () => ctx.rect(x + foot * half * 0.8 - size * 0.03, base - size * 0.05, size * 0.06, size * 0.05));
  outlined(ctx, '#151922', () => ctx.rect(x - half * 0.84, top + size * 0.07, half * 1.68, base - top - size * 0.2));

  inRack.forEach((home, slot) => {
    const target = slot < wanted ? 1 : 0;
    inRack[slot] = prefersLessMotion.matches ? target : approach(home, target, 9 - slot * 0.6, frame.seconds);
    if (inRack[slot] < 0.03) return;
    const wide = half * 1.56 * (0.55 + 0.45 * inRack[slot]);       // it arrives small, from further away, and grows into place
    const y = base - size * (0.25 + slot * 0.135);
    outlined(ctx, slot === 0 ? '#e4e0d4' : slot % 2 ? '#59606e' : '#474d59', () => ctx.rect(x - wide / 2, y, wide, size * 0.115));
    if (slot === 0 && inRack[slot] > 0.9) {            // the NAS it all began with: four disk bays
      for (let bay = 0; bay < 4; bay++) outlined(ctx, '#bdb8a9', () => ctx.rect(x - size * 0.06 + bay * size * 0.065, y + size * 0.02, size * 0.045, size * 0.075));
    }
  });

  ctx.fillStyle = 'rgb(190 220 255 / .13)';            // the glass door, and the light on it
  ctx.fillRect(x - half * 0.84, top + size * 0.07, half * 1.68, base - top - size * 0.2);
  ctx.strokeStyle = 'rgb(255 255 255 / .35)';
  ctx.lineWidth = size * 0.02;
  ctx.beginPath();
  ctx.moveTo(x + half * 0.2, top + size * 0.14);
  ctx.lineTo(x - half * 0.5, top + size * 0.7);
  ctx.moveTo(x + half * 0.55, top + size * 0.2);
  ctx.lineTo(x + half * 0.1, top + size * 0.56);
  ctx.stroke();
}

/* The desk: two monitors, and a saucer with the two pills. */
function drawDesk(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const top = desk(ctx, x, 1.08);
  for (const [place, lines] of [[0.02, 4], [0.3, 3]]) {
    const left = x + size * (place - 0.13);
    outlined(ctx, '#2c313c', () => ctx.rect(left + size * 0.11, top - size * 0.08, size * 0.04, size * 0.08));
    outlined(ctx, '#2c313c', () => ctx.roundRect(left, top - size * 0.3, size * 0.27, size * 0.23, size * 0.015));
    ctx.fillStyle = '#16233f';
    ctx.fillRect(left + size * 0.015, top - size * 0.285, size * 0.24, size * 0.2);
    ctx.fillStyle = '#8fd18a';                         // a few lines of a command line
    for (let line = 0; line < lines; line++) {
      ctx.fillRect(left + size * 0.03, top - size * (0.265 - line * 0.04), size * (0.08 + ((line * 5 + lines) % 4) * 0.035), size * 0.014);
    }
  }
  outlined(ctx, PAPER, () => ctx.ellipse(x - size * 0.26, top - size * 0.012, size * 0.26, size * 0.03, 0, 0, TAU));
  const [red, blue] = pillPlaces(x);
  drawPill(ctx, red, top - size * 0.05, '#d2452f', -0.2);
  drawPill(ctx, blue, top - size * 0.05, '#2f6fd2', 0.25);
}

function drawPill(ctx, x, y, colour, turn) {
  const size = unit();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  outlined(ctx, colour, () => ctx.roundRect(-size * 0.075, -size * 0.032, size * 0.15, size * 0.064, size * 0.032));
  ctx.strokeStyle = 'rgb(255 255 255 / .7)';           // the shine along its top
  ctx.lineWidth = size * 0.012;
  ctx.beginPath();
  ctx.moveTo(-size * 0.04, -size * 0.014);
  ctx.lineTo(size * 0.035, -size * 0.014);
  ctx.stroke();
  ctx.restore();
}

function drawRug(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  outlined(ctx, '#8e3b2f', () => ctx.ellipse(x + size * 0.12, floor() - size * 0.012, size * 0.62, size * 0.045, 0, 0, TAU));
  ctx.strokeStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(x + size * 0.12, floor() - size * 0.012, size * 0.5, size * 0.03, 0, 0, TAU);
  ctx.stroke();
}

/* His hiking boots, with a label tied on: 100 km in 24 hours. */
function drawBoots(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  for (const [shift, colour] of [[0.1, '#6b4a2d'], [0, '#84603c']]) {
    const left = x + size * shift;
    outlined(ctx, colour, () => {
      ctx.moveTo(left - size * 0.06, base - size * 0.2);
      ctx.lineTo(left + size * 0.03, base - size * 0.2);
      ctx.lineTo(left + size * 0.04, base - size * 0.09);
      ctx.quadraticCurveTo(left + size * 0.15, base - size * 0.08, left + size * 0.15, base - size * 0.02);
      ctx.lineTo(left - size * 0.07, base - size * 0.02);
      ctx.closePath();
    });
    outlined(ctx, '#2a211f', () => ctx.rect(left - size * 0.075, base - size * 0.025, size * 0.23, size * 0.025));
  }
  ctx.save();
  ctx.translate(x - size * 0.2, base - size * 0.3);
  ctx.rotate(-0.1);
  outlined(ctx, PAPER, () => ctx.roundRect(-size * 0.17, -size * 0.09, size * 0.34, size * 0.18, size * 0.02));
  penWrite(ctx, '100 km', 0, -size * 0.012, { size: size * 0.075, tilt: 0, align: 'center' });
  penWrite(ctx, 'in 24 h', 0, size * 0.062, { size: size * 0.062, tilt: 0, align: 'center', colour: '#b5362a' });
  ctx.restore();
  ctx.strokeStyle = OUTLINE;                           // the string from the label to the boot
  ctx.beginPath();
  ctx.moveTo(x - size * 0.06, base - size * 0.24);
  ctx.lineTo(x - size * 0.02, base - size * 0.2);
  ctx.stroke();
}

/* Three small z's rising from the dog, until it is woken. */
function drawDreams(ctx, x, time) {
  if (outOfSight(x) || isFound('dog') || prefersLessMotion.matches) return;
  const size = unit();
  for (let z = 0; z < 3; z++) {
    const age = (time * 0.35 + z / 3) % 1;
    ctx.globalAlpha = Math.sin(age * Math.PI);
    penWrite(ctx, 'z', x - size * (0.05 - age * 0.16), floor() - size * (0.3 + age * 0.42), { size: size * (0.07 + age * 0.05), colour: CHALK, tilt: -0.2 });
  }
  ctx.globalAlpha = 1;
}
