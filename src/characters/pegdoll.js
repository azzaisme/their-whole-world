// Peg-doll characters built from simple shapes. Readable through silhouette and posture,
// faces at most two dots. Age is scale and proportion; signature colour and hair shape stay for life.
// Every motion is a scripted tween on these pivots: no animation files.

import { Entity, Color, Vec3, Quat, Mat4 } from 'playcanvas';
import { prim, node, mat } from '../world/build.js';
import { PALETTE } from '../look.js';
import { damp } from '../util.js';

const EYE = new Color(0.12, 0.08, 0.06);

/**
 * An adult or child figure.
 * opts: height (metres, adult ~1.15), skin, top, bottom, hair, hairStyle ('bun' | 'short' | 'bob'), scarf (signature colour or null)
 */
export function createFigure(app, opts = {}) {
    const o = {
        height: 1.15,
        skin: PALETTE.skin[0],
        top: PALETTE.parentTop,
        bottom: new Color(0.3, 0.28, 0.32),
        hair: PALETTE.parentHair,
        hairStyle: 'bun',
        scarf: null,
        ...opts
    };
    const s = o.height / 1.15; // proportions are tuned at adult height 1.15

    const root = new Entity('figure');
    app.root.addChild(root);

    // The body pivot sways and leans; the root only moves and turns.
    const body = node(root, 'body');
    const hips = node(body, 'hips', [0, 0.36 * s, 0]);

    // Legs as one rounded peg, slightly split by a darker seam.
    prim(hips, 'cylinder', { name: 'legs', pos: [0, -0.18 * s, 0], scale: [0.3 * s, 0.36 * s, 0.24 * s], color: o.bottom });
    prim(hips, 'sphere', { name: 'feet', pos: [0, -0.35 * s, 0.03 * s], scale: [0.3 * s, 0.07 * s, 0.3 * s], color: new Color(0.2, 0.16, 0.14) });

    const chest = node(hips, 'chest', [0, 0.02 * s, 0]);
    prim(chest, 'capsule', { name: 'torso', pos: [0, 0.22 * s, 0], scale: [0.34 * s, 0.25 * s, 0.27 * s], color: o.top }); // capsule primitives are 2 units tall: scale y = height / 2

    const neck = node(chest, 'neck', [0, 0.47 * s, 0]);
    const head = node(neck, 'head', [0, 0.13 * s, 0]);
    prim(head, 'sphere', { name: 'face', scale: [0.25 * s, 0.27 * s, 0.25 * s], color: o.skin });
    const eyes = [-1, 1].map(side => prim(head, 'sphere', { name: 'eye', pos: [side * 0.05 * s, 0.01 * s, 0.115 * s], scale: [0.028 * s, 0.034 * s, 0.02 * s], color: EYE, shadows: false }));
    buildHair(head, o.hairStyle, o.hair, s);

    if (o.scarf) {
        prim(neck, 'cylinder', { name: 'scarf', pos: [0, -0.02 * s, 0], scale: [0.24 * s, 0.07 * s, 0.22 * s], color: o.scarf });
    }

    // Arms: a pivot at each shoulder, the arm hangs down -y, a hand at its end.
    const arms = {};
    for (const side of ['left', 'right']) {
        const x = (side === 'left' ? 1 : -1) * 0.19 * s;
        const shoulder = node(chest, `shoulder-${side}`, [x, 0.4 * s, 0]);
        prim(shoulder, 'capsule', { name: 'arm', pos: [0, -0.2 * s, 0], scale: [0.09 * s, 0.22 * s, 0.09 * s], color: o.top });
        const hand = node(shoulder, 'hand', [0, -0.42 * s, 0]);
        prim(hand, 'sphere', { scale: [0.08 * s, 0.08 * s, 0.08 * s], color: o.skin });
        arms[side] = { shoulder, hand };
    }

    return new Figure(root, { body, hips, chest, neck, head, eyes, arms, scale: s });
}

function buildHair(head, style, color, s) {
    const m = mat(color, { gloss: 0.35 });
    // A cap over the back and top of the head, shared by every style.
    prim(head, 'sphere', { name: 'hair', pos: [0, 0.035 * s, -0.025 * s], scale: [0.27 * s, 0.26 * s, 0.26 * s], material: m });
    if (style === 'bun') {
        prim(head, 'sphere', { name: 'bun', pos: [0, 0.12 * s, -0.12 * s], scale: [0.12 * s, 0.12 * s, 0.12 * s], material: m });
    } else if (style === 'bob') {
        prim(head, 'cylinder', { name: 'bob', pos: [0, -0.02 * s, -0.02 * s], scale: [0.29 * s, 0.16 * s, 0.27 * s], material: m });
    } else if (style === 'tuft') {
        prim(head, 'sphere', { name: 'tuft', pos: [0.02 * s, 0.14 * s, 0.02 * s], rot: [0, 0, -20], scale: [0.06 * s, 0.09 * s, 0.05 * s], material: m });
    }
}

