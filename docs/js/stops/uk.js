/* The UK, 2012 to 2013: IT customer support. One database system to keep running, and the complaints
   that came with it. The toy is the job: the lamp goes red, a complaint drops in, you get it running again.

   The database is drawn the way a diagram draws one: a drum of three discs. Here it stands on the platform. */

import { journey, platformX } from '../journey.js';
import { easeOut, prefersLessMotion, TAU } from '../maths.js';
import { placeCaption, placeOver } from '../over.js';
import { captionY, floor, outlined, outOfSight, OUTLINE, PAPER, unit, yearPost } from '../props.js';
import { alarm, fixed, thump } from '../sound.js';
import { seen, view } from '../view.js';

const SPOTS = { arrive: 0.9, desk: 2.9 };
const DRUM_AT = SPOTS.desk + 0.95;       // close enough to him to be in the picture on a phone
const THUMP_LASTS = 650;                 // milliseconds his arm is busy

const button = document.querySelector('#drum');
const says = document.querySelector('#drum-says');

const drum = {
  open: false,
  down: false,                           // the lamp is red
  failsAt: 0,                            // the moment it next falls over, on the animation clock
  sorted: 0,                             // complaints dealt with: the tidy pile grows by one each time
  changedAt: -10,                        // when the lamp last changed, for the envelope's little flight
  shakenAt: -10,
};
let now = 0;
let act = () => {};
let armTimer = 0;

function press() {
  if (!drum.open) return;
  thump();
  act('thump');
  clearTimeout(armTimer);
  armTimer = setTimeout(() => act(null), THUMP_LASTS);
  drum.shakenAt = now + 0.2;             // the hit lands a moment after his arm starts
  says.ariaLive = 'polite';              // what their own press did is always worth saying
  if (!drum.down) {
    says.textContent = 'It was running.';
    return;
  }
  drum.down = false;
  drum.sorted += 1;
  drum.changedAt = now + 0.2;
  drum.failsAt = now + 1.8 + Math.random() * 2.4;
  says.textContent = `Running again. Complaints sorted: ${drum.sorted}.`;
  fixed();
}

export const uk = {
  spots: SPOTS,
  hour: [[150, 170, 190], 0.12],         // a grey morning

  setUp(tools) {
    act = tools.act;
    button.addEventListener('click', press);
  },

  open(toy) {
    drum.open = toy === 'drum';
    says.classList.toggle('is-open', drum.open);
    if (drum.open) drum.failsAt = now + 1.1;
    else {
      clearTimeout(armTimer);
      act(null);
      if (document.activeElement === button) button.blur();
    }
  },

  platform(ctx, stop, time) {
    now = time;
    if (drum.open && !drum.down && time > drum.failsAt) {
      drum.down = true;
      drum.changedAt = time;
      says.ariaLive = drum.sorted ? 'off' : 'polite';      // said aloud the first time only; it keeps happening
      says.textContent = 'It is down. Press it.';
      alarm();
    }
    yearPost(ctx, platformX(stop, 1.7), '2012');
    const x = platformX(stop, DRUM_AT);
    const size = unit();
    placeOver(button, { x: x - size * 0.34, y: floor() - size * 0.95, width: size * 0.68, height: size * 0.95 }, drum.open);
    placeCaption(says, x, captionY(1.42));
    if (outOfSight(x)) return;
    drawSortedPile(ctx, x + size * 0.62);
    drawDrum(ctx, x, time);
    drawComplaint(ctx, x, time);
  },

  /* It is the UK: a thin rain, in front of everything. */
  front(ctx, stop, time) {
    if (journey.here !== stop && journey.parked !== stop) return;
    const { left, right, top, bottom } = seen();
    const drift = prefersLessMotion.matches ? 0 : time;
    ctx.strokeStyle = 'rgb(74 96 124 / .38)';
    ctx.lineWidth = Math.max(0.6, 1.2 / view.zoom);
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = left + ((i * 97.3 + drift * 40) % (right - left + 80)) - 40;
      const y = top + ((i * 53.7 + drift * (300 + (i % 5) * 40)) % (bottom - top));
      const length = (bottom - top) * 0.035;
      ctx.moveTo(x, y);
      ctx.lineTo(x - length * 0.25, y + length);
    }
    ctx.stroke();
  },
};

