/* The invitation at Proga.lt. The product is smart wedding invites, so the toy is one: he holds out an
   envelope, and pressing it takes a card out. The card links to the real thing and asks the one question
   an invitation asks. Nothing is sent anywhere. */

import { approach, prefersLessMotion } from '../maths.js';
import { frame, OUTLINE, PAPER, unit } from '../props.js';
import { fixed, pickUp } from '../sound.js';

export const invite = {
  out: false,                            // he is holding the envelope out
  opened: false,                         // the card is out of it
  shown: 0,                              // 0 still in his pocket, 1 held out
  flap: 0,                               // 0 sealed, 1 open
  coming: false,                         // the visitor said yes
};

const envelope = document.querySelector('#envelope');
const card = document.querySelector('#invite');
const says = document.querySelector('#invite-says');
const ANSWERS = {
  yes: 'Good. Nothing was sent anywhere: the lanterns are just for you.',
  later: 'It keeps. It is a website, after all.',
};

export function setUpInvite({ onYes }) {
  envelope.addEventListener('click', () => {
    invite.opened = !invite.opened;
    showCard();
    pickUp();
  });
  for (const button of card.querySelectorAll('[data-answer]')) {
    button.addEventListener('click', () => {
      says.textContent = ANSWERS[button.dataset.answer];
      if (button.dataset.answer !== 'yes') return;
      invite.coming = true;
      fixed();
      onYes();
    });
  }
}

function showCard() {
  const open = invite.out && invite.opened;
  card.classList.toggle('is-open', open);
  envelope.setAttribute('aria-expanded', open);
}

export function openInvite(out) {
  invite.out = out;
  showCard();
  if (!out && card.contains(document.activeElement)) document.activeElement.blur();
}

/* Drawn in his hand, in front of him. (x, y) is where the hand is. */
export function drawEnvelope(ctx, x, y) {
  invite.shown = prefersLessMotion.matches ? Number(invite.out) : approach(invite.shown, Number(invite.out), 12, frame.seconds);
  invite.flap = prefersLessMotion.matches ? Number(invite.opened) : approach(invite.flap, Number(invite.opened), 12, frame.seconds);
  if (invite.shown < 0.02) return;

  const size = unit() * invite.shown;                  // it comes out of his pocket small and grows into his hand
  const wide = size * 0.3;
  const tall = size * 0.2;
  ctx.save();
  ctx.translate(x + size * 0.06, y - size * 0.02);
  ctx.rotate(-0.12);
  ctx.lineWidth = Math.max(0.8, size * 0.014);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;

  if (invite.flap > 0.3) {                             // the card, half way out
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.rect(-wide * 0.42, -tall * (0.5 + 0.5 * invite.flap), wide * 0.84, tall);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = PAPER;                               // the envelope
  ctx.beginPath();
  ctx.rect(-wide / 2, -tall / 2, wide, tall);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();                                     // its flap: down and sealed, or up and open
  ctx.moveTo(-wide / 2, -tall / 2);
  ctx.lineTo(0, -tall / 2 + tall * 0.55 * (1 - 2 * invite.flap));
  ctx.lineTo(wide / 2, -tall / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (invite.flap < 0.5) {                             // the wax seal
    ctx.fillStyle = '#b5362a';
    ctx.beginPath();
    ctx.arc(0, tall * 0.02, tall * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
