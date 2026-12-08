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
const strip = img('strip'), loco = img('loco'), loco2 = img('loco2'), me = img('me');
/* One wagon per stop. x = wheel centres in the sprite, roof = where the balloon strings tie on */
const WAGONS = [['w1', 330, 271, 89, 247, 5], ['w2', 346, 270, 99, 257, 5], ['w3', 330, 271, 89, 247, 120], ['w4', 346, 292, 91, 256, 62], ['w5', 346, 232, 90, 256, 5], ['w6', 346, 258, 90, 255, 4]]
  .map(([n, w, h, a, b, roof], i) => ({ i: i + 1, img: img(n), lit: 'w2w4w5w6'.includes(n) && img(n + '-lit'), w, h, x: [a, b], roof, on: 0 }));
let g = fg;
/* One painted smoke puff, drawn once */
const cloud = document.createElement('canvas'); cloud.width = cloud.height = 160;
{ const c = cloud.getContext('2d');
  for (const [col, dy, k] of [['#b9c2c6', 5, 1], ['#f4f1e8', -3, .9], ['#fffdf6', -10, .62]]) { c.fillStyle = col; c.filter = 'blur(2px)';
    for (const [x, y, r] of [[80, 70, 36], [48, 90, 27], [112, 88, 29], [80, 98, 30], [60, 62, 22], [104, 60, 20]]) { c.beginPath(); c.arc(x, y + dy, r * k, 0, 7); c.fill(); } } }
const ok = i => i && i.complete && i.naturalWidth;

