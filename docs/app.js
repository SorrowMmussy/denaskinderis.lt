(() => {
const V = document.currentScript.src.split('?')[1] || '';      // same version for the pictures, so an update never mixes old and new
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
  home:    { f: .663, tint: [12, 32, 62, .7],     dark: 1,   air: 'fly', win: [.663, .476] },
  night:   { f: .66, tint: [8, 32, 52, .72],     dark: 1,   air: 'fly', win: [.648, .616] }
};
const world = $('#world'), cv = $('#stage'), fg = cv.getContext('2d'), sky = $('#sky'), bg = sky.getContext('2d'), toot = $('#toot'), marker = $('#marker'), veil = $('#veil'), farewell = $('#next .title'), room = $('#workshop'), HOME = 7, LAST = 8;
const stops = $$('.stop').map(el => ({ el, card: el.querySelector('.sheet'), id: el.dataset.scene, ...LOOK[el.dataset.scene] }));
for (const s of stops) { s.div = document.createElement('div'); world.append(s.div); }
const img = n => { const i = new Image(); i.onload = wake; i.src = `img/${n}.webp?${V}`; return i; };
const strip = img('strip'), loco = img('loco'), loco2 = img('loco2');
const man = new Walker([img('head'), img('head2')]);
/* One wagon per stop. x = wheel centres in the sprite, roof = where the balloon strings tie on */
const WAGONS = [['w1', 330, 271, 89, 247, 5], ['w2', 400, 253, 82, 317, 5], ['w3', 330, 271, 89, 247, 120], ['w4', 346, 292, 91, 256, 62], ['w5', 346, 232, 90, 256, 5], ['w6', 346, 258, 90, 255, 4]]
  .map(([n, w, h, a, b, roof], i) => ({ i: i + 1, img: img(n), lit: 'w2w4w5w6'.includes(n) && img(n + '-lit'), w, h, x: [a, b], roof, on: 0 }));
let g = fg;
/* One painted smoke puff, drawn once */
const cloud = document.createElement('canvas'); cloud.width = cloud.height = 160;
{ const c = cloud.getContext('2d');
  for (const [col, dy, k] of [['#b9c2c6', 5, 1], ['#f4f1e8', -3, .9], ['#fffdf6', -10, .62]]) { c.fillStyle = col; c.filter = 'blur(2px)';
    for (const [x, y, r] of [[80, 70, 36], [48, 90, 27], [112, 88, 29], [80, 98, 30], [60, 62, 22], [104, 60, 20]]) { c.beginPath(); c.arc(x, y + dy, r * k, 0, 7); c.fill(); } } }
const ok = i => i && i.complete && i.naturalWidth;

const tc = document.createElement('canvas'), tg = tc.getContext('2d');   // the train is tinted more gently than the ground
let dpr, zin, zout, W, H, imgW, step, lw, mh, th, ground, navPts = [], small;
function layout() {
  W = document.documentElement.clientWidth; H = innerHeight; small = W < 700;
  const d = dpr = Math.min(devicePixelRatio || 1, 2);
  for (const [c, x] of [[cv, fg], [sky, bg]]) { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  imgW = Math.max(H * 2.357, W * 1.18); step = imgW * .7;
  ground = small ? 84 : 120; lw = small ? 150 : Math.min(clamp(W * .195, 180, 320), H * .34); mh = lw * (small ? .42 : .37);
  th = Math.ceil(ground + lw * 2.4); tc.width = W * d; tc.height = th * d; tg.setTransform(d, 0, 0, d, 0, (th - H) * d);
  const total = step * (stops.length - 1) + imgW;
  stops.forEach((s, i) => {
    s.div.style.width = imgW + 'px';
    const card = s.id === 'home' && s.el.querySelector('.sheet'), r = (card || s.el).getBoundingClientRect(), hero = s.el.classList.contains('hero');
    s.at = r.top + scrollY + (hero ? 0 : r.height / 2 - H / 2);
    const anchor = small ? .5 : s.el.classList.contains('right') ? .28 : .72;
    s.cam = clamp(i * step + s.f * imgW - W * anchor, 0, total - W);
  });
  const r = room.getBoundingClientRect(), top = r.top + scrollY, end = r.bottom + scrollY;   // scroll ranges for flying in and out of the attic window
  zin = [stops[HOME].at + H * .45, top - H * .9]; zout = [end - H * .5, end + H * .3]; zin.mid = (top - H + zout[0]) / 2;
  navPts = links.map(a => { const t = $(a.hash), r = t.getBoundingClientRect();
    const c = t.querySelector('.sheet');   // a tall card on a short screen: start at its top
    return c ? scrollY + Math.min(r.top + r.height / 2 - H / 2, c.getBoundingClientRect().top - 76) : r.top + scrollY; });
  toot.style.width = lw + 'px'; toot.style.height = lw * .52 + 'px'; toot.style.bottom = ground - 4 + 'px';
  wake();
}

/* Journey position: 2.5 means halfway between stop 2 and stop 3. It rides while the cards change and stays parked while one is being read. */
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function where(y) {
  if (y > stops[HOME].at) return y < zin.mid ? HOME : LAST;   // the last leg happens while we are indoors
  let i = 0; while (i < HOME - 1 && y >= stops[i + 1].at) i++;
  return i + smooth(((y - stops[i].at) / (stops[i + 1].at - stops[i].at) - .27) / .42);
}
let pos = null, aim = 0, pv = 0, cam = 0, vel = 0, puffs = [], wind = 0, zoom = 0, dim = 0;
const load = s => { if (!s.on) { s.on = 1; s.div.style.backgroundImage = `url(img/${s.id}${small && devicePixelRatio < 2 ? '-s' : ''}.webp?${V})`; } };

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
const ACT = ['wave', 'wave', 'duty', 'fix', 'flag', 'lamp', 'jump', 'home', 'jump'];
/* His trip out of the cab, in seconds: 0 at the window, doorway, crouch, hop, land, then a walk to his spot */
const DOOR = .3, DIP = .48, LAND = .9, STEP = 1.05;
let u = 0, parked = 0, shine = 0, T = null, trip = STEP, manX = null, walked = 0, quick = false;
function story(dt, snap, raw) {
  const near = Math.round(pos);
  for (const w of WAGONS) {                                  // on: 0..1 lowered by balloons, 1..2 balloons fly off
    const want = pos > w.i - .5 && (pv > -.05 || w.on) ? 2 : pos < w.i - .35 ? 0 : w.on ? 2 : 0;   // already coming down as the train rolls in
    if (snap) w.on = pos > w.i - .02 ? 2 : 0; else if (want > w.on) w.on = Math.min(want, w.on + dt / (pos > w.i + .3 ? .5 : w.on < 1 ? .95 : 1.6)); else if (want < w.on) w.on = Math.max(0, Math.min(1, w.on) - dt / .6);
  }
  const fresh = pos > 7.5 ? (dim < .5 ? 1 : shine) : 0;
  shine = calm.matches ? fresh : clamp(shine + Math.sign(fresh - shine) * dt / 1.3, 0, 1);
  const front = mix(W * (small ? .64 : .31), W * .92, Math.min(1, pos / 6.5)), s = lw / 560, ws = lw / 640, L = front - lw;
  const spot = Math.max(mh * .34, near ? L + 4 * s - WAGONS[Math.min(near, 6) - 1].w * .62 * ws : L - mh * .3), off = L + 62 * s;
  const walk = Math.abs(off - spot) / (mh * 1.05); trip = STEP + walk;
  const leave = Math.abs(raw - pos) > .015; quick = Math.abs(raw - pos) > .3;
  parked = !leave && Math.abs(pv) < .03 ? parked + dt : 0;
  if (snap) u = calm.matches || dim === 1 ? trip : 0; else if (leave) u = Math.max(0, Math.min(u, trip) - dt * (quick ? 4.4 : 2.6)); else if (parked > .12) u = Math.min(trip, u + dt);
  T = { front, s, ws, spot, off, leave, near };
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
function traveller(t, dt, railY, bob) {
  const { front, s, spot, off, leave, near } = T, L = front - lw, top = railY - 290 * s + bob, floor = top + 200 * s, earth = H - ground * .74, still = calm.matches;
  g.save();
  if (u < .02) {                                             // riding: head and shoulders in the cab window
    man.pose({ still }, t, dt); g.beginPath(); g.rect(L + 79 * s, top + 58 * s, 76 * s, 66 * s); g.clip();
    man.draw(g, L + (114 + Math.sin(t * 1.3) * 3) * s, top + 64 * s + mh * 1.02, mh, t, wind); g.restore(); manX = null; return;
  }
  const inX = L + 94 * s; let x, y, k = .74, goal;
  if (u < DIP) { x = mix(L + 114 * s, inX, smooth(u / DOOR)); y = floor; goal = u < DOOR ? { walk: walked += dt * 70, face: -1 } : { crouch: .6, face: -1 };
    g.beginPath(); g.rect(L + 74 * s, top + 58 * s, (u < DOOR ? 38 : 60) * s, 143 * s); g.clip(); }
  else if (u < LAND) { const q = (u - DIP) / (LAND - DIP); x = mix(inX, off, q); y = mix(floor, earth, q * q) - Math.sin(q * Math.PI) * mh * .16; k = mix(.74, 1, q); goal = { air: Math.sin(q * Math.PI), up: leave, face: leave ? 1 : -1 }; }
  else { y = earth; k = 1; const q = clamp((u - STEP) / (trip - STEP), 0, 1); x = mix(off, spot, q);
    if (manX !== null) walked += Math.min(20, Math.abs(x - manX) / mh * 100);
    goal = u < STEP ? { crouch: 1 - (u - LAND) / (STEP - LAND) * .6, face: leave ? 1 : -1 } : u < trip || leave ? { walk: walked, run: leave && quick, face: leave ? 1 : -1 } : { act: ACT[near] };
    manX = x; }
  goal.still = still; man.pose(goal, t, dt);
  if (k > .85) { g.fillStyle = `rgba(25,40,28,${.3 * clamp(1 - (earth - y + man.lift * mh / 100) / mh * 1.6, .2, 1)})`; g.beginPath(); g.ellipse(x, earth, mh * .19, mh * .03, 0, 0, 7); g.fill(); }
  man.draw(g, x, y, mh * k, t, wind); g.restore();
  if (man.lamp) T.lamp = [man.lamp[0] / dpr, man.lamp[1] / dpr + H - th];
}
function drawTrain(t, dt, railY, bob) {
  const { front, s, ws } = T, roll = cam * 1.5 + front, L = front - 560 * s, top = railY - 290 * s + bob;
  let x = L + 4 * s; T.glow = [];
  for (let n = WAGONS.length - 1; n >= 0; n--) {             // the newest wagon sits right behind the engine
    const w = WAGONS[n]; if (w.on <= 0) continue;
    x -= smooth(w.on * 2) * (w.w - 4) * ws;
    const up = (1 - drop((w.on - .15) / .85)) * lw * (small ? .6 : .95), b = up > 1 ? 0 : Math.sin(t * 8 + n) * .35 + Math.sin(cam * .05 + n) * Math.min(1.4, Math.abs(vel) * .1), y = railY - (w.h - 1) * ws - up + (calm.matches ? 0 : b);
    const a = clamp(w.on * 5, 0, 1), tilt = calm.matches || up < 1 ? 0 : Math.sin(t * 3) * .03;
    g.save();
    const behind = () => { const c = stops[w.i].card.getBoundingClientRect(); g.beginPath(); g.rect(0, 0, W, H); g.rect(c.x, c.y, c.width, c.height); g.clip('evenodd'); };
    if (up > 1) behind();   // comes down behind the card, not over the text
    g.save(); g.globalAlpha = a; g.translate(x + w.w * ws / 2, y + w.h * ws / 2); g.rotate(tilt); g.translate(-w.w * ws / 2, -w.h * ws / 2);
    if (ok(w.img)) { g.drawImage(w.img, 0, 0, w.w * ws, w.h * ws);
      for (const c of w.x) wheel(c * ws, (w.h - 30) * ws, 29 * ws, (cam * 1.5 + x) / (29 * ws), 6); }
    g.restore();
    if (w.lit && a === 1 && !tilt) T.glow.push([w, x, y]);
    const fly = clamp(w.on - 1, 0, 1);
    if (!calm.matches && w.on < 2) { if (fly) g = bg; else if (up <= 1) behind();         // once released they drift off behind the text
      balloons(x + w.w * ws / 2 + fly * 30, y + w.roof * ws - fly * fly * H * .5, lw / 200, a * (1 - fly * fly), t); g = tg; }
    g.restore();
  }
  if (u < .02) traveller(t, dt, railY, bob);                   // riding: his head shows in the cab window
  if (ok(loco)) { g.drawImage(loco, L, top, 560 * s, 291 * s); if (shine > 0 && ok(loco2)) { g.globalAlpha = ease(shine); g.drawImage(loco2, L, top, 560 * s, 291 * s); g.globalAlpha = 1; } }
  const R = 41 * s, a = roll / R, wy = railY - 41 * s, cx = Math.cos(a) * R * .48, cy = Math.sin(a) * R * .48, X = [156, 275, 393].map(v => L + v * s);
  for (const v of X) wheel(v, wy, R, a, 10);
  for (const [lwid, col] of [[10 * s, '#34201d'], [6 * s, shine > .5 ? '#d8b04a' : '#a79c8e']]) { g.strokeStyle = col; g.lineWidth = lwid; g.lineCap = 'round'; g.beginPath(); g.moveTo(X[0] + cx, wy + cy); g.lineTo(X[2] + cx, wy + cy); g.moveTo(X[1] + cx, wy + cy); g.lineTo(L + 446 * s + cx * .35, wy - 6 * s); g.stroke(); }
  if (u >= .02) traveller(t, dt, railY, bob);
}

/* The camera flies into the lit attic window, and later back out of the house by the river */
const plate = document.createElement('canvas'); let plateOf = null;
const art = s => s.art || (s.art = img(s.id + (small && devicePixelRatio < 2 ? '-s' : '')));
function backdrop(s, n) {                                    // while zooming, the painting is drawn here: one big scaled layer is too much for some browsers
  const a = art(s), b = art(stops[n - 1]), h = imgW / 2.357, y = (H - h) / 2; if (!ok(a) || !ok(b)) return false;
  if (plateOf !== a) { plateOf = a; plate.width = a.naturalWidth; plate.height = a.naturalHeight; const c = plate.getContext('2d'), q = c.createLinearGradient(0, 0, plate.width * .3, 0);
    c.drawImage(a, 0, 0); q.addColorStop(0, 'transparent'); q.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-in'; c.fillStyle = q; c.fillRect(0, 0, plate.width, plate.height); }
  bg.drawImage(b, (n - 1) * step - cam, y, imgW, h); bg.drawImage(plate, n * step - cam, y, imgW, h); return true;
}
function fly() {
  const s = stops[pos > 7.5 ? LAST : HOME], z = calm.matches ? 0 : zoom * clamp(2 - Math.abs(pos - Math.round(pos > 7.5 ? LAST : HOME)) * 4, 0, 1), n = stops.indexOf(s);
  const x = n * step - cam + s.win[0] * imgW, y = H / 2 + (s.win[1] - .5) * imgW / 2.357;
  const k = Math.exp(z * 2.5), dx = (W / 2 - x) * z, dy = (H / 2 - y) * z;
  cv.style.transformOrigin = `${x}px ${y}px`; cv.style.transform = z > .001 ? `translate(${dx}px,${dy}px) scale(${k})` : '';
  bg.setTransform(dpr, 0, 0, dpr, 0, 0); bg.clearRect(0, 0, W, H); if (pos > 6) { art(stops[6]); art(stops[HOME]); art(stops[LAST]); }
  if (z > .001 && dim < 1) { bg.translate(x + dx, y + dy); bg.scale(k, k); bg.translate(-x, -y); backdrop(s, n); }
  for (const s of stops) if (s.card) s.card.style.opacity = smooth(1.35 - (s.at - scrollY) / (H * .55));   // cards fade in as they rise past the train
  veil.style.opacity = dim; const late = Math.max(0, stops[LAST].at - scrollY); farewell.style.opacity = smooth(1.25 - late / (H * .32)); farewell.style.transform = late && late < H ? `translateY(${-late}px)` : '';   // fades in where it will stay
  toot.style.visibility = zoom > .02 ? 'hidden' : '';
}
function draw(t, dt) {
  fly();
  const i = Math.min(Math.floor(pos), stops.length - 2), k = pos - i, A = stops[i], B = stops[i + 1];
  stops.forEach((s, n) => {
    const x = n * step - cam, seen = x < W && x + imgW > 0;
    if (Math.abs(n - pos) < 1.6) load(s);
    s.div.style.visibility = seen ? 'visible' : 'hidden';
    if (seen) s.div.style.transform = `translate3d(${x}px,0,0)`;
  });
  fg.clearRect(0, 0, W, H); g = fg;
  if (dim === 1) return;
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
  g = tg; tg.clearRect(0, H - th, W, th); drawTrain(t, dt, railY, bob);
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
    if (T.lamp) halo(T.lamp[0], T.lamp[1], mh * .8, .75);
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
  const y = scrollY, raw = where(y);
  zoom = y < zin.mid ? smooth((y - zin[0]) / (zin[1] - zin[0])) : 1 - smooth((y - zout[0]) / (zout[1] - zout[0]));
  dim = smooth((zoom - .55) / .43);
  const snap = pos === null || calm.matches || (dim === 1 && pos !== raw);
  if (snap) { pos = aim = calm.matches ? Math.round(raw) : raw; pv = 0; }
  else if (u > 0) { aim = pos; pv = 0; }                     // nobody drives off before he is back on board
  else for (let n = Math.ceil(dt / .008), h = dt / n; n--;) { aim += (raw - aim) * (1 - Math.exp(-h * 10)); pv += ((aim - pos) * 100 - pv * 20) * h; pos += pv * h; }
  if (!snap && Math.abs(raw - pos) < .0004 && Math.abs(pv) < .002) { pos = raw; pv = 0; }
  pos = clamp(pos, 0, LAST);
  const i = Math.min(Math.floor(pos), stops.length - 2), old = cam;
  cam = mix(stops[i].cam, stops[i + 1].cam, pos - i); vel = cam - old; wind = mix(wind, clamp(-vel / 14, -1.4, 1.4), .08);
  if (!calm.matches && t > nextPuff) { puff(); nextPuff = t + (Math.abs(vel) > 1 ? .2 : 1.5); }
  for (const p of puffs) { p.age += dt; p.y -= 24 * dt; p.x -= 14 * dt + vel * .8; }
  puffs = puffs.filter(p => p.age < p.life);
  story(dt, snap, raw); draw(t, dt); placeHint();
  if (!document.hidden && !calm.matches && dim < 1) wake();
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }

/* Route map in the header */
const links = $$('.line a');
function route() {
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

/* Workshop: plays through the five things by itself. The fill on the pill is the clock; picking one stops the tour. */
const desk = $('.desk'), pills = $$('.pills [data-k]'), dots = $$('.dots button'), notes = $$('.notes article'), play = $('#play'), said = $('.notes'), pan = $('.pan');
const pick = k => { for (const b of [...pills, ...dots]) b.setAttribute('aria-pressed', b.dataset.k === k); notes.forEach(n => n.hidden = n.id !== 'n-' + k);
  const d = dots.find(b => b.dataset.k === k); pan.style.transformOrigin = `${d.style.getPropertyValue('--x')} 100%`; };
const tour = on => { desk.classList.toggle('touring', on); play.setAttribute('aria-label', on ? 'Pause the tour' : 'Play the tour'); said.setAttribute('aria-live', on ? 'off' : 'polite'); };
for (const b of [...pills, ...dots]) b.addEventListener('click', () => { tour(false); pick(b.dataset.k); });
play.addEventListener('click', () => tour(!desk.classList.contains('touring')));
pills.forEach((b, n) => b.addEventListener('animationend', () => pick(pills[(n + 1) % pills.length].dataset.k)));
new IntersectionObserver(e => desk.classList.toggle('seen', e[e.length - 1].isIntersecting), { threshold: .45 }).observe($('.window'));
pick('nas'); tour(!calm.matches);

addEventListener('scroll', route, { passive: true });
addEventListener('resize', () => { layout(); route(); });
/* Direct links (#adroiti): the browser makes its own jump too, so settle on ours unless the visitor has moved */
let moved = false;
for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => moved = true, { passive: true, once: true });
const settle = () => { const a = links.find(l => l.hash === location.hash); layout(); if (a && !moved) scrollTo({ top: go(a), behavior: 'instant' }); route(); };
addEventListener('load', () => { for (const ms of [0, 250, 800, 1500]) setTimeout(settle, ms); });
document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
new ResizeObserver(() => { layout(); route(); }).observe($('main'));
/* First visit: if nobody has scrolled after 3 seconds, he says so and an arrow points down. Both leave for good on the first scroll */
const hint = $('#hint'), say = hint.querySelector('.say');
let hintGone = false;
function placeHint() {
  if (!hint.classList.contains('on')) return;
  say.style.visibility = manX === null ? 'hidden' : '';     // only once he is out of the cab and standing on the ground
  if (manX !== null) say.style.transform = `translate(${Math.round(manX - 22)}px, ${-Math.round(ground * .74 + mh * 1.12)}px)`;
}
setTimeout(() => { if (!hintGone && scrollY < 20) { hint.classList.add('on'); placeHint(); wake(); } }, 3000);
addEventListener('scroll', () => { if (!hintGone && scrollY > 60) { hintGone = true; hint.classList.remove('on'); } }, { passive: true });

layout(); route();
})();
