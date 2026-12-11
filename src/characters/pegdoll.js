// Peg-doll characters built from simple shapes. Readable through silhouette and posture,
// faces at most two dots. Age is scale and proportion; signature colour and hair shape stay for life.
// Every motion is a scripted tween on these pivots: no animation files.

import { Entity, Color, Vec3, Quat, Mat4 } from 'playcanvas';
import { prim, node, mat } from '../world/build.js';
import { PALETTE } from '../look.js';
import { damp, lerp } from '../util.js';

const EYE = new Color(0.12, 0.08, 0.06);
const GREY = new Color(0.78, 0.77, 0.75);

/**
 * A figure of any age.
 * opts: height (metres; adult 1.15), headScale (bigger heads read younger), skin, top, bottom,
 *       hair, hairStyle ('bun' | 'short' | 'bob' | 'tuft' | 'crop'), scarf (signature colour or null)
 */
export function createFigure(app, opts = {}) {
    const o = {
        height: 1.15,
        headScale: 1,
        skin: PALETTE.skin[0],
        top: PALETTE.parentTop,
        bottom: new Color(0.3, 0.28, 0.32),
        hair: PALETTE.parentHair,
        hairStyle: 'bun',
        scarf: null,
        name: 'figure',
        ...opts
    };
    const s = o.height / 1.15; // proportions are tuned at adult height 1.15
    const hs = o.headScale;
    // Children have shorter legs relative to their body.
    const legLen = 0.36 * s * (hs > 1 ? 1 / Math.sqrt(hs) : 1);

    const root = new Entity(o.name);
    app.root.addChild(root);

    // body: bobs, sways and pitches (crawling, reclining). The root only moves and turns.
    const body = node(root, 'body');
    const hips = node(body, 'hips', [0, legLen, 0]);

    // Legs: thigh and shin as one rounded peg each, bending at the knee to sit or kneel.
    const legPivot = node(hips, 'legs');
    prim(legPivot, 'cylinder', { name: 'thigh', pos: [0, -legLen * 0.25, 0], scale: [0.3 * s, legLen * 0.5, 0.24 * s], color: o.bottom });
    const knee = node(legPivot, 'knee', [0, -legLen * 0.5, 0]);
    prim(knee, 'cylinder', { name: 'shin', pos: [0, -legLen * 0.25, 0], scale: [0.29 * s, legLen * 0.5, 0.23 * s], color: o.bottom });
    prim(knee, 'sphere', { name: 'feet', pos: [0, -legLen * 0.48, 0.03 * s], scale: [0.3 * s, 0.07 * s, 0.3 * s], color: new Color(0.2, 0.16, 0.14) });

    const chest = node(hips, 'chest', [0, 0.02 * s, 0]);
    prim(chest, 'capsule', { name: 'torso', pos: [0, 0.22 * s, 0], scale: [0.34 * s, 0.25 * s, 0.27 * s], color: o.top }); // capsules are 2 units tall: scale y = height / 2

    const neck = node(chest, 'neck', [0, 0.47 * s, 0]);
    const head = node(neck, 'head', [0, 0.13 * s * hs, 0]);
    head.setLocalScale(hs, hs, hs);
    prim(head, 'sphere', { name: 'face', scale: [0.25 * s, 0.27 * s, 0.25 * s], color: o.skin });
    const eyes = [-1, 1].map(side => prim(head, 'sphere', { name: 'eye', pos: [side * 0.05 * s, 0.01 * s, 0.115 * s], scale: [0.028 * s, 0.034 * s, 0.02 * s], color: EYE, shadows: false }));
    const hair = buildHair(head, o.hairStyle, o.hair, s);

    if (o.scarf) {
        prim(neck, 'cylinder', { name: 'scarf', pos: [0, -0.02 * s, 0], scale: [0.24 * s, 0.07 * s, 0.22 * s], color: o.scarf });
        prim(neck, 'box', { name: 'scarf-tail', pos: [0.06 * s, -0.09 * s, 0.1 * s], rot: [10, 0, -8], scale: [0.06 * s, 0.14 * s, 0.03 * s], color: o.scarf });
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

    return new Figure(root, { body, hips, legPivot, knee, chest, neck, head, eyes, hair, arms, scale: s, legLen, opts: o });
}

function buildHair(head, style, color, s) {
    const m = mat(color, { gloss: 0.35 });
    const parts = [];
    // A cap over the back and top of the head, shared by every style.
    parts.push(prim(head, 'sphere', { name: 'hair', pos: [0, 0.035 * s, -0.025 * s], scale: [0.27 * s, 0.26 * s, 0.26 * s], material: m }));
    if (style === 'bun') {
        parts.push(prim(head, 'sphere', { name: 'bun', pos: [0, 0.12 * s, -0.12 * s], scale: [0.12 * s, 0.12 * s, 0.12 * s], material: m }));
    } else if (style === 'bob') {
        parts.push(prim(head, 'cylinder', { name: 'bob', pos: [0, -0.02 * s, -0.02 * s], scale: [0.29 * s, 0.16 * s, 0.27 * s], material: m }));
    } else if (style === 'tuft') {
        parts.push(prim(head, 'sphere', { name: 'tuft', pos: [0.02 * s, 0.14 * s, 0.02 * s], rot: [0, 0, -20], scale: [0.07 * s, 0.1 * s, 0.06 * s], material: m }));
    } else if (style === 'crop') {
        parts.push(prim(head, 'sphere', { name: 'crop', pos: [0, 0.07 * s, 0.01 * s], scale: [0.26 * s, 0.16 * s, 0.25 * s], material: m }));
    }
    return parts;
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

const POSE_KEYS = ['lean', 'sway', 'headTilt', 'headTurn', 'bob', 'sit', 'seatHeight', 'pitch', 'kneel'];

/**
 * Pose control. Arm poses are Euler angles at the shoulder (x = forward swing, negative is forward;
 * z = sideways). Poses blend toward targets every frame, so a moment can say "put your hand here"
 * and it eases there.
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
            headTilt: 0, // nod down (+)
            headTurn: 0, // turn left (+)
            bob: 0, // vertical offset
            sit: 0, // 0 standing .. 1 seated on seatHeight
            seatHeight: 0.45,
            pitch: 0, // whole-body tilt forward (+) or back (-), for crawling and reclining
            kneel: 0 // 0 .. 1 knees bent under (crawling)
        };
        this.target = {
            left: this.pose.left.clone(),
            right: this.pose.right.clone()
        };
        for (const k of POSE_KEYS) this.target[k] = this.pose[k];
        this.rate = 6;
        this.blinkTimer = 2 + Math.random() * 3;
        this.eyesClosed = 0;
        this.eyesClosedTarget = 0;
        this.aim = { left: null, right: null }; // functions returning world positions a hand reaches for
        this.waving = null; // 'left' | 'right' | null
        this.lookTarget = null; // function returning a world position the head turns toward
        this._t = Math.random() * 10;
        this._hairColor = parts.opts.hair.clone();
    }

    get scale() {
        return this.parts.scale;
    }

    setArm(side, x, z = side === 'left' ? 4 : -4, y = 0) {
        this.target[side].set(x, y, z);
        this.aim[side] = null;
    }

    armsDown() {
        this.setArm('left', 0, 4);
        this.setArm('right', 0, -4);
    }

    /** Reach a hand toward a world position (a function returning Vec3), or null to go back to the pose. */
    reachFor(side, getTarget) {
        this.aim[side] = getTarget;
    }

    /** Both arms forward and in: a hug. */
    hugPose() {
        this.setArm('left', -80, -40);
        this.setArm('right', -80, 40);
        this.target.lean = 8;
    }

    wave(side = 'right') {
        this.waving = side;
    }

    stopWave() {
        if (this.waving) this.setArm(this.waving, 0, this.waving === 'left' ? 4 : -4);
        this.waving = null;
    }

    standPose() {
        this.target.sit = 0;
        this.target.pitch = 0;
        this.target.kneel = 0;
        this.target.lean = 0;
        this.target.headTilt = 0;
    }

    sitPose(seatHeight = 0.45) {
        this.target.sit = 1;
        this.target.seatHeight = seatHeight;
        this.target.pitch = 0;
        this.target.kneel = 0;
    }

    crawlPose() {
        this.target.sit = 0;
        this.target.kneel = 1;
        this.target.pitch = 62;
        this.setArm('left', 60, 6);
        this.setArm('right', 60, -6);
        this.target.headTilt = -45;
    }

    /** Grey the hair: 0 none, 1 white. The parent ages through this, a slight stoop and a slower walk. */
    setGrey(amount) {
        const c = new Color().lerp(this._hairColor, GREY, amount);
        const m = mat(c, { gloss: 0.35 });
        for (const h of this.parts.hair) h.render.meshInstances[0].material = m;
    }

    snap() {
        this.update(10);
    }

    update(dt) {
        this._t += dt;
        const p = this.pose, t = this.target, r = this.rate;
        const parts = this.parts;
        const s = parts.scale;

        for (const k of POSE_KEYS) p[k] = damp(p[k], t[k], r, dt);

        // Body: seat it, kneel it, pitch it.
        const standHip = parts.legLen;
        const sitDrop = (p.seatHeight - standHip) * p.sit;
        const kneelDrop = -parts.legLen * 0.5 * p.kneel;
        parts.body.setLocalPosition(0, p.bob + sitDrop + kneelDrop, 0);
        parts.body.setLocalEulerAngles(0, 0, p.sway);
        parts.hips.setLocalEulerAngles(p.pitch, 0, 0);
        // Legs: forward at the hip to sit; under the body to kneel; flat along a bed when reclined.
        const recline = Math.min(1, Math.max(0, -p.pitch / 40));
        parts.legPivot.setLocalEulerAngles(p.sit * (-88 - Math.min(0, p.pitch)) - p.kneel * p.pitch, 0, 0);
        parts.knee.setLocalEulerAngles(88 * p.sit * (1 - recline) + 90 * p.kneel, 0, 0);
        parts.chest.setLocalEulerAngles(p.lean, 0, 0);

        // Head: optional look-at (yaw only, clamped), plus tilt and turn.
        let turn = p.headTurn;
        if (this.lookTarget) {
            const tgt = this.lookTarget();
            const pos = this.root.getPosition();
            const yawWorld = (Math.atan2(tgt.x - pos.x, tgt.z - pos.z) * 180) / Math.PI;
            const rootYaw = this.root.getEulerAngles().y;
            let rel = ((yawWorld - rootYaw + 540) % 360) - 180;
            rel = Math.max(-70, Math.min(70, rel));
            this._look = damp(this._look ?? 0, rel, 4, dt);
            turn += this._look;
        } else {
            this._look = damp(this._look ?? 0, 0, 4, dt);
            turn += this._look;
        }
        parts.head.setLocalEulerAngles(p.headTilt, turn, 0);

        // Arms.
        for (const side of ['left', 'right']) {
            const shoulder = parts.arms[side].shoulder;
            if (this.aim[side]) {
                // Point the arm (which hangs along -y) at the target, in the chest's local space.
                const target = this.aim[side]();
                _inv.copy(parts.chest.getWorldTransform()).invert();
                _inv.transformPoint(target, _local);
                _local.sub(shoulder.getLocalPosition()).normalize();
                _q.copy(fromTo(DOWN, _local));
                _cur.copy(shoulder.getLocalRotation());
                _cur.slerp(_cur, _q, 1 - Math.exp(-r * dt));
                shoulder.setLocalRotation(_cur);
                const e = _cur.getEulerAngles();
                p[side].set(e.x, e.y, e.z);
            } else {
                if (this.waving === side) {
                    t[side].set(-165, 0, (side === 'left' ? -1 : 1) * (12 + Math.sin(this._t * 9) * 22));
                }
                p[side].x = damp(p[side].x, t[side].x, r, dt);
                p[side].y = damp(p[side].y, t[side].y, r, dt);
                p[side].z = damp(p[side].z, t[side].z, r, dt);
                shoulder.setLocalEulerAngles(p[side].x, p[side].y, p[side].z);
            }
        }

        // Blinking, and closing the eyes to sleep.
        this.blinkTimer -= dt;
        let blink = 0;
        if (this.blinkTimer < 0.12) blink = 1;
        if (this.blinkTimer < 0) this.blinkTimer = 2.5 + Math.random() * 4;
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 2, dt);
        const open = 1 - Math.max(blink, this.eyesClosed) * 0.85;
        for (const e of parts.eyes) {
            const sc = e.getLocalScale();
            e.setLocalScale(sc.x, 0.034 * s * open, sc.z);
        }
    }

    destroy() {
        this.root.destroy();
    }
}

