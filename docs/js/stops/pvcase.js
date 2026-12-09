/* PVcase, 2019 to 2021: .NET engineer and Scrum Master on a product that designs solar parks.
   The toy is in the landscape: drag across the hill and a park is laid out on it (toys/park.js).
   On the platform, the team's board changes from Kanban to Scrum when he says so. */

import { penWrite } from '../ink.js';
import { journey, paintingLeft, paintingX, paintingY, platformX } from '../journey.js';
import { approach, mix, prefersLessMotion } from '../maths.js';
import { placeCaption, placeOver } from '../over.js';
import { floor, NAVY, outlined, outOfSight, PAPER, unit, WOOD, yearPost, OUTLINE } from '../props.js';
import { drawPark, HILL, hillOnScreen, openPark, setUpPark } from '../toys/park.js';
import { backFromScreen, view } from '../view.js';

const SPOTS = { arrive: 0.9, board: 2.7, hill: 4.7, books: 6.5 };
const SCRUM_FROM = 3;                    // the line (counted from 0) at which the board changes
const field = document.querySelector('#park');
const says = document.querySelector('#park-says');
const row = document.querySelector('#park-clear').parentElement;

/* Nine sticky notes. On a Kanban board they pile up in "doing"; in a sprint they are a tidy grid. */
const NOTES = Array.from({ length: 9 }, (_, index) => ({
  colour: ['#f2c94c', '#f29f8b', '#9cc7e8'][index % 3],
  kanban: [[0.5, 0.36 + (index % 5) * 0.11, -0.2 + index * 0.07], [0.18, 0.4 + (index % 3) * 0.13, 0.1], [0.82, 0.42 + (index % 2) * 0.13, -0.08]][index < 5 ? 0 : index < 8 ? 1 : 2],
  scrum: [0.2 + (index % 3) * 0.3, 0.4 + Math.floor(index / 3) * 0.17, 0],
  at: 0,                                 // 0 where Kanban had it, 1 where Scrum has it
}));
let myStop = null;
let toyOut = false;

export const pvcase = {
  spots: SPOTS,
  hour: [[255, 255, 255], 0],            // noon

  setUp() {
    setUpPark({
      fromScreen(screenX, screenY) {
        const [x, y] = backFromScreen(screenX, screenY);
        return [(x - paintingLeft(myStop)) / view.paintingWidth, (y - paintingY(0)) / (paintingY(1) - paintingY(0))];
      },
    });
  },

  open(toy) {
    toyOut = toy === 'park';
    openPark(toyOut);
  },

  far(ctx, stop, time) {
    myStop = stop;
    const at = (x, y) => [paintingX(stop, x), paintingY(y)];
    drawPark(ctx, at, time);

    // The field can be pressed wherever the hill is on screen, while the toy is out.
    const [seenLeft, seenRight] = hillOnScreen();
    const [left, top] = at(seenLeft, HILL.top);
    const [right, bottom] = at(seenRight, HILL.bottom);
    placeOver(field, { x: left, y: top, width: right - left, height: bottom - top, onPainting: true }, toyOut);

    // Its words sit on the hill's top edge; the button to start again, on its bottom edge.
    const middle = (left + right) / 2;
    placeCaption(says, middle, top - 34, true);
    placeCaption(row, right - 70, bottom + 6, true);
  },

  platform(ctx, stop, time) {
    const at = (manHeights) => platformX(stop, manHeights);
    yearPost(ctx, at(1.75), '2019');
    drawBoard(ctx, at(SPOTS.board + 0.88), stop, time);
    drawBooks(ctx, at(SPOTS.books + 0.85));
    yearPost(ctx, at(SPOTS.books + 1.6), '2021');
  },
};

/* A whiteboard on legs. Its heading is rubbed out and rewritten when the team changes how it works. */
function drawBoard(ctx, x, stop, time) {
  const said = journey.here === stop ? journey.saying?.index ?? 0 : 0;
  const scrum = said >= SCRUM_FROM;
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  const width = size * 0.92;
  const height = size * 0.66;
  const left = x - width / 2;
  const top = base - size * 0.98;

  ctx.lineCap = 'round';
  for (const [lineWidth, colour] of [[size * 0.06, OUTLINE], [size * 0.035, WOOD]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(left + width * 0.14, top + height);
    ctx.lineTo(left + width * 0.06, base);
    ctx.moveTo(left + width * 0.86, top + height);
    ctx.lineTo(left + width * 0.94, base);
    ctx.stroke();
  }
  outlined(ctx, PAPER, () => ctx.roundRect(left, top, width, height, size * 0.02));

  penWrite(ctx, scrum ? 'Scrum' : 'Kanban', left + width * 0.06, top + height * 0.2, { size: size * 0.11, tilt: -0.02 });
  if (scrum) penWrite(ctx, 'sprint 1', left + width * 0.56, top + height * 0.19, { size: size * 0.075, tilt: 0.03, colour: '#b5362a' });
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = size * 0.008;
  ctx.beginPath();
  if (!scrum) {                                      // Kanban's three columns
    for (const column of [0.34, 0.66]) {
      ctx.moveTo(left + width * column, top + height * 0.27);
      ctx.lineTo(left + width * column, top + height * 0.95);
    }
  }
  ctx.moveTo(left + width * 0.04, top + height * 0.26);
  ctx.lineTo(left + width * 0.96, top + height * 0.26);
  ctx.stroke();

  NOTES.forEach((note, index) => {
    // The notes move one after another, not as a block.
    const wanted = scrum ? 1 : 0;
    note.at = prefersLessMotion.matches ? wanted : approach(note.at, wanted, 7 - index * 0.45, 1 / 60);
    const noteX = left + width * mix(note.kanban[0], note.scrum[0], note.at);
    const noteY = top + height * mix(note.kanban[1], note.scrum[1], note.at);
    const hop = Math.sin(note.at * Math.PI) * size * 0.06;
    ctx.save();
    ctx.translate(noteX, noteY - hop);
    ctx.rotate(mix(note.kanban[2], note.scrum[2], note.at));
    outlined(ctx, note.colour, () => ctx.rect(-size * 0.055, -size * 0.045, size * 0.11, size * 0.09));
    ctx.restore();
  });
}

/* A crate and two books: the Scrum Master training in Edinburgh. */
function drawBooks(ctx, x) {
  if (outOfSight(x)) return;
  const size = unit();
  const base = floor();
  outlined(ctx, WOOD, () => ctx.rect(x - size * 0.27, base - size * 0.34, size * 0.54, size * 0.34));
  outlined(ctx, '#1f3f77', () => ctx.rect(x - size * 0.2, base - size * 0.42, size * 0.4, size * 0.08));
  outlined(ctx, '#3f7d4f', () => ctx.rect(x - size * 0.16, base - size * 0.5, size * 0.36, size * 0.08));
}
