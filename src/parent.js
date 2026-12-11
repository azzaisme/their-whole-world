// The parent controller: the only character the player moves.
// Movement is relative to the isometric camera. Holding changes what moving means:
// with the newborn in your arms, moving while holding rocks them instead of walking.

import { Entity, Vec3 } from 'playcanvas';
import { createFigure } from './characters/pegdoll.js';
import { LOOK } from './look.js';
import { damp, clamp } from './util.js';

// Camera-relative axes on the floor. Up on the stick moves away from the camera.
const YAW = (LOOK.camera.yaw * Math.PI) / 180;
const SCREEN_RIGHT = new Vec3(Math.cos(YAW), 0, -Math.sin(YAW));
const SCREEN_UP = new Vec3(-Math.sin(YAW), 0, -Math.cos(YAW));

export class Parent {
    constructor(app, figureOpts = {}) {
        this.figure = createFigure(app, figureOpts);
        this.root = this.figure.root;
        this.position = new Vec3();
        this.yaw = 0;
        this.yawTarget = 0;
        this.velocity = new Vec3();
        this.speed = 1.05;
        this.bounds = { center: new Vec3(), radius: 1.6 };
        this.canWalk = true;
        this.carrying = null; // a Newborn while cradled
        this.rockAmount = 0; // 0..1 how hard the player is rocking right now
        this._walkPhase = 0;
        this._rockPhase = 0;
        this.cradle = new Entity('cradle');
        this.figure.parts.chest.addChild(this.cradle);
    }

    place(pos, yaw) {
        this.position.set(pos[0], pos[1], pos[2]);
        this.yaw = this.yawTarget = yaw;
        this.velocity.set(0, 0, 0);
        this._apply();
    }

    /** Hold the newborn across the arms. They sit on a cradle node in front of the chest. */
    cradleBaby(baby) {
        const s = this.figure.parts.scale;
        this.cradle.setLocalPosition(0.0, 0.3 * s, 0.2 * s);
        this.cradle.setLocalEulerAngles(0, 0, 8);
        baby.root.reparent(this.cradle);
        baby.root.setLocalPosition(0, 0, 0);
        baby.root.setLocalEulerAngles(-50, 0, 0); // lying back in the arms, face turned up toward the parent and the camera
        this.carrying = baby;
        this.cradlePose();
    }

    /** The resting cradle: both forearms under the baby. */
    cradlePose() {
        this.figure.reachFor('right', null);
        this.figure.setArm('left', -78, -44);
        this.figure.setArm('right', -70, 46);
        this.figure.target.lean = 6;
        this.figure.target.headTilt = 16;
    }

    /** One hand comes up to the baby's reaching hand: the finger-hold. */
    fingerPose() {
        this.figure.setArm('left', -78, -44);
        // The free hand goes to the baby's reaching hand.
        const baby = this.carrying;
        this.figure.reachFor('right', () => baby.parts.hand.getPosition().clone());
        this.figure.target.lean = 9;
        this.figure.target.headTilt = 22;
    }

    /**
     * input: { move: Vec2, holding: bool }. Returns nothing; reads input each frame.
     * While holding a baby, move input becomes a rock: a sway with a slow drift.
     */
    update(dt, input) {
        const mv = input.move;
        const want = new Vec3()
            .add(SCREEN_RIGHT.clone().mulScalar(mv.x))
            .add(SCREEN_UP.clone().mulScalar(mv.y));
        const mag = clamp(want.length());

        const rocking = this.carrying && input.holding;
        const speed = !this.canWalk ? 0 : rocking ? this.speed * 0.18 : this.speed;
        const targetVel = want.clone().mulScalar(speed);
        this.velocity.x = damp(this.velocity.x, targetVel.x, 8, dt);
        this.velocity.z = damp(this.velocity.z, targetVel.z, 8, dt);
        this.position.add(this.velocity.clone().mulScalar(dt));

        // Stay inside the lit world: a soft circular bound, never a wall the player bumps into.
        const off = this.position.clone().sub(this.bounds.center);
        off.y = 0;
        const d = off.length();
        if (d > this.bounds.radius) {
            off.mulScalar(this.bounds.radius / d);
            this.position.x = this.bounds.center.x + off.x;
            this.position.z = this.bounds.center.z + off.z;
        }

        // Face the way you move (atan2 gives the yaw where local +z points along the motion).
        if (mag > 0.15 && !rocking) this.yawTarget = (Math.atan2(want.x, want.z) * 180) / Math.PI;
        let dy = ((this.yawTarget - this.yaw + 540) % 360) - 180;
        this.yaw += dy * (1 - Math.exp(-7 * dt));

        // Body motion.
        const f = this.figure.target;
        const moveSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        this.rockAmount = damp(this.rockAmount, rocking ? mag : 0, 4, dt);
        if (rocking) {
            this._rockPhase += dt * (2.2 + 1.2 * mag);
            f.sway = Math.sin(this._rockPhase) * 9 * this.rockAmount;
            f.bob = Math.abs(Math.sin(this._rockPhase)) * 0.015 * this.rockAmount;
        } else {
            this._walkPhase += dt * moveSpeed * 9;
            const w = clamp(moveSpeed / this.speed);
            f.sway = Math.sin(this._walkPhase) * 3 * w;
            f.bob = Math.abs(Math.sin(this._walkPhase)) * 0.03 * w;
            if (!this.carrying) {
                this.figure.setArm('left', Math.sin(this._walkPhase) * 22 * w, 4);
                this.figure.setArm('right', -Math.sin(this._walkPhase) * 22 * w, -4);
            }
        }
        if (this.carrying) {
            // The baby rolls gently with the rock.
            this.cradle.setLocalEulerAngles(0, 0, 8 + Math.sin(this._rockPhase) * 10 * this.rockAmount);
        }

        this.figure.update(dt);
        this._apply();
    }

    _apply() {
        this.root.setPosition(this.position);
        this.root.setEulerAngles(0, this.yaw, 0);
    }

    /** World position of the joined hands, where the warm light gathers while holding. */
    handsPosition() {
        return (this.carrying ? this.cradle : this.figure.parts.arms.right.hand).getPosition().clone();
    }
}
