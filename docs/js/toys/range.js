/* The range. "I shot quite well, with glasses" is a claim; this lets the visitor check how hard it is.
   A small window looks down the range at a paper target. The sight sways with your breathing.
   Take his glasses off and the view blurs, the sight wanders, and the shots land wide of it. */

import { penTally, RED_PENCIL } from '../ink.js';
import { prefersLessMotion, seededRandom, TAU } from '../maths.js';
import { shot as bang } from '../sound.js';

const SIZE = 840;                        // the canvas is square; drawn at twice the size it is shown
const PAPER = { x: 420, y: 396, half: 150 };
const SHOTS = 5;
const SPREAD = 16;                       // how far a shot lands from the sight, in canvas pixels
const BLIND_SPREAD = 120;                // the same without his glasses: it also works when nothing on the page may move
const HORIZON = 330;                     // where the field begins, in canvas pixels from the top

/* The Kaunas stop reads this to put the same holes in the target that stands on the platform. */
export const range = {
  shots: [],                             // { x, y } from -1 to 1 across the paper, and whether it hit the paper
  glassesOff: false,
};

const panel = document.querySelector('#range');
const canvas = document.querySelector('#range-view');
const ctx = canvas.getContext('2d');
const says = document.querySelector('#range-says');
const glassesButton = document.querySelector('#glasses');
const againButton = document.querySelector('#range-again');

const aim = { x: PAPER.x, y: PAPER.y + 40 };
let kick = 0;                            // how far the view has jumped from the recoil, in canvas pixels
let kickSpeed = 0;
let running = false;                     // the window is open
let looping = false;                     // the drawing loop is going
let lastTime = 0;
let whenDone = () => {};

/* `onResult` is given what he says about your shooting, or null when you start again. */
export function setUpRange({ onResult }) {
  whenDone = onResult;

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') pointAt(event);
  });
  canvas.addEventListener('click', (event) => {
    // A tap has no hover before it, so it aims and fires at once. Keyboard "clicks" have no position.
    if (event.detail > 0) pointAt(event);
    fire();
  });
  canvas.addEventListener('keydown', (event) => {
    const step = 26;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[event.key]) {
      aim.x = Math.min(SIZE, Math.max(0, aim.x + moves[event.key][0]));
      aim.y = Math.min(SIZE, Math.max(0, aim.y + moves[event.key][1]));
    } else if (event.key === ' ' || event.key === 'Enter') {
      fire();
    } else {
      return;
    }
    event.preventDefault();                // or the arrows and the space bar would scroll the page as well
  });

  glassesButton.addEventListener('click', () => {
    range.glassesOff = !range.glassesOff;
    panel.classList.toggle('no-glasses', range.glassesOff);
    glassesButton.setAttribute('aria-pressed', String(range.glassesOff));
    glassesButton.textContent = range.glassesOff ? 'Give them back' : 'Take my glasses off';
    says.textContent = caption();
  });

  againButton.addEventListener('click', () => {
    range.shots.length = 0;
    againButton.hidden = true;
    says.textContent = caption();
    whenDone(null);
    canvas.focus({ preventScroll: true });
  });

  draw(0);
}

/* Shown only while he is standing at the range. The drawing loop stops when it is closed. */
export function openRange(open) {
  if (running === open) return;
  running = open;
  panel.classList.toggle('is-open', open);
  if (open && !looping) {
    looping = true;                        // one drawing loop at a time, however fast it is closed and opened
    lastTime = 0;
    requestAnimationFrame(loop);
  }
  if (!open && panel.contains(document.activeElement)) {
    document.activeElement.blur();         // or the keyboard would go on firing into a window that has closed
  }
}

function pointAt(event) {
  const box = canvas.getBoundingClientRect();
  aim.x = ((event.clientX - box.left) / box.width) * SIZE;
  aim.y = ((event.clientY - box.top) / box.height) * SIZE;
}

/* Where the sight really is: where you point, plus the sway. */
function sightAt(time) {
  if (prefersLessMotion.matches) return { x: aim.x, y: aim.y };
  const reach = range.glassesOff ? 110 : 13;      // without them the sight wanders right off the paper
  return {
    x: aim.x + Math.sin(time * 1.3) * reach + Math.sin(time * 2.9 + 1) * reach * 0.45,
    y: aim.y + Math.cos(time * 1.1) * reach * 0.8 + Math.sin(time * 3.3) * reach * 0.35,
  };
}

function fire() {
  if (!running || range.shots.length >= SHOTS) return;
  // No rifle puts five rounds through one hole. Each shot lands a little off the sight, in its own
  // direction, so five careful shots at the same spot still leave five holes to count.
  const sight = sightAt(lastTime);
  const scatter = range.shots.length * (TAU / SHOTS) + 0.35;
  // Without his glasses every other shot goes wider still. A sight held dead still on the centre
  // (which is what "reduce motion" gives you) would otherwise put all five on the paper.
  const wide = range.shots.length % 2 ? 1.6 : 1;
  const spread = range.glassesOff ? BLIND_SPREAD * wide : SPREAD;
  const x = (sight.x + Math.cos(scatter) * spread - PAPER.x) / PAPER.half;
  const y = (sight.y + Math.sin(scatter) * spread - PAPER.y) / PAPER.half;
  range.shots.push({ x, y, onPaper: Math.abs(x) < 1 && Math.abs(y) < 1 });

  bang();
  navigator.vibrate?.(25);
  if (!prefersLessMotion.matches) kickSpeed = -1100;

  if (range.shots.length === SHOTS) {
    says.textContent = caption();
    againButton.hidden = false;
    whenDone('Me: quite well. With glasses.');
  }
}

