/* The phone. At Tele2 the rules let agents use any surname on a call, so he used a new one every time.
   Here the visitor supplies the surname and he takes the call with it. No surname is ever suggested:
   the ones he really used are his to tell. */

import { pickUp, ring } from '../sound.js';

const CALL_LASTS = 2800;                 // milliseconds he stays on the line

/* The Kaunas stop reads this to shake the phone on the desk while it rings. */
export const call = {
  ringing: false,
  taken: 0,
};

const form = document.querySelector('#call');
const input = document.querySelector('#surname');
const nameOnBadge = document.querySelector('#call-name');
const count = document.querySelector('#call-count');
const note = document.querySelector('#call-note');

let say = () => {};
let act = () => {};
let hangUpTimer = 0;
let ringTimer = 0;
let rulesSaid = false;

/* `onSay` puts words in his bubble (null gives him his own line back). `onAct` takes over his body (null lets go). */
export function setUpCall({ onSay, onAct }) {
  say = onSay;
  act = onAct;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.classList.contains('is-open')) return;
    // Whatever is typed is shown as text, never as markup, and is not stored or sent anywhere.
    const surname = input.value.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (!surname) {
      note.textContent = 'A surname first. Any one.';
      input.focus();
      return;
    }
    note.textContent = '';
    input.value = '';
    nameOnBadge.textContent = surname;

    // A new surname typed while he is still talking is simply the next call: the last one typed wins.
    call.taken += 1;
    call.ringing = false;
    count.textContent = `Call ${call.taken}`;
    pickUp();
    act('call');
    say(`Denas ${surname} speaking.`);

    clearTimeout(hangUpTimer);
    hangUpTimer = setTimeout(hangUp, CALL_LASTS);
  });
}

function hangUp() {
  act(null);
  const timeForTheRules = call.taken >= 3 && !rulesSaid;
  if (timeForTheRules) rulesSaid = true;
  say(timeForTheRules ? 'Three calls, three surnames. Rules are rules.' : null);
  count.textContent = `Call ${call.taken + 1}`;       // the one that is ringing now
  call.ringing = true;
}

/* Shown only while he is standing at the desk. */
export function openCall(open) {
  if (form.classList.contains('is-open') === open) return;
  form.classList.toggle('is-open', open);
  clearTimeout(hangUpTimer);
  clearInterval(ringTimer);
  call.ringing = open;
  if (open) {
    count.textContent = `Call ${call.taken + 1}`;     // he may have walked off in the middle of the last one
    ring();
    ringTimer = setInterval(() => call.ringing && ring(), 2400);
  } else {
    act(null);
    if (form.contains(document.activeElement)) document.activeElement.blur();   // or a phone keyboard stays up over an empty platform
  }
}
