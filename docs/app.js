(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

/* Each scene: focus point in the painting, foreground tint, how dark it is, what floats in the air */
const LOOK = {
  hero:    { f: .55, tint: [250, 190, 160, .09], dark: 0,   air: 'seed' },
  fens:    { f: .66, tint: [165, 180, 178, .18], dark: .15, air: 'seed' },
  kaunas:  { f: .36, tint: [255, 255, 235, .03], dark: 0,   air: 'bird' },
  solar:   { f: .50, tint: [255, 250, 190, .05], dark: 0,   air: 'seed' },
  viaduct: { f: .45, tint: [205, 120, 50, .32],  dark: .3,  air: 'bird' },
  lights:  { f: .66, tint: [58, 42, 84, .58],    dark: .8,  air: 'fly' },
  garden:  { f: .70, tint: [18, 34, 74, .68],    dark: 1,   air: 'fly' },
  night:   { f: .66, tint: [8, 32, 52, .72],     dark: 1,   air: 'fly' }
};
const world = $('#world'), cv = $('#stage'), fg = cv.getContext('2d'), sky = $('#sky'), bg = sky.getContext('2d'), toot = $('#toot'), marker = $('#marker');
const stops = $$('.stop').map(el => ({ el, id: el.dataset.scene, ...LOOK[el.dataset.scene] }));
for (const s of stops) { s.div = document.createElement('div'); world.append(s.div); }
const img = n => { const i = new Image(); i.onload = wake; i.src = `img/${n}.webp`; return i; };
const train = img('train'), lit = img('lit'), strip = img('strip');
let g = fg;
/* One painted smoke puff, drawn once */
const cloud = document.createElement('canvas'); cloud.width = cloud.height = 160;
{ const c = cloud.getContext('2d');
  for (const [col, dy, k] of [['#b9c2c6', 5, 1], ['#f4f1e8', -3, .9], ['#fffdf6', -10, .62]]) { c.fillStyle = col; c.filter = 'blur(2px)';
    for (const [x, y, r] of [[80, 70, 36], [48, 90, 27], [112, 88, 29], [80, 98, 30], [60, 62, 22], [104, 60, 20]]) { c.beginPath(); c.arc(x, y + dy, r * k, 0, 7); c.fill(); } } }
const WHEELS = [123, 220, 484, 581, 806, 903, 1167, 1265];

let W, H, imgW, step, tw, ground, navPts = [], small;
function layout() {
  W = document.documentElement.clientWidth; H = innerHeight; small = W < 700;
  const d = Math.min(devicePixelRatio || 1, 2);
  for (const [c, x] of [[cv, fg], [sky, bg]]) { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  imgW = Math.max(H * 2.357, W * 1.18); step = imgW * .7;
  ground = small ? 84 : 120; tw = clamp(W * .38, 235, 600);
  const total = step * (stops.length - 1) + imgW;
  stops.forEach((s, i) => {
    s.div.style.width = imgW + 'px';
    const r = s.el.getBoundingClientRect(), hero = s.el.classList.contains('hero');
    s.at = r.top + scrollY + (hero ? 0 : r.height / 2 - H / 2);
    const anchor = small ? .5 : s.el.classList.contains('right') ? .28 : .72;
    s.cam = clamp(i * step + s.f * imgW - W * anchor, 0, total - W);
  });
  navPts = links.map(a => { const t = $(a.hash), r = t.getBoundingClientRect();
    const c = t.querySelector('.sheet');   // a tall card on a short screen: start at its top
    return c ? scrollY + Math.min(r.top + r.height / 2 - H / 2, c.getBoundingClientRect().top - 76) : r.top + scrollY; });
  toot.style.width = tw + 'px'; toot.style.height = tw * .243 + 'px'; toot.style.bottom = ground - 4 + 'px';
  wake();
}

/* Journey position: 2.5 means halfway between stop 2 and stop 3 */
function where(y) {
  let i = 0; while (i < stops.length - 2 && y >= stops[i + 1].at) i++;
  const t = clamp((y - stops[i].at) / (stops[i + 1].at - stops[i].at), 0, 1);
  return i + mix(t, t * t * (3 - 2 * t), .6);          // slow down into every station
}
let pos = null, cam = 0, vel = 0, puffs = [], wind = 0;
const load = s => { if (!s.on) { s.on = 1; s.div.style.backgroundImage = `url(img/${s.id}${small && devicePixelRatio < 2 ? '-s' : ''}.webp)`; } };

/* Things in the air. Kept few: one slow drift reads as weather, many read as confetti. */
const bits = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6.3, s: .5 + Math.random() }));
const blades = Array.from({ length: 110 }, () => ({ x: Math.random(), h: .35 + Math.random() * .65, p: Math.random() * 6.3, c: Math.random() }));

