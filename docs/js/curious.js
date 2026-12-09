/* For people who open things: a note in the console, a tiny API to drive the train from there,
   and a few keys. None of it is needed to read the page. */

import { headFor, journey } from './journey.js';
import { prefersLessMotion } from './maths.js';
import { everyBeat, route, scrollTargetFor } from './route.js';
import { switchSound, soundIsOn, whistle } from './sound.js';
import { puff } from './train.js';

const soundButton = document.querySelector('#sound');
const keys = document.querySelector('#keys');

function scrollTo(top) {
  headFor(top);                // so the train sets off now, not when the page has finished gliding
  window.scrollTo({ top, behavior: prefersLessMotion.matches ? 'auto' : 'smooth' });
}

function blowWhistle() {
  if (!prefersLessMotion.matches) puff(5);
  whistle();
}

function toggleSound() {
  switchSound(!soundIsOn());
  soundButton.setAttribute('aria-pressed', String(soundIsOn()));
  soundButton.textContent = soundIsOn() ? 'Sound on' : 'Sound off';
}

/* j and k: the next and the previous thing he says, across every stop. */
function stepLine(step) {
  const beats = everyBeat();
  const current = journey.wanted.beat;
  let index = beats.indexOf(current) + step;
  if (!current) {
    // On a ride or at the doors: the first line of the next stop, or the last line of the one before.
    const stopIndex = step > 0 ? Math.ceil(journey.wanted.line + 0.001) : Math.floor(journey.wanted.line - 0.001);
    const stop = route.stops[stopIndex];
    if (!stop || !stop.beats.length) return scrollTo(stop ? scrollTargetFor(stop) : 0);
    index = beats.indexOf(step > 0 ? stop.beats[0] : stop.beats[stop.beats.length - 1]);
  }
  if (index < 0) return scrollTo(0);
  if (index >= beats.length) return scrollTo(scrollTargetFor(route.stops[route.stops.length - 1]));
  scrollTo(beats[index].sayAt + 8);
}

function goTo(id) {
  const stop = route.stops.find((each) => each.id === id);
  if (!stop) return `No such stop. Try one of: ${route.stops.map((each) => each.id).join(', ')}.`;
  scrollTo(scrollTargetFor(stop));
  return `Next stop: ${id}.`;
}

export function setUpCurious() {
  soundButton.addEventListener('click', toggleSound);
  document.querySelector('#whistle').addEventListener('click', blowWhistle);
  document.querySelector('#next-line').addEventListener('click', () => stepLine(1));

  document.addEventListener('keydown', (event) => {
    const typing = event.target.closest?.('input, textarea, [role="application"]');
    if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '?') keys.open ? keys.close() : keys.showModal();
    else if (keys.open) return;          // the list is being read: the train stays where it is
    else if (event.key === 'j') stepLine(1);
    else if (event.key === 'k') stepLine(-1);
    else if (event.key === 'w') blowWhistle();
    else if (event.key === 's') toggleSound();
  });

  // The same things from the console.
  window.train = {
    whistle: blowWhistle,
    goto: goTo,
    get stops() {
      return route.stops.map((stop) => stop.id);
    },
  };

  console.log(
    '%cYou opened DevTools. Good.%c\n' +
      'Start with js/main.js: it is the table of contents, and the longest file it names is about 330 lines.\n' +
      'Try train.stops, train.goto("workshop") or train.whistle(). Press ? on the page for the keys.',
    'font: 700 16px system-ui; color: #1f3f77',
    'font: 13px system-ui',
  );
}
