/* Kaunas, 2014 to 2019: a year at Lintel, the army, Tele2, and a degree alongside.
   Two toys (the range, the phone) and one find (the honours diploma, rolled up against the target). */

import { find, hide, isFound } from '../finds.js';
import { INK, noteAt, penArrow, penLine, penWrite, RED_PENCIL, writingWidth } from '../ink.js';
import { journey, paintingX, paintingY, platformX } from '../journey.js';
import { easeOut, prefersLessMotion, TAU } from '../maths.js';
import { placeOver } from '../over.js';
import { crateOfBooks, desk, floor, OUTLINE, outlined, outOfSight, PAPER, unit, WOOD, yearPost } from '../props.js';
import { call, openCall, setUpCall } from '../toys/call.js';
import { openRange, range, setUpRange } from '../toys/range.js';
import { view } from '../view.js';

const SPOTS = { arrive: 0.9, lintel: 2.4, range: 4.4, desk: 7.6, books: 9.9 };
const targetAt = () => SPOTS.range + (view.small ? 0.72 : 1.3);   // nearer on a phone, or the screen's edge cuts it off
const rollButton = document.querySelector('#diploma');
const TOWER = [0.34, 0.516];            // the tip of the castle tower's roof, in the painting

/* The castle, as pen strokes: each is a run of points measured from the tip of the roof, in painting heights. */
const CASTLE = [
  [[-0.036, 0.058], [0, 0], [0.036, 0.058]],                                         // the roof
  [[-0.041, 0.061], [0.041, 0.058]],                                                 // its eaves
  [[-0.028, 0.061], [-0.03, 0.135]],                                                 // the round tower
  [[0.03, 0.06], [0.034, 0.135]],
  [[-0.004, 0.08], [-0.004, 0.093]],                                                 // two slits for windows
  [[0.013, 0.1], [0.013, 0.113]],
  [[0, 0], [0.001, -0.026], [0.019, -0.02], [0.002, -0.013]],                        // a pennant
  [[-0.031, 0.096], [-0.045, 0.096], [-0.045, 0.085], [-0.06, 0.085], [-0.06, 0.096], [-0.075, 0.096], [-0.075, 0.085],
    [-0.09, 0.085], [-0.09, 0.096], [-0.105, 0.096], [-0.105, 0.085], [-0.12, 0.085], [-0.121, 0.13]],   // the wall and its battlements
];

const DEGREE_BOOKS = [['#1f3f77', 0.42, 0], ['#b5362a', 0.36, 0.03], ['#d9a93a', 0.4, -0.02]];   // the degree he did alongside the job
let unrolledAt = 0;                      // seconds on the animation clock
let now = 0;