/**
 * The newborn: swaddled in a signature colour, a round head, one tiny hand that reaches out.
 * Built lying along its local x axis so it sits across a parent's arms.
 */
export function createNewborn(app, { skin = PALETTE.skin[0], hair = PALETTE.childHair, swaddle = PALETTE.childSignature } = {}) {
    const root = new Entity('newborn');
    app.root.addChild(root);
    const body = node(root, 'body');
    const fold = new Color(Math.min(1, swaddle.r + 0.05), Math.min(1, swaddle.g + 0.05), Math.min(1, swaddle.b + 0.2));
    prim(body, 'capsule', { name: 'swaddle', rot: [0, 0, 90], scale: [0.2, 0.19, 0.18], color: swaddle });
    prim(body, 'sphere', { name: 'swaddle-fold', pos: [0.06, 0.04, 0.02], scale: [0.16, 0.1, 0.15], color: fold });
    const head = node(body, 'head', [-0.2, 0.04, 0]);
    prim(head, 'sphere', { name: 'face', scale: [0.15, 0.15, 0.15], color: skin });
    prim(head, 'sphere', { name: 'hair', pos: [-0.03, 0.035, -0.035], scale: [0.11, 0.08, 0.1], material: mat(hair, { gloss: 0.35 }) });
    const eyes = [-1, 1].map(() => prim(head, 'sphere', { name: 'eye', scale: [0.014, 0.018, 0.012], color: EYE, shadows: false }));
    eyes[0].setLocalPosition(0.035, 0.01, 0.065);
    eyes[1].setLocalPosition(-0.01, 0.01, 0.07);

    // The hand that grabs a finger. Its pivot sits at the shoulder under the swaddle.
    const shoulder = node(body, 'shoulder', [-0.08, 0.05, 0.06]);
    const arm = node(shoulder, 'arm');
    prim(arm, 'capsule', { pos: [0, 0.08, 0], scale: [0.05, 0.085, 0.05], color: swaddle });
    const hand = node(arm, 'hand', [0, 0.17, 0]);
    const handMesh = prim(hand, 'sphere', { scale: [0.06, 0.06, 0.06], color: skin });

    return new Newborn(root, { body, head, eyes, shoulder, arm, hand, handMesh });
}

