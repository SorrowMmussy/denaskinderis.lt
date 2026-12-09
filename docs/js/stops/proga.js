/* Proga.lt, 2026 to now: four friends turning one couple's wedding invite into a product.

   The platform is set for a wedding: an arch, a table for four, and a string of eight lanterns. The story
   has eight lines, and each one lights a lantern. The toy is an invitation he hands to the visitor. */

import { journey, platformX } from '../journey.js';
import { approach, prefersLessMotion, seededRandom, TAU } from '../maths.js';
import { placeCard, placeOver } from '../over.js';
import { DARK_WOOD, floor, frame, glow, OUTLINE, outlined, outOfSight, PAPER, unit, WOOD } from '../props.js';
import { drawEnvelope, invite, openInvite, setUpInvite } from '../toys/invite.js';
import { view } from '../view.js';

const SPOTS = { arrive: 0.9, arch: 3, table: 5.6 };
const STRING = { from: SPOTS.arch - 1.1, to: SPOTS.table + 2, high: 1.92, sag: 0.3 };
const LANTERNS = 8;
const CHEER_LASTS = 1600;                // milliseconds

const envelopeButton = document.querySelector('#envelope');
const card = document.querySelector('#invite');
const lit = new Array(LANTERNS).fill(0); // how bright each lantern is, 0 to 1
let act = () => {};

export const proga = {
  spots: SPOTS,
  hour: [[30, 45, 100], 0.38],           // evening

  setUp(tools) {
    act = tools.act;
    setUpInvite({
      onYes() {
        act('cheer');
        setTimeout(() => act(null), CHEER_LASTS);
      },
    });
  },

  open(toy) {
    openInvite(toy === 'invite');
  },

  platform(ctx, stop) {
    const at = (manHeights) => platformX(stop, manHeights);
    drawString(ctx, at(STRING.from), at(STRING.to));
    drawArch(ctx, at(SPOTS.arch + 1.05));
    drawLaptop(ctx, at(SPOTS.arch - 0.75));
    drawTable(ctx, at(SPOTS.table + 0.98));
  },

  /* In front of him: the envelope in his hand, and the card that came out of it. */
  front(ctx, stop, time, { hand }) {
    drawEnvelope(ctx, hand.x, hand.y);
    const size = unit();
    placeOver(envelopeButton, { x: hand.x - size * 0.16, y: hand.y - size * 0.2, width: size * 0.44, height: size * 0.4 }, invite.out);
    if (view.small) card.style.translate = 'calc(50vw - 50%) 112px';
    else placeCard(card, hand.x + size * 1.45, floor() - size * 2.05);
  },

  /* After dark: a lantern comes on for every line he has said, and all of them if the visitor is coming. */
  lights(ctx, stop) {
    const said = journey.here === stop ? (journey.saying?.index ?? -1) + 1 : 0;
    const from = platformX(stop, STRING.from);
    const to = platformX(stop, STRING.to);
    const size = unit();
    lit.forEach((level, index) => {
      const wanted = invite.coming || index < said ? 1 : 0;
      lit[index] = prefersLessMotion.matches ? wanted : approach(level, wanted, 5, frame.seconds);
      const [x, y] = lanternAt(index, from, to);
      if (lit[index] < 0.02 || outOfSight(x)) return;
      glow(ctx, x, y + size * 0.1, size * (invite.coming ? 0.42 : 0.34), '255 205 120', lit[index] * 1.2);
      ctx.fillStyle = `rgb(255 232 170 / ${lit[index]})`;
      ctx.beginPath();
      ctx.roundRect(x - size * 0.045, y + size * 0.04, size * 0.09, size * 0.12, size * 0.03);
      ctx.fill();
    });
    const laptopX = platformX(stop, SPOTS.arch - 0.75);
    if (!outOfSight(laptopX)) glow(ctx, laptopX, floor() - size * 0.62, size * 0.3, '210 230 255', 0.8);
  },
};

/* Where lantern number `index` hangs: the string sags between its two poles. */
function lanternAt(index, from, to) {
  const along = (index + 1) / (LANTERNS + 1);
  const size = unit();
  const dip = 4 * along * (1 - along) * STRING.sag;
  return [from + (to - from) * along, floor() - size * (STRING.high - dip)];
}

function drawString(ctx, from, to) {
  const size = unit();
  const base = floor();
  for (const x of [from, to]) {
    if (!outOfSight(x)) outlined(ctx, DARK_WOOD, () => ctx.rect(x - size * 0.025, base - size * (STRING.high + 0.04), size * 0.05, size * (STRING.high + 0.04)));
  }
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(0.8, size * 0.012);
  ctx.beginPath();
  ctx.moveTo(from, base - size * STRING.high);
  ctx.quadraticCurveTo((from + to) / 2, base - size * (STRING.high - STRING.sag * 2), to, base - size * STRING.high);
  ctx.stroke();
  for (let index = 0; index < LANTERNS; index++) {
    const [x, y] = lanternAt(index, from, to);
    if (outOfSight(x)) continue;
    outlined(ctx, '#3a3f4a', () => ctx.rect(x - size * 0.02, y, size * 0.04, size * 0.04));
    outlined(ctx, '#d8d2bf', () => ctx.roundRect(x - size * 0.045, y + size * 0.04, size * 0.09, size * 0.12, size * 0.03));
  }
}

