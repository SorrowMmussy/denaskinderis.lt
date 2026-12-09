/* His lines, on stage.

   Every line of the story is an ordinary paragraph in index.html, in order. Nothing is copied: the
   paragraph itself is what moves. While he says a line it is his speech bubble, above his head. Once he
   has moved on it is kept, as a strip of paper under the station's nameboard, so a whole stop can be
   read, selected and searched without scrolling back through it. */

import { journey } from './journey.js';
import { clamp } from './maths.js';
import { onScreen, view } from './view.js';

const GAP_ABOVE_HEAD = 16;
const GAP_BETWEEN_STRIPS = 7;
const LEAVING_TAKES = 260;               // milliseconds; matches the transition in style.css

const aside = document.querySelector('#aside');   // where a toy's answer is said: "Denas Anyone speaking."

let owner = null;                        // the stop (or the leg of the ride) whose lines are on stage
let bubble = null;                       // the element that is the bubble now: a line, or the aside
let bubbleSize = { width: 0, height: 0 };
let bubbleAt = null;                     // its box on the screen: { left, top, right, bottom }
let toyLine = null;                      // { beat, words }: a toy has put words in his mouth
let shown = '';                          // what is staged, as a string: restaging happens when it changes

/* Let a toy speak through him until the visitor moves on. Null gives him his own line back. */
export function sayInstead(words) {
  toyLine = words ? { beat: journey.saying, words } : null;
}

/* The words in his bubble right now. His mouth moves when they change. */
export function spokenNow() {
  if (!journey.saying) return '';
  return toyLine ? toyLine.words : journey.saying.line.textContent;
}

/* Where the bubble is on the screen, or null. Toy captions keep clear of it (over.js). */
export function bubbleBox() {
  return bubble ? bubbleAt : null;
}

/* Called every frame with where his head is, in stage pixels. */
export function placeLines(headX, headTop) {
  const beat = journey.saying;
  if (toyLine && toyLine.beat !== beat) toyLine = null;
  const nowOwner = beat?.owner ?? journey.here;
  const state = `${nowOwner?.id} ${beat?.index} ${toyLine?.words} ${view.width}`;
  if (state !== shown) {
    shown = state;
    stage(nowOwner, beat);
  }
  if (!bubble) return;

  const [x, top] = onScreen(headX, headTop);
  const { width, height } = bubbleSize;
  const left = Math.round(clamp(x - width / 2, 10, view.width - width - 10));
  const highest = view.small ? 58 : 66;
  const bubbleTop = Math.round(Math.max(highest, top - height - GAP_ABOVE_HEAD));
  bubble.style.translate = `${left}px ${bubbleTop}px`;
  bubble.style.setProperty('--tail', `${clamp(x - left, 26, width - 26)}px`);
  bubbleAt = { left, top: bubbleTop, right: left + width, bottom: bubbleTop + height };
}

/* Give every line of this stop its part: said already (kept), being said (the bubble), or still to come. */
function stage(nowOwner, beat) {
  if (owner && owner !== nowOwner) sendOff(owner);
  owner = nowOwner;
  bubble = null;
  aside.classList.remove('is-bubble');
  if (!owner) return;

  for (const each of owner.beats) {
    const said = beat && each.index < beat.index;
    const current = each === beat;
    const kept = said || (current && Boolean(toyLine));
    each.line.classList.remove('is-leaving');        // he may have come straight back to a stop he was leaving
    each.label?.classList.remove('is-leaving');
    each.line.classList.toggle('is-kept', kept);
    each.line.classList.toggle('is-bubble', current && !toyLine);
    each.label?.classList.toggle('is-kept', Boolean(beat) && each.index <= beat.index);
    if (current && !toyLine) bubble = each.line;
  }
  if (toyLine) {
    aside.textContent = toyLine.words;
    aside.classList.add('is-bubble');
    bubble = aside;
  }
  if (bubble) bubbleSize = { width: bubble.offsetWidth, height: bubble.offsetHeight };
  hangTheStrips();
}

/* The kept lines hang in a column under the nameboard, newest at the bottom. When there are more than
   fit, the oldest are tucked up behind the board. */
function hangTheStrips() {
  const kept = (element) => element?.classList.contains('is-kept');
  const strips = owner.beats.flatMap((each) => [each.label, each.line]).filter(kept);
  const lineOf = new Map(owner.beats.filter((each) => each.label).map((each) => [each.label, each.line]));
  const board = owner.element.querySelector('.nameboard');
  const left = board ? board.offsetLeft : 12;
  const top = (board ? board.offsetTop + board.offsetHeight : view.small ? 58 : 66) + 14;
  const room = view.height * (view.small ? 0.34 : 0.56) - top;   // a phone keeps fewer: the painting needs the room

  let used = 0;
  let full = false;
  for (const strip of strips.reverse()) {              // from the newest up, so it is the old ones that give way
    // A strip is the bubble's box drawn smaller (see style.css), so it takes up less room than it measures.
    const small = Number(getComputedStyle(strip).getPropertyValue('--small')) || 1;
    const height = strip.offsetHeight * small + GAP_BETWEEN_STRIPS;
    full = full || used + height > room;
    // A label goes with its line: a plate left hanging over nothing reads as a mistake.
    const lineIsGone = lineOf.has(strip) && kept(lineOf.get(strip)) && lineOf.get(strip).classList.contains('is-old');
    strip.classList.toggle('is-old', full || lineIsGone);
    if (!full) used += height;
    strip.dataset.height = height;
  }
  let y = top;
  for (const strip of strips.reverse()) {
    const place = strip.classList.contains('is-old') ? top - 30 : Math.round(y);
    if (!strip.style.translate) putStraightAt(strip, left, place);
    else strip.style.translate = `${left}px ${place}px`;
    if (!strip.classList.contains('is-old')) y += Number(strip.dataset.height);
  }
}

/* A strip that was never a bubble has nowhere to fly from: it starts in its place instead of gliding
   there from the corner of the screen. */
function putStraightAt(strip, left, top) {
  strip.style.transition = 'none';
  strip.style.translate = `${left}px ${top}px`;
  strip.getBoundingClientRect();                       // the browser takes note of the place before gliding is allowed again
  strip.style.transition = '';
}

/* He has left this stop: its lines lift away with him, then go back to being part of the page. */
function sendOff(old) {
  const elements = old.beats.flatMap((each) => [each.label, each.line]).filter(Boolean);
  for (const element of elements) {
    if (element.classList.contains('is-kept') || element.classList.contains('is-bubble')) element.classList.add('is-leaving');
  }
  setTimeout(() => {
    for (const element of elements) {
      if (old === owner) continue;                     // he came straight back: they are in use again
      element.classList.remove('is-kept', 'is-bubble', 'is-old', 'is-leaving');
      element.style.translate = '';
    }
  }, LEAVING_TAKES);
}
