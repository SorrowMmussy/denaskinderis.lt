/* Where everything is right now: how far the train has ridden, where he stands, what he is saying.

   Scrolling never moves anything directly. It only says where the visitor wants to be. The train rides
   there like a train, he walks there on his own feet, and the train never leaves without him.
   Words wait for the picture: he says a line once he is on the platform to say it, and a toy comes
   out once he is standing next to it. */

import { approach, clamp, mix, prefersLessMotion, smooth } from './maths.js';
import { route, wantedAt } from './route.js';
import { backFromScreen, moveCamera, PAINTING_SHAPE, view } from './view.js';

/* Climbing out of the cab, in seconds since he left his seat. Boarding runs the same film backwards. */
export const OUT = { atDoor: 0.3, jump: 0.48, land: 0.9, upright: 1.05 };

const WALK_SPEED = 1.5;        // man heights per second
const RUN_SPEED = 3.8;
const SPRINT_SPEED = 6.5;      // for the long way back to the cab when the visitor has scrolled on
const PUSH = 14;               // how hard he speeds up and slows down, man heights per second squared

const TOP_SPEED = 0.55;        // stops per second at full steam: the next stop is about two seconds away
const PULL_AWAY = 1.1;         // how hard the engine pulls away, per second squared
const BRAKE = 3.2;             // and how hard it can brake

export const journey = {
  line: 0,                     // where the train is: 2 is parked at stop 2, 2.5 is half way to stop 3
  camera: 0,                   // how far the rails and the platform have moved past the screen, in pixels
  cameraSpeed: 0,              // pixels since the last frame; the smoke and the grass lean on it
  pan: 0,                      // how far the paintings have moved: slower, because they are far away
  trainFront: 0,               // where the engine's buffers are, measured along the rails
  bob: 0,                      // the engine's little up-and-down
  wanted: { line: 0, stop: null, beat: null },   // what the scroll position asks for (see route.js)
  parked: null,                // the stop the train is standing at, or null while it rides
  here: null,                  // the stop he is out on the platform of, or null while he is on board
  saying: null,                // the line he is saying now
  atSpot: false,               // he is standing at the place on the platform where that line belongs
  sinceAtSpot: 0,              // and for how many seconds
  act: null,                   // a toy can take over his body for a moment (a phone call, say)
};

export const man = {
  out: 0,                      // seconds along the way out of the cab: 0 seated, OUT.upright on the ground
  ahead: 0,                    // where he is on the ground: pixels to the right of the engine's buffers
  speed: 0,
  walked: 0,                   // distance his feet have covered: this drives the walk cycle
  heading: 1,
  boarding: false,
};

let lineSpeed = 0;
let headedFor = null;          // where a link or a key is taking the page: { y, until }, or null
let follow = 0;                // how far the camera has followed him along the platform
let closeness = 0;             // 0 the wide shot, 1 the close-up
let started = false;

/* Put everyone straight on their marks at the next frame, without a ride or a walk:
   for the first frame, a new screen width, and for arriving by a link. */
export function retake() {
  started = false;
}

/* A link or a key has sent the page somewhere, and the browser will take half a second to glide there.
   Told where it is going, the train can set off straight away instead of at the end. */
export function headFor(y) {
  const furthest = document.documentElement.scrollHeight - window.innerHeight;
  headedFor = { y: clamp(y, 0, furthest), until: performance.now() + 2000 };
}

/* The visitor has taken the wheel again: forget where the page was being sent. */
export function stopHeading() {
  headedFor = null;
}

function whereThePageIsGoing() {
  if (!headedFor) return window.scrollY;
  const there = Math.abs(window.scrollY - headedFor.y) < 2;
  if (there || performance.now() > headedFor.until) {
    headedFor = null;
    return window.scrollY;
  }
  return headedFor.y;
}

/* Where the cab steps are, and where a spot on a stop's platform is: pixels right of the buffers. */
function cabSteps() {
  return -view.engineWidth + 62 * (view.engineWidth / 560);
}

