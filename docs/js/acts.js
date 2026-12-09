/* What his joints should be doing: standing acts, the walk, the jump from the cab.
   Each function returns only the joints it cares about; the rest fall back to REST.
   traveller.js takes these targets and lets springs carry him there. */

import { TAU } from './maths.js';

/* The joints.
   hip        how high the hips are above the feet
   lean       how far the body tips forward, in radians
   head       nod
   nearRaise  how far the near upper arm is raised: 0 hanging, PI / 2 forward, PI straight up.
              Arms go up through the front, like real ones.
   nearFold   how far the near elbow is folded: 0 straight. Elbows only fold forward.
   far...     the same for the arm on the far side
   ...Foot    where each foot is: X along the ground, Y above it. Knees are worked out, and only fold backwards. */
export const REST = {
  hip: 41, lean: 0.02, head: 0,
  nearRaise: 0.08, nearFold: 0.24,
  farRaise: -0.04, farFold: 0.24,
  nearFootX: 5, nearFootY: 0,
  farFootX: -6, farFootY: 0,
};

/* Things he does while standing. Each takes the seconds since it began and returns the joints it wants. */
export const ACTS = {
  idle(t) {
    return { hip: 41 + Math.sin(t * 2) * 0.4, head: Math.sin(t * 0.7) * 0.03 };
  },

  wave(t) {
    const bounce = Math.sin(t * 2.4);
    return {
      hip: 40.4 + bounce * 0.5,
      lean: -0.04 + Math.sin(t * 1.2) * 0.03,
      head: -0.04 + Math.sin(t * 2.4 + 0.6) * 0.05,
      nearRaise: 1.8 + bounce * 0.05,
      nearFold: 0.95 + Math.sin(t * 8) * 0.42,
      farRaise: -0.42 + bounce * 0.04,
      farFold: 0.1,
    };
  },

  /* Hands doing the talking, loosely, never in time with each other. */
  talk(t) {
    return {
      hip: 40.6 + Math.sin(t * 2) * 0.5,
      lean: 0.03 + Math.sin(t * 1.5) * 0.03,
      head: 0.02 + Math.sin(t * 3.1) * 0.05,
      nearRaise: 0.6 + Math.sin(t * 2.6) * 0.22,
      nearFold: 1.1 + Math.sin(t * 3.7) * 0.3,
      farRaise: 0.35 + Math.sin(t * 2.1 + 1) * 0.18,
      farFold: 0.9 + Math.sin(t * 3.2 + 2) * 0.25,
    };
  },

  salute() {
    return {
      hip: 41.5, lean: -0.03, head: -0.02,
      nearRaise: 1.95, nearFold: 1.38,
      farRaise: 0, farFold: 0.06,
      nearFootX: 3, farFootX: -3,
    };
  },

  /* One straight arm at whatever is to his right. */
  point(t) {
    return {
      hip: 40.8 + Math.sin(t * 2) * 0.4,
      lean: 0.07,
      head: -0.03,
      nearRaise: 1.5 + Math.sin(t * 1.7) * 0.04,
      nearFold: 0.08,
      farRaise: -0.2,
      farFold: 0.5,
      nearFootX: 8, farFootX: -7,
      look: 0.8,
    };
  },

  /* Chest out, rocking on his heels, grinning. */
  proud(t) {
    const rock = Math.sin(t * 2.2);
    return {
      hip: 41.3 + rock * 0.5,
      lean: -0.07 + rock * 0.02,
      head: -0.08 + rock * 0.03,
      nearRaise: -0.25, nearFold: 0.75,
      farRaise: -0.3, farFold: 0.7,
      happy: true,
    };
  },

  /* On a call: headset on, hands busy. */
  call(t) {
    return {
      hip: 40 + Math.sin(t * 2) * 0.6,
      lean: 0.03 + Math.sin(t * 1.5) * 0.04,
      head: 0.02 + Math.sin(t * 4.2) * 0.06,
      nearRaise: 0.55 + Math.sin(t * 3.1) * 0.2,
      nearFold: 1.15 + Math.sin(t * 4.3) * 0.35,
      farRaise: 0.5 + Math.sin(t * 2.3 + 1) * 0.2,
      farFold: 1.2 + Math.sin(t * 3.7) * 0.3,
      headset: true,
    };
  },

  /* Straight up at something in the sky or far off. */
  pointUp(t) {
    return {
      hip: 41.2 + Math.sin(t * 2) * 0.4,
      lean: -0.05,
      head: -0.1,
      nearRaise: 2.25 + Math.sin(t * 1.7) * 0.05,
      nearFold: 0.07,
      farRaise: -0.25,
      farFold: 0.45,
      look: 0.8,
    };
  },

  /* Both hands out, palms up: what can you do. The shoulders jump first, then settle. */
  shrug(t) {
    const jump = Math.exp(-t * 5);
    return {
      hip: 41 + jump * 2.2,
      lean: -0.04,
      head: 0.12,
      nearRaise: 0.62 + jump * 0.2,
      nearFold: 1.3,
      farRaise: 0.5 + jump * 0.2,
      farFold: 1.42,
    };
  },

  /* One hard thump on whatever is to his right: wind up, hit, recover. Played once. */
  thump(t) {
    if (t < 0.16) return { lean: -0.1, hip: 41.6, nearRaise: 2.6, nearFold: 0.9, farRaise: -0.4, farFold: 0.5, look: 0.8 };
    if (t < 0.36) return { lean: 0.24, hip: 39.2, head: 0.08, nearRaise: 1.05, nearFold: 0.1, farRaise: -0.5, farFold: 0.3, look: 0.8 };
    return { lean: 0.06, hip: 40.8, nearRaise: 0.7, nearFold: 0.5, farRaise: -0.1, farFold: 0.4, look: 0.8 };
  },

  /* Head down, both hands going as fast as they can at waist height. */
  work(t) {
    return {
      hip: 39.4 + Math.sin(t * 9) * 0.4,
      lean: 0.24,
      head: 0.14 + Math.sin(t * 5) * 0.03,
      nearRaise: 0.78 + Math.sin(t * 17) * 0.12,
      nearFold: 0.85 + Math.sin(t * 21) * 0.3,
      farRaise: 0.84 + Math.sin(t * 19 + 1) * 0.12,
      farFold: 0.8 + Math.sin(t * 23 + 2) * 0.3,
      look: 0.6,
    };
  },

  /* One arm straight up: got it. */
  idea(t) {
    const pop = Math.exp(-t * 6);
    return {
      hip: 41.8 + pop * 2,
      lean: -0.06,
      head: -0.1,
      nearRaise: 2.95,
      nearFold: 0.06,
      farRaise: -0.3,
      farFold: 0.6,
      happy: true,
    };
  },

  /* Arms up, small hops. */
  cheer(t) {
    const hop = Math.abs(Math.sin(t * 6));
    return {
      hip: 40.4 + hop * 3,
      lean: -0.04,
      head: -0.08 + Math.sin(t * 6) * 0.05,
      nearRaise: 2.55 + Math.sin(t * 6) * 0.3,
      nearFold: 0.35,
      farRaise: 2.9 + Math.sin(t * 6 + 1.5) * 0.3,
      farFold: 0.3,
      nearFootY: hop * 3.5,
      farFootY: hop * 3.5,
      happy: true,
    };
  },

  /* Reach up for a lever and haul it down. Played once, then he stands back to watch. */
  pull(t) {
    if (t < 0.22) return { hip: 42, lean: -0.02, nearRaise: 2.2, nearFold: 0.15, farRaise: 2.05, farFold: 0.2, look: 0.8 };
    if (t < 0.6) return { hip: 37.5, lean: 0.26, head: 0.1, nearRaise: 0.8, nearFold: 0.45, farRaise: 0.7, farFold: 0.5, look: 0.8 };
    return { hip: 41.2, lean: -0.06, head: -0.06, nearRaise: -0.25, nearFold: 0.75, farRaise: -0.3, farFold: 0.7, happy: true };
  },

  /* Holding something out to the visitor. */
  give(t) {
    return {
      hip: 40.8 + Math.sin(t * 2) * 0.4,
      lean: 0.08,
      head: -0.03,
      nearRaise: 1.2 + Math.sin(t * 1.6) * 0.04,
      nearFold: 0.4,
      farRaise: -0.2,
      farFold: 0.5,
    };
  },

  /* Down on his heels, one hand stroking something on the ground in front of him. */
  pet(t) {
    return {
      hip: 27,
      lean: 0.46,
      head: 0.05,
      nearRaise: 0.72 + Math.sin(t * 4) * 0.12,
      nearFold: 0.2 + Math.sin(t * 4 + 1) * 0.12,
      farRaise: 0.3,
      farFold: 1,
      nearFootX: 10,
      farFootX: -9,
      look: 0.7,
      happy: true,
    };
  },
};

