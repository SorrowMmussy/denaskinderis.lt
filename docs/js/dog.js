/* His dog: a Bohemian Shepherd, black with tan lower legs. Drawn from a description, not from a photo.
   Two poses: asleep on its side at the workshop, and sitting up at the end of the line.

   Both are drawn in man heights: (0, 0) is on the ground, up is negative, 1 is as tall as he is. */

import { TAU } from './maths.js';
import { floor, unit } from './props.js';

const COAT = '#2b2624';
const TAN = '#b87a42';
const EDGE = '#0e0b0a';
const SHEEN = '#5a514d';                 // the lines inside a black coat have to be lighter than it

function begin(ctx, x) {
  ctx.save();
  ctx.translate(x, floor());
  ctx.scale(unit(), unit());
  ctx.lineWidth = 0.013;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function shape(ctx, colour, path) {
  ctx.beginPath();
  path();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.stroke();
}

/* A fluffy tail from its root, swinging by `swing` radians. */
function tail(ctx, rootX, rootY, rest, swing) {
  ctx.save();
  ctx.translate(rootX, rootY);
  ctx.rotate(rest + swing);
  shape(ctx, COAT, () => {
    ctx.moveTo(0, -0.03);
    ctx.quadraticCurveTo(0.16, -0.075, 0.27, -0.01);
    ctx.quadraticCurveTo(0.16, 0.05, 0, 0.03);
  });
  ctx.restore();
}

/* The head, seen from the side, nose to the left: one pointed ear up, tan on the cheek and over the eye. */
function head(ctx, x, y, tilt, asleep) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  shape(ctx, COAT, () => {                             // the ear, behind the skull
    ctx.moveTo(0.02, -0.05);
    ctx.lineTo(0.065, -0.17);
    ctx.lineTo(0.1, -0.035);
  });
  shape(ctx, COAT, () => ctx.ellipse(0.03, 0, 0.085, 0.072, 0, 0, TAU));
  shape(ctx, COAT, () => ctx.ellipse(-0.075, 0.022, 0.07, 0.042, 0.12, 0, TAU));   // the muzzle
  shape(ctx, TAN, () => ctx.ellipse(-0.06, 0.04, 0.045, 0.02, 0.12, 0, TAU));
  ctx.fillStyle = EDGE;                                // the nose
  ctx.beginPath();
  ctx.arc(-0.14, 0.012, 0.014, 0, TAU);
  ctx.fill();
  ctx.fillStyle = TAN;                                 // the dot over the eye
  ctx.beginPath();
  ctx.arc(-0.012, -0.038, 0.011, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = asleep ? SHEEN : '#f3efe6';        // the eye: a closed line, or open and bright
  ctx.beginPath();
  if (asleep) {
    ctx.moveTo(-0.03, -0.012);
    ctx.quadraticCurveTo(-0.012, -0.002, 0.006, -0.012);
  } else {
    ctx.arc(-0.012, -0.012, 0.006, 0, TAU);
  }
  ctx.stroke();
  ctx.restore();
}

/* Asleep, stretched out, head on its paws towards him. `wag` is 0 to 1: how hard the tail is thumping. */
export function drawDogAsleep(ctx, x, time, wag = 0) {
  const breath = Math.sin(time * 1.7) * 0.01;
  begin(ctx, x);
  tail(ctx, 0.44, -0.07, 0.12, -Math.abs(Math.sin(time * 11)) * wag * 0.7);
  shape(ctx, COAT, () => ctx.ellipse(0.2, -0.105 - breath, 0.27, 0.105 + breath, 0, 0, TAU));   // the body
  shape(ctx, COAT, () => ctx.ellipse(0.37, -0.1, 0.13, 0.1, 0, 0, TAU));                          // the haunch
  shape(ctx, TAN, () => ctx.roundRect(0.2, -0.04, 0.15, 0.04, 0.02));                             // a hind paw
  shape(ctx, TAN, () => ctx.roundRect(-0.33, -0.042, 0.25, 0.042, 0.02));                         // the front legs, forward
  head(ctx, -0.12, -0.075 - breath * 0.5, 0.1, true);
  ctx.restore();
}

/* Sitting up, looking where he looks: left, at the visitor's side of the screen. The tail sweeps the ground. */
export function drawDogSitting(ctx, x, time) {
  begin(ctx, x);
  tail(ctx, 0.14, -0.04, 0.1, Math.sin(time * 5) * 0.25);
  shape(ctx, COAT, () => {                             // back, haunch and chest in one
    ctx.moveTo(-0.07, -0.4);
    ctx.quadraticCurveTo(0.12, -0.36, 0.19, -0.14);
    ctx.quadraticCurveTo(0.22, 0, 0.08, 0);
    ctx.lineTo(-0.1, 0);
    ctx.quadraticCurveTo(-0.15, -0.2, -0.07, -0.4);
  });
  shape(ctx, TAN, () => ctx.roundRect(0.0, -0.04, 0.14, 0.04, 0.02));                             // a hind paw
  shape(ctx, COAT, () => ctx.rect(-0.115, -0.3, 0.06, 0.16));                                     // a front leg: black above
  shape(ctx, TAN, () => ctx.roundRect(-0.125, -0.15, 0.07, 0.15, 0.02));                          // and tan below
  head(ctx, -0.1, -0.47 + Math.sin(time * 1.3) * 0.004, 0.05 + Math.sin(time * 0.6) * 0.04, false);
  ctx.restore();
}