/* Move everything on by one step of the clock. */
export function advance(seconds, time) {
  const wanted = wantedAt(whereThePageIsGoing());
  journey.wanted = wanted;

  const snap = !started || prefersLessMotion.matches;
  started = true;

  rideTheTrain(wanted.line, seconds, snap);
  const nearest = Math.round(journey.line);
  journey.parked = Math.abs(journey.line - nearest) < 0.001 ? route.stops[nearest] : null;

  // He is only ever on the ground while the train stands still, so his place is measured from the engine.
  const stop = wanted.stop;
  const mayGetOut = Boolean(stop) && journey.parked === stop;
  const landing = cabSteps();
  const spot = mayGetOut ? stop.places[wanted.beat?.spot] ?? stop.places.arrive : landing;
  moveTheMan(mayGetOut, spot, landing, seconds, snap);

  const onTheGround = man.out >= OUT.upright;
  const standing = onTheGround && Math.abs(man.ahead - spot) < 1 && Math.abs(man.speed) < 1;
  journey.here = onTheGround ? journey.parked : null;

  // On a platform he says the line for where the page is. On a ride, a line can be said from the cab.
  const before = journey.saying;
  if (stop) journey.saying = mayGetOut && onTheGround ? wanted.beat : null;
  else journey.saying = man.out === 0 ? wanted.beat : null;

  journey.atSpot = standing && mayGetOut && Boolean(journey.saying);
  journey.sinceAtSpot = journey.atSpot && journey.saying === before ? journey.sinceAtSpot + seconds : 0;
  if (!journey.saying) journey.act = null;

  moveTheCamera(landing, seconds, snap, time);
}

/* The train heads for wherever the scroll position says, the way a driver would: it pulls away gently,
   has a top speed, and lets the speed drop as the stop comes closer. A flick of the wheel cannot fling it.
   A long way (a link from the doors to the last stop) is covered faster, or it would take a minute. */
function rideTheTrain(lineWanted, seconds, snap) {
  if (snap) {
    journey.line = prefersLessMotion.matches ? Math.round(lineWanted) : lineWanted;
    lineSpeed = 0;
    return;
  }
  if (man.out > 0) {            // nobody drives off before he is back on board
    lineSpeed = 0;
    return;
  }

  const gap = lineWanted - journey.line;
  const far = Math.max(1, Math.abs(gap));
  const wantedSpeed = Math.sign(gap) * Math.min(TOP_SPEED * far, Math.abs(gap) * 5 + 0.002);
  const slowingDown = Math.abs(wantedSpeed) < Math.abs(lineSpeed) || wantedSpeed * lineSpeed < 0;
  const most = (slowingDown ? BRAKE : PULL_AWAY) * far * seconds;
  lineSpeed += clamp(wantedSpeed - lineSpeed, -most, most);

  const arrivesThisFrame = Math.abs(gap) < 0.0004 && Math.abs(lineSpeed) < 0.01;
  journey.line = arrivesThisFrame ? lineWanted : clamp(journey.line + lineSpeed * seconds, 0, route.stops.length - 1);
  if (arrivesThisFrame) lineSpeed = 0;
}