/* A wedding arch: two posts, a bow over the top, leaves and a few flowers tied to it. */
function drawArch(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const half = size * 0.44;
  const shoulder = base - size * 1.12;
  const frame = () => {
    ctx.beginPath();
    ctx.moveTo(x - half, base);
    ctx.lineTo(x - half, shoulder);
    ctx.ellipse(x, shoulder, half, size * 0.34, 0, Math.PI, TAU);
    ctx.lineTo(x + half, base);
  };
  ctx.lineCap = 'butt';
  for (const [width, colour] of [[size * 0.085, OUTLINE], [size * 0.055, '#e9e6da']]) {
    frame();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // The same leaves every frame: they are tied on, they do not shimmer.
  const random = seededRandom(52);
  for (let leaf = 0; leaf < 22; leaf++) {
    const angle = Math.PI * (1.02 + (leaf / 21) * 0.96);
    const leafX = x + Math.cos(angle) * half * (0.94 + random() * 0.16);
    const leafY = shoulder + Math.sin(angle) * size * 0.34 * (0.94 + random() * 0.2);
    ctx.save();
    ctx.translate(leafX, leafY);
    ctx.rotate(random() * TAU);
    outlined(ctx, leaf % 3 ? '#5f8f57' : '#7fa86b', () => ctx.ellipse(0, 0, size * 0.075, size * 0.035, 0, 0, TAU));
    ctx.restore();
    if (leaf % 4 === 1) outlined(ctx, leaf % 8 === 1 ? '#f4c6bd' : PAPER, () => ctx.arc(leafX, leafY - size * 0.02, size * 0.035, 0, TAU));
  }
}

/* Where it began: a simple website on a laptop, on a stool. */
function drawLaptop(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const seat = base - size * 0.42;
  for (const leg of [-0.13, 0.13]) outlined(ctx, DARK_WOOD, () => ctx.rect(x + size * leg - size * 0.02, seat, size * 0.04, size * 0.42));
  outlined(ctx, WOOD, () => ctx.roundRect(x - size * 0.19, seat - size * 0.05, size * 0.38, size * 0.06, size * 0.02));
  outlined(ctx, '#55606b', () => ctx.rect(x - size * 0.16, seat - size * 0.075, size * 0.32, size * 0.025));

  const screenTop = seat - size * 0.32;
  outlined(ctx, '#55606b', () => ctx.roundRect(x - size * 0.16, screenTop, size * 0.32, size * 0.25, size * 0.015));
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(x - size * 0.14, screenTop + size * 0.02, size * 0.28, size * 0.2);
  drawHeart(ctx, x, screenTop + size * 0.085, size * 0.035);
  ctx.fillStyle = '#9aa3b5';                           // two lines of text
  ctx.fillRect(x - size * 0.08, screenTop + size * 0.14, size * 0.16, size * 0.014);
  ctx.fillRect(x - size * 0.055, screenTop + size * 0.172, size * 0.11, size * 0.014);
}

/* A wooden chair seen from behind: two legs, a seat, and a back with three slats. */
function drawChair(ctx, x) {
  const size = unit();
  const base = floor();
  const half = size * 0.11;
  const seat = base - size * 0.42;
  const top = base - size * 0.84;
  for (const side of [-1, 1]) outlined(ctx, DARK_WOOD, () => ctx.rect(x + side * half - size * 0.018, top, size * 0.036, base - top));
  for (const slat of [-0.5, 0, 0.5]) outlined(ctx, WOOD, () => ctx.rect(x + slat * half - size * 0.012, top + size * 0.05, size * 0.024, seat - top - size * 0.05));
  outlined(ctx, WOOD, () => ctx.roundRect(x - half - size * 0.02, top, half * 2 + size * 0.04, size * 0.07, size * 0.02));
  outlined(ctx, WOOD, () => ctx.rect(x - half - size * 0.02, seat, half * 2 + size * 0.04, size * 0.045));
}

function drawHeart(ctx, x, y, half) {
  ctx.fillStyle = '#c8402f';
  ctx.beginPath();
  ctx.moveTo(x, y + half);
  ctx.bezierCurveTo(x - half * 1.9, y - half * 0.3, x - half * 0.8, y - half * 1.5, x, y - half * 0.5);
  ctx.bezierCurveTo(x + half * 0.8, y - half * 1.5, x + half * 1.9, y - half * 0.3, x, y + half);
  ctx.fill();
}

/* A table with a long cloth, and four chairs: there are four of them in the company. */
function drawTable(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const top = base - size * 0.56;
  for (const place of [-0.52, -0.2, 0.2, 0.52]) drawChair(ctx, x + size * place);
  outlined(ctx, '#fffdf6', () => {                     // the cloth, down to a scalloped hem
    ctx.moveTo(x - size * 0.36, top);
    ctx.lineTo(x + size * 0.36, top);
    ctx.lineTo(x + size * 0.4, base - size * 0.12);
    for (let fold = 0; fold < 4; fold++) {
      const right = x + size * (0.4 - fold * 0.2);
      ctx.quadraticCurveTo(right - size * 0.1, base - size * 0.04, right - size * 0.2, base - size * 0.12);
    }
    ctx.closePath();
  });
  outlined(ctx, '#9cc7e8', () => ctx.rect(x - size * 0.035, top - size * 0.13, size * 0.07, size * 0.13));   // a vase
  for (const [lean, colour] of [[-0.05, '#f4c6bd'], [0, PAPER], [0.05, '#f2c94c']]) {
    outlined(ctx, colour, () => ctx.arc(x + size * lean * 1.3, top - size * (0.2 - Math.abs(lean) * 0.6), size * 0.036, 0, TAU));
  }
}