/**
 * Pose control. Arm poses are Euler angles at the shoulder (x = forward swing, z = out to the side).
 * Poses blend toward targets every frame, so any authored moment can say "put your hand here" and it eases there.
 */
export class Figure {
    constructor(root, parts) {
        this.root = root;
        this.parts = parts;
        this.pose = {
            left: new Vec3(0, 0, 4),
            right: new Vec3(0, 0, -4),
            lean: 0, // forward lean of the chest, degrees
            sway: 0, // side to side, degrees
            headTilt: 0,
            headTurn: 0,
            bob: 0
        };
        this.target = structuredCloneish(this.pose);
        this.rate = 6;
        this.blinkTimer = 2 + Math.random() * 3;
        this.eyesClosed = 0; // 0 open, 1 closed (sleeping)
        this.eyesClosedTarget = 0;
        this.aim = { left: null, right: null }; // world positions a hand reaches for, or null
    }

    /** Reach a hand toward a world position (a function returning Vec3), or null to go back to the pose. */
    reachFor(side, getTarget) {
        this.aim[side] = getTarget;
    }

    setArm(side, x, z = side === 'left' ? 4 : -4, y = 0) {
        this.target[side].set(x, y, z);
    }

    update(dt) {
        const p = this.pose, t = this.target, r = this.rate;
        for (const side of ['left', 'right']) {
            const shoulder = this.parts.arms[side].shoulder;
            if (this.aim[side]) {
                // Point the arm (which hangs along -y) at the target, in the chest's local space.
                const target = this.aim[side]();
                _inv.copy(this.parts.chest.getWorldTransform()).invert();
                _inv.transformPoint(target, _local);
                _local.sub(shoulder.getLocalPosition()).normalize();
                _q.copy(fromTo(DOWN, _local));
                _cur.copy(shoulder.getLocalRotation());
                _cur.slerp(_cur, _q, 1 - Math.exp(-r * dt));
                shoulder.setLocalRotation(_cur);
                const e = _cur.getEulerAngles();
                p[side].set(e.x, e.y, e.z);
            } else {
                p[side].x = damp(p[side].x, t[side].x, r, dt);
                p[side].y = damp(p[side].y, t[side].y, r, dt);
                p[side].z = damp(p[side].z, t[side].z, r, dt);
                shoulder.setLocalEulerAngles(p[side].x, p[side].y, p[side].z);
            }
        }
        for (const k of ['lean', 'sway', 'headTilt', 'headTurn', 'bob']) p[k] = damp(p[k], t[k], r, dt);
        this.parts.body.setLocalPosition(0, p.bob, 0);
        this.parts.body.setLocalEulerAngles(0, 0, p.sway);
        this.parts.chest.setLocalEulerAngles(p.lean, 0, 0);
        this.parts.head.setLocalEulerAngles(p.headTilt, p.headTurn, 0);

        // Blinking, and closing the eyes to sleep.
        this.blinkTimer -= dt;
        let blink = 0;
        if (this.blinkTimer < 0.12) blink = 1;
        if (this.blinkTimer < 0) this.blinkTimer = 2.5 + Math.random() * 4;
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 2, dt);
        const open = 1 - Math.max(blink, this.eyesClosed) * 0.85;
        for (const e of this.parts.eyes) {
            const sc = e.getLocalScale();
            e.setLocalScale(sc.x, 0.034 * this.parts.scale * open, sc.z);
        }
    }
}

const DOWN = new Vec3(0, -1, 0);
const UP = new Vec3(0, 1, 0);
const _inv = new Mat4(), _local = new Vec3(), _q = new Quat(), _cur = new Quat(), _axis = new Vec3();

/** The shortest rotation taking unit vector a onto unit vector b. */
function fromTo(a, b) {
    const d = Math.min(1, Math.max(-1, a.dot(b)));
    _axis.cross(a, b);
    if (_axis.lengthSq() < 1e-8) _axis.set(1, 0, 0);
    _axis.normalize();
    return new Quat().setFromAxisAngle(_axis, (Math.acos(d) * 180) / Math.PI);
}

function structuredCloneish(pose) {
    return {
        left: pose.left.clone(),
        right: pose.right.clone(),
        lean: pose.lean,
        sway: pose.sway,
        headTilt: pose.headTilt,
        headTurn: pose.headTurn,
        bob: pose.bob
    };
}