function moveTheMan(shouldBeOut, spot, landing, seconds, snap) {
  if (snap) {
    man.out = shouldBeOut ? OUT.upright : 0;
    man.ahead = spot;
    man.speed = 0;
    man.heading = 1;
    man.boarding = false;
    return;
  }

  const onTheGround = man.out >= OUT.upright;
  if (!onTheGround) {
    // In the cab doorway or in mid-air: carry on out, or back in.
    man.boarding = !shouldBeOut;
    man.out = clamp(man.out + (shouldBeOut ? seconds : -seconds * 2.6), 0, OUT.upright);
    man.ahead = landing;
    man.speed = 0;
    man.heading = shouldBeOut ? -1 : 1;
    if (man.out < OUT.atDoor) man.walked += seconds * 70;   // a step or two across the cab floor
    return;
  }

  const target = shouldBeOut ? spot : landing;
  const gap = target - man.ahead;
  const distance = Math.abs(gap);
  const height = view.manHeight;

  // Far away he runs; close by he walks; and he brakes in time to stop on the spot instead of sliding past it.
  let cruising = WALK_SPEED;
  if (distance > height * 1.8) cruising = RUN_SPEED;
  if (distance > height * 5 && !shouldBeOut) cruising = SPRINT_SPEED;
  const brakingSpeed = Math.max(height * 0.5, Math.sqrt(2 * PUSH * height * distance));   // never slower than a stroll, or he creeps
  const wantedSpeed = Math.sign(gap) * Math.min(cruising * height, brakingSpeed);
  man.speed += clamp(wantedSpeed - man.speed, -PUSH * height * seconds, PUSH * height * seconds);

  const stride = man.speed * seconds;
  const arrivesThisFrame = distance <= Math.abs(stride) + 0.5 && Math.abs(man.speed) <= height * 0.8;
  if (arrivesThisFrame) {
    man.ahead = target;
    man.speed = 0;
    if (!shouldBeOut) {         // back at the cab steps: start climbing in
      man.out = OUT.upright - 0.001;
      man.boarding = true;
    }
  } else {
    man.ahead += stride;
    man.walked += (Math.abs(stride) / height) * 100;
    man.heading = Math.sign(man.speed) || man.heading;
  }
}

/* The camera rides with the train. At a stop it follows him along the platform, and moves in on him
   as he walks away from the cab: by his first spot it is the close-up. */
function moveTheCamera(landing, seconds, snap, time) {
  const { stops } = route;
  const from = stops[Math.floor(journey.line)];
  const to = stops[Math.min(stops.length - 1, Math.floor(journey.line) + 1)];
  const along = journey.line - from.index;
  const rideCamera = mix(from.parkX, to.parkX, along);
  journey.trainFront = rideCamera + view.frontX;

  const stop = journey.here;
  let followWanted = 0;
  let closenessWanted = 0;
  if (stop && !stop.wide) {
    followWanted = Math.max(0, view.frontX + man.ahead - view.standX);
    // Some lines are about the landscape, not about him: for those the camera stands back again.
    closenessWanted = smooth((man.ahead - landing) / (stop.places.arrive - landing)) * (journey.saying?.close ?? 1);
  }
  follow = snap ? followWanted : approach(follow, followWanted, 3.4, seconds);
  closeness = snap ? closenessWanted : approach(closeness, closenessWanted, 5, seconds);
  moveCamera(closeness);

  const before = journey.camera;
  journey.camera = rideCamera + follow;
  journey.cameraSpeed = snap ? 0 : journey.camera - before;
  journey.pan = mix(from.pan, to.pan, along) + follow * (journey.parked?.parallax ?? 0);

  const rattle = Math.sin(journey.camera * 0.06) * Math.min(1.6, Math.abs(journey.cameraSpeed) * 0.12);
  journey.bob = prefersLessMotion.matches ? 0 : Math.sin(time * 9) * 0.4 + rattle;
}

/* Stage x of something that stands a number of man heights right of the engine parked at a stop. */
export function platformX(stop, manHeights) {
  return stop.parkX + view.frontX + manHeights * view.manHeight - journey.camera;
}

/* Stage x of the left edge of a stop's painting, and of a place in it given as a fraction of its width. */
export function paintingLeft(stop) {
  return stop.index * 0.7 * view.paintingWidth - journey.pan;
}

export function paintingX(stop, fraction) {
  return paintingLeft(stop) + fraction * view.paintingWidth;
}

/* The same for the height: the paintings are centred on the screen. */
export function paintingY(fraction) {
  const paintingHeight = view.paintingWidth / PAINTING_SHAPE;
  return (view.height - paintingHeight) / 2 + fraction * paintingHeight;
}

/* And back: the place in a stop's painting, as fractions of it, that is under a point of the screen. */
export function paintingPointAt(stop, screenX, screenY) {
  const [x, y] = backFromScreen(screenX, screenY);
  return [(x - paintingLeft(stop)) / view.paintingWidth, (y - paintingY(0)) / (paintingY(1) - paintingY(0))];
}

/* How far along the line a stop is from where the train is now: 0 parked there, 1 a whole stop away. */
export function distanceTo(stop) {
  return Math.abs(journey.line - stop.index);
}
