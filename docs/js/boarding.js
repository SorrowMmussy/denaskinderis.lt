/* Where to draw him this frame, and what his body should be doing: in the cab window, in the doorway,
   in mid-air, or on the platform. journey.js knows how far along he is; this turns it into a picture.
   Stage pixels throughout. */

import { journey, man, OUT } from './journey.js';
import { mix, prefersLessMotion, smooth } from './maths.js';
import { view } from './view.js';

export function travellerNow(time) {
  const scale = view.engineWidth / 560;             // the engine painting is 560 units wide
  const cabLeft = journey.trainFront - journey.camera - view.engineWidth;
  const cabTop = view.railY - 290 * scale + journey.bob;
  const cabFloor = cabTop + 200 * scale;
  const size = view.manHeight;
  const still = prefersLessMotion.matches;

  if (man.out < 0.02) {
    // Riding: head and shoulders in the cab window, swaying a little.
    return {
      inCab: true,
      x: cabLeft + (114 + (still ? 0 : Math.sin(time * 1.3) * 3)) * scale,
      y: cabTop + 64 * scale + size * 1.02,
      size,
      goal: { act: journey.saying ? 'talk' : 'idle', still },
      window: [cabLeft + 79 * scale, cabTop + 58 * scale, 76 * scale, 66 * scale],
    };
  }

  const doorX = cabLeft + 94 * scale;
  const landingX = cabLeft + 62 * scale;
  const facing = man.boarding ? 1 : -1;

  if (man.out < OUT.jump) {
    // Walking to the doorway, then gathering himself. Only what shows through the doorway is drawn.
    const atDoor = man.out >= OUT.atDoor;
    return {
      x: mix(cabLeft + 114 * scale, doorX, smooth(man.out / OUT.atDoor)),
      y: cabFloor,
      size: size * 0.74,
      goal: atDoor ? { crouch: 0.6, facing: -1 } : { walk: man.walked, facing: -1 },
      window: [cabLeft + 74 * scale, cabTop + 58 * scale, (atDoor ? 60 : 38) * scale, 143 * scale],
    };
  }

  if (man.out < OUT.land) {
    const flight = (man.out - OUT.jump) / (OUT.land - OUT.jump);
    const arc = Math.sin(flight * Math.PI);
    return {
      x: mix(doorX, landingX, flight),
      y: mix(cabFloor, view.earthY, flight * flight) - arc * size * 0.16,
      size: size * mix(0.74, 1, flight),
      goal: { air: arc, armsUp: man.boarding, facing },
    };
  }

  if (man.out < OUT.upright) {
    const recovered = (man.out - OUT.land) / (OUT.upright - OUT.land);
    return { x: landingX, y: view.earthY, size, shadow: true, goal: { crouch: 1 - recovered * 0.6, facing } };
  }

  return { x: journey.trainFront - journey.camera + man.ahead, y: view.earthY, size, shadow: true, goal: goalOnThePlatform(still) };
}

/* Walking, running, or doing what the line he is saying calls for. Between lines he waves. */
function goalOnThePlatform(still) {
  const moving = Math.abs(man.speed) > 1;
  if (moving) {
    const running = Math.abs(man.speed) > view.manHeight * 2.4;
    return { walk: man.walked, running, facing: man.heading, talking: Boolean(journey.saying), still };
  }
  if (journey.atSpot) return { act: journey.act ?? journey.saying.act, facing: 1, talking: true, still };
  return { act: 'wave', facing: 1, still };
}
