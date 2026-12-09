/* What the things on the platforms have in common: flat shapes with a brown outline, like the train,
   standing a little behind where he walks. The stops draw their own props with these. */

import { paintingX, paintingY } from './journey.js';
import { prefersLessMotion, seededRandom, TAU } from './maths.js';
import { seen, view } from './view.js';

export const OUTLINE = '#34201d';
export const WOOD = '#a0703f';
export const DARK_WOOD = '#7d5530';
export const PAPER = '#f7f6f1';
export const CHALK = '#fbfaf4';          // a white paint marker, for notes over the dark half of a painting
export const NAVY = '#1c2642';

/* How long the frame being drawn lasted, in seconds; stage.js sets it. Whatever eases towards its place
   while it is drawn uses this, so it takes the same time on a slow screen and on a 120 Hz one. */
export const frame = { seconds: 1 / 60 };

/* One man height: every prop is sized in these, so it fits him on any screen. */
export function unit() {
  return view.manHeight;
}

/* Everything stands a little behind where he walks, so he passes in front of it. */
export function floor() {
  return view.earthY - view.manHeight * 0.05;
}

/* Where a toy's line of words goes: over the toy, this many man heights up. On a phone his bubble is
   already there, so the words lie on the verge under the toy instead. */
export function captionY(above) {
  return view.small ? floor() + view.manHeight * 0.1 : floor() - view.manHeight * above;
}

/* A crate with books lying on it: what he studied alongside a job. Each book is [colour, width, shift sideways]. */
export function crateOfBooks(ctx, x, books) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  outlined(ctx, WOOD, () => ctx.rect(x - size * 0.27, base - size * 0.34, size * 0.54, size * 0.34));
  ctx.beginPath();                                      // the gap between its two planks
  ctx.moveTo(x - size * 0.27, base - size * 0.17);
  ctx.lineTo(x + size * 0.27, base - size * 0.17);
  ctx.stroke();
  books.forEach(([colour, width, shift], index) => {
    const bottom = base - size * (0.34 + index * 0.085);
    outlined(ctx, colour, () => ctx.rect(x + size * (shift - width / 2), bottom - size * 0.08, size * width, size * 0.08));
  });
}

/* Is this x too far off the edge of the picture to be worth drawing? */
export function outOfSight(x, margin = 2) {
  const { left, right } = seen();
  return x < left - view.manHeight * margin || x > right + view.manHeight * margin;
}

export function outlined(ctx, colour, shape) {
  ctx.beginPath();
  shape();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(0.8, view.manHeight * 0.016);
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/* Like the distance posts beside a railway, but counting years. */
export function yearPost(ctx, x, year) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  outlined(ctx, '#e9e6da', () => ctx.rect(x - size * 0.025, base - size * 0.36, size * 0.05, size * 0.36));
  outlined(ctx, PAPER, () => ctx.roundRect(x - size * 0.19, base - size * 0.52, size * 0.38, size * 0.17, size * 0.025));
  ctx.fillStyle = NAVY;
  ctx.font = `800 ${size * 0.115}px "Funnel Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(year, x, base - size * 0.43);
}

/* A plain desk: two legs and a top. Returns the height of the top, for what stands on it. */
export function desk(ctx, x, width = 0.92) {
  const size = unit();
  const base = floor();
  const top = base - size * 0.6;
  outlined(ctx, DARK_WOOD, () => ctx.rect(x - size * (width / 2 - 0.08), top, size * 0.07, size * 0.6));
  outlined(ctx, DARK_WOOD, () => ctx.rect(x + size * (width / 2 - 0.15), top, size * 0.07, size * 0.6));
  outlined(ctx, WOOD, () => ctx.roundRect(x - size * width / 2, top - size * 0.07, size * width, size * 0.08, size * 0.02));
  return top - size * 0.07;
}

/* Light, for after dusk: drawn over the evening wash, so it is the one thing that is not dimmed. */
export function glow(ctx, x, y, radius, colour, strength = 1) {
  if (strength <= 0) return;
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgb(${colour} / ${0.55 * strength})`);
  light.addColorStop(1, `rgb(${colour} / 0)`);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* Stars for a night painting, put there with a white pen: small crosses and dots that slowly brighten and dim.
   They belong to the painting, so they move with it. */
export function stars(ctx, stop, time) {
  const random = seededRandom(stop.index * 977 + 5);
  ctx.strokeStyle = CHALK;
  ctx.fillStyle = CHALK;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  for (let star = 0; star < 46; star++) {
    const x = paintingX(stop, random());
    const y = paintingY(random() * 0.3);
    const arm = 1.6 + random() * 3.2;
    const rhythm = random() * 6;
    ctx.globalAlpha = prefersLessMotion.matches ? 0.8 : 0.55 + 0.4 * Math.sin(time * (0.5 + rhythm * 0.15) + rhythm);
    ctx.beginPath();
    if (star % 3) {
      ctx.arc(x, y, arm * 0.35, 0, TAU);
      ctx.fill();
    } else {
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
