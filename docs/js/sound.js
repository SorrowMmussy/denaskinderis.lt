/* Every sound is made here from a few oscillators: no audio files.
   Nothing plays until the visitor switches sound on, and browsers need that click anyway. */

let audio = null;
let wanted = false;

export function soundIsOn() {
  return wanted;
}

/* Called from a click, which is also the moment a browser lets a page start making sound. */
export function switchSound(on) {
  wanted = on;
  if (!on) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
  } catch {
    wanted = false;       // no Web Audio here: stay silent rather than break
  }
}

/* One note with a soft start and a fading end. */
function note(frequency, startsIn, lasts, { shape = 'triangle', loudness = 0.05 } = {}) {
  const start = audio.currentTime + startsIn;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.type = shape;
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(loudness, start + 0.02);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + lasts);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + lasts + 0.05);
}

/* A burst of hiss that dies away: the body of a bang or a puff. */
function hiss(lasts, { loudness = 0.2, cutoff = 1800 } = {}) {
  const samples = Math.floor(audio.sampleRate * lasts);
  const buffer = audio.createBuffer(1, samples, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / samples) ** 2;
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  volume.gain.value = loudness;
  source.connect(filter).connect(volume).connect(audio.destination);
  source.start();
}

function ifOn(play) {
  return () => {
    if (wanted && audio) play();
  };
}

export const whistle = ifOn(() => {
  for (const frequency of [587, 698, 880]) note(frequency, 0, 0.8);
});

export const shot = ifOn(() => {
  hiss(0.22, { loudness: 0.3, cutoff: 2400 });
  note(90, 0, 0.18, { shape: 'sine', loudness: 0.25 });
});

/* An old desk phone: two bells, struck fast, twice. */
export const ring = ifOn(() => {
  for (const burst of [0, 0.42]) {
    for (let strike = 0; strike < 8; strike++) {
      note(strike % 2 ? 1320 : 1100, burst + strike * 0.04, 0.07, { shape: 'square', loudness: 0.018 });
    }
  }
});

export const pickUp = ifOn(() => {
  hiss(0.05, { loudness: 0.12, cutoff: 3000 });
  note(440, 0.05, 0.12, { shape: 'sine', loudness: 0.04 });
});

export const foundIt = ifOn(() => {
  note(660, 0, 0.16);
  note(990, 0.12, 0.3);
});

export const thump = ifOn(() => {
  hiss(0.08, { loudness: 0.25, cutoff: 500 });
  note(70, 0, 0.16, { shape: 'sine', loudness: 0.3 });
});

/* Something has fallen over: two falling notes. */
export const alarm = ifOn(() => {
  note(660, 0, 0.14, { shape: 'square', loudness: 0.02 });
  note(440, 0.16, 0.22, { shape: 'square', loudness: 0.02 });
});

export const fixed = ifOn(() => {
  note(523, 0, 0.1);
  note(784, 0.09, 0.2);
});

/* Water on a small fire. */
export const douse = ifOn(() => {
  hiss(0.3, { loudness: 0.12, cutoff: 3200 });
});
