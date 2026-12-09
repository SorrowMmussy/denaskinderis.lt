/* The traveller: a jointed puppet, 100 units tall, feet at (0, 0), facing right.

   Every joint chases its target on its own spring. That is why a move never snaps from pose to pose:
   the hips arrive first, the arms overlap and follow through, the head settles last.
   This file knows how his body works. Where he goes is decided in journey.js. */

import { ACTS, crouching, inTheAir, REST, walking } from './acts.js';
import { drawFace } from './face.js';
import { approach, clamp, TAU } from './maths.js';

const INK = '#34201d';
const HOODIE = '#63605d';
const HOODIE_FAR = '#4b4947';
const TROUSERS = '#333b41';
const TROUSERS_FAR = '#262d32';
const BOOT = '#8c5a35';
const SKIN = '#f3bd9d';                // the same skin as in face.js
const BACKPACK = '#6b452f';

const UPPER_ARM = 17;
const FOREARM = 16.5;
const THIGH = 19;
const SHIN = 18;

/* [stiffness, damping] per joint. Hips are quick, arms are loose, feet are nearly rigid. */
const SPRING = {
  hip: [260, 24], lean: [150, 16], head: [110, 13],
  nearRaise: [125, 15], nearFold: [150, 16],
  farRaise: [105, 14], farFold: [130, 15],
  nearFootX: [900, 58], nearFootY: [900, 58],
  farFootX: [900, 58], farFootY: [900, 58],
};

/* A shoulder cannot swing far behind the back and an elbow cannot bend the wrong way. */
const LIMIT = {
  nearRaise: [-0.9, 3.1], farRaise: [-0.9, 3.8],
  nearFold: [0.04, 2.4], farFold: [0.04, 2.4],
};

/* A limb made of two bones: given both ends, find the middle joint. `side` picks which way it folds. */
function solveBend(startX, startY, endX, endY, firstBone, secondBone, side) {
  const dx = endX - startX;
  const dy = endY - startY;
  const reach = clamp(Math.hypot(dx, dy), 0.01, firstBone + secondBone - 0.05);
  const direction = Math.atan2(dy, dx);
  const corner = Math.acos(clamp((firstBone ** 2 + reach ** 2 - secondBone ** 2) / (2 * firstBone * reach), -1, 1));
  return {
    midX: startX + Math.cos(direction + corner * side) * firstBone,
    midY: startY + Math.sin(direction + corner * side) * firstBone,
    endX: startX + Math.cos(direction) * reach,
    endY: startY + Math.sin(direction) * reach,
  };
}

export class Traveller {
  constructor() {
    this.joints = { ...REST };
    this.speeds = {};
    this.facing = 1;          // 1 looks right, -1 looks left; he turns through the values in between
    this.faceTowards = 1;
    this.face = { look: 0, blink: 0, mouth: 0, happy: false, headset: false };
    this.lookTowards = 0;
    this.talkLeft = 0;        // seconds his mouth still has to move for the line he has just begun
    this.said = '';
    this.clock = 0;
    this.actSeconds = 0;
    this.act = null;
    this.hand = { x: 0, y: 0 };   // where his near hand ended up on the stage: for things he holds
  }

  /* Tell him what to be doing, then let the springs take him there.
     goal is one of: { walk: distance, running }, { air: 0..1, armsUp }, { crouch: 0..1 }, { act: name }.
     Any goal may add `facing` (1 or -1), `says` (the words in his bubble: his mouth moves for a while when
     they change) and `still` (jump straight to the pose: for reduced motion). */
  pose(goal, seconds) {
    if (goal.act !== this.act) {
      this.act = goal.act ?? null;
      this.actSeconds = 0;
    }
    this.actSeconds += seconds;
    this.clock += seconds;

    let wanted;
    if (goal.walk !== undefined) wanted = walking(goal.walk, goal.running);
    else if (goal.air !== undefined) wanted = inTheAir(goal.air, goal.armsUp);
    else if (goal.crouch) wanted = crouching(goal.crouch);
    else wanted = ACTS[goal.act ?? 'idle'](goal.still ? 1 : this.actSeconds);

    this.faceTowards = goal.facing ?? 1;
    this.lookTowards = goal.walk !== undefined ? this.faceTowards * 0.9 : wanted.look ?? 0;
    this.moveFace(goal, wanted, seconds);
    const target = { ...REST, ...wanted };

    if (goal.still) {
      for (const name in SPRING) {
        this.joints[name] = target[name];
        this.speeds[name] = 0;
      }
      this.facing = this.faceTowards;
      return;
    }

    // Springs go unstable when a step is too long, so a slow frame is cut into steps of 8 ms or less.
    const steps = Math.max(1, Math.ceil(seconds / 0.008));
    const step = seconds / steps;
    for (let i = 0; i < steps; i++) {
      for (const name in SPRING) {
        const [stiffness, damping] = SPRING[name];
        const speed = this.speeds[name] ?? 0;
        const pull = (target[name] - this.joints[name]) * stiffness - speed * damping;
        this.speeds[name] = speed + pull * step;
        this.joints[name] += this.speeds[name] * step;

        const limit = LIMIT[name];
        if (limit && (this.joints[name] < limit[0] || this.joints[name] > limit[1])) {
          this.joints[name] = clamp(this.joints[name], limit[0], limit[1]);
          this.speeds[name] = 0;
        }
      }
      this.facing += clamp(this.faceTowards - this.facing, -step * 11, step * 11);
    }
  }

