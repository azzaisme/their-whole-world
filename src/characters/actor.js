// An Actor is a figure that walks around the world: position, facing, a walk cycle, and
// scripted moves (walk to a point, face a point, follow someone). The parent and every
// character the game moves are Actors.

import { Vec3 } from 'playcanvas';
import { createFigure } from './pegdoll.js';
import { damp, clamp } from '../util.js';

export class Actor {
    constructor(app, figureOpts = {}) {
        this.app = app;
        this.figure = createFigure(app, figureOpts);
        this.root = this.figure.root;
        this.position = new Vec3();
        this.velocity = new Vec3();
        this.yaw = 0;
        this.yawTarget = 0;
        this.speed = 1.0;
        this.wobble = 0; // toddler unsteadiness while walking, 0..1
        this.armsBusy = false; // true while a moment poses the arms; the walk cycle leaves them alone
        this.autoFace = true;
        this._walkPhase = Math.random() * 6;
        this._goal = null; // { pos, speed, resolve, arrive }
        this._follow = null; // { target: () => Vec3, distance, speed }
        this.floorY = 0;
    }

    place(pos, yaw = this.yaw) {
        this.position.set(pos[0] ?? pos.x, pos[1] ?? pos.y ?? 0, pos[2] ?? pos.z);
        this.floorY = this.position.y;
        this.yaw = this.yawTarget = yaw;
        this.velocity.set(0, 0, 0);
        this._goal = null;
        this._apply();
    }

    /** Walk to a point. Resolves on arrival. */
    walkTo(pos, speed = this.speed, arrive = 0.06) {
        this._follow = null;
        return new Promise(resolve => {
            this._goal?.resolve();
            this._goal = { pos: new Vec3(pos.x ?? pos[0], this.position.y, pos.z ?? pos[2]), speed, resolve, arrive };
        });
    }

    /** Keep near a moving target, at a distance. */
    follow(target, distance = 0.6, speed = this.speed) {
        this._goal?.resolve();
        this._goal = null;
        this._follow = target ? { target, distance, speed } : null;
    }

    stop() {
        this._goal?.resolve();
        this._goal = null;
        this._follow = null;
    }

    faceTo(pos) {
        const d = new Vec3(pos.x - this.position.x, 0, pos.z - this.position.z);
        if (d.lengthSq() > 1e-6) this.yawTarget = (Math.atan2(d.x, d.z) * 180) / Math.PI;
        this._faceHold = true;
    }

    faceYaw(yaw) {
        this.yawTarget = yaw;
        this._faceHold = true;
    }

    /** Desired velocity from scripted goals. Subclasses add input. */
    desiredVelocity() {
        const v = new Vec3();
        if (this._goal) {
            const d = this._goal.pos.clone().sub(this.position);
            d.y = 0;
            const dist = d.length();
            if (dist <= this._goal.arrive) {
                const g = this._goal;
                this._goal = null;
                g.resolve();
            } else {
                v.copy(d.normalize().mulScalar(Math.min(this._goal.speed, dist * 3)));
            }
        } else if (this._follow) {
            const t = this._follow.target();
            const d = new Vec3(t.x - this.position.x, 0, t.z - this.position.z);
            const dist = d.length();
            if (dist > this._follow.distance) v.copy(d.normalize().mulScalar(Math.min(this._follow.speed, (dist - this._follow.distance) * 3)));
        }
        return v;
    }

    update(dt) {
        // A driven actor is positioned by a moment each frame (walking hand in hand, the bike);
        // it still animates from the velocity the moment gives it.
        if (!this.driven) {
            const want = this.desiredVelocity();
            this._wantSpeed = Math.hypot(want.x, want.z);
            this.velocity.x = damp(this.velocity.x, want.x, 8, dt);
            this.velocity.z = damp(this.velocity.z, want.z, 8, dt);
            this.position.x += this.velocity.x * dt;
            this.position.z += this.velocity.z * dt;
        }
        this.animate(dt);
        this.figure.update(dt);
        this._apply();
    }

    animate(dt) {
        const moveSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        // A facing asked for (faceTo / faceYaw) holds until they set off again: the last of a
        // walk's momentum, easing out after arrival, must not turn them back the way they came.
        if (this._faceHold && (this.driven ? moveSpeed > 0.3 : (this._wantSpeed ?? 0) > 0.05)) this._faceHold = false;
        if (this.autoFace && !this._faceHold && moveSpeed > 0.12) this.yawTarget = (Math.atan2(this.velocity.x, this.velocity.z) * 180) / Math.PI;
        const dy = ((this.yawTarget - this.yaw + 540) % 360) - 180;
        this.yaw += dy * (1 - Math.exp(-7 * dt));

        const f = this.figure.target;
        const w = clamp(moveSpeed / Math.max(0.3, this.speed));
        const before = Math.floor(this._walkPhase / Math.PI);
        this._walkPhase += dt * moveSpeed * (9 / this.figure.scale);
        if (Math.floor(this._walkPhase / Math.PI) !== before) this.onStep?.();
        const moving = w > 0.03;
        if (!moving && this._wasMoving) {
            // Came to a stop: settle the walk cycle, then leave the pose to whoever is directing it.
            f.sway = 0;
            f.bob = 0;
            f.stride = 0;
            if (!this.armsBusy) {
                if (this.figure.target.kneel > 0.5) this._crawlArms(0);
                else this.figure.armsDown();
            }
        }
        this._wasMoving = moving;
        if (!moving) return;
        if (this.figure.target.sit < 0.5 && this.figure.target.kneel < 0.5) {
            f.sway = Math.sin(this._walkPhase) * (3 + 7 * this.wobble) * w;
            f.bob = Math.abs(Math.sin(this._walkPhase)) * 0.03 * this.figure.scale * w;
            f.stride = -Math.sin(this._walkPhase) * 26 * w;
            if (!this.armsBusy) {
                this.figure.setArm('left', Math.sin(this._walkPhase) * 22 * w - this.wobble * 30, 4 + this.wobble * 25);
                this.figure.setArm('right', -Math.sin(this._walkPhase) * 22 * w - this.wobble * 30, -4 - this.wobble * 25);
            }
        } else if (this.figure.target.kneel > 0.5 && moveSpeed > 0.05) {
            // Crawling: a rocking shuffle.
            f.bob = Math.abs(Math.sin(this._walkPhase * 0.7)) * 0.02;
            f.sway = Math.sin(this._walkPhase * 0.7) * 6;
            if (!this.armsBusy) this._crawlArms(Math.sin(this._walkPhase * 0.7));
        }
    }

    /** Hands on the floor under the shoulders, one reaching ahead as the other comes back. */
    _crawlArms(s) {
        this.figure.setArm('left', -60 - s * 16, 6, 0, 4 + Math.max(0, s) * 14);
        this.figure.setArm('right', -60 + s * 16, -6, 0, 4 + Math.max(0, -s) * 14);
    }

    _apply() {
        this.root.setPosition(this.position);
        this.root.setEulerAngles(0, this.yaw, 0);
    }

    handPosition(side = 'right') {
        return this.figure.parts.arms[side].hand.getPosition().clone();
    }

    headPosition() {
        return this.figure.parts.head.getPosition().clone();
    }

    /** A point in front of the actor, in world space. */
    ahead(distance = 0.4) {
        const r = (this.yaw * Math.PI) / 180;
        return new Vec3(this.position.x + Math.sin(r) * distance, this.position.y, this.position.z + Math.cos(r) * distance);
    }

    destroy() {
        this.figure.destroy();
    }
}