export class Newborn {
    constructor(root, parts) {
        this.root = root;
        this.parts = parts;
        this.reach = 0; // 0 tucked in, 1 reaching
        this.reachTarget = 0;
        this.grip = 0; // 0 open hand, 1 holding a finger
        this.gripTarget = 0;
        this.restless = 0.6; // wriggling before they settle
        this.restlessTarget = 0.6;
        this.eyesClosed = 0;
        this.eyesClosedTarget = 0;
        this.reachTo = null; // a function returning the world position the hand reaches for
        this.t = Math.random() * 10;
    }

    update(dt) {
        this.t += dt;
        this.reach = damp(this.reach, this.reachTarget, 5, dt);
        this.grip = damp(this.grip, this.gripTarget, 8, dt);
        this.restless = damp(this.restless, this.restlessTarget, 1.5, dt);
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 1.2, dt);

        const w = this.restless;
        this.parts.body.setLocalEulerAngles(Math.sin(this.t * 2.3) * 6 * w, 0, Math.sin(this.t * 1.7) * 4 * w);
        this.parts.head.setLocalEulerAngles(0, Math.sin(this.t * 1.3) * 12 * w, Math.sin(this.t * 0.9) * 6 * w);
        const wave = Math.sin(this.t * 6) * 14 * w * this.reach * (1 - this.grip);
        // Tucked: the arm lies along the swaddle. Reaching: it points at the target.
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

    destroy() {
        this.root.destroy();
    }
}

export { lerp };
