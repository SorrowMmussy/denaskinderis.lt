/* The train: one worn engine, and a wagon for every stop. Each wagon floats down on balloons as the
   train pulls into its stop, and lands right behind the engine: the older ones roll back to make room.
   The bodies are small prints; the wheels, the rods, the balloons and the smoke are drawn here so they can move. */

import { clamp, easeOut, prefersLessMotion, smooth, TAU } from './maths.js';
import { journey } from './journey.js';
import { glow } from './props.js';
import { view } from './view.js';

const OUTLINE = '#34201d';

function print(name) {
  const image = new Image();
  image.src = `img/${name}.webp`;
  return image;
}

const engine = print('loco');                    // buffers at the right edge
const ENGINE = { wide: 560, tall: 291, belowRail: 1 };   // the print's own units; its wheels dip a unit under the rail line
const ENGINE_WHEELS = [156, 275, 393];

/* One wagon per stop, in the order they join. Sizes and wheel centres are in the units of the print;
   `stop` is the index of the stop it arrives at. `arrival` runs 0 (not here), 0 to 1 (coming down under
   its balloons), 1 to 2 (the balloons let go and drift off). */
const WAGONS = [
  { name: 'w1', stop: 1, width: 330, height: 271, wheels: [89, 247] },     // tools: the support desk
  { name: 'w2', stop: 2, width: 400, height: 253, wheels: [82, 317] },     // half army, half call centre
  { name: 'w3', stop: 3, width: 330, height: 271, wheels: [89, 247] },     // solar panels
  { name: 'w4', stop: 4, width: 346, height: 292, wheels: [91, 256] },     // the signal cabin of a release train
  { name: 'w5', stop: 5, width: 346, height: 232, wheels: [90, 256] },     // servers
  { name: 'w6', stop: 6, width: 346, height: 258, wheels: [90, 255] },     // a party
].map((wagon) => ({ ...wagon, image: null, arrival: 0 }));

let puffs = [];
let nextPuffAt = 0;

export function advanceTrain(seconds, time, snap) {
  for (const wagon of WAGONS) {
    const near = journey.line > wagon.stop - 0.5;
    if (near) wagon.image ??= print(wagon.name);  // fetched when its stop is next, not with the first screen
    if (snap) wagon.arrival = journey.line > wagon.stop - 0.02 ? 2 : 0;
    else if (near) wagon.arrival = Math.min(2, wagon.arrival + seconds / (wagon.arrival < 1 ? 0.95 : 1.6));
    else if (journey.line < wagon.stop - 0.65) wagon.arrival = Math.max(0, Math.min(1, wagon.arrival) - seconds / 0.6);
  }

  if (prefersLessMotion.matches) {
    puffs = [];
    return;
  }
  const moving = Math.abs(journey.cameraSpeed) > 1;
  if (time > nextPuffAt) {
    puff();
    nextPuffAt = time + (moving ? 0.2 : 1.5);     // working hard, it puffs fast; standing, it only breathes
  }
  for (const each of puffs) {
    each.age += seconds;
    each.y -= 24 * seconds;
    each.x -= 14 * seconds + journey.cameraSpeed * 0.8;
  }
  puffs = puffs.filter((each) => each.age < each.life);
}

export function puff(count = 1) {
  const box = engineBox();
  for (let i = 0; i < count; i++) {
    puffs.push({
      x: box.x + box.width - 101 * box.scale - i * 8,
      y: box.y - 6 * box.scale - i * 11,
      radius: (11 + Math.random() * 8) * clamp(view.engineWidth / 240, 0.6, 1.1),
      turn: Math.random() * TAU,
      age: 0,
      life: 2 + Math.random(),
    });
  }
}

/* Where the engine is on screen. */
export function engineBox() {
  const scale = view.engineWidth / ENGINE.wide;
  return {
    x: journey.trainFront - journey.camera - view.engineWidth,
    y: view.railY - (ENGINE.tall - ENGINE.belowRail) * scale + journey.bob,
    width: view.engineWidth,
    height: ENGINE.tall * scale,
    scale,
  };
}

