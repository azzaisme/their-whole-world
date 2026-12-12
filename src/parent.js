// The parent controller: the only character the player moves.
// Movement is relative to the isometric camera. Holding changes what moving means:
// with a newborn in your arms, moving while holding rocks them; holding a child's hands,
// you walk together, slowly.

import { Entity, Vec3 } from 'playcanvas';
import { Actor } from './characters/actor.js';
import { LOOK } from './look.js';
import { damp, clamp } from './util.js';

// Camera-relative axes on the floor. Up on the stick moves away from the camera.
const YAW = (LOOK.camera.yaw * Math.PI) / 180;
export const SCREEN_RIGHT = new Vec3(Math.cos(YAW), 0, -Math.sin(YAW));
export const SCREEN_UP = new Vec3(-Math.sin(YAW), 0, -Math.cos(YAW));
/** Half a step along the floor toward the camera: "in front, where you can see it". */
export const TO_CAMERA_FLAT = new Vec3(Math.sin(YAW), 0, Math.cos(YAW)).mulScalar(0.5);

/** Keep a point inside a set of walkable rectangles { x0, x1, z0, z1 }: never a wall you bump into, just soft edges. */
export function clampToRects(p, rects) {
    if (!rects || !rects.length) return p;
    let best = null, bestD = Infinity;
    for (const r of rects) {
        const x = clamp(p.x, r.x0, r.x1), z = clamp(p.z, r.z0, r.z1);
        const d = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (d < bestD) {
            bestD = d;
            best = [x, z];
        }
        if (d === 0) break;
    }
    p.x = best[0];
    p.z = best[1];
    return p;
}

export class Parent extends Actor {
    constructor(app, figureOpts = {}) {
        super(app, figureOpts);
        this.speed = 1.05;
        this.walkable = []; // rects; empty = anywhere
        this.canWalk = true;
        this.carrying = null; // a Newborn while cradled
        this.speedScale = 1; // moments slow the parent while holding (walking together)
        this.rockAmount = 0; // 0..1 how hard the player is rocking right now
        this.input = null;
        this._rockPhase = 0;
        this.pull = null; // Vec3 velocity a child pulling on your hand adds to your own
        this.cradle = new Entity('cradle');
        this.figure.parts.chest.addChild(this.cradle);
        // Where the hands sit under the baby: one under the back and head, one under the bottom.
        this.support = {};
        for (const [side, pos] of Object.entries(LOOK.cradle.support)) {
            const e = new Entity(`support-${side}`);
            e.setLocalPosition(...pos);
            this.cradle.addChild(e);
            this.support[side] = e;
        }
    }

    /** Hold the newborn across the arms. They sit on a cradle node in front of the chest. */
    cradleBaby(baby) {
        const s = this.figure.scale;
        // A detailed person's chest pivot sits low on the spine; the peg doll's at the breastbone.
        this.cradle.setLocalPosition(...(this.figure.parts.person ? LOOK.cradle.person : [0.0, 0.3 * s, 0.2 * s]));
        this.cradle.setLocalEulerAngles(0, 0, 8);
        baby.root.reparent(this.cradle);
        baby.root.setLocalPosition(0, 0, 0);
        baby.root.setLocalEulerAngles(-50, 0, 0); // lying back in the arms, face turned up
        this.carrying = baby;
        this.armsBusy = true;
        this.cradlePose();
    }

    /** Let go of the newborn's transform (the scene is changing); arms go back to rest. */
    releaseBaby() {
        this.carrying = null;
        this.armsBusy = false;
        this.figure.reachFor('right', null);
        this.figure.reachFor('left', null);
        this.figure.armsDown();
        this.figure.target.lean = 0;
        this.figure.target.headTilt = 0;
        // Whatever the last chapter left you doing (seated, leaning on someone), you start the next on your feet.
        this.figure.target.sway = 0;
        this.figure.target.headRoll = 0;
        this.driven = false;
    }

    /** The resting cradle: both hands under the baby, elbows down at the sides. */
    cradlePose() {
        this.figure.reachFor('left', () => this.support.left.getPosition());
        this.figure.reachFor('right', () => this.support.right.getPosition());
        this.figure.target.lean = 6;
        this.figure.target.headTilt = 16;
    }

    /** One hand comes up to the baby's reaching hand: the finger-hold. */
    fingerPose() {
        this.figure.reachFor('left', () => this.support.left.getPosition());
        const baby = this.carrying;
        this.figure.reachFor('right', () => baby.parts.hand.getPosition().clone());
    }

    desiredVelocity() {
        const v = this._desired();
        // A child who is ready to go draws you a step after them (see tug in story.js).
        if (this.pull) v.add(this.pull);
        return v;
    }

    /**
     * Scripted walks only ever aim where you can stand: a goal past the walkable edge or inside
     * an obstacle is moved to the nearest place you can reach, so a walk always arrives.
     */
    walkTo(pos, speed, arrive) {
        const p = new Vec3(pos.x ?? pos[0], 0, pos.z ?? pos[2]);
        clampToRects(p, this.walkable);
        for (const o of this.obstacles ?? []) {
            const dx = p.x - o.x, dz = p.z - o.z;
            const d = Math.hypot(dx, dz);
            if (d < o.r) {
                const k = d > 1e-4 ? (o.r + 0.02) / d : 0;
                p.x = d > 1e-4 ? o.x + dx * k : o.x + o.r + 0.02;
                p.z = d > 1e-4 ? o.z + dz * k : o.z;
            }
        }
        return super.walkTo(p, speed, arrive);
    }

    _desired() {
        const v = super.desiredVelocity();
        const input = this.input;
        if (!input || this._goal || this._follow || !this.canWalk) return v;
        const mv = input.move;
        const want = new Vec3().add(SCREEN_RIGHT.clone().mulScalar(mv.x)).add(SCREEN_UP.clone().mulScalar(mv.y));
        const rocking = this.carrying && input.holding;
        const sp = rocking ? 0 : this.speed * this.speedScale; // rocking sways on the spot
        return want.mulScalar(sp);
    }

    update(dt) {
        const input = this.input;
        const rocking = this.carrying && input?.holding;
        this.autoFace = !rocking && !this.faceLocked;
        super.update(dt);
        // A moment that drives the parent (onto the sofa, beside the bike) places them itself.
        if (!this.driven) clampToRects(this.position, this.walkable);
        for (const o of this.driven ? [] : this.obstacles ?? []) {
            const dx = this.position.x - o.x, dz = this.position.z - o.z;
            const d = Math.hypot(dx, dz);
            if (d < o.r && d > 1e-4) {
                this.position.x = o.x + (dx / d) * o.r;
                this.position.z = o.z + (dz / d) * o.r;
            }
        }

        // Rocking the baby.
        const mag = input ? clamp(input.move.length()) : 0;
        this.rockAmount = damp(this.rockAmount, rocking ? mag : 0, 4, dt);
        if (this.carrying) {
            this._rockPhase += dt * (2.2 + 1.2 * mag);
            const f = this.figure.target;
            if (rocking) {
                f.sway = Math.sin(this._rockPhase) * 13 * this.rockAmount;
                f.bob = Math.abs(Math.sin(this._rockPhase)) * 0.015 * this.rockAmount;
            }
            this.cradle.setLocalEulerAngles(0, 0, 8 + Math.sin(this._rockPhase) * 15 * this.rockAmount);
        }
        this._apply();
    }

    /** World position of the joined hands, where the warm light gathers while holding. */
    handsPosition() {
        return (this.carrying ? this.cradle : this.figure.parts.arms.right.hand).getPosition().clone();
    }
}
