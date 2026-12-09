/* His face, drawn with the same pen as the rest of him: bald, short beard, dark blue glasses with red arms.
   Drawn from a written description, not from a photo.

   It is drawn from the front, so it works whichever way his body is walking. Units are the puppet's:
   the neck is at (0, 0) and the top of his head is 33 units up. */

import { clamp, TAU } from './maths.js';

const INK = '#34201d';
const SKIN = '#f3bd9d';
const BEARD = '#c98f72';
const FRAME = '#1d2f63';
const FRAME_ARM = '#c8402f';
const BROW = '#7a5544';

/* What the face is doing this frame.
   look     -1..1: which way his eyes and nose lean; he looks where he is going
   blink    0 eyes open, 1 shut
   mouth    0 shut, 1 wide open: this is what moves while he talks
   happy    a grin instead of a small smile; brows up
   headset  the call-centre headset */
export function drawFace(ctx, { look = 0, blink = 0, mouth = 0, happy = false, headset = false }) {
  const lean = clamp(look, -1, 1) * 1.6;

  for (const side of [-1, 1]) outlined(ctx, SKIN, () => ctx.ellipse(side * 13.6, -15.5, 2.5, 3.9, 0, 0, TAU));
  outlined(ctx, SKIN, () => skull(ctx));

  // The beard: one flat shape along the jaw, with a gap for the mouth to sit in.
  ctx.save();
  ctx.beginPath();
  skull(ctx);
  ctx.clip();
  ctx.fillStyle = BEARD;
  ctx.beginPath();
  ctx.moveTo(-15, -14.5);
  ctx.quadraticCurveTo(-9.5 + lean, -7, -5 + lean, -9.8);
  ctx.quadraticCurveTo(lean, -11.6, 5 + lean, -9.8);
  ctx.quadraticCurveTo(9.5 + lean, -7, 15, -14.5);
  ctx.lineTo(15, 3);
  ctx.lineTo(-15, 3);
  ctx.fill();
  ctx.restore();

  drawMouth(ctx, lean, mouth, happy);

  ctx.strokeStyle = INK;                        // the nose: one small hook
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(lean * 1.5 - 0.6, -16);
  ctx.quadraticCurveTo(lean * 1.5 + 2.6, -12.6, lean * 1.5 - 0.4, -12);
  ctx.stroke();

  drawGlasses(ctx, lean, blink, happy);
  if (headset) drawHeadset(ctx);
}

/* An egg, a little wider at the cheeks than at the crown. beginPath is the caller's job, so the same
   shape can be filled, outlined and used as a clip. */
function skull(ctx) {
  ctx.moveTo(0, -33);
  ctx.bezierCurveTo(9.5, -33, 14, -26, 13.8, -17);
  ctx.bezierCurveTo(13.6, -8, 9, 1, 0, 1);
  ctx.bezierCurveTo(-9, 1, -13.6, -8, -13.8, -17);
  ctx.bezierCurveTo(-14, -26, -9.5, -33, 0, -33);
}

function drawMouth(ctx, lean, open, happy) {
  const x = lean * 0.8;
  if (open < 0.08 && !happy) {                  // shut: a small smile
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 4, -7.2);
    ctx.quadraticCurveTo(x, -4.6, x + 4, -7.2);
    ctx.stroke();
    return;
  }
  const width = happy ? 5.4 : 3.4;
  const depth = happy ? 3.6 + open * 1.2 : 0.9 + open * 2.6;
  // Open: the top lip is a straight line, the jaw drops below it.
  ctx.beginPath();
  ctx.moveTo(x - width, -7.6);
  ctx.lineTo(x + width, -7.6);
  ctx.quadraticCurveTo(x + width * 0.8, -7.6 + depth * 1.5, x, -7.6 + depth * 1.5);
  ctx.quadraticCurveTo(x - width * 0.8, -7.6 + depth * 1.5, x - width, -7.6);
  ctx.fillStyle = '#5b2a26';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (happy) {                                  // top teeth
    ctx.fillStyle = '#f7f6f1';
    ctx.fillRect(x - width * 0.72, -7.4, width * 1.44, 1.5);
  }
}

function drawGlasses(ctx, lean, blink, happy) {
  const top = -21.6;
  for (const side of [-1, 1]) {
    const left = side < 0 ? -11.2 + lean : 1.6 + lean;

    ctx.strokeStyle = FRAME_ARM;                // the red arm, back to the ear
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(side < 0 ? left : left + 9.6, top + 2.4);
    ctx.lineTo(side * 13.6, -17.2);
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(left, top, 9.6, 7.6, 2.6);
    ctx.fillStyle = 'rgb(255 255 255 / .42)';
    ctx.fill();
    ctx.strokeStyle = FRAME;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // The eye behind it. A blink squashes it to a line; a grin makes it an arc.
    const eyeX = left + 4.8 + lean * 0.9;
    const eyeY = top + 4;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (happy) {
      ctx.arc(eyeX, eyeY + 0.9, 1.9, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (blink > 0.5) {
      ctx.moveTo(eyeX - 1.6, eyeY);
      ctx.lineTo(eyeX + 1.6, eyeY);
      ctx.stroke();
    } else {
      ctx.ellipse(eyeX, eyeY, 1.25, 1.6, 0, 0, TAU);
      ctx.fill();
    }

    ctx.strokeStyle = BROW;                     // eyebrow, over the frame; it goes up when he grins
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const lift = happy ? 1.4 : 0;
    ctx.moveTo(left + (side < 0 ? 1.2 : 8.4), top - 2 - lift);
    ctx.quadraticCurveTo(left + 4.8, top - 3.6 - lift, left + (side < 0 ? 8.4 : 1.2), top - 2.6 - lift);
    ctx.stroke();
  }

  ctx.strokeStyle = FRAME;                      // the bridge
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-1.6 + lean, top + 2.8);
  ctx.quadraticCurveTo(lean, top + 1.6, 1.6 + lean, top + 2.8);
  ctx.stroke();
}

function drawHeadset(ctx) {
  // the band over the top of his head: a dark line, then a pale one inside it
  for (const [width, colour] of [[4, INK], [2, '#e8e2d2']]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, -16, 14.6, 18.4, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;                        // the microphone arm
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-14, -12);
  ctx.quadraticCurveTo(-13, -2, -5, -4.5);
  ctx.stroke();
  outlined(ctx, '#b93b31', () => ctx.roundRect(-18, -20.5, 5.6, 10, 2.6));
  outlined(ctx, '#b93b31', () => ctx.roundRect(12.4, -20.5, 5.6, 10, 2.6));
  outlined(ctx, INK, () => ctx.arc(-4.4, -4.6, 1.5, 0, TAU));
}

/* Every part of him is a flat shape with a pen line round it. In the puppet's units: he is 100 tall. */
export function outlined(ctx, colour, shape) {
  ctx.beginPath();
  shape();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.35;
  ctx.stroke();
}