/* Where a wagon is on the stage, and how far it still has to come down. */
function wagonBox(wagon) {
  const scale = view.engineWidth / 640;
  const engineLeft = engineBox().x;
  const drop = settle((wagon.arrival - 0.15) / 0.85);
  const stillUp = (1 - drop) * view.engineWidth * (view.small ? 0.6 : 0.95);
  const rattle = stillUp > 1 || prefersLessMotion.matches ? 0 : journey.bob * 0.8;

  // Every newer wagon that has made room for itself pushes this one further back.
  let roomTaken = smooth(wagon.arrival * 2) * (wagon.width - 4);
  for (const newer of WAGONS) {
    if (newer.stop > wagon.stop) roomTaken += smooth(newer.arrival * 2) * (newer.width - 4);
  }
  return {
    x: engineLeft + 4 * engineBox().scale - roomTaken * scale,
    y: view.railY - (wagon.height - 1) * scale - stillUp + rattle,
    width: wagon.width * scale,
    height: wagon.height * scale,
    scale,
    stillUp,
    opacity: clamp(wagon.arrival * 5, 0, 1),
  };
}

/* Comes down fast, slows, and dips a touch past the rails before sitting on them. */
function settle(amount) {
  const x = clamp(amount, 0, 1);
  return x < 0.82 ? easeOut(x / 0.82) : 1 - Math.sin(((x - 0.82) / 0.18) * Math.PI) * 0.035;
}

export function drawWagons(ctx, time) {
  for (const wagon of WAGONS) {
    if (wagon.arrival > 0) drawWagon(ctx, wagon, time);
  }
}

function drawWagon(ctx, wagon, time) {
  const box = wagonBox(wagon);
  if (box.x + box.width < -view.width || !wagon.image?.complete || !wagon.image.naturalWidth) return;
  const swaying = box.stillUp > 1 && !prefersLessMotion.matches;

  ctx.save();
  ctx.globalAlpha = box.opacity;
  ctx.translate(box.x + box.width / 2, box.y + box.height / 2);
  ctx.rotate(swaying ? Math.sin(time * 3) * 0.03 : 0);
  ctx.translate(-box.width / 2, -box.height / 2);
  ctx.drawImage(wagon.image, 0, 0, box.width, box.height);
  const radius = 29 * box.scale;
  const rolled = (journey.trainFront - view.engineWidth) / radius;
  for (const centre of wagon.wheels) {
    drawWheel(ctx, centre * box.scale, (wagon.height - 30) * box.scale, radius, rolled, 6);
  }
  ctx.restore();

  if (wagon.arrival < 2 && !prefersLessMotion.matches) {
    const letGo = clamp(wagon.arrival - 1, 0, 1);
    drawBalloons(ctx, {
      x: box.x + box.width / 2 + letGo * 30,
      y: box.y + 5 * box.scale - letGo * letGo * view.height * 0.5,
      size: view.engineWidth / 200,
      opacity: box.opacity * (1 - letGo * letGo),
      time,
    });
  }
}

