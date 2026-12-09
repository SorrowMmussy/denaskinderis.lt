/* The line, read from the page.

   index.html is the timetable: every <section data-scene> is a place where the train parks, every
   .beat in it is one thing he says there. This file turns that into numbers: which scroll position
   belongs to which stop and line, and where along the rails each stop is. It decides nothing. */

import { clamp, smooth } from './maths.js';
import { view } from './view.js';

const PAINTING_STEP = 0.7;       // each painting starts this far along the one before it (see style.css)
const RAILS_PER_PAINTING = 1.5;  // the rails pass this much faster than the far landscape: parallax

export const route = {
  stops: [],                     // the doors first, "say hello" last
  legBeats: [],                  // lines said on board, between two stops: [{ after: stop index, beats }]
  lastPan: 0,                    // the paintings cannot slide further than this
};

function pageTop(element) {
  return element.getBoundingClientRect().top + window.scrollY;
}

function readBeats(section, owner) {
  return [...section.querySelectorAll('.beat')].map((element, index) => {
    const before = element.previousElementSibling;
    return {
      index,
      owner,                                         // the stop, or the leg, this line belongs to
      element,
      line: element.querySelector('p'),             // its first paragraph; anything after it is a toy
      label: before?.classList.contains('when') ? before : null,   // "Tele2, 2016 to 2019": shown with its first line
      spot: element.dataset.spot,
      act: element.dataset.act ?? 'idle',
      toy: element.dataset.toy ?? null,
      close: 1,                                      // how close the camera comes for this line: 0 stays wide
      top: 0,
      sayAt: 0,                                      // the scroll position from which this line is the current one
    };
  });
}

/* Once, at the start: what is on the page. `spotsOf` maps a stop's id to its places on the platform. */
export function readPage(spotsOf) {
  const sections = [...document.querySelectorAll('main > section')];
  for (const section of sections) {
    if (section.dataset.scene) {
      const stop = {
        index: route.stops.length,
        id: section.id,
        element: section,
        scene: section.dataset.scene,
        wide: section.classList.contains('wide'),    // the doors and the ending keep the wide shot
        spots: spotsOf[section.id] ?? {},
      };
      stop.beats = readBeats(section, stop);
      route.stops.push(stop);
    } else {
      const leg = { id: section.id, element: section, after: route.stops.length - 1 };
      leg.beats = readBeats(section, leg);
      route.legBeats.push(leg);
    }
  }
}

/* Whenever the layout changes: where everything is, in scroll pixels and along the rails. */
export function measurePage() {
  const { stops } = route;
  const painting = view.paintingWidth;
  route.lastPan = (stops.length - 1) * PAINTING_STEP * painting + painting - view.width;

  stops.forEach((stop, index) => {
    // data-focus="0.36 0.28": this point of the painting's width sits at this point of the screen's width.
    const focus = (view.small && stop.element.dataset.focusSmall) || stop.element.dataset.focus;
    const [ofPainting, ofScreen] = focus.split(' ').map(Number);
    stop.pan = clamp((index * PAINTING_STEP + ofPainting) * painting - view.width * ofScreen, 0, route.lastPan);
    stop.parkX = index === 0 ? 0 : stops[index - 1].parkX + (stop.pan - stops[index - 1].pan) * RAILS_PER_PAINTING;

    const box = stop.element.getBoundingClientRect();
    stop.top = box.top + window.scrollY;
    stop.bottom = stop.top + box.height;
    measureBeats(stop.beats);
    stop.arriveY = index === 0 ? -Infinity : stop.top - view.height * 0.3;
    stop.leaveY = index === stops.length - 1 ? Infinity : stop.bottom - view.height * 0.45;

    // A spot is a number of man heights right of the parked engine (or a function of the screen, at the doors).
    const pixels = ([name, at]) => [name, (typeof at === 'function' ? at(view) : at) * view.manHeight];
    stop.places = Object.fromEntries(Object.entries(stop.spots).map(pixels));

    // While he walks the platform the painting drifts a little the other way, as far as it has room to.
    const furthest = Math.max(view.manHeight, ...Object.values(stop.places));
    stop.parallax = Math.min(0.25, (route.lastPan - stop.pan) / (view.frontX + furthest));
  });
  stops[0].leaveY = view.height * 0.12;

  for (const leg of route.legBeats) {
    leg.top = pageTop(leg.element);
    leg.bottom = leg.top + leg.element.getBoundingClientRect().height;
    measureBeats(leg.beats);
  }
}

function measureBeats(beats) {
  for (const beat of beats) {
    beat.top = pageTop(beat.element);
    beat.sayAt = beat.top - view.height * 0.3;
    // data-close="0.2": the camera stands back for this line. data-close-small says so for phones only.
    const { close, closeSmall } = beat.element.dataset;
    beat.close = Number((view.small ? closeSmall ?? close : close) ?? 1);
  }
}

/* What a scroll position asks for.
   line: where the train should be. 2 is parked at stop 2; 2.5 is half way to stop 3.
   stop: the stop the page is at, or null on a ride.   beat: the line to say there (or on board), or null. */
export function wantedAt(y) {
  const { stops } = route;
  for (let index = 0; index < stops.length; index++) {
    const stop = stops[index];
    if (y <= stop.leaveY) {
      if (y >= stop.arriveY) return { line: index, stop, beat: beatAt(stop.beats, y) ?? stop.beats[0] ?? null };
      const from = stops[index - 1];
      const along = (y - from.leaveY) / (stop.arriveY - from.leaveY);
      const leg = route.legBeats.find((each) => each.after === index - 1);
      return { line: index - 1 + smooth(along), stop: null, beat: leg ? beatAt(leg.beats, y) : null, leg, along };
    }
  }
  return { line: stops.length - 1, stop: stops[stops.length - 1], beat: null };
}

function beatAt(beats, y) {
  let found = null;
  for (const beat of beats) {
    if (y >= beat.sayAt) found = beat;
  }
  return found;
}

/* Where to scroll to for a stop, or for one of its lines. */
export function scrollTargetFor(stop, beat = null) {
  if (stop.index === 0) return 0;
  return (beat ?? stop.beats[0])?.sayAt + 8 || stop.top;
}

/* Every line of the whole story in order, stops and legs together: what the j and k keys step through. */
export function everyBeat() {
  return route.stops.flatMap((stop) => {
    const leg = route.legBeats.find((each) => each.after === stop.index);
    return [...stop.beats, ...(leg ? leg.beats : [])];
  });
}