/* Where a foot is at one moment of a stride. For the first half it is planted and the body passes over it;
   for the second it lifts and swings forward. Feet are placed by distance walked, so they never skate. */
function footInStride(moment, stride, liftHeight) {
  if (moment < 0.5) {
    return [stride / 4 - moment * stride, 0];
  }
  const swing = moment - 0.5;
  return [-stride / 4 + swing * stride, Math.sin(swing * TAU) * liftHeight];
}

export function walking(distance, running) {
  const stride = running ? 74 : 46;
  const moment = (((distance / stride) % 1) + 1) % 1;
  const [nearFootX, nearFootY] = footInStride(moment, stride, running ? 13 : 7);
  const [farFootX, farFootY] = footInStride((moment + 0.5) % 1, stride, running ? 13 : 7);
  const armSwing = Math.sin(moment * TAU + 0.6);
  const reach = running ? 0.75 : 0.5;
  const fold = running ? 1.25 : 0.4;
  return {
    hip: running ? 38 : 39.6 + Math.cos(moment * 2 * TAU) * 1.6,
    lean: running ? 0.2 : 0.08,
    head: -0.04 + Math.cos(moment * 2 * TAU) * 0.03,
    nearFootX, nearFootY, farFootX, farFootY,
    nearRaise: -armSwing * reach,
    nearFold: fold - armSwing * 0.22,
    farRaise: armSwing * reach,
    farFold: fold + armSwing * 0.22,
  };
}

export function inTheAir(tuck, armsUp) {
  return {
    hip: 41 - tuck * 5, lean: 0.14 * tuck, head: -0.04,
    nearRaise: armsUp ? 1.9 : 1.15, nearFold: 0.45,
    farRaise: armsUp ? 1.6 : 1.5, farFold: 0.45,
    nearFootX: 8, nearFootY: 13 * tuck,
    farFootX: -6, farFootY: 6 * tuck,
  };
}

export function crouching(depth) {
  return {
    hip: 41 - depth * 13, lean: depth * 0.28, head: 0.06,
    nearRaise: 0.55, nearFold: 0.6,
    farRaise: -0.35, farFold: 0.5,
  };
}