/* The line under the window. Once all five are fired it is the score: the holes in the paper, counted. */
function caption() {
  if (range.shots.length < SHOTS) return range.glassesOff ? 'The range without them.' : 'Your turn. Five shots.';
  const hits = range.shots.filter((each) => each.onPaper).length;
  return `You: ${hits} of ${SHOTS} on the target.`;
}

function loop(milliseconds) {
  if (!running) {
    looping = false;
    return;
  }
  const time = milliseconds / 1000;
  const seconds = Math.min(0.05, time - (lastTime || time));
  lastTime = time;

  // The recoil is a spring: the view jumps up and settles back.
  kickSpeed += (-kick * 260 - kickSpeed * 17) * seconds;
  kick += kickSpeed * seconds;

  draw(time);
  requestAnimationFrame(loop);
}

function draw(time) {
  ctx.save();
  ctx.translate(0, kick);
  drawGround();
  drawMisses();
  drawTarget();
  ctx.restore();

  penTally(ctx, range.shots.length, 44, 40, { height: 52, seed: 11 });
  drawSight(sightAt(time));
}

/* Flat colours and a pen outline, to match the printed paintings outside the window. */
function drawGround() {
  const random = seededRandom(5);
  ctx.fillStyle = '#9fcbe6';                                   // sky
  ctx.fillRect(0, -60, SIZE, SIZE + 120);

  ctx.fillStyle = '#3f5a36';                                   // a line of trees, far off
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= SIZE; x += 40) ctx.lineTo(x, 262 + random() * 34);
  ctx.lineTo(SIZE, HORIZON);
  ctx.fill();

  ctx.fillStyle = '#8fa86a';                                   // the field
  ctx.fillRect(0, HORIZON - 8, SIZE, SIZE);                    // it starts a little up the trees' feet

  ctx.fillStyle = '#6f7f4e';                                   // the bank of earth behind the target
  ctx.beginPath();
  ctx.ellipse(420, 560, 400, 250, 0, Math.PI, TAU);
  ctx.fill();

  ctx.fillStyle = '#a8be80';                                   // the mown lane, narrowing with distance
  ctx.beginPath();
  ctx.moveTo(110, SIZE + 60);
  ctx.lineTo(300, 560);
  ctx.lineTo(540, 560);
  ctx.lineTo(730, SIZE + 60);
  ctx.fill();
}

function drawTarget() {
  const { x, y, half } = PAPER;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1c2642';

  ctx.fillStyle = '#8c5a35';                                   // two wooden legs
  for (const legX of [x - half + 26, x + half - 50]) {
    ctx.beginPath();
    ctx.rect(legX, y - half - 24, 24, half * 2 + 150);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  ctx.fillStyle = '#f7f6f1';                                   // the paper
  ctx.beginPath();
  ctx.rect(x - half, y - half, half * 2, half * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#1c2642';                                   // black centre, then the rings
  ctx.beginPath();
  ctx.arc(x, y, 66, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 4;
  for (const [radius, colour] of [[132, '#1c2642'], [99, '#1c2642'], [33, '#f7f6f1']]) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
  }

  // Holes go on in two passes: all the torn paper, then all the holes. Drawn one shot at a time, the tear
  // of a later shot would paint over an earlier hole next to it, and five shots would look like three.
  const hits = range.shots.filter((each) => each.onPaper);
  for (const each of hits) spot(each, 15, 15, '#f7f6f1');      // torn paper round the hole
  for (const each of hits) spot(each, 9, 9, '#3f5a36');        // and the bank showing through it
}

/* A miss is a scuff in the earth. These are drawn before the target, so one that lands right beside the
   paper disappears behind its edge instead of looking like a hole in it. */
function drawMisses() {
  for (const each of range.shots) {
    const landsOnTheGround = PAPER.y + each.y * PAPER.half > HORIZON;      // one that goes over the trees leaves no mark
    if (!each.onPaper && landsOnTheGround) spot(each, 16, 9, '#54603a');
  }
}

function spot(shot, radiusX, radiusY, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(PAPER.x + shot.x * PAPER.half, PAPER.y + shot.y * PAPER.half, radiusX, radiusY, 0, 0, TAU);
  ctx.fill();
}

function drawSight({ x, y }) {
  const sightY = y + kick * 1.6;
  ctx.strokeStyle = RED_PENCIL;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, sightY, 40, 0, TAU);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.moveTo(x + dx * 28, sightY + dy * 28);
    ctx.lineTo(x + dx * 58, sightY + dy * 58);
  }
  ctx.stroke();
  ctx.fillStyle = RED_PENCIL;
  ctx.beginPath();
  ctx.arc(x, sightY, 4.5, 0, TAU);
  ctx.fill();
}
