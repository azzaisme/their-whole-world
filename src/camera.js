// The camera director. Orthographic, fixed angle, no orbiting or perspective change.
// It frames a focus point and eases the zoom; that is all it may ever do.

import { Vec3, PROJECTION_ORTHOGRAPHIC, PROJECTION_PERSPECTIVE } from 'playcanvas';
import { LOOK } from './look.js';
import { settings } from './settings.js';
import { damp } from './util.js';

export class CameraDirector {
    constructor(camera, frame) {
        this.camera = camera;
        this.frame = frame;
        this.focus = new Vec3();
        this.focusTarget = new Vec3();
        this.height = LOOK.camera.orthoHeightTight;
        this.heightTarget = this.height;
        this.follow = null; // a function returning a Vec3 to keep framed
        this.rate = 2.2;

        camera.setEulerAngles(LOOK.camera.pitch, LOOK.camera.yaw, 0);
        this._forward = camera.forward.clone();
        this._apply();
    }

    /** The menu's own close-up camera: perspective, looking at the candle. */
    menuMode(pos, lookAt) {
        this.menu = true;
        const cam = this.camera;
        cam.camera.projection = PROJECTION_PERSPECTIVE;
        cam.camera.fov = 32;
        cam.camera.nearClip = 0.05;
        cam.setPosition(pos);
        cam.lookAt(lookAt);
        this.frame.dof.focusDistance = pos.distance(lookAt);
        this.frame.dof.focusRange = 0.5;
        this.frame.update();
    }

    /** Back to the game camera: orthographic, fixed angle. */
    isoMode() {
        this.menu = false;
        const cam = this.camera;
        cam.camera.projection = PROJECTION_ORTHOGRAPHIC;
        cam.camera.nearClip = 1;
        cam.setEulerAngles(LOOK.camera.pitch, LOOK.camera.yaw, 0);
        this._apply();
    }

    /** Snap to a framing, used by the reveal so the opening is identical every time. */
    snap(focus, height) {
        this.focus.copy(focus);
        this.focusTarget.copy(focus);
        this.height = this.heightTarget = height;
        this._apply();
    }

    frameOn(focus, height = this.heightTarget) {
        this.focusTarget.copy(focus);
        this.heightTarget = height;
    }

    update(dt) {
        if (this.menu) return;
        if (this.follow) this.focusTarget.copy(this.follow());
        const r = settings.reducedMotion ? this.rate * 2.5 : this.rate;
        this.focus.x = damp(this.focus.x, this.focusTarget.x, r, dt);
        this.focus.y = damp(this.focus.y, this.focusTarget.y, r, dt);
        this.focus.z = damp(this.focus.z, this.focusTarget.z, r, dt);
        this.height = damp(this.height, this.heightTarget, settings.reducedMotion ? 6 : 1.6, dt);
        this._apply();
    }

    _apply() {
        const d = LOOK.camera.distance;
        const p = (this._p ??= this.focus.clone()).copy(this._forward).mulScalar(-d).add(this.focus);
        this.camera.setPosition(p);
        this.camera.camera.orthoHeight = this.height;
        // Tilt-shift: keep a band around the focus sharp. Wider band when zoomed out.
        // Only rebuild the post chain when the band actually changes.
        const dof = this.frame.dof;
        const range = Math.round(LOOK.post.dof.focusRange * (this.height / LOOK.camera.orthoHeightTight) * 1000) / 1000;
        if (dof.focusDistance !== d || dof.focusRange !== range) {
            dof.focusDistance = d;
            dof.focusRange = range;
            this.frame.update();
        }
    }
}