export const kaunas = {
  spots: SPOTS,
  hour: [[255, 255, 255], 0],            // a bright morning: no wash at all

  setUp({ say, act }) {
    setUpRange({ onResult: say });
    setUpCall({ onSay: say, onAct: act });
    hide('diploma');
    rollButton.addEventListener('click', () => {
      if (find('diploma', 'the honours diploma')) unrolledAt = now;
    });
  },

  open(toy) {
    openRange(toy === 'range');
    openCall(toy === 'call');
  },

  /* One word over the town, and seven birds. Both belong to the painting, so they drift with it. */
  far(ctx, stop, time) {
    const [tipX, tipY] = [paintingX(stop, TOWER[0]), paintingY(TOWER[1])];
    const high = paintingY(1) - paintingY(0);
    noteAt(ctx, stop, 'castle', [tipX - high * 0.04, tipX + high * 0.04], () => inkTheCastle(ctx, [tipX, tipY], high));

    // The word sits up and to the left of the tower. A phone's close-up cuts the painting off there, so on a phone it is to the right.
    const size = view.small ? high * 0.024 : Math.max(16, unit() * 0.24);
    const wordX = view.small ? tipX + high * 0.034 : paintingX(stop, 0.262);
    const wordY = view.small ? tipY - high * 0.03 : paintingY(0.44);
    noteAt(ctx, stop, 'home', [Math.min(wordX, tipX - high * 0.03), Math.max(wordX + writingWidth('home', size), tipX + high * 0.03)], () => {
      penWrite(ctx, 'home', wordX, wordY, { size, tilt: -0.06 });
      if (view.small) penArrow(ctx, [wordX + size * 0.9, wordY + size * 0.35], [tipX + high * 0.024, tipY + high * 0.02], { bend: -size * 0.5, seed: 17, width: 2 });
      else penArrow(ctx, [wordX + size * 2.6, wordY - size * 0.1], [tipX - high * 0.024, tipY - high * 0.012], { bend: size * 0.5, seed: 17 });
    });
    if (!prefersLessMotion.matches) drawBirds(ctx, stop, time);
  },

  platform(ctx, stop, time) {
    now = time;
    const at = (manHeights) => platformX(stop, manHeights);
    yearPost(ctx, at(1.65), '2014');
    yearPost(ctx, at(3.4), '2015');
    drawTargetStand(ctx, at(targetAt()));
    drawDiploma(ctx, at(targetAt() + 0.45), stop);
    yearPost(ctx, at(SPOTS.desk - 0.85), '2016');
    drawPhoneDesk(ctx, at(SPOTS.desk + 0.95), time);
    crateOfBooks(ctx, at(SPOTS.books + 0.85), DEGREE_BOOKS);
    yearPost(ctx, at(SPOTS.books + 1.6), '2019');
  },
};

/* The print leaves the castle a red shape. A few pen lines over it make it a castle again. */
function inkTheCastle(ctx, [tipX, tipY], high) {
  CASTLE.forEach((stroke, index) => {
    const points = stroke.map(([x, y]) => [tipX + x * high, tipY + y * high]);
    penLine(ctx, points, { seed: 40 + index, width: Math.max(1.6, high * 0.0024), wander: 0.9 });
  });
}

function drawBirds(ctx, stop, time) {
  const left = paintingX(stop, 0.1);
  const span = view.paintingWidth * 0.8;
  ctx.strokeStyle = 'rgb(28 38 66 / .75)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = left + ((time * 22 + i * 34 + (i % 3) * 13) % span);
    const y = view.height * 0.22 + Math.abs(i - 3) * 13 + Math.sin(time * 0.6 + i) * 5;
    const flap = Math.sin(time * 5 + i * 0.8) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - flap);
    ctx.quadraticCurveTo(x - 4, y - 3, x, y);
    ctx.quadraticCurveTo(x + 4, y - 3, x + 9, y - flap);
    ctx.stroke();
  }
}

/* The same target as in the range window, seen from the side of the platform. Your holes show up here too. */
function drawTargetStand(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const half = size * 0.26;
  const centreY = base - size * 0.72;

  ctx.lineCap = 'round';
  for (const [width, colour] of [[size * 0.075, OUTLINE], [size * 0.045, WOOD]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x - half * 0.6, centreY - half);
    ctx.lineTo(x - half * 1.05, base);
    ctx.moveTo(x + half * 0.6, centreY - half);
    ctx.lineTo(x + half * 1.05, base);
    ctx.stroke();
  }

  outlined(ctx, PAPER, () => ctx.rect(x - half, centreY - half, half * 2, half * 2));
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, centreY, half * 0.44, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = size * 0.01;
  ctx.beginPath();
  ctx.arc(x, centreY, half * 0.82, 0, TAU);
  ctx.stroke();

  for (const each of range.shots) {
    if (!each.onPaper) continue;
    ctx.fillStyle = RED_PENCIL;
    ctx.beginPath();
    ctx.arc(x + each.x * half, centreY + each.y * half, size * 0.022, 0, TAU);
    ctx.fill();
  }
}