function air(kind, a, t) {
  if (a < .02) return;
  if (kind === 'bird') {
    g.strokeStyle = `rgba(50,58,66,${.7 * a})`; g.lineWidth = 1.8; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const x = ((t * 22 + i * 34 + (i % 3) * 13) % (W + 500)) - 200, y = H * .24 + Math.abs(i - 3) * 13 + Math.sin(t * .6 + i) * 5, f = Math.sin(t * 5 + i * .8) * 4;
      g.beginPath(); g.moveTo(x - 9, y - f); g.quadraticCurveTo(x - 4, y - 3, x, y); g.quadraticCurveTo(x + 4, y - 3, x + 9, y - f); g.stroke();
    }
    return;
  }
  for (const b of small ? bits.slice(0, 14) : bits) {
    if (kind === 'fly') {
      const x = ((b.x * W * 1.4 - cam * .25 * b.s) % W + W) % W + Math.sin(t * .5 + b.p) * 26, y = H * .6 + b.y * H * .32 + Math.sin(t * .8 + b.p * 2) * 14;
      const k = a * Math.pow(.5 + .5 * Math.sin(t * 1.3 * b.s + b.p), 2), r = 9 * b.s;
      const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,244,160,${k})`); q.addColorStop(.25, `rgba(240,220,110,${k * .5})`); q.addColorStop(1, 'rgba(230,210,90,0)');
      g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    } else {
      const x = ((b.x * W + t * 16 * b.s - cam * .3 * b.s) % (W + 40) + W + 40) % (W + 40) - 20, y = H * .3 + b.y * H * .55 + Math.sin(t * .7 + b.p) * 18;
      g.fillStyle = `rgba(255,252,238,${.85 * a})`; g.beginPath(); g.ellipse(x, y, 2.6 * b.s, 1.5 * b.s, Math.sin(t + b.p), 0, 7); g.fill();
    }
  }
}

function draw(t) {
  const i = Math.min(Math.floor(pos), stops.length - 2), k = pos - i, A = stops[i], B = stops[i + 1];
  stops.forEach((s, n) => {
    const x = n * step - cam, seen = x < W && x + imgW > 0;
    if (Math.abs(n - pos) < 1.6) load(s);
    s.div.style.visibility = seen ? 'visible' : 'hidden';
    if (seen) s.div.style.transform = `translate3d(${x}px,0,0)`;
  });
  bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H); g = fg;
  if (document.documentElement.classList.contains('indoors')) return;
  const railY = H - ground, sc = tw / 1400, tx = mix(W * (small ? .06 : .05), W * .95 - tw, pos / (stops.length - 1));
  const roll = cam * 1.5 + tx, bob = calm.matches ? 0 : Math.sin(t * 9) * .5 + Math.sin(cam * .06) * Math.min(2, Math.abs(vel) * .15);
  toot.style.transform = `translateX(${tx}px)`;
  const ss = small ? .36 : .5, sw = 3000 * ss;
  if (strip.complete) for (let x = -((cam * 1.5) % sw); x < W; x += sw) g.drawImage(strip, x, railY - 22 * ss, sw + 1, 372 * ss);
  if (train.complete) {
    g.drawImage(train, tx, railY - 337 * sc + bob, tw, 340 * sc);
    g.save(); g.beginPath(); g.rect(tx, railY - 53 * sc, tw, 60 * sc); g.clip();
    g.strokeStyle = '#2d1c1a'; g.lineWidth = Math.max(1, 3.4 * sc);
    for (const w of WHEELS) { g.save(); g.translate(tx + w * sc, railY - 39 * sc); g.rotate(roll / (39 * sc)); g.beginPath();
      for (let a = 0; a < 6.2; a += 1.2566) { g.moveTo(Math.cos(a) * 12 * sc, Math.sin(a) * 12 * sc); g.lineTo(Math.cos(a) * 29 * sc, Math.sin(a) * 29 * sc); } g.stroke(); g.restore(); }
    g.restore();
  }
  /* tall grass at the very front, moving in the wind */
  for (const b of blades) {
    const span = W + 60, x = ((b.x * span * 3 - cam * 1.9) % span + span) % span - 30, h = b.h * (small ? 38 : 62), l = Math.sin(t * 1.4 + b.p + x * .006) * 5 + wind * 10;
    g.fillStyle = b.c < .5 ? '#4d7038' : '#6d8d47'; g.beginPath(); g.moveTo(x - 2.4, H + 2); g.quadraticCurveTo(x, H - h * .5, x + l, H - h); g.quadraticCurveTo(x + 3, H - h * .5, x + 2.8, H + 2); g.fill();
  }
  const c = A.tint.map((v, n) => mix(v, B.tint[n], k)), dark = mix(A.dark, B.dark, k);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`; g.fillRect(0, railY - 350 * sc - 8, W, H);
  g.globalCompositeOperation = 'source-over';
  if (dark > .05 && lit.complete) {
    g.globalAlpha = dark; g.drawImage(lit, tx, railY - 337 * sc + bob, tw, 340 * sc); g.globalAlpha = 1;
    const lx = tx + 1374 * sc, ly = railY - 128 * sc + bob, len = tw * .75, q = g.createLinearGradient(lx, 0, lx + len, 0);
    q.addColorStop(0, `rgba(255,232,160,${.5 * dark})`); q.addColorStop(1, 'rgba(255,232,160,0)');
    g.fillStyle = q; g.beginPath(); g.moveTo(lx, ly - 5 * sc); g.lineTo(lx + len, ly - 70 * sc); g.lineTo(lx + len, ly + 130 * sc); g.lineTo(lx, ly + 8 * sc); g.fill();
  }
  g = bg;                                                /* smoke, birds and seeds stay behind the text */
  for (const p of puffs) { const r = p.r * (1 + p.age * .9) * 2; g.save(); g.globalAlpha = Math.min(1, p.age * 6) * (1 - p.age / p.life) * mix(.92, .3, dark);
    g.translate(p.x, p.y); g.rotate(p.r + p.age * .25); g.drawImage(cloud, -r, -r, r * 2, r * 2); g.restore(); }
  if (!calm.matches) { if (A.air === B.air) air(A.air, 1, t); else { air(A.air, clamp(1 - k * 2, 0, 1), t); air(B.air, clamp(k * 2 - 1, 0, 1), t); } }
}