/**
 * The newborn: swaddled in the child's signature yellow, a round head, one tiny hand that reaches out.
 * Built lying along its local x axis so it sits across a parent's arms.
 */
export function createNewborn(app, { skin = PALETTE.skin[0], hair = PALETTE.childHair } = {}) {
    const root = new Entity('newborn');
    app.root.addChild(root);
    const body = node(root, 'body');
    prim(body, 'capsule', { name: 'swaddle', rot: [0, 0, 90], scale: [0.2, 0.19, 0.18], color: PALETTE.childSignature });
    prim(body, 'sphere', { name: 'swaddle-fold', pos: [0.06, 0.04, 0.02], scale: [0.16, 0.1, 0.15], color: new Color(1.0, 0.86, 0.42) });
    const head = node(body, 'head', [-0.2, 0.04, 0]);
    prim(head, 'sphere', { name: 'face', scale: [0.15, 0.15, 0.15], color: skin });
    prim(head, 'sphere', { name: 'hair', pos: [-0.03, 0.035, -0.035], scale: [0.11, 0.08, 0.1], material: mat(hair, { gloss: 0.35 }) });
    const eyes = [-1, 1].map(side => prim(head, 'sphere', { name: 'eye', pos: [0.025, 0.0, 0.07 + side * 0.0], rot: [0, side * 25, 0], scale: [0.014, 0.018, 0.012], color: EYE, shadows: false }));
    eyes[0].setLocalPosition(0.035, 0.01, 0.065);
    eyes[1].setLocalPosition(-0.01, 0.01, 0.07);

    // The hand that grabs a finger. Its pivot sits at the shoulder under the swaddle.
    const shoulder = node(body, 'shoulder', [-0.08, 0.05, 0.06]);
    const arm = node(shoulder, 'arm');
    prim(arm, 'capsule', { pos: [0, 0.08, 0], scale: [0.05, 0.085, 0.05], color: PALETTE.childSignature });
    const hand = node(arm, 'hand', [0, 0.17, 0]);
    const handMesh = prim(hand, 'sphere', { scale: [0.06, 0.06, 0.06], color: skin });

    return new Newborn(root, { body, head, eyes, shoulder, arm, hand, handMesh });
}

export class Newborn {
    constructor(root, parts) {
        this.root = root;
        this.parts = parts;
        this.reach = 0; // 0 tucked in, 1 reaching up
        this.reachTarget = 0;
        this.grip = 0; // 0 open hand, 1 holding a finger
        this.gripTarget = 0;
        this.restless = 0.6; // wriggling before they settle
        this.restlessTarget = 0.6;
        this.eyesClosed = 0;
        this.eyesClosedTarget = 0;
        this.reachTo = null; // a function returning the world position the hand reaches for
        this.t = Math.random() * 10;
        this._armQ = new Quat();
    }

    update(dt) {
        this.t += dt;
        this.reach = damp(this.reach, this.reachTarget, 5, dt);
        this.grip = damp(this.grip, this.gripTarget, 8, dt);
        this.restless = damp(this.restless, this.restlessTarget, 1.5, dt);
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 1.2, dt);

        const w = this.restless;
        // Wriggle: the body rolls a little, the head turns, the free hand waves while reaching.
        this.parts.body.setLocalEulerAngles(Math.sin(this.t * 2.3) * 6 * w, 0, Math.sin(this.t * 1.7) * 4 * w);
        this.parts.head.setLocalEulerAngles(0, Math.sin(this.t * 1.3) * 12 * w, Math.sin(this.t * 0.9) * 6 * w);
        const wave = Math.sin(this.t * 6) * 14 * w * this.reach * (1 - this.grip);
        // Tucked: the arm lies along the swaddle. Reaching: it points at the target (the parent's hand).
        _q.setFromEulerAngles(0, 0, 80);
        if (this.reachTo) {
            _inv.copy(this.parts.shoulder.getWorldTransform()).invert();
            _inv.transformPoint(this.reachTo(), _local);
            _local.normalize();
            _cur.copy(fromTo(UP, _local));
            _q.slerp(_q, _cur, this.reach);
        }
        _cur.setFromEulerAngles(wave, 0, wave * 0.5);
        _q.mul(_cur);
        this.parts.arm.setLocalRotation(_q);
        const g = 1 - this.grip * 0.3;
        this.parts.handMesh.setLocalScale(0.06 * g, 0.06, 0.06 * g);

        const open = 1 - this.eyesClosed * 0.9;
        for (const e of this.parts.eyes) e.setLocalScale(0.014, 0.018 * open, 0.012);
    }
}
