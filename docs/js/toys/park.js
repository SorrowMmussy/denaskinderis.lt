/* The solar park. PVcase's product designs solar parks, so here the visitor designs one:
   drag across the hill in the painting and rows of panels are laid out in the rectangle.

   Everything is kept in fractions of the painting, so the panels stay glued to the hill while the
   camera moves. The drag draws a selection box the way CAD does: blue left to right, green and
   dashed right to left. */

import { clamp, easeOut, prefersLessMotion } from '../maths.js';

/* The part of the painting that can be built on: the open slope under the painted rows. */
export const HILL = { left: 0.2, right: 0.6, top: 0.652, bottom: 0.772 };
const ROW_GAP = 0.02;                    // between rows, as a fraction of the painting's height
const PANEL = 0.0058;                    // one panel's width, as a fraction of the painting's width
const MOST = 1200;                       // panels: a hill has room for no more

export const park = {
  blocks: [],                            // { left, top, columns, rows, laidAt }
  drag: null,                            // { fromX, fromY, toX, toY } while a pointer is down
  panels: 0,
};

const field = document.querySelector('#park');
const says = document.querySelector('#park-says');
const clear = document.querySelector('#park-clear');
let toPainting = () => [0, 0];           // screen pixels to fractions of the painting; the stop supplies it
let now = 0;

export function setUpPark({ fromScreen }) {
  toPainting = fromScreen;

  field.addEventListener('pointerdown', (event) => {
    const [x, y] = toPainting(event.clientX, event.clientY);
    park.drag = { fromX: x, fromY: y, toX: x, toY: y };
    field.setPointerCapture(event.pointerId);
  });
  field.addEventListener('pointermove', (event) => {
    if (!park.drag) return;
    [park.drag.toX, park.drag.toY] = toPainting(event.clientX, event.clientY);
  });
  field.addEventListener('pointerup', () => {
    if (!park.drag) return;
    const { fromX, fromY, toX, toY } = park.drag;
    park.drag = null;
    const dragged = Math.abs(toX - fromX) > PANEL * 2;
    // A tap or a click without a drag lays a small block where it landed.
    if (dragged) layBlock(Math.min(fromX, toX), Math.min(fromY, toY), Math.abs(toX - fromX), Math.abs(toY - fromY));
    else layBlock(toX - PANEL * 5, toY - ROW_GAP, PANEL * 10, ROW_GAP * 2);
  });
  field.addEventListener('pointercancel', () => { park.drag = null; });   // the page scrolled instead

  // From the keyboard there is nowhere to drag: each press lays the next block along the hill.
  field.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    layNextBlock();
  });

  clear.addEventListener('click', () => {
    park.blocks.length = 0;
    park.panels = 0;
    clear.hidden = true;
    says.textContent = 'Your turn. Drag across the hill.';
  });
}

/* Six plots, three across and two deep, in the part of the hill that is on the screen. */
function layNextBlock() {
  const [left, right] = hillOnScreen();
  const plot = (right - left) / 3;
  const slot = park.blocks.length % 6;
  const deep = (HILL.bottom - HILL.top) / 2;
  layBlock(left + (slot % 3) * plot + plot * 0.08, HILL.top + Math.floor(slot / 3) * deep + ROW_GAP * 0.5, plot * 0.84, deep - ROW_GAP);
}

/* The left and right ends of the hill that can be seen right now, as fractions of the painting. */
export function hillOnScreen() {
  const [seenLeft] = toPainting(0, 0);
  const [seenRight] = toPainting(document.documentElement.clientWidth, 0);
  return [Math.max(HILL.left, seenLeft), Math.min(HILL.right, seenRight)];
}

function layBlock(left, top, width, height) {
  const boxLeft = clamp(left, HILL.left, HILL.right - PANEL);
  const boxTop = clamp(top, HILL.top, HILL.bottom - ROW_GAP);
  const columns = Math.max(1, Math.floor(Math.min(width, HILL.right - boxLeft) / PANEL));
  const rows = Math.max(1, Math.round(Math.min(height, HILL.bottom - boxTop) / ROW_GAP));
  const room = MOST - park.panels;
  if (room <= 0) {
    says.textContent = `${park.panels} panels. The hill is full.`;
    return;
  }
  const fitted = Math.min(columns, Math.max(1, Math.floor(room / rows)));
  park.blocks.push({ left: boxLeft, top: boxTop, columns: fitted, rows, laidAt: now });
  park.panels += fitted * rows;
  says.textContent = `${park.panels} panels laid out. Drag again for more.`;
  clear.hidden = false;
}

export function openPark(open) {
  for (const part of [says, clear.parentElement]) part.classList.toggle('is-open', open);
  if (!open) {
    park.drag = null;
    if (document.activeElement === field) field.blur();
  }
}

/* Drawn on the painting. `at(x, y)` turns fractions of the painting into pixels. */
export function drawPark(ctx, at, time) {
  now = time;
  const [originX, originY] = at(0, 0);
  const [cornerX, cornerY] = at(1, 1);
  const wide = cornerX - originX;
  const tall = cornerY - originY;

  for (const block of park.blocks) {
    // Row by row, left to right, the way a layout command fills its boundary.
    const shown = prefersLessMotion.matches ? 1 : easeOut((time - block.laidAt) / (0.25 + block.rows * 0.08));
    const count = Math.ceil(block.columns * block.rows * shown);
    for (let index = 0; index < count; index++) {
      const row = Math.floor(index / block.columns);
      const column = index % block.columns;
      const x = originX + (block.left + column * PANEL) * wide;
      const y = originY + (block.top + row * ROW_GAP) * tall;
      drawPanel(ctx, x, y, PANEL * wide, ROW_GAP * tall * 0.62);
    }
  }

  if (park.drag) drawSelection(ctx, at);
}

/* One panel seen from across the valley: a leaning blue slab with a pale top edge. */
function drawPanel(ctx, x, y, width, height) {
  const lean = height * 0.45;
  ctx.fillStyle = '#2b62a8';
  ctx.beginPath();
  ctx.moveTo(x + lean, y);
  ctx.lineTo(x + lean + width * 0.82, y);
  ctx.lineTo(x + width * 0.82, y + height);
  ctx.lineTo(x, y + height);
  ctx.fill();
  ctx.fillStyle = '#dfe9f2';
  ctx.fillRect(x + lean, y - 1, width * 0.82, 1.4);
}

function drawSelection(ctx, at) {
  const { fromX, fromY, toX, toY } = park.drag;
  const [x, y] = at(Math.min(fromX, toX), Math.min(fromY, toY));
  const [right, bottom] = at(Math.max(fromX, toX), Math.max(fromY, toY));
  const crossing = toX < fromX;                      // right to left: a "crossing" selection, green and dashed
  ctx.save();
  ctx.fillStyle = crossing ? 'rgb(84 170 96 / .25)' : 'rgb(60 120 210 / .25)';
  ctx.strokeStyle = crossing ? '#2f7d3d' : '#1f4f9d';
  ctx.lineWidth = 1.5;
  if (crossing) ctx.setLineDash([6, 4]);
  ctx.fillRect(x, y, right - x, bottom - y);
  ctx.strokeRect(x, y, right - x, bottom - y);
  ctx.restore();
}
