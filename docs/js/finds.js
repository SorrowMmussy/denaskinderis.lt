/* Small things to find: never needed to read a stop, a reward for poking at things.
   The stops own them (the diploma at Kaunas, the plane over the ride, the dog); this keeps the count. */

import { foundIt } from './sound.js';

const TELLS_FOR = 4500;                  // milliseconds: then the stub is only the count again

const stub = document.querySelector('#stub');     // "2 of 4 found: the signal. The whole train waits for it"
const tally = document.querySelector('#tally');   // "2 of 4 found", in the same corner, once the story has been read
const known = new Set();
const found = new Set();
let telling = 0;

/* A stop announces a find when the page loads, so the count knows how many there are. */
export function hide(name) {
  known.add(name);
}

/* Returns true the first time, so the stop can play whatever the find does. */
export function find(name, what) {
  if (found.has(name)) return false;
  found.add(name);
  stub.hidden = false;                   // the counter is itself a find: it is not there until there is something to count
  tally.hidden = false;
  tally.textContent = `${found.size} of ${known.size} found`;
  stub.textContent = `${tally.textContent}: ${what}`;
  // The two swap by fading, both already in place: a stub that shrank would be the layout jumping.
  stub.classList.add('is-telling');
  clearTimeout(telling);
  telling = setTimeout(() => stub.classList.remove('is-telling'), TELLS_FOR);
  foundIt();
  return true;
}

export function isFound(name) {
  return found.has(name);
}
