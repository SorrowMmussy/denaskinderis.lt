/* The traveller: a jointed puppet, 100 units tall, feet at 0,0, facing right. Every joint chases its target on
   its own spring, so moves overlap and follow through instead of switching from pose to pose. */
(() => {
const INK = '#34201d', HOOD = '#63605d', HOOD2 = '#4b4947', LEG = '#333b41', LEG2 = '#262d32', BOOT = '#8c5a35', SKIN = '#f3bd9d', MUST = '#d9a441';
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sin = Math.sin, PI = Math.PI;
/* Joints. Arms are angles, like real ones: r = how far the upper arm is raised (0 hanging, PI/2 forward, PI up, always
   through the front), f = how far the elbow is folded (0 straight, only ever forward). h.. near arm, f.. far arm.
   Feet are points; the knee is solved and only folds backwards. */
const REST = { hip: 41, lean: .02, head: 0, hr: .08, hf: .24, fr: -.04, ff: .24, ax: 5, ay: 0, bx: -6, by: 0 };
const SPRING = { hip: [260, 24], lean: [150, 16], head: [110, 13], hr: [125, 15], hf: [150, 16], fr: [105, 14], ff: [130, 15], ax: [900, 58], ay: [900, 58], bx: [900, 58], by: [900, 58] };
const LIMIT = { hr: [-.9, 3.1], fr: [-.9, 3.8], hf: [.04, 2.4], ff: [.04, 2.4] };
const UP = 17, FORE = 16.5;

const ACTS = {
  wave(t) { const b = sin(t * 2.4); return { hip: 40.4 + b * .5, lean: -.04 + sin(t * 1.2) * .03, head: -.04 + sin(t * 2.4 + .6) * .05, hr: 1.8 + b * .05, hf: .95 + sin(t * 8) * .42, fr: -.42 + b * .04, ff: .1, item: 'toolbox' }; },
  duty(t) { const c = t % 7.2;                                        // salute, then take a support call on the headset
    if (c < 2.8) return { hip: 41.5, lean: -.03, head: -.02, hr: 1.95, hf: 1.38, fr: 0, ff: .06, ax: 3, bx: -3 };
    return { hip: 40 + sin(t * 2) * .6, lean: .03 + sin(t * 1.5) * .04, head: .02 + sin(t * 4.2) * .06, hr: .55 + sin(t * 3.1) * .2, hf: 1.15 + sin(t * 4.3) * .35, fr: .5 + sin(t * 2.3 + 1) * .2, ff: 1.2 + sin(t * 3.7) * .3, item: 'headset' }; },
  fix(t) { const a = sin(t * 4.4); return { hip: 33 + a * 1.6, lean: .34 + a * .05, head: -.14 + a * .05, hr: .95 + a * .2, hf: .65 + a * .22, fr: .85 + a * .12, ff: .7, ax: 13, bx: -13, item: 'spanner' }; },
  flag(t) { const a = sin(t * 3.4); return { hip: 40 + Math.abs(a) * 1.2, lean: a * .06, head: -.05 + a * .05, hr: 2.05 - a * .38, hf: .25 + a * .12, fr: -.25, ff: .7, ax: 7, bx: -8, item: 'flag' }; },
  lamp(t) { const c = sin(t * .8); return { hip: 40.5 + sin(t * 2) * .5, lean: .05 + c * .05, head: c * .1, hr: 1.2 + c * .12 + sin(t * 1.6) * .06, hf: .4, ax: 8, bx: -7, item: 'lantern' }; },
  jump(t) { const c = (t % 1.45) / 1.45;                              // crouch with arms back, leap, land, settle
    if (c < .24) { const k = sin(c / .24 * PI / 2); return { hip: 41 - 11 * k, lean: .22 * k, head: .06, hr: -.65 * k, hf: .3, fr: -.75 * k, ff: .3, happy: 1 }; }
    if (c < .66) { const k = sin((c - .24) / .42 * PI); return { hip: 42, lean: -.05, head: -.1, hr: 2.4, hf: .12, fr: 3.7, ff: .12, ax: 8, ay: k * 7, bx: -12, by: k * 15, lift: k * 25, happy: 1 }; }
    const k = sin((c - .66) / .34 * PI); return { hip: 41 - 8 * k, lean: .1 * k, head: .04, hr: .6, hf: .6, fr: .4, ff: .6, happy: 1 }; },
  home(t) { const c = t % 6.5; if (c < 3) { const k = Math.min(1, sin(c / 3 * PI) * 1.4); return { hip: 41 + k * 1.2, lean: -.1 * k, head: -.16 * k, hr: 2.45 * k + sin(t * 5) * .05, hf: .2, fr: 3.65 * k, ff: .2, happy: k > .3 ? 1 : 0 }; }   // a good long stretch
    return { hip: 40.5, lean: .02, head: .03, hr: 1.8, hf: .95 + sin(t * 7) * .4 }; }
};
function bend(x0, y0, x1, y1, a, b, dir) {                            // two-bone joint
  const dx = x1 - x0, dy = y1 - y0, d = clamp(Math.hypot(dx, dy), .01, a + b - .05), q = Math.atan2(dy, dx), k = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [x0 + Math.cos(q + k * dir) * a, y0 + sin(q + k * dir) * a, x0 + Math.cos(q) * d, y0 + sin(q) * d];
}
class Walker {
  constructor(heads) { this.heads = heads; this.j = { ...REST }; this.v = {}; this.face = 1; this.faceTo = 1; this.lift = 0; this.act = 0; this.item = null; this.happy = 0; this.lamp = null; this.swing = 0; this.swingV = 0; }
  /* goal: { act, walk: distance walked in units, run, air: 0..1 tucked, still } */
  pose(goal, t, dt) {
    let p; this.act = goal.act ? this.act + dt : 0;
    if (goal.walk !== undefined) {                                    // feet are planted by distance, so they never skate
      const L = goal.run ? 74 : 46, c = ((goal.walk / L) % 1 + 1) % 1, foot = c => c < .5 ? [L / 4 - c * L, 0] : [-L / 4 + (c - .5) * L, sin((c - .5) * 2 * PI) * (goal.run ? 13 : 7)];
      const [ax, ay] = foot(c), [bx, by] = foot((c + .5) % 1), s = sin(c * 2 * PI + .6), r = goal.run ? 1.35 : 1;
      p = { hip: goal.run ? 38 : 39.6 + Math.cos(c * 4 * PI) * 1.6, lean: goal.run ? .2 : .08, head: -.04 + Math.cos(c * 4 * PI) * .03, ax, ay, bx, by, hr: -s * (goal.run ? .75 : .5), hf: (goal.run ? 1.25 : .4) - s * .22, fr: s * (goal.run ? .75 : .5), ff: (goal.run ? 1.25 : .4) + s * .22 };
    } else if (goal.air !== undefined) { const k = goal.air; p = { hip: 41 - k * 5, lean: .14 * k, head: -.04, hr: goal.up ? 1.9 : 1.15, hf: .45, fr: goal.up ? 1.6 : 1.5, ff: .45, ax: 8, ay: 13 * k, bx: -6, by: 6 * k }; }
    else if (goal.crouch) p = { hip: 41 - goal.crouch * 13, lean: goal.crouch * .28, head: .06, hr: .55, hf: .6, fr: -.35, ff: .5 };
    else p = goal.act ? ACTS[goal.act](goal.still ? 1 : this.act) : { hip: 41 + sin(t * 2) * .4 };
    const to = { ...REST, ...p }; this.item = p.item || null; this.happy = p.happy; this.lift = p.lift || 0;
    this.faceTo = p.turn || goal.face || 1;
    const n = Math.ceil(dt / .008) || 1, h = dt / n;
    if (goal.still) { for (const k in SPRING) { this.j[k] = to[k]; this.v[k] = 0; } this.face = this.faceTo; this.lift = 0; }
    else for (let i = 0; i < n; i++) {
      for (const k in SPRING) { const [K, D] = SPRING[k]; this.v[k] = (this.v[k] || 0) + ((to[k] - this.j[k]) * K - (this.v[k] || 0) * D) * h; this.j[k] += this.v[k] * h;
        const l = LIMIT[k]; if (l && (this.j[k] < l[0] || this.j[k] > l[1])) { this.j[k] = clamp(this.j[k], ...l); this.v[k] = 0; } }
      this.face += clamp(this.faceTo - this.face, -h * 11, h * 11);
      this.swingV += (-(this.swing) * 70 - this.swingV * 3.4 - (this.v.hr || 0) * 5) * h; this.swing += this.swingV * h;
    }
  }
  limb(g, p, w, c) { g.lineCap = g.lineJoin = 'round'; for (const [q, col] of [[w + 2.6, INK], [w, c]]) { g.strokeStyle = col; g.lineWidth = q; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); } }
  shape(g, c, f, closed) { g.beginPath(); f(); if (!closed) g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.35; g.lineJoin = 'round'; g.stroke(); }
  leg(g, x, y, c, hx, hy) { const k = bend(hx, hy, x, -y - 5, 19, 18, -1); this.limb(g, [hx, hy, k[0], k[1], k[2], k[3]], 8.2, c);
    g.save(); g.translate(k[2], k[3]); g.rotate(y > 1 ? Math.min(.5, y * .035) : 0); this.shape(g, BOOT, () => { g.moveTo(-4.4, -4); g.lineTo(4, -4); g.lineTo(4.6, .2); g.quadraticCurveTo(10.5, .6, 10.4, 5); g.lineTo(-4.8, 5); }); g.restore(); }
  reach(r, f, sx, sy) {                                               // straighten the elbow a little rather than put a hand in the face
    const ex = sx + sin(r) * UP, ey = sy + Math.cos(r) * UP; let x, y;
    for (let i = 0; i < 40; i++) { x = ex + sin(r + f) * FORE; y = ey + Math.cos(r + f) * FORE; if (f <= .05 || Math.hypot((x - this.hx0) / 17, (y - this.hy0) / 17.5) >= 1) break; f = Math.max(.04, f - .05); }
    return [ex, ey, x, y];
  }
  arm(g, r, f, c, sx, sy, near) { const k = this.reach(r, f, sx, sy); this.limb(g, [sx, sy, ...k], 7.2, c);
    if (!near) { const dx = k[2] - k[0], dy = k[3] - k[1], d = Math.hypot(dx, dy) || 1; g.strokeStyle = '#e0532f'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(k[2] - dy / d * 3.4 - dx / d * 2, k[3] + dx / d * 3.4 - dy / d * 2); g.lineTo(k[2] + dy / d * 3.4 - dx / d * 2, k[3] - dx / d * 3.4 - dy / d * 2); g.stroke(); }
    this.shape(g, SKIN, () => g.arc(k[2] + (k[2] - k[0]) * .13, k[3] + (k[3] - k[1]) * .13, 3.7, 0, 7)); return [k[2] + (k[2] - k[0]) * .16, k[3] + (k[3] - k[1]) * .16]; }
  prop(g, x, y, t) {
    const S = (c, f) => this.shape(g, c, f), r = (a, b, w, h) => () => g.rect(a, b, w, h); g.save(); g.translate(x, y);
    if (this.item === 'toolbox') { g.rotate(this.swing * .02); S('#8d8f92', r(-4, -1, 8, 4)); S('#b93b31', r(-11, 3, 22, 12)); S('#d8d3c6', r(-2, 5, 4, 4)); }
    if (this.item === 'spanner') { g.rotate(.9 + sin(this.act * 4.4) * .55); S('#9aa0a6', r(-1.8, -19, 3.6, 24)); S('#9aa0a6', () => { g.moveTo(-5, -26); g.lineTo(-2, -22); g.lineTo(2, -22); g.lineTo(5, -26); g.lineTo(5, -19); g.lineTo(0, -16); g.lineTo(-5, -19); }); }
    if (this.item === 'flag') { g.rotate((2.05 - this.j.hr) * .6 + .1); S('#6d4a33', r(-1, -25, 2, 31)); const w = i => sin(t * 9 - i * 1.5) * 2.4;
      S('#3f8f4f', () => { g.moveTo(1, -25); for (let i = 1; i < 6; i++) g.lineTo(1 + i * 4.2, -25 + w(i)); for (let i = 5; i >= 0; i--) g.lineTo(1 + i * 4.2, -11 + w(i) * .9); }); }
    if (this.item === 'lantern') { g.rotate(clamp(this.swing * .05, -.5, .5) + sin(t * 1.9) * .1); g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.arc(0, 6, 5.5, PI, 0); g.stroke(); S('#7a5535', r(-4, 5, 8, 3)); S('#ffdf83', r(-4.6, 8, 9.2, 9)); S('#7a5535', r(-5.6, 17, 11.2, 3.4)); const m = g.getTransform(); this.lamp = [m.a * 0 + m.c * 12 + m.e, m.b * 0 + m.d * 12 + m.f]; }
    g.restore();
  }
  draw(g, x, y, size, t, wind = 0) {
    const j = this.j, u = size / 100, f = Math.sign(this.face || 1) * Math.max(.18, Math.abs(this.face)); this.lamp = null;
    g.save(); g.translate(x, y - this.lift * u); g.scale(u * f, u);
    const hip = -j.hip, sh = 27, sx = sin(j.lean) * sh, sy = hip - Math.cos(j.lean) * sh;
    const tilt = j.lean * .4 + j.head; this.hx0 = sin(j.lean) * 28 + sin(tilt) * 14; this.hy0 = hip - Math.cos(j.lean) * 28 - Math.cos(tilt) * 14;   // middle of the head
    const far = this.arm(g, j.fr, j.ff, HOOD2, sx - 4, sy + 2.5, false); if (this.item === 'toolbox') this.prop(g, far[0], far[1], t);
    this.leg(g, j.bx, j.by, LEG2, -3, hip); this.leg(g, j.ax, j.ay, LEG, 3, hip);
    g.save(); g.translate(0, hip); g.rotate(j.lean);
    this.shape(g, '#6b452f', () => g.roundRect(-17, -27, 11, 21, 4.5), 1);
    this.shape(g, HOOD, () => { g.moveTo(-9, 4); g.quadraticCurveTo(-11.5, -12, -8.5, -26); g.quadraticCurveTo(0, -32, 8.5, -26); g.quadraticCurveTo(11.5, -12, 9.5, 4); g.quadraticCurveTo(0, 6.5, -9, 4); });
    g.strokeStyle = INK; g.lineWidth = .9; g.beginPath(); g.moveTo(-9.6, .6); g.quadraticCurveTo(0, 3, 9.8, .6); g.moveTo(2, -7); g.lineTo(6.5, -3.4); g.stroke(); g.strokeStyle = '#6b452f'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-5, -27); g.quadraticCurveTo(-2.6, -15, -7.8, -6); g.stroke();
    const w = clamp(-(this.v.hip || 0) * .05 + (this.v.lean || 0) * 3 - wind * 6 + sin(t * 2.3) * 1.2, -10, 10);        // scarf tail trails behind
    this.shape(g, MUST, () => { g.moveTo(1, -27); g.quadraticCurveTo(1 + w * .3, -19, w * .8 + 1, -10); g.lineTo(w * .8 + 7, -11); g.quadraticCurveTo(7 + w * .3, -19, 7, -27); });
    g.restore();
    const near = this.arm(g, j.hr, j.hf, HOOD, sx + 4, sy + 3, true); if (!/toolbox|headset/.test(this.item)) this.prop(g, near[0], near[1], t);
    g.save(); g.translate(0, hip); g.rotate(j.lean);                   // the head comes last, so no arm ever covers the face
    g.translate(0, -28); g.rotate(j.head - j.lean * .6); const h = this.heads[this.happy ? 1 : 0];
    if (h && h.complete && h.naturalWidth) { g.save(); if (this.happy) g.scale(-1, 1); g.drawImage(h, -14.6, -28.5, 29.2, 32); g.restore(); }   // the laughing head was painted facing left
    if (this.item === 'headset') { g.lineCap = 'round'; for (const [w, c] of [[4, INK], [2, '#e8e2d2']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(-1, -15, 13.8, PI * .98, PI * 1.62); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-11, -9); g.quadraticCurveTo(-5, -1, 5, -4); g.stroke(); this.shape(g, '#b93b31', () => g.roundRect(-15, -16, 6.5, 10, 3), 1); this.shape(g, INK, () => g.arc(6, -4.2, 1.5, 0, 7)); }
    g.rotate(-j.head * .6); this.shape(g, MUST, () => g.roundRect(-9.4, -3.4, 18.8, 7.4, 3.7), 1); g.strokeStyle = '#a87a2a'; g.lineWidth = .9; g.beginPath(); g.moveTo(-6, 1); g.quadraticCurveTo(0, 2.6, 6, .4); g.stroke();
    g.restore();
    g.restore();
  }
}
window.Walker = Walker;
})();