function drawBalloons(ctx, { x, y, size, opacity, time }) {
  const BALLOONS = [[-34, -62, '#b8513a'], [34, -60, '#4f7d57'], [-15, -88, '#e0b24a'], [17, -86, '#f3ead2'], [0, -60, '#5f8fa6']];
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = '#4a3a30';
  ctx.lineWidth = 1;
  BALLOONS.forEach(([offsetX, offsetY, colour], index) => {
    const balloonX = x + (offsetX + Math.sin(time * 1.7 + index) * 3) * size;
    const balloonY = y + offsetY * size;
    const radius = 15 * size;

    ctx.beginPath();                               // its string, tied to one side of the roof
    ctx.moveTo(x + (index % 2 ? 22 : -22) * size, y);
    ctx.quadraticCurveTo(balloonX, y - 18 * size, balloonX, balloonY + radius);
    ctx.stroke();

    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(balloonX, balloonY, radius * 0.88, radius * 1.08, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgb(255 255 255 / .4)';       // a flat highlight, like a cut-out
    ctx.beginPath();
    ctx.ellipse(balloonX - radius * 0.32, balloonY - radius * 0.42, radius * 0.18, radius * 0.3, 0.5, 0, TAU);
    ctx.fill();
  });
  ctx.restore();
}

export function drawEngine(ctx) {
  const box = engineBox();
  if (engine.complete && engine.naturalWidth) {
    ctx.drawImage(engine, box.x, box.y, box.width, box.height);
  }

  // Three driving wheels, turned by how far the train has really travelled.
  const radius = 41 * box.scale;
  const rolled = journey.trainFront / radius;
  const axleY = view.railY - radius;
  const axles = ENGINE_WHEELS.map((x) => box.x + x * box.scale);
  for (const x of axles) drawWheel(ctx, x, axleY, radius, rolled, 10);

  // The coupling rod joins the wheels off-centre; the piston rod pushes it from the cylinder at the front.
  const crankX = Math.cos(rolled) * radius * 0.48;
  const crankY = Math.sin(rolled) * radius * 0.48;
  ctx.lineCap = 'round';
  for (const [width, colour] of [[10 * box.scale, OUTLINE], [6 * box.scale, '#a79c8e']]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(axles[0] + crankX, axleY + crankY);
    ctx.lineTo(axles[2] + crankX, axleY + crankY);
    ctx.moveTo(axles[1] + crankX, axleY + crankY);
    ctx.lineTo(box.x + 446 * box.scale + crankX * 0.35, axleY - 6 * box.scale);
    ctx.stroke();
  }
}

/* After dusk the engine's lamp is the brightest thing on the rails. `dark` is 0 by day and 1 at night. */
export function drawEngineLamp(ctx, dark) {
  const box = engineBox();
  glow(ctx, box.x + 537 * box.scale, box.y + 165 * box.scale, view.engineWidth * 0.3, '255 214 140', dark);
}

function drawWheel(ctx, x, y, radius, angle, spokes) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(0.8, radius * 0.09);

  ctx.fillStyle = '#6d625a';                       // tyre
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#857a6f';                       // wheel centre
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.76, 0, TAU);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < spokes; i++) {
    const spoke = (i * TAU) / spokes;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(spoke) * radius * 0.76, Math.sin(spoke) * radius * 0.76);
  }
  ctx.stroke();

  ctx.fillStyle = '#6d625a';                       // hub
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.25, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/* One puff of steam, drawn once and reused: flat white with a pen outline, to sit with the printed sky. */
const puffStamp = document.createElement('canvas');
puffStamp.width = 160;
puffStamp.height = 160;
{
  const ctx = puffStamp.getContext('2d');
  const BLOBS = [[80, 70, 36], [48, 90, 27], [112, 88, 29], [80, 98, 30], [60, 62, 22], [104, 60, 20]];
  // Outline every blob first, then fill them all: what is left is one outline round the whole cloud.
  ctx.strokeStyle = '#1c2642';
  ctx.lineWidth = 7;
  for (const [x, y, radius] of BLOBS) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#fbfaf4';
  for (const [x, y, radius] of BLOBS) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#d9e2e6';                       // a shadow along the underside
  ctx.beginPath();
  ctx.ellipse(80, 112, 38, 9, 0, 0, TAU);
  ctx.fill();
}

export function drawSmoke(ctx) {
  for (const each of puffs) {
    const size = each.radius * (1 + each.age * 0.9) * 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, each.age * 6) * (1 - each.age / each.life) * 0.92;
    ctx.translate(each.x, each.y);
    ctx.rotate(each.turn + each.age * 0.25);
    ctx.drawImage(puffStamp, -size, -size, size * 2, size * 2);
    ctx.restore();
  }
}