let last = 0, raf = 0, nextPuff = 0;
function puff(n = 1) { const sc = tw / 1400, tx = parseFloat(toot.style.transform.slice(11)) || 0;
  for (let i = 0; i < n; i++) puffs.push({ x: tx + 1130 * sc - i * 8, y: H - ground - 338 * sc - i * 11, r: (12 + Math.random() * 9) * Math.max(.55, sc * 2), age: 0, life: 2 + Math.random() }); }
function frame(ms) {
  raf = 0; const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t;
  const raw = where(scrollY);
  if (calm.matches) pos = Math.round(raw); else pos = pos === null ? raw : mix(pos, raw, 1 - Math.exp(-dt * 7));
  const i = Math.min(Math.floor(pos), stops.length - 2), old = cam;
  cam = mix(stops[i].cam, stops[i + 1].cam, pos - i); vel = cam - old; wind = mix(wind, clamp(-vel / 14, -1.4, 1.4), .08);
  if (!calm.matches && t > nextPuff) { puff(); nextPuff = t + (Math.abs(vel) > 1 ? .2 : 1.5); }
  for (const p of puffs) { p.age += dt; p.y -= 24 * dt; p.x -= 14 * dt + vel * .8; }
  puffs = puffs.filter(p => p.age < p.life);
  draw(t);
  if (!document.hidden && !calm.matches && !document.documentElement.classList.contains('indoors')) wake();
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }

/* Route map in the header */
const links = $$('.line a'), room = $('#workshop');
function route() {
  const r = room.getBoundingClientRect();
  document.documentElement.classList.toggle('indoors', r.top < H * .25 && r.bottom > H * .85);
  const y = scrollY; let i = -1; while (i < navPts.length - 1 && y >= navPts[i + 1] - H * .35) i++;
  links.forEach((a, n) => { a.classList.toggle('done', n <= i); n === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
  let j = 0; while (j < navPts.length - 2 && y >= navPts[j + 1]) j++;
  marker.style.left = clamp((j + clamp((y - navPts[j]) / (navPts[j + 1] - navPts[j]), 0, 1)) / (navPts.length - 1), 0, 1) * 100 + '%';
  wake();
}
function go(a) { const n = links.findIndex(l => l.hash === a.hash); return n < 0 ? 0 : navPts[n]; }
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); scrollTo({ top: go(a), behavior: calm.matches ? 'auto' : 'smooth' }); history.replaceState(null, '', a.hash);
  const h = $(a.hash).querySelector('h1,h2'); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true });
}));

/* Horn: only ever on click */
let ac;
toot.addEventListener('click', () => {
  if (!calm.matches) puff(5);
  try { ac ||= new AudioContext(); const n = ac.currentTime;
    for (const f of [311, 370, 466]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
      v.gain.setValueAtTime(0, n); v.gain.linearRampToValueAtTime(.05, n + .05); v.gain.setValueAtTime(.05, n + .4); v.gain.exponentialRampToValueAtTime(.0001, n + .8);
      o.connect(v).connect(ac.destination); o.start(n); o.stop(n + .85); } } catch {}
});

/* Workshop */
const spots = $$('.spots button'), notes = $$('.notes article');
const pick = k => { spots.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); notes.forEach(n => n.hidden = n.id !== 'n-' + k); };
spots.forEach(b => b.addEventListener('click', () => pick(b.dataset.k))); pick('nas');

addEventListener('scroll', route, { passive: true });
addEventListener('resize', () => { layout(); route(); });
/* Direct links (#adroiti): the browser makes its own jump too, so settle on ours unless the visitor has moved */
let moved = false;
for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => moved = true, { passive: true, once: true });
const settle = () => { const a = links.find(l => l.hash === location.hash); layout(); if (a && !moved) scrollTo({ top: go(a), behavior: 'instant' }); route(); };
addEventListener('load', () => { for (const ms of [0, 250, 800, 1500]) setTimeout(settle, ms); });
document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
new ResizeObserver(() => { layout(); route(); }).observe($('main'));
layout(); route();
})();
