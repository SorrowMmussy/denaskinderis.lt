/* A pen, not a ruler. Everything written or drawn over the paintings by hand goes through here:
   lines wander a little, arrows have uneven barbs, writing sits slightly off the level.
   The wander comes from a seed, so a line looks the same in every frame instead of wriggling. */

import { distanceTo } from './journey.js';
import { approach, clamp, seededRandom } from './maths.js';
import { frame } from './props.js';
import { backFromScreen, view } from './view.js';

export const INK = '#1c2642';
export const RED_PENCIL = '#b5362a';
const HAND = '"Shantell Sans", "Segoe Print", "Bradley Hand", cursive';

/* Turn a few corner points into a slightly unsteady path: a point every 9 px or so, each pushed gently sideways. */
function unsteady(points, seed, wander) {
  const random = seededRandom(seed);
  const path = [];
  let drift = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [fromX, fromY] = points[i];
    const [toX, toY] = points[i + 1];
    const length = Math.hypot(toX - fromX, toY - fromY) || 1;
    const pieces = Math.max(1, Math.round(length / 9));
    const sideX = -(toY - fromY) / length;
    const sideY = (toX - fromX) / length;
    for (let piece = 0; piece < pieces; piece++) {
      const along = piece / pieces;
      drift = drift * 0.7 + (random() - 0.5) * wander;   // each push remembers the last, so the line bends, not shivers
      path.push([fromX + (toX - fromX) * along + sideX * drift, fromY + (toY - fromY) * along + sideY * drift]);
    }
  }
  path.push(points[points.length - 1]);
  return path;
}

export function penLine(ctx, points, { seed = 1, width = 2.4, colour = INK, wander = 1.5, dash = null } = {}) {
  const path = unsteady(points, seed, wander);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(path[0][0], path[0][1]);
  for (let i = 1; i < path.length - 1; i++) {
    // curve through the midpoints, so the corners of the path become soft bends
    const midX = (path[i][0] + path[i + 1][0]) / 2;
    const midY = (path[i][1] + path[i + 1][1]) / 2;
    ctx.quadraticCurveTo(path[i][0], path[i][1], midX, midY);
  }
  ctx.lineTo(path[path.length - 1][0], path[path.length - 1][1]);
  ctx.stroke();
  ctx.restore();
}

/* A curved arrow. `bend` is how far the middle bows out to the side, in pixels. */
export function penArrow(ctx, from, to, { bend = 0, seed = 1, width = 2.4, colour = INK } = {}) {
  const [fromX, fromY] = from;
  const [toX, toY] = to;
  const length = Math.hypot(toX - fromX, toY - fromY) || 1;
  const bowX = (fromX + toX) / 2 - ((toY - fromY) / length) * bend;
  const bowY = (fromY + toY) / 2 + ((toX - fromX) / length) * bend;

  const shaft = [];
  for (let step = 0; step <= 8; step++) {
    const t = step / 8;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    shaft.push([a * fromX + b * bowX + c * toX, a * fromY + b * bowY + c * toY]);
  }
  penLine(ctx, shaft, { seed, width, colour, wander: 1 });

  // Two barbs, one a little longer than the other, as they come out when drawn quickly.
  const heading = Math.atan2(toY - bowY, toX - bowX);
  const barb = Math.max(9, width * 4.5);
  for (const [angle, reach] of [[2.6, barb], [-2.75, barb * 1.25]]) {
    const tip = [toX + Math.cos(heading + angle) * reach, toY + Math.sin(heading + angle) * reach];
    penLine(ctx, [to, tip], { seed: seed + reach, width, colour, wander: 0.6 });
  }
}

/* Handwriting. `tilt` is in radians; nobody writes dead level on a wall. */
export function penWrite(ctx, text, x, y, { size = 20, tilt = -0.04, colour = INK, align = 'left' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.font = `500 ${size}px ${HAND}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/* Roughly how wide a piece of handwriting comes out. */
export function writingWidth(text, size) {
  return text.length * size * 0.56;
}

/* A note on a painting belongs to its stop. It is there while the train stands at the stop and fades as it
   pulls out, so that nothing written about one place is left hanging over the next. It is also only there
   whole: when an edge of the screen would cut through it, it fades away, and comes back when there is room.
   `left` and `right` are its ends, arrow included, in painting pixels. */
const inkOf = new Map();                 // how much of each note is there now, 0 to 1, by name

export function noteAt(ctx, stop, name, [left, right], write) {
  const [seenLeft] = backFromScreen(8, 0);
  const [seenRight] = backFromScreen(view.width - 8, 0);
  const whole = left >= seenLeft && right <= seenRight;
  const ink = approach(inkOf.get(name) ?? (whole ? 1 : 0), whole ? 1 : 0, 6, frame.seconds);
  inkOf.set(name, ink);
  const there = ink * clamp(1 - distanceTo(stop) * 4, 0, 1);
  if (there < 0.02) return;
  ctx.save();
  ctx.globalAlpha *= there;
  write();
  ctx.restore();
}

/* Tally marks: four strokes and a slash through them, the way people count on paper. */
export function penTally(ctx, count, x, y, { height = 26, colour = INK, seed = 7 } = {}) {
  for (let i = 0; i < count; i++) {
    const group = Math.floor(i / 5);
    const place = i % 5;
    const left = x + group * height * 1.9;
    if (place < 4) {
      const strokeX = left + place * height * 0.3;
      penLine(ctx, [[strokeX, y], [strokeX + 2, y + height]], { seed: seed + i, width: 3, colour, wander: 1 });
    } else {
      penLine(ctx, [[left - 6, y + height * 0.8], [left + height * 1.15, y + height * 0.15]], { seed: seed + i, width: 3, colour, wander: 1 });
    }
  }
}
