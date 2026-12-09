/* The end of the line. The train stands under the stars; he and the dog wait beside it with a lantern.
   The words that matter here are on the page itself, above them: what he does, and two signs leading out. */

import { drawDogSitting } from '../dog.js';
import { platformX } from '../journey.js';
import { prefersLessMotion, TAU } from '../maths.js';
import { floor, glow, outlined, outOfSight, stars, unit } from '../props.js';
import { view } from '../view.js';

/* On a phone the engine stops further right, so the three of them stand closer to it and to each other. */
const standsAt = (screen) => (screen.small ? 0.4 : 0.95);
const lanternAt = () => standsAt(view) + (view.small ? 0.5 : 0.62);
const dogAt = () => standsAt(view) + (view.small ? 1.02 : 1.3);

export const hello = {
  spots: { arrive: standsAt },
  hour: [[16, 28, 70], 0.5],             // night

  far(ctx, stop, time) {
    stars(ctx, stop, time);
  },

  platform(ctx, stop, time) {
    const lanternX = platformX(stop, lanternAt());
    if (outOfSight(lanternX)) return;
    drawLantern(ctx, lanternX);
    drawDogSitting(ctx, platformX(stop, dogAt()), prefersLessMotion.matches ? 0 : time);
  },

  /* The lantern is what they are seen by. */
  lights(ctx, stop) {
    const x = platformX(stop, lanternAt());
    if (outOfSight(x)) return;
    const size = unit();
    glow(ctx, x, floor() - size * 0.16, size * 1.5, '255 196 110', 0.62);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(x, floor() - size * 0.14, size * 0.04, 0, TAU);
    ctx.fill();
  },
};

/* A storm lantern standing on the ground. */
function drawLantern(ctx, x) {
  const size = unit();
  const base = floor();
  outlined(ctx, '#3a3f4a', () => ctx.rect(x - size * 0.07, base - size * 0.05, size * 0.14, size * 0.05));
  outlined(ctx, '#f4d58a', () => ctx.roundRect(x - size * 0.055, base - size * 0.24, size * 0.11, size * 0.19, size * 0.03));
  outlined(ctx, '#3a3f4a', () => ctx.rect(x - size * 0.065, base - size * 0.27, size * 0.13, size * 0.035));
  ctx.beginPath();                                     // the handle
  ctx.arc(x, base - size * 0.27, size * 0.07, Math.PI, 0);
  ctx.stroke();
}