const tc = document.createElement('canvas'), tg = tc.getContext('2d');   // the train is tinted more gently than the ground
let W, H, imgW, step, lw, mh, th, ground, navPts = [], small;
function layout() {
  W = document.documentElement.clientWidth; H = innerHeight; small = W < 700;
  const d = Math.min(devicePixelRatio || 1, 2);
  for (const [c, x] of [[cv, fg], [sky, bg]]) { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  imgW = Math.max(H * 2.357, W * 1.18); step = imgW * .7;
  ground = small ? 84 : 120; lw = small ? 138 : Math.min(clamp(W * .195, 180, 320), H * .34); mh = small ? 80 : lw * .42;
  th = Math.ceil(ground + lw * 2.4); tc.width = W * d; tc.height = th * d; tg.setTransform(d, 0, 0, d, 0, (th - H) * d);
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
  toot.style.width = lw + 'px'; toot.style.height = lw * .52 + 'px'; toot.style.bottom = ground - 4 + 'px';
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

/* ---- The train. It starts as one worn engine; every stop adds a wagon, the workshop restores the engine ---- */
const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const drop = x => { x = clamp(x, 0, 1); return x < .82 ? ease(x / .82) : 1 - Math.sin((x - .82) / .18 * Math.PI) * .035; };
let out = 0, pose = 0, shine = 0, T = null;                 // out: 0 riding in the cab, 1 standing by the track
function story(dt, t) {
  const near = Math.round(pos), still = Math.abs(pos - near) < .16, snap = T === null || calm.matches;
  for (const w of WAGONS) {                                  // on: 0..1 lowered by balloons, 1..2 balloons fly off
    const want = pos > w.i - .12 ? 2 : 0;
    if (snap) w.on = want; else if (want > w.on) w.on = Math.min(want, w.on + dt / (pos > w.i + .4 ? .5 : 1.9)); else if (want < w.on) w.on = Math.max(0, Math.min(1, w.on) - dt / .6);
  }
  const indoors = document.documentElement.classList.contains('indoors'), fresh = pos > 6.7 && !indoors ? 1 : pos < 6.5 ? 0 : shine;
  shine = snap ? fresh : clamp(shine + Math.sign(fresh - shine) * dt / 1.3, 0, 1);
  if (out < .03 && still) pose = [0, 0, 1, 2, 3, 4, 5, 5][near];
  const want = still && pose === [0, 0, 1, 2, 3, 4, 5, 5][near] ? 1 : 0;
  out = snap ? want : clamp(out + Math.sign(want - out) * dt / .55, 0, 1);
  const len = lw + WAGONS.reduce((n, w) => n + ease(w.on * 2.2) * w.w, 0) * lw / 640;
  const front = mix(W * (small ? .5 : .31), W * (small ? .78 : .87), pos / (stops.length - 1));
  const k = clamp((front - 8) / len, small ? .5 : .7, 1);    // shrink a little when it no longer fits
  T = { front, s: lw / 560 * k, ws: lw / 640 * k };
}
function wheel(x, y, r, a, spokes) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#6d625a'; g.strokeStyle = '#34201d'; g.lineWidth = Math.max(.8, r * .09);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, r * .76, 0, 7); g.fillStyle = '#857a6f'; g.fill(); g.stroke();
  g.beginPath(); for (let i = 0; i < spokes; i++) { const q = i * 6.2832 / spokes; g.moveTo(0, 0); g.lineTo(Math.cos(q) * r * .76, Math.sin(q) * r * .76); } g.stroke();
  g.fillStyle = '#6d625a'; g.beginPath(); g.arc(0, 0, r * .25, 0, 7); g.fill(); g.stroke(); g.restore();
}
function balloons(x, y, u, a, t) {
  g.save(); g.globalAlpha = a; g.strokeStyle = '#4a3a30'; g.lineWidth = 1;
  [[-34, -62, '#b8513a'], [34, -60, '#4f7d57'], [-15, -88, '#e0b24a'], [17, -86, '#f3ead2'], [0, -60, '#5f8fa6']].forEach(([bx, by, col], i) => {
    const px = x + (bx + Math.sin(t * 1.7 + i) * 3) * u, py = y + by * u, r = 15 * u;
    g.beginPath(); g.moveTo(x + (i % 2 ? 22 : -22) * u, y); g.quadraticCurveTo(px, y - 18 * u, px, py + r); g.stroke();
    g.fillStyle = col; g.beginPath(); g.ellipse(px, py, r * .88, r * 1.08, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(px - r * .32, py - r * .42, r * .18, r * .3, .5, 0, 7); g.fill();
  });
  g.restore();
}
function traveller(t, railY, bob) {
  if (!ok(me)) return;
  const { front, s } = T, L = front - 560 * s, top = railY - 290 * s + bob, e = out * out * (3 - 2 * out), h = mh, w = h * 300 / 480;
  const inCab = { x: L + 112 * s, y: top + 60 * s + h * .99 }, stand = { x: front + w * .42 + 4, y: H - ground * .72 };
  const x = mix(inCab.x, stand.x, e), y = mix(inCab.y, stand.y, e) - Math.sin(e * Math.PI) * h * 1.15;
  let dy = 0, rot = 0, sq = 1 + Math.sin(t * 2.6) * .008;
  if (out === 1 && !calm.matches) {
    if (pose === 5) { const j = (t * .9) % 1; dy = j < .55 ? -Math.sin(j / .55 * Math.PI) * h * .3 : 0; if (j >= .55) sq = 1 - Math.sin((j - .55) / .45 * Math.PI) * .05; }
    else if (pose === 2) rot = Math.sin(t * 7) * .05; else if (pose === 3) rot = Math.sin(t * 4.5) * .045; else if (pose !== 1) rot = Math.sin(t * 3) * .025;
  }
  g.save();
  if (out < .03) { g.beginPath(); g.rect(L + 79 * s, top + 58 * s, 76 * s, 66 * s); g.clip(); }
  if (out > .9) { g.fillStyle = 'rgba(25,40,28,.28)'; g.beginPath(); g.ellipse(stand.x, stand.y, w * .3, h * .035, 0, 0, 7); g.fill(); }
  g.translate(x, y + dy); g.rotate(rot); g.scale(2 - sq, sq); g.drawImage(me, (out < .03 ? 0 : pose) * 300, 0, 300, 480, -w / 2, -h, w, h); g.restore();
  if (out === 1 && pose === 4) T.lamp = [x + w * .39, y - h * .58];
}
function drawTrain(t, railY, bob) {
  const { front, s, ws } = T, roll = cam * 1.5 + front, L = front - 560 * s, top = railY - 290 * s + bob;
  let x = L + 4 * s; T.glow = [];
  for (let n = WAGONS.length - 1; n >= 0; n--) {             // the newest wagon sits right behind the engine
    const w = WAGONS[n]; if (w.on <= 0) continue;
    x -= ease(w.on * 2.2) * (w.w - 4) * ws;
    const up = (1 - drop((w.on - .15) / .85)) * lw * .95, b = up > 1 ? 0 : Math.sin(t * 8 + n) * .35 + Math.sin(cam * .05 + n) * Math.min(1.4, Math.abs(vel) * .1), y = railY - (w.h - 1) * ws - up + (calm.matches ? 0 : b);
    const a = clamp(w.on * 5, 0, 1), tilt = calm.matches || up < 1 ? 0 : Math.sin(t * 3) * .03;
    g.save(); g.globalAlpha = a; g.translate(x + w.w * ws / 2, y + w.h * ws / 2); g.rotate(tilt); g.translate(-w.w * ws / 2, -w.h * ws / 2);
    if (ok(w.img)) { g.drawImage(w.img, 0, 0, w.w * ws, w.h * ws);
      if (n !== 1) for (const c of w.x) wheel(c * ws, (w.h - 30) * ws, 29 * ws, roll / (29 * ws), 6);
      else { g.save(); g.beginPath(); g.rect(0, 216 * ws, w.w * ws, 60 * ws); g.clip(); for (const c of w.x) wheel(c * ws, (w.h - 30) * ws, 29 * ws, roll / (29 * ws), 6); g.restore(); } }
    g.restore();
    if (w.lit && a === 1 && !tilt) T.glow.push([w, x, y]);
    const fly = clamp(w.on - 1, 0, 1);
    if (!calm.matches && w.on < 2) { if (fly) g = bg;         // once released they drift off behind the text
      balloons(x + w.w * ws / 2 + fly * 30, y + w.roof * ws - fly * fly * H * .5, lw / 200, a * (1 - fly * fly), t); g = tg; }
  }
  if (out < .03) traveller(t, railY, bob);                   // riding: his head shows in the cab window
  if (ok(loco)) { g.drawImage(loco, L, top, 560 * s, 291 * s); if (shine > 0 && ok(loco2)) { g.globalAlpha = ease(shine); g.drawImage(loco2, L, top, 560 * s, 291 * s); g.globalAlpha = 1; } }
  const R = 41 * s, a = roll / R, wy = railY - 41 * s, cx = Math.cos(a) * R * .48, cy = Math.sin(a) * R * .48, X = [156, 275, 393].map(v => L + v * s);
  for (const v of X) wheel(v, wy, R, a, 10);
  for (const [lwid, col] of [[10 * s, '#34201d'], [6 * s, shine > .5 ? '#d8b04a' : '#a79c8e']]) { g.strokeStyle = col; g.lineWidth = lwid; g.lineCap = 'round'; g.beginPath(); g.moveTo(X[0] + cx, wy + cy); g.lineTo(X[2] + cx, wy + cy); g.moveTo(X[1] + cx, wy + cy); g.lineTo(L + 446 * s + cx * .35, wy - 6 * s); g.stroke(); }
  if (out >= .03) traveller(t, railY, bob);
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
  const railY = H - ground, bob = calm.matches ? 0 : Math.sin(t * 9) * .4 + Math.sin(cam * .06) * Math.min(1.6, Math.abs(vel) * .12);
  toot.style.transform = `translateX(${T.front - 560 * T.s}px)`;
  const ss = small ? .36 : .5, sw = 3000 * ss;
  if (strip.complete) for (let x = -((cam * 1.5) % sw); x < W; x += sw) g.drawImage(strip, x, railY - 22 * ss, sw + 1, 372 * ss);
  /* tall grass at the very front, moving in the wind */
  for (const b of blades) {
    const span = W + 60, x = ((b.x * span * 3 - cam * 1.9) % span + span) % span - 30, h = b.h * (small ? 38 : 62), l = Math.sin(t * 1.4 + b.p + x * .006) * 5 + wind * 10;
    g.fillStyle = b.c < .5 ? '#4d7038' : '#6d8d47'; g.beginPath(); g.moveTo(x - 2.4, H + 2); g.quadraticCurveTo(x, H - h * .5, x + l, H - h); g.quadraticCurveTo(x + 3, H - h * .5, x + 2.8, H + 2); g.fill();
  }
  const c = A.tint.map((v, n) => mix(v, B.tint[n], k)), dark = mix(A.dark, B.dark, k);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  g = tg; tg.clearRect(0, H - th, W, th); drawTrain(t, railY, bob);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3] * mix(1, .5, dark)})`; g.fillRect(0, H - th, W, th); g.globalCompositeOperation = 'source-over';
  g = fg;
  if (dark > .05) {                                          // headlamp beam, behind the train and the traveller
    const lx = T.front - 29 * T.s, ly = railY - 106 * T.s + bob, len = lw * 1.5, q = g.createLinearGradient(lx, 0, lx + len, 0);
    q.addColorStop(0, `rgba(255,232,160,${.5 * dark})`); q.addColorStop(1, 'rgba(255,232,160,0)');
    g.fillStyle = q; g.beginPath(); g.moveTo(lx, ly - 5 * T.s); g.lineTo(lx + len, ly - 90 * T.s); g.lineTo(lx + len, ly + 150 * T.s); g.lineTo(lx, ly + 8 * T.s); g.fill();
  }
  g.drawImage(tc, 0, H - th, W, th);
  if (dark > .05) {
    const { front, s, ws } = T, halo = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,214,120,${a})`); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    g.globalAlpha = dark;
    for (const [w, x, y] of T.glow) if (ok(w.lit)) { g.drawImage(w.lit, x, y, w.w * ws, w.h * ws); if (w.i === 6) halo(x + w.w * ws / 2, y + 60 * ws, 190 * ws, .4); if (w.i === 2) halo(x + w.w * ws * .55, y + 90 * ws, 150 * ws, .25); }
    for (const [w, x, y] of T.glow) if (w.i === 5) for (let n = 0; n < 10; n++) if (calm.matches || Math.sin(t * (3 + n % 4) + n * 2.1) > -.2) { g.fillStyle = n % 3 ? '#8dff9a' : '#ffc95e'; g.fillRect(x + (n % 2 ? 161 : 217) * ws, y + (52 + n * 11.5) * ws, 3.4 * ws + .5, 3.4 * ws + .5); }
    if (T.lamp && out === 1 && pose === 4) halo(T.lamp[0], T.lamp[1], mh * .8, .75);
    g.globalAlpha = 1;
    halo(front - 29 * s, railY - 106 * s + bob, 34 * s + 8, .8 * dark);
  }
  if (shine > 0 && shine < 1) for (let n = 0; n < 14; n++) {  /* the restored engine sparkles */
    const x = T.front - (60 + (n * 137) % 480) * T.s, y = railY - (30 + (n * 89) % 250) * T.s, r = Math.max(0, Math.sin((shine * 1.6 - (n % 7) * .09) * Math.PI)) * 11;
    g.fillStyle = '#fff3b8'; g.beginPath(); for (let q = 0; q < 8; q++) { const d = q % 2 ? r * .22 : r; g.lineTo(x + Math.cos(q * .7854) * d, y + Math.sin(q * .7854) * d); } g.fill();
  }
  g = bg;                                                /* smoke, birds and seeds stay behind the text */
  for (const p of puffs) { const r = p.r * (1 + p.age * .9) * 2; g.save(); g.globalAlpha = Math.min(1, p.age * 6) * (1 - p.age / p.life) * mix(.92, .3, dark);
    g.translate(p.x, p.y); g.rotate(p.r + p.age * .25); g.drawImage(cloud, -r, -r, r * 2, r * 2); g.restore(); }
  if (!calm.matches) { if (A.air === B.air) air(A.air, 1, t); else { air(A.air, clamp(1 - k * 2, 0, 1), t); air(B.air, clamp(k * 2 - 1, 0, 1), t); } }
}

