/* Some things drawn on the canvas can be pressed. A canvas cannot be focused or clicked in parts, so an
   invisible button sits over each of them and follows it every frame: for a mouse, a finger and the Tab key alike. */

import { bubbleBox } from './lines.js';
import { clamp } from './maths.js';
import { backOnScreen, onScreen, view } from './view.js';

const SMALLEST = 44;                     // pixels: nothing is harder to hit than this
const CLEAR_OF_BUBBLE = 8;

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

/* A line of words that belongs to a thing on the stage: centred on the point, in stage pixels.
   Where that would put it on his speech bubble, it sits just above the bubble instead. */
export function placeCaption(caption, x, y, onPainting = false) {
  const [middle, top] = (onPainting ? backOnScreen : onScreen)(x, y);
  placeCentred(caption, middle, clearOfBubble(caption, middle, top));
}

/* Something bigger that he hands over or opens (the invitation, the terminal). It stays where it is put. */
export function placeCard(card, x, y) {
  placeCentred(card, ...onScreen(x, y));
}

function placeCentred(element, middle, top) {
  // 100% is the element's own width here: centred on the point, but never off the edge of the screen.
  element.style.translate = `clamp(8px, calc(${Math.round(middle)}px - 50%), calc(100vw - 100% - 24px)) ${Math.round(top)}px`;
}

function clearOfBubble(caption, middle, top) {
  const bubble = bubbleBox();
  const width = caption.offsetWidth;       // nothing while the caption is not shown
  if (!bubble || !width) return top;
  const height = caption.offsetHeight;
  const left = clamp(middle - width / 2, 8, view.width - width - 24);
  const apart = left > bubble.right + CLEAR_OF_BUBBLE || left + width < bubble.left - CLEAR_OF_BUBBLE
    || top > bubble.bottom + CLEAR_OF_BUBBLE || top + height < bubble.top - CLEAR_OF_BUBBLE;
  return apart ? top : bubble.top - height - CLEAR_OF_BUBBLE;
}
