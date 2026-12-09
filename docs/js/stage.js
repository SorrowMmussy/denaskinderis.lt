/* The stage: paintings that slide behind, and two canvases.
   The sky canvas holds what should stay behind the words: smoke, birds, whatever is drawn on a painting.
   The actors canvas holds the rails, the platform, the train and him.
   Each stop brings its own things to both (see stops.js); this file only keeps the order. */

import { travellerNow } from './boarding.js';
import { distanceTo, journey, paintingLeft } from './journey.js';
import { spokenNow } from './lines.js';
import { prefersLessMotion } from './maths.js';
import { frame } from './props.js';
import { route } from './route.js';
import { LEGS, STOPS } from './stops.js';
import { drawEngine, drawEngineLamp, drawSmoke, drawWagons, engineBox } from './train.js';
import { Traveller } from './traveller.js';
import { aimAtPaintings, aimAtScreen, aimAtStage, onScreen, seen, view } from './view.js';

const world = document.querySelector('#world');
const sky = document.querySelector('#sky');
const actors = document.querySelector('#actors');
const skyCtx = sky.getContext('2d');
const ctx = actors.getContext('2d');
const whistleButton = document.querySelector('#whistle');

const rails = new Image();                         // 3000 x 372: ballast, rails and the verge in front
rails.src = 'img/strip.webp';
const traveller = new Traveller();

/* Grass right at the front, each blade with its own height and its own moment to sway. */
const blades = Array.from({ length: 110 }, () => ({
  place: Math.random(),
  height: 0.35 + Math.random() * 0.65,
  phase: Math.random() * 6.3,
  dark: Math.random() < 0.5,
}));
let wind = 0;

/* Where his head and his near hand are this frame, in stage pixels: for his bubble, and for what he holds. */
export const head = { x: 0, top: 0 };
const hand = traveller.hand;

export function resizeStage() {
  for (const canvas of [sky, actors]) {
    canvas.width = view.width * view.dpr;
    canvas.height = view.height * view.dpr;
  }
  for (const stop of route.stops) {
    stop.painting ??= world.appendChild(Object.assign(document.createElement('div'), { className: 'painting' }));
    stop.painting.style.width = `${view.paintingWidth}px`;
  }
}

export function draw(time, seconds) {
  frame.seconds = seconds;
  slideThePaintings();
  const nearby = route.stops.filter((stop) => distanceTo(stop) < 1);
  const things = (layer) => nearby.forEach((stop) => STOPS[stop.id]?.[layer]?.(layer === 'far' ? skyCtx : ctx, stop, time, { head, hand }));

  aimAtScreen(skyCtx);
  skyCtx.clearRect(0, 0, view.width, view.height);
  aimAtPaintings(skyCtx);
  things('far');
  for (const leg of route.legBeats) LEGS[leg.id]?.far?.(skyCtx, journey.wanted.leg === leg ? journey.wanted : null, time);
  aimAtStage(skyCtx);
  drawSmoke(skyCtx);

  aimAtScreen(ctx);
  ctx.clearRect(0, 0, view.width, view.height);
  aimAtStage(ctx);
  drawRails();

  // Order matters. In the cab he is behind the engine's side. What stands on a platform is nearer than the rails,
  // so a train pulling out passes behind it. On the ground he is in front of everything.
  const man = travellerNow(time);
  traveller.pose({ ...man.goal, says: spokenNow() }, seconds);
  drawWagons(ctx, time);
  if (man.inCab) drawTraveller(man);
  drawEngine(ctx);
  things('platform');
  if (!man.inCab) drawTraveller(man);
  things('front');
  drawGrass(time);
  dimForTheHour();
  document.documentElement.classList.toggle('after-dark', nightfall() > 0.6);   // his name at the top turns white on a night sky
  drawEngineLamp(ctx, nightfall());
  things('lights');

  head.x = man.x;
  head.top = man.y - man.size * 1.04;
  placeWhistleButton();
}