let last = 0, raf = 0, nextPuff = 0;
function puff(n = 1) { if (!T) return; const x = T.front - 101 * T.s, y = H - ground - 296 * T.s;
  for (let i = 0; i < n; i++) puffs.push({ x: x - i * 8, y: y - i * 11, r: (11 + Math.random() * 8) * clamp(lw / 240, .6, 1.1), age: 0, life: 2 + Math.random() }); }
function frame(ms) {
  raf = 0; const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t;
  const raw = where(scrollY);
  if (calm.matches) pos = Math.round(raw); else pos = pos === null ? raw : mix(pos, raw, 1 - Math.exp(-dt * 7));
  const i = Math.min(Math.floor(pos), stops.length - 2), old = cam;
  cam = mix(stops[i].cam, stops[i + 1].cam, pos - i); vel = cam - old; wind = mix(wind, clamp(-vel / 14, -1.4, 1.4), .08);
  if (!calm.matches && t > nextPuff) { puff(); nextPuff = t + (Math.abs(vel) > 1 ? .2 : 1.5); }
  for (const p of puffs) { p.age += dt; p.y -= 24 * dt; p.x -= 14 * dt + vel * .8; }
  puffs = puffs.filter(p => p.age < p.life);
  story(dt, t); draw(t);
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
    for (const f of [587, 698, 880]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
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