  /* Eyes, mouth and brows. His mouth moves for about as long as the line would take to say, then rests. */
  moveFace(goal, wanted, seconds) {
    const face = this.face;
    face.happy = Boolean(wanted.happy);
    face.headset = Boolean(wanted.headset);
    if (goal.still) {
      Object.assign(face, { look: this.lookTowards, blink: 0, mouth: 0 });
      return;
    }
    const says = goal.says ?? '';
    if (says !== this.said) {
      this.said = says;
      this.talkLeft = says ? clamp(0.5 + says.length * 0.045, 0.9, 3.2) : 0;
    }
    this.talkLeft -= seconds;
    const syllable = Math.abs(Math.sin(this.clock * 10.5)) * (0.6 + 0.4 * Math.sin(this.clock * 3.3 + 1));
    face.mouth = approach(face.mouth, this.talkLeft > 0 ? 0.2 + 0.8 * syllable : 0, 30, seconds);
    face.look = approach(face.look, this.lookTowards, 9, seconds);
    face.blink = this.clock % 3.7 < 0.12 ? 1 : 0;
  }

  /* Draw him with his feet at (x, y), `size` pixels tall. */
  draw(ctx, x, y, size) {
    const joints = this.joints;
    const unit = size / 100;
    // Turning squeezes him flat and opens him out the other way. Never thinner than a fifth, or he vanishes.
    const turn = Math.sign(this.facing || 1) * Math.max(0.18, Math.abs(this.facing));

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(unit * turn, unit);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const hipY = -joints.hip;
    const shoulderX = Math.sin(joints.lean) * 27;
    const shoulderY = hipY - Math.cos(joints.lean) * 27;
    const headTilt = joints.lean * 0.4 + joints.head;
    // The middle of his head: hands are kept out of this circle.
    this.headX = Math.sin(joints.lean) * 28 + Math.sin(headTilt) * 16;
    this.headY = hipY - Math.cos(joints.lean) * 28 - Math.cos(headTilt) * 16;

    this.drawArm(ctx, joints.farRaise, joints.farFold, HOODIE_FAR, shoulderX - 4, shoulderY + 2.5, true);
    this.drawLeg(ctx, joints.farFootX, joints.farFootY, TROUSERS_FAR, -3, hipY);
    this.drawLeg(ctx, joints.nearFootX, joints.nearFootY, TROUSERS, 3, hipY);
    this.drawBody(ctx, hipY, joints.lean);
    const hand = this.drawArm(ctx, joints.nearRaise, joints.nearFold, HOODIE, shoulderX + 4, shoulderY + 3, false);
    this.drawHead(ctx, hipY, joints.lean, joints.head, turn);   // last, so nothing ever covers his face

    ctx.restore();
    this.hand.x = x + hand.x * unit * turn;
    this.hand.y = y + hand.y * unit;
  }

  drawBody(ctx, hipY, lean) {
    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(lean);

    fillAndOutline(ctx, BACKPACK, () => ctx.roundRect(-17, -27, 11, 21, 4.5));

    fillAndOutline(ctx, HOODIE, () => {
      ctx.moveTo(-9, 4);
      ctx.quadraticCurveTo(-11.5, -12, -8.5, -26);
      ctx.quadraticCurveTo(0, -32, 8.5, -26);
      ctx.quadraticCurveTo(11.5, -12, 9.5, 4);
      ctx.quadraticCurveTo(0, 6.5, -9, 4);
    });

    // hem and pocket
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-9.6, 0.6);
    ctx.quadraticCurveTo(0, 3, 9.8, 0.6);
    ctx.moveTo(2, -7);
    ctx.lineTo(6.5, -3.4);
    ctx.stroke();

