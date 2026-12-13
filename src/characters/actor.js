// An Actor is a figure that walks around the world: position, facing, a walk cycle, and
// scripted moves (walk to a point, face a point, follow someone). The parent and every
// character the game moves are Actors.

import { Vec3 } from 'playcanvas';
import { createFigure } from './pegdoll.js';
import { damp, clamp } from '../util.js';
import { LOOK } from '../look.js';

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
        // The walk: each leg sweeps back at an even rate while its foot is down, so the planted
        // foot stays where it was put; then swings through, knee lifted. The cadence comes from
        // the leg's length and the stride, so a step covers what the body moves (no skating),
        // and the hips dip as the planted leg leans, so the foot stays on the floor all through.
        const G = LOOK.people.walk, age = this.figure.parts.geo?.age;
        const Pa = LOOK.people.ages[age] ?? {};
        const parts = this.figure.parts;
        const { R, phi0 } = this._legArc();
        const A = (G.stride * (Pa.stride ?? 1) * Math.PI) / 180;
        const wq = Math.max(G.minWeight, w);
        const reach = Math.sin(A * wq); // the foot's travel either side of under the hip, in leg lengths
        const omega = Math.min(G.maxRate, (Math.PI * moveSpeed) / (2 * R * reach + 1e-6));
        const before = Math.floor(this._walkPhase / Math.PI);
        this._walkPhase += dt * omega;
        if (Math.floor(this._walkPhase / Math.PI) !== before) this.onStep?.();
        const moving = w > 0.03;
        if (!moving && this._wasMoving) {
            // Came to a stop: settle the walk cycle, then leave the pose to whoever is directing it.
            f.sway = 0;
            f.bob = 0;
            f.stride = 0;
            this.figure.gait = null;
            if (!this.armsBusy) {
                if (this.figure.target.kneel > 0.5) this._crawlArms(0);
                else this.figure.armsDown();
            }
        }
        this._wasMoving = moving;
        if (!moving) {
            this.figure.gait = null;
            return;
        }
        if (this.figure.target.sit < 0.5 && this.figure.target.kneel < 0.5) {
            // The leg's angle for a foot this far forward of under the hip (in leg lengths); the
            // carving's ankle sits on an arc of radius R turned phi0 forward (Actor._legArc).
            const angle = x => phi0 - Math.asin(Math.max(-1, Math.min(1, x)));
            const a = [0, 0], lift = [0, 0];
            let planted = 0;
            for (let i = 0; i < 2; i++) {
                const psi = (((this._walkPhase + i * Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
                if (psi < Math.PI) {
                    a[i] = angle(reach * (1 - (2 * psi) / Math.PI)); // planted: the foot goes back evenly under the hip
                    planted = a[i];
                } else {
                    const u = (psi - Math.PI) / Math.PI;
                    a[i] = angle(reach * (-1 + 2 * (0.5 - 0.5 * Math.cos(Math.PI * u)))); // swinging through
                    lift[i] = Math.sin(Math.PI * u);
                }
            }
            // The hips go down as far as the planted foot would rise off the floor.
            const ease = Math.min(1, w * 2);
            this.figure.gait = {
                a: a.map(v => (v * 180) / Math.PI),
                lift: lift.map(v => v * G.lift * ease),
                bob: -R * (Math.cos(phi0) - Math.cos(phi0 - planted)) * ease
            };
            f.sway = Math.sin(this._walkPhase) * (3 + 7 * this.wobble) * w;
            f.bob = 0;
            f.stride = 0;
            if (!this.armsBusy) {
                const sw = G.armSwing * (Pa.swing ?? 1) * w;
                this.figure.setArm('left', Math.sin(this._walkPhase) * sw - this.wobble * 30, 4 + this.wobble * 25);
                this.figure.setArm('right', -Math.sin(this._walkPhase) * sw - this.wobble * 30, -4 - this.wobble * 25);
            }
        } else if (this.figure.target.kneel > 0.5 && moveSpeed > 0.05) {
            // Crawling: a rocking shuffle.
            f.bob = Math.abs(Math.sin(this._walkPhase * 0.7)) * 0.02;
            f.sway = Math.sin(this._walkPhase * 0.7) * 6;
            if (!this.armsBusy) this._crawlArms(Math.sin(this._walkPhase * 0.7));
        }
    }

    /**
     * The arc the ankle swings on as the leg turns, found once by swinging this figure's own leg
     * (knee straight, as when planted): radius R and how far forward of straight down it rests
     * (phi0; the carvings' knees are modelled a little bent). Along the walk only: a splayed
     * leg also swings a little across. For an angle a (back positive) the ankle is
     * R sin(phi0 - a) forward of the hip and R cos(phi0 - a) below it.
     */
    _legArc() {
        if (this._arc) return this._arc;
        const P = this.figure.parts, leg = P.legs[0], knee = P.knees[0], ank = P.ankles[0];
        const lr = leg.getLocalRotation().clone(), kr = knee.getLocalRotation().clone();
        const inv = this.root.getWorldTransform().clone().invert();
        const z = deg => {
            leg.setLocalEulerAngles(deg, 0, 0);
            knee.setLocalEulerAngles(0, 0, 0);
            return inv.transformPoint(ank.getPosition()).z;
        };
        const s = 20, r = (s * Math.PI) / 180;
        const zb = z(s), z0 = z(0), zf = z(-s);
        leg.setLocalRotation(lr);
        knee.setLocalRotation(kr);
        const Rc = (zf - zb) / (2 * Math.sin(r)), Rs = (zb + zf - 2 * z0) / (2 * (Math.cos(r) - 1));
        const R = Math.hypot(Rc, Rs);
        this._arc = R > 1e-3 ? { R, phi0: Math.atan2(Rs, Rc) } : { R: (P.thigh ?? P.legLen * 0.5) + (P.shin ?? P.legLen * 0.47), phi0: 0 };
        return this._arc;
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

    /**
     * Carve them again at another age (the parent's middle years and old age): a new figure from
     * the same options, in the same place, with whatever hung on the old one's chest moved across.
     * Called between moments (a chapter's start), never during one.
     */
    rebuild(opts) {
        const old = this.figure;
        const fig = createFigure(this.app, { ...old.parts.opts, ...opts });
        if (!fig.parts.person) {
            fig.destroy?.() ?? fig.root.destroy();
            return false;
        }
        for (const e of [...old.parts.chest.children]) if (!e.name.startsWith('shoulder') && e.name !== 'neck' && !e.render && e.name !== 'bump') e.reparent(fig.parts.chest);
        old.root.destroy();
        this.figure = fig;
        this.root = fig.root;
        this._arc = null;
        this._apply();
        fig.snap();
        return true;
    }

    destroy() {
        this.figure.destroy();
    }
}
