/* Some things drawn on the canvas can be pressed. A canvas cannot be focused or clicked in parts, so an
   invisible button sits over each of them and follows it every frame: for a mouse, a finger and the Tab key alike. */

import { backOnScreen, onScreen } from './view.js';

const SMALLEST = 44;                     // pixels: nothing is harder to hit than this

/* The box is in stage pixels, or in painting pixels if the thing is part of a painting. */
export function placeOver(button, { x, y, width, height, onPainting = false }, shown = true) {
  button.hidden = !shown;
  if (!shown) return;
  const place = onPainting ? backOnScreen : onScreen;
  const [left, top] = place(x, y);
  const [right, bottom] = place(x + width, y + height);
  const wide = Math.max(SMALLEST, right - left);
  const tall = Math.max(SMALLEST, bottom - top);
  button.style.transform = `translate(${Math.round((left + right - wide) / 2)}px, ${Math.round((top + bottom - tall) / 2)}px)`;
  button.style.width = `${Math.round(wide)}px`;
  button.style.height = `${Math.round(tall)}px`;
}

/* A line of words that belongs to a thing on the stage: centred on the point, in stage pixels. */
export function placeCaption(caption, x, y, onPainting = false) {
  const [left, top] = (onPainting ? backOnScreen : onScreen)(x, y);
  // 100% is the caption's own width here: centred on the point, but never off the edge of the screen.
  caption.style.translate = `clamp(8px, calc(${Math.round(left)}px - 50%), calc(100vw - 100% - 24px)) ${Math.round(top)}px`;
}
