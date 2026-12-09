/* The first screen: the two doors. He stands behind the engine and waves; two notes are written on the scene. */

import { penArrow, penWrite } from '../ink.js';
import { journey } from '../journey.js';
import { CHALK, unit } from '../props.js';
import { view } from '../view.js';

export const doors = {
  spots: { arrive: (screen) => -screen.engineWidth / screen.manHeight - 0.3 },
  hour: [[255, 200, 150], 0.05],         // just after dawn

  /* The notes stay where they were written when the train leaves. */
  platform(ctx) {
    const shift = -journey.camera;                   // the camera has not moved yet at the doors
    if (shift < -view.width) return;
    const size = Math.max(14, unit() * 0.2);

    // An arrow at him. The puppet was drawn from a description, hence "roughly".
    const manX = view.frontX - view.engineWidth - unit() * 0.3 + shift;
    const headTop = view.earthY - unit() * 1.05;
    const noteX = Math.max(8, manX - unit() * 1.25);
    penWrite(ctx, 'me, roughly', noteX, headTop - unit() * 0.42, { size, tilt: -0.08, colour: CHALK });
    penArrow(ctx, [noteX + unit() * 0.55, headTop - unit() * 0.3], [manX - unit() * 0.12, headTop - unit() * 0.02], { bend: unit() * 0.12, seed: 3, colour: CHALK });

    // How the page works, in three words.
    const hintX = view.frontX + unit() * 0.3 + shift;
    const hintY = view.railY - unit() * 0.62;
    penWrite(ctx, 'scroll = steam', hintX, hintY, { size, tilt: 0.03, colour: CHALK });
    penArrow(ctx, [hintX + unit() * 0.1, hintY + unit() * 0.14], [hintX + unit() * 1.25, hintY + unit() * 0.24], { bend: unit() * 0.08, seed: 9, colour: CHALK });
  },
};
