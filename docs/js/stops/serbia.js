/* The ride between Adroiti and DK IT. He flew to Serbia quite often, for planning weeks. While he says so
   from the cab, a small plane goes out along a dotted line across the sky, and at "Then back to Lithuania"
   it comes home. The plane is a find: press it and it loops the loop. */

import { find, hide } from '../finds.js';
import { penLine, penWrite } from '../ink.js';
import { approach, clamp, prefersLessMotion, smooth, TAU } from '../maths.js';
import { placeOver } from '../over.js';
import { NAVY, OUTLINE, PAPER } from '../props.js';
import { view } from '../view.js';

const WHERE = [0.5, 1, 0];               // how far along the route the plane is by each of the three lines
const LOOP_LASTS = 1.1;                  // seconds
const button = document.querySelector('#plane');
const plane = { at: 0, heading: 1, loopedAt: -10, last: 0 };
let now = 0;

export const serbia = {
  setUp() {
    hide('plane');
    button.addEventListener('click', () => {
      find('plane', 'the plane. It loops');
      if (now - plane.loopedAt > LOOP_LASTS) plane.loopedAt = now;
    });
  },

  /* `ride` is what the scroll position asks for while the page is on this leg, and null the rest of the time. */
  far(ctx, ride, time) {
    now = time;
    const seconds = clamp(time - plane.last, 0, 0.25);   // real seconds on a slow screen; a long pause is cut short
    plane.last = time;
    if (!ride) {
      button.hidden = true;
      return;
    }

    const wanted = ride.beat ? WHERE[ride.beat.index] : 0;
    const before = plane.at;
    plane.at = prefersLessMotion.matches ? wanted : approach(plane.at, wanted, 1.3, seconds);
    if (Math.abs(plane.at - before) > 0.0004) plane.heading = Math.sign(plane.at - before);

    // The line and its two names are faint at both ends of the ride, so nothing appears from nowhere.
    const shown = smooth(clamp(ride.along / 0.12, 0, 1)) * smooth(clamp((1 - ride.along) / 0.12, 0, 1));
    const route = routeOnThisScreen();
    ctx.save();
    ctx.globalAlpha = shown;
    drawRoute(ctx, route);
    const [x, y, slope] = pointOn(route, plane.at);
    drawPlane(ctx, x, y, slope, time);
    ctx.restore();
    const reach = Math.max(44, view.height * 0.07);
    placeOver(button, { x: x - reach / 2, y: y - reach / 2, width: reach, height: reach, onPainting: true }, shown > 0.6);
  },
};

/* An arc across the sky, from Lithuania on the left to Serbia on the right: start, bend, end. */
function routeOnThisScreen() {
  const { width, height, small } = view;
  if (small) return [[width * 0.14, height * 0.47], [width * 0.5, height * 0.25], [width * 0.86, height * 0.43]];
  return [[width * 0.3, height * 0.4], [width * 0.58, height * 0.06], [width * 0.86, height * 0.36]];
}

/* A point of the arc, and which way the arc is heading there. */
function pointOn([from, bend, to], along) {
  const a = (1 - along) * (1 - along);
  const b = 2 * (1 - along) * along;
  const c = along * along;
  const slopeX = (bend[0] - from[0]) * (1 - along) + (to[0] - bend[0]) * along;
  const slopeY = (bend[1] - from[1]) * (1 - along) + (to[1] - bend[1]) * along;
  return [a * from[0] + b * bend[0] + c * to[0], a * from[1] + b * bend[1] + c * to[1], Math.atan2(slopeY, slopeX)];
}

function drawRoute(ctx, route) {
  const points = Array.from({ length: 13 }, (_, step) => pointOn(route, step / 12).slice(0, 2));
  penLine(ctx, points, { seed: 23, width: 2.6, dash: [3, 10], wander: 0.8 });
  drawName(ctx, 'Lithuania', route[0]);
  drawName(ctx, 'Serbia', route[2]);
}

/* A pin with a paper label under it. */
function drawName(ctx, name, [x, y]) {
  const size = Math.max(15, view.height * 0.022);
  ctx.font = `500 ${size}px "Shantell Sans", cursive`;
  const wide = ctx.measureText(name).width + size * 1.1;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x - wide / 2, y + size * 0.6, wide, size * 1.5, size * 0.3);
  ctx.fill();
  ctx.stroke();
  penWrite(ctx, name, x, y + size * 1.68, { size, tilt: 0, align: 'center' });
  ctx.beginPath();
  ctx.arc(x, y, size * 0.26, 0, TAU);
  ctx.fillStyle = '#c8402f';
  ctx.fill();
  ctx.stroke();
}

/* A small airliner from the side. It points the way it flies, and when pressed it goes once round a loop. */
function drawPlane(ctx, x, y, slope, time) {
  const size = Math.max(40, view.height * 0.062);
  const loop = clamp((time - plane.loopedAt) / LOOP_LASTS, 0, 1);
  const turned = prefersLessMotion.matches || loop >= 1 ? 0 : smooth(loop) * TAU;
  const radius = size * 0.9;

  ctx.save();
  ctx.translate(x, y);
  if (plane.heading < 0) ctx.scale(-1, 1);             // flying home: the same plane, the other way round
  ctx.rotate(plane.heading < 0 ? -slope : slope);     // mirrored, the same turn is the other way
  ctx.translate(Math.sin(turned) * radius, -(1 - Math.cos(turned)) * radius);   // once round a circle above the line
  ctx.rotate(-turned);

  ctx.lineWidth = Math.max(1.2, size * 0.035);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  const part = (colour, shape) => {
    ctx.beginPath();
    shape();
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.stroke();
  };
  part('#c8402f', () => {                              // the tail fin
    ctx.moveTo(-size * 0.5, -size * 0.06);
    ctx.lineTo(-size * 0.6, -size * 0.34);
    ctx.lineTo(-size * 0.44, -size * 0.34);
    ctx.lineTo(-size * 0.26, -size * 0.06);
  });
  part(PAPER, () => {                                  // the body
    ctx.moveTo(-size * 0.56, -size * 0.07);
    ctx.lineTo(size * 0.34, -size * 0.1);
    ctx.quadraticCurveTo(size * 0.56, -size * 0.06, size * 0.56, size * 0.03);
    ctx.quadraticCurveTo(size * 0.5, size * 0.1, size * 0.3, size * 0.1);
    ctx.lineTo(-size * 0.4, size * 0.1);
  });
  part(NAVY, () => {                                   // the near wing
    ctx.moveTo(size * 0.12, size * 0.02);
    ctx.lineTo(-size * 0.2, size * 0.32);
    ctx.lineTo(-size * 0.3, size * 0.32);
    ctx.lineTo(-size * 0.12, size * 0.02);
  });
  ctx.fillStyle = NAVY;                                // windows
  for (let seat = 0; seat < 5; seat++) ctx.fillRect(size * (0.26 - seat * 0.11), -size * 0.045, size * 0.045, size * 0.045);
  ctx.restore();
}