    // backpack strap
    ctx.strokeStyle = BACKPACK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-5, -27);
    ctx.quadraticCurveTo(-2.6, -15, -7.8, -6);
    ctx.stroke();

    // the hood, lying round his neck
    fillAndOutline(ctx, HOODIE_FAR, () => {
      ctx.moveTo(-11, -24);
      ctx.quadraticCurveTo(-13, -31, -6, -32);
      ctx.lineTo(6, -32);
      ctx.quadraticCurveTo(13, -31, 11, -24);
      ctx.quadraticCurveTo(0, -18, -11, -24);
    });

    // drawstrings
    ctx.strokeStyle = '#d8d3c6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, -21);
    ctx.lineTo(0.5, -14);
    ctx.moveTo(6, -22);
    ctx.lineTo(6.5, -15);
    ctx.stroke();

    ctx.restore();
  }

  drawHead(ctx, hipY, lean, nod, turn) {
    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(lean);
    ctx.translate(0, -28);
    ctx.rotate(nod - lean * 0.6);
    // Walking left, his whole body is drawn mirrored. Mirror the glance back, or he would look behind him.
    drawFace(ctx, { ...this.face, look: this.face.look * Math.sign(turn) });
    ctx.restore();
  }

  drawArm(ctx, raise, fold, colour, shoulderX, shoulderY, isFarArm) {
    const arm = this.reach(raise, fold, shoulderX, shoulderY);
    strokeLimb(ctx, [shoulderX, shoulderY, arm.elbowX, arm.elbowY, arm.handX, arm.handY], 7.2, colour);

    if (isFarArm) {
      // a red wristband, so the two arms are easy to tell apart when they cross
      const dx = arm.handX - arm.elbowX;
      const dy = arm.handY - arm.elbowY;
      const length = Math.hypot(dx, dy) || 1;
      const alongX = (dx / length) * 2;
      const alongY = (dy / length) * 2;
      const acrossX = (-dy / length) * 3.4;
      const acrossY = (dx / length) * 3.4;
      ctx.strokeStyle = '#e0532f';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(arm.handX + acrossX - alongX, arm.handY + acrossY - alongY);
      ctx.lineTo(arm.handX - acrossX - alongX, arm.handY - acrossY - alongY);
      ctx.stroke();
    }

    const handX = arm.handX + (arm.handX - arm.elbowX) * 0.13;
    const handY = arm.handY + (arm.handY - arm.elbowY) * 0.13;
    fillAndOutline(ctx, SKIN, () => ctx.arc(handX, handY, 3.7, 0, TAU));
    return { x: handX, y: handY };
  }

  /* Where the elbow and hand end up. If the hand would land on his face, the elbow opens a little instead. */
  reach(raise, fold, shoulderX, shoulderY) {
    const elbowX = shoulderX + Math.sin(raise) * UPPER_ARM;
    const elbowY = shoulderY + Math.cos(raise) * UPPER_ARM;
    let handX = 0;
    let handY = 0;
    for (let tries = 0; tries < 40; tries++) {
      handX = elbowX + Math.sin(raise + fold) * FOREARM;
      handY = elbowY + Math.cos(raise + fold) * FOREARM;
      const clearOfFace = Math.hypot((handX - this.headX) / 17, (handY - this.headY) / 17.5) >= 1;
      if (clearOfFace || fold <= 0.05) break;
      fold = Math.max(0.04, fold - 0.05);
    }
    return { elbowX, elbowY, handX, handY };
  }

  drawLeg(ctx, footX, footY, colour, hipX, hipY) {
    const leg = solveBend(hipX, hipY, footX, -footY - 5, THIGH, SHIN, -1);
    strokeLimb(ctx, [hipX, hipY, leg.midX, leg.midY, leg.endX, leg.endY], 8.2, colour);

    ctx.save();
    ctx.translate(leg.endX, leg.endY);
    ctx.rotate(footY > 1 ? Math.min(0.5, footY * 0.035) : 0);   // a lifted foot points its toe down
    fillAndOutline(ctx, BOOT, () => {
      ctx.moveTo(-4.4, -4);
      ctx.lineTo(4, -4);
      ctx.lineTo(4.6, 0.2);
      ctx.quadraticCurveTo(10.5, 0.6, 10.4, 5);
      ctx.lineTo(-4.8, 5);
      ctx.closePath();
    });
    ctx.restore();
  }
}

/* A thick line with a thinner coloured one on top reads as an outlined limb. */
function strokeLimb(ctx, points, width, colour) {
  for (const [lineWidth, lineColour] of [[width + 2.6, INK], [width, colour]]) {
    ctx.strokeStyle = lineColour;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  }
}

function fillAndOutline(ctx, colour, shape) {
  ctx.beginPath();
  shape();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.35;
  ctx.stroke();
}