/* Three discs on short legs, a lamp on top. It jumps when he hits it. */
function drawDrum(ctx, x, time) {
  const size = unit();
  const base = floor();
  const sinceHit = time - drum.shakenAt;
  const jolt = sinceHit > 0 && sinceHit < 0.35 && !prefersLessMotion.matches ? Math.sin(sinceHit * 60) * (0.35 - sinceHit) * size * 0.08 : 0;
  const half = size * 0.27;
  const disc = size * 0.19;
  const rim = size * 0.055;

  ctx.save();
  ctx.translate(x + jolt, base);
  outlined(ctx, '#6d625a', () => ctx.rect(-half * 0.8, -size * 0.1, size * 0.05, size * 0.1));
  outlined(ctx, '#6d625a', () => ctx.rect(half * 0.8 - size * 0.05, -size * 0.1, size * 0.05, size * 0.1));
  for (let i = 0; i < 3; i++) {
    const top = -size * 0.1 - disc * (i + 1);
    outlined(ctx, i % 2 ? '#cfc8b4' : '#ddd7c5', () => {
      ctx.ellipse(0, top + disc, half, rim, 0, 0, Math.PI);
      ctx.lineTo(-half, top);
      ctx.ellipse(0, top, half, rim, 0, Math.PI, 0, true);
      ctx.closePath();
    });
    outlined(ctx, '#ebe6d6', () => ctx.ellipse(0, top, half, rim, 0, 0, TAU));
  }

  // The lamp: green while it runs, red when it is down, with three pen strokes each side while it is red.
  const lampY = -size * 0.1 - disc * 3 - rim * 0.4;
  outlined(ctx, '#6d625a', () => ctx.rect(-size * 0.03, lampY - size * 0.02, size * 0.06, size * 0.04));
  const blink = drum.down && !prefersLessMotion.matches ? Math.sin(time * 9) > 0 : true;
  outlined(ctx, drum.down ? (blink ? '#d2452f' : '#8e2f22') : '#4f9d5a', () => ctx.arc(0, lampY - size * 0.05, size * 0.055, Math.PI, 0));
  if (drum.down) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = size * 0.018;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (const angle of [-0.5, 0, 0.5]) {
        ctx.moveTo(side * size * 0.11 * Math.cos(angle), lampY - size * 0.06 + size * 0.11 * Math.sin(angle - 0.5));
        ctx.lineTo(side * size * 0.17 * Math.cos(angle), lampY - size * 0.06 + size * 0.17 * Math.sin(angle - 0.5));
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function envelope(ctx, x, y, turn, colour = PAPER) {
  const size = unit();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  outlined(ctx, colour, () => ctx.rect(-size * 0.11, -size * 0.07, size * 0.22, size * 0.14));
  ctx.beginPath();                                   // the flap
  ctx.moveTo(-size * 0.11, -size * 0.07);
  ctx.lineTo(0, size * 0.01);
  ctx.lineTo(size * 0.11, -size * 0.07);
  ctx.stroke();
  ctx.restore();
}

/* While it is down, the complaint lies on top of the drum. When it is fixed, it hops over to the pile. */
function drawComplaint(ctx, x, time) {
  const size = unit();
  const onTop = floor() - size * 0.98;
  const since = time - drum.changedAt;
  if (drum.down) {
    const fall = prefersLessMotion.matches ? 1 : easeOut(since / 0.35);
    envelope(ctx, x - size * 0.02, onTop - (1 - fall) * size * 1.6, 0.25 - fall * 0.4, '#f4d9d2');
  } else if (since > 0 && since < 0.4 && !prefersLessMotion.matches) {
    const hop = since / 0.4;
    envelope(ctx, x + hop * size * 0.62, onTop + hop * size * 0.5 - Math.sin(hop * Math.PI) * size * 0.4, hop * 3);
  }
}

/* What has been sorted, in a tidy pile: the score, as a thing. */
function drawSortedPile(ctx, x) {
  const size = unit();
  const shown = Math.min(drum.sorted - (now < drum.changedAt + 0.4 && !drum.down ? 1 : 0), 14);
  for (let i = 0; i < shown; i++) {
    envelope(ctx, x + ((i * 7) % 5 - 2) * size * 0.012, floor() - size * 0.07 - i * size * 0.045, ((i * 13) % 7 - 3) * 0.02);
  }
}