/* Each painting is fetched when the train is within a stop of it, and hidden when it is out of sight. */
function slideThePaintings() {
  world.style.transform = `scale(${view.backZoom})`;
  world.style.transformOrigin = `${view.pivotX}px ${view.railY}px`;
  for (const stop of route.stops) {
    const left = paintingLeft(stop);
    const inSight = left < view.width && left + view.paintingWidth > 0;
    stop.painting.style.visibility = inSight ? 'visible' : 'hidden';
    if (!inSight && distanceTo(stop) > 1.2) continue;
    stop.painting.style.transform = `translate3d(${left}px, 0, 0)`;
    if (!stop.painting.style.backgroundImage) stop.painting.style.backgroundImage = `url(img/${stop.scene}.webp)`;
  }
}

function drawTraveller(man) {
  ctx.save();
  if (man.window) {                                // inside the cab: only what shows through the opening
    ctx.beginPath();
    ctx.rect(...man.window);
    ctx.clip();
  }
  if (man.shadow) {
    ctx.fillStyle = 'rgb(25 40 28 / .3)';
    ctx.beginPath();
    ctx.ellipse(man.x, view.earthY, man.size * 0.19, man.size * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  traveller.draw(ctx, man.x, man.y, man.size);
  ctx.restore();
}

function drawRails() {
  if (!rails.complete || !rails.naturalWidth) return;
  const scale = view.small ? 0.36 : 0.5;
  const tile = 3000 * scale;
  const { left, right } = seen();
  const offset = (((journey.camera + left) % tile) + tile) % tile;
  for (let x = left - offset; x < right; x += tile) {
    ctx.drawImage(rails, x, view.railY - 22 * scale, tile + 1, 372 * scale);
  }
}

function drawGrass(time) {
  const still = prefersLessMotion.matches;
  // The grass leans away from the way the train is moving, and comes back slowly.
  const push = Math.min(1.4, Math.max(-1.4, -journey.cameraSpeed / 14));
  wind = still ? 0 : wind + (push - wind) * 0.08;

  const { left, right, bottom } = seen();
  const span = right - left + 60;
  for (const blade of blades) {
    const x = left + ((((blade.place * span * 3 - journey.camera * 1.27) % span) + span) % span) - 30;
    const height = blade.height * (view.small ? 38 : 62) / Math.sqrt(view.zoom);
    const lean = still ? 0 : Math.sin(time * 1.4 + blade.phase + x * 0.006) * 5 + wind * 10;
    ctx.fillStyle = blade.dark ? '#3f5a36' : '#6d8d47';
    ctx.beginPath();
    ctx.moveTo(x - 2.4, bottom + 2);
    ctx.quadraticCurveTo(x, bottom - height * 0.5, x + lean, bottom - height);
    ctx.quadraticCurveTo(x + 3, bottom - height * 0.5, x + 2.8, bottom + 2);
    ctx.fill();
  }
}

/* The line runs from dawn to deep night, and the train and he are drawn in daylight colours.
   So everything already on the actors canvas gets a wash of the hour's colour: stops.js says which. */
function hourNow() {
  const { stops } = route;
  const from = stops[Math.floor(journey.line)];
  const to = stops[Math.min(stops.length - 1, from.index + 1)];
  const along = journey.line - from.index;
  const [fromColour, fromStrength] = STOPS[from.id].hour;
  const [toColour, toStrength] = STOPS[to.id].hour;
  const colour = fromColour.map((part, index) => Math.round(part + (toColour[index] - part) * along));
  return { colour, strength: fromStrength + (toStrength - fromStrength) * along };
}

function nightfall() {
  return Math.min(1, hourNow().strength / 0.5);
}

function dimForTheHour() {
  const { colour, strength } = hourNow();
  if (strength < 0.01) return;
  ctx.save();
  aimAtScreen(ctx);
  ctx.globalCompositeOperation = 'source-atop';    // only where something has been drawn
  ctx.fillStyle = `rgb(${colour.join(' ')} / ${strength})`;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.restore();
}

/* An invisible button over the engine: click it and it whistles. */
function placeWhistleButton() {
  const box = engineBox();
  const [left, top] = onScreen(box.x, box.y + box.height * 0.25);
  whistleButton.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  whistleButton.style.width = `${Math.round(box.width * view.zoom)}px`;
  whistleButton.style.height = `${Math.round(box.height * 0.5 * view.zoom)}px`;
}