/* The find: his honours diploma, rolled up and leaning on the target. Press it and it unrolls. */
function drawDiploma(ctx, x, stop) {
  const size = unit();
  const base = floor();
  const inReach = journey.here === stop && !outOfSight(x, 0);
  placeOver(rollButton, { x: x - size * 0.16, y: base - size * 0.5, width: size * 0.32, height: size * 0.5 }, inReach && !isFound('diploma'));
  if (outOfSight(x)) return;

  if (!isFound('diploma')) {
    // A small twitch every few seconds, as if the wind had caught it. Enough to make someone look twice.
    const twitch = prefersLessMotion.matches ? 0 : Math.max(0, Math.sin(now * 1.4)) ** 12 * 0.2;
    ctx.save();
    ctx.translate(x, base);
    ctx.rotate(-1.2 + twitch);
    outlined(ctx, PAPER, () => ctx.roundRect(0, -size * 0.045, size * 0.42, size * 0.09, size * 0.03));
    outlined(ctx, RED_PENCIL, () => ctx.rect(size * 0.17, -size * 0.045, size * 0.07, size * 0.09));   // the ribbon
    ctx.restore();
    return;
  }

  // It unrolls upwards from where the roll stood, and stays there.
  const opened = prefersLessMotion.matches ? 1 : easeOut((now - unrolledAt) / 0.5);
  const width = size * 0.62;
  const height = size * 0.44 * opened;
  ctx.save();
  ctx.translate(x - size * 0.08, base - size * 0.5);
  ctx.rotate(-0.06);
  outlined(ctx, PAPER, () => ctx.rect(0, -height, width, height));
  if (opened > 0.9) {
    ctx.strokeStyle = INK;                // lines of writing nobody can read from here
    ctx.lineWidth = size * 0.012;
    for (const [row, share] of [[0.24, 0.6], [0.42, 0.76], [0.58, 0.5]]) {
      ctx.beginPath();
      ctx.moveTo(width * 0.12, -height * (1 - row));
      ctx.lineTo(width * (0.12 + share), -height * (1 - row));
      ctx.stroke();
    }
    ctx.fillStyle = RED_PENCIL;           // the seal
    ctx.beginPath();
    ctx.arc(width * 0.78, -height * 0.24, height * 0.12, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* A desk with a red phone. While it rings, the handset rattles. */
function drawPhoneDesk(ctx, x, time) {
  if (outOfSight(x)) return;
  const size = unit();
  const top = desk(ctx, x);

  const ringing = call.ringing && !prefersLessMotion.matches;
  const rattle = ringing && Math.sin(time * 2.6) > -0.2 ? Math.sin(time * 46) * 0.13 : 0;

  outlined(ctx, '#b93b31', () => ctx.roundRect(x - size * 0.17, top - size * 0.13, size * 0.34, size * 0.13, size * 0.04));
  outlined(ctx, PAPER, () => ctx.arc(x, top - size * 0.065, size * 0.04, 0, TAU));    // the dial

  ctx.save();
  ctx.translate(x, top - size * 0.155);
  ctx.rotate(rattle);
  outlined(ctx, '#b93b31', () => ctx.roundRect(-size * 0.21, -size * 0.04, size * 0.42, size * 0.065, size * 0.03));
  ctx.restore();

  if (!call.ringing) return;
  // three quick pen strokes each side: the drawn sound of a bell
  const lift = top - size * 0.23;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const angle = -0.9 + i * 0.5;
      const fromX = x + side * size * (0.26 + Math.cos(angle) * 0.02);
      const fromY = lift + Math.sin(angle) * size * 0.1;
      penLine(ctx, [[fromX, fromY], [fromX + side * size * 0.1 * Math.cos(angle), fromY + size * 0.1 * Math.sin(angle)]],
        { seed: 40 + i + side, width: size * 0.022, wander: 0.5 });
    }
  }
}
