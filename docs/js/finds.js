/* Small things to find: never needed to read a stop, a reward for poking at things.
   The stops own them (the diploma at Kaunas, the plane over the ride, the dog); this keeps the count. */

import { foundIt } from './sound.js';

const stub = document.querySelector('#stub');
const known = new Set();
const found = new Set();

/* A stop announces a find when the page loads, so the count knows how many there are. */
export function hide(name) {
  known.add(name);
}

/* Returns true the first time, so the stop can play whatever the find does. */
export function find(name, what) {
  if (found.has(name)) return false;
  found.add(name);
  stub.hidden = false;                   // the counter is itself a find: it is not there until there is something to count
  stub.textContent = `${found.size} of ${known.size} found: ${what}`;
  foundIt();
  return true;
}

export function isFound(name) {
  return found.has(name);
}
