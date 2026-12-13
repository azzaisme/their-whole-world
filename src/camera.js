// The camera director. Orthographic, fixed angle, no orbiting or perspective change.
// It frames a focus point and eases the zoom; that is all it may ever do.

import { Vec3, PROJECTION_ORTHOGRAPHIC, PROJECTION_PERSPECTIVE, SSAOTYPE_NONE } from 'playcanvas';
import { LOOK } from './look.js';
import { settings } from './settings.js';
import { damp } from './util.js';

export class CameraDirector {
    constructor(camera, frame, backdrop = null) {
        this.camera = camera;
        this.frame = frame;
        this.backdrop = backdrop;
        this.focus = new Vec3();
        this.focusTarget = new Vec3();
        this.height = LOOK.camera.orthoHeightTight;
        this.heightTarget = this.height;
        this.follow = null; // a function returning a Vec3 to keep framed
        this.rate = 2.2;

        const v = LOOK.post.vignette;
        this.vignette = { intensity: v.intensity, inner: v.inner, outer: v.outer };
        this.vignetteTarget = { ...this.vignette };

        camera.setEulerAngles(LOOK.camera.pitch, LOOK.camera.yaw, 0);
        this._forward = camera.forward.clone();
        this._apply();
    }

    /** How close the dark sits round the world for this chapter (LOOK.post.closeness). Eases slowly. */
    setCloseness(chapter, snap = false) {
        const v = LOOK.post.vignette;
        const c = LOOK.post.closeness[chapter] ?? v;
        this.vignetteTarget = { intensity: c.intensity, inner: c.inner, outer: c.outer };
        if (snap) Object.assign(this.vignette, this.vignetteTarget);
        this._applyVignette(true);
    }

    _applyVignette(force = false) {
        const f = this.frame.vignette, v = this.vignette;
        const q = x => Math.round(x * 200) / 200; // rebuild the post chain only on visible steps
        if (!force && q(f.intensity) === q(v.intensity) && q(f.inner) === q(v.inner) && q(f.outer) === q(v.outer)) return;
        f.intensity = v.intensity;
        f.inner = v.inner;
        f.outer = v.outer;
        this.frame.update();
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
        // No tilt-shift or ambient occlusion here: both read depth, which a flame doesn't write
        // (it blurred with the wall behind it), and the occlusion is built for the orthographic view.
        if (this._ssao === undefined) this._ssao = this.frame.ssao.type;
        this.frame.ssao.type = SSAOTYPE_NONE;
        this.frame.dof.enabled = false;
        this.frame.bloom.intensity = LOOK.post.bloom.menu; // the candle's glow
        this.frame.bloom.threshold = 0; // as approved: the menu's bloom is untouched by the play threshold
        if (this.backdrop) this.backdrop.entity.enabled = false; // the candle's room has its own dark
        Object.assign(this.frame.vignette, LOOK.post.closeness.menu);
        this.frame.update();
    }

    /** Back to the game camera: orthographic, fixed angle. */
    isoMode() {
        this.menu = false;
        const cam = this.camera;
        cam.camera.projection = PROJECTION_ORTHOGRAPHIC;
        cam.camera.nearClip = 1;
        if (this._ssao !== undefined) {
            this.frame.ssao.type = this._ssao;
            this._ssao = undefined;
            this.frame.dof.enabled = true;
            this.frame.update();
        }
        if (this.frame.bloom.intensity !== LOOK.post.bloom.intensity || this.frame.bloom.threshold !== LOOK.post.bloom.threshold) {
            this.frame.bloom.intensity = LOOK.post.bloom.intensity;
            this.frame.bloom.threshold = LOOK.post.bloom.threshold;
            this.frame.update();
        }
        if (this.backdrop) this.backdrop.entity.enabled = true;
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
        // A follow function may ask for room (fit): enough height to keep two people in frame.
        // The zoom eases out to it and back in; it never cuts.
        this.fit = 0;
        if (this.follow) this.focusTarget.copy(this.follow());
        const r = settings.reducedMotion ? this.rate * 2.5 : this.rate;
        this.focus.x = damp(this.focus.x, this.focusTarget.x, r, dt);
        this.focus.y = damp(this.focus.y, this.focusTarget.y, r, dt);
        this.focus.z = damp(this.focus.z, this.focusTarget.z, r, dt);
        const want = Math.max(this.heightTarget, Math.min(this.fit, LOOK.camera.fitMax));
        this.height = damp(this.height, want, settings.reducedMotion ? 6 : LOOK.camera.fitRate, dt);
        for (const k of ['intensity', 'inner', 'outer']) this.vignette[k] = damp(this.vignette[k], this.vignetteTarget[k], 0.5, dt);
        this._applyVignette();
        this._apply();
    }

    _apply() {
        const d = LOOK.camera.distance;
        const p = (this._p ??= this.focus.clone()).copy(this._forward).mulScalar(-d).add(this.focus);
        this.camera.setPosition(p);
        this.camera.camera.orthoHeight = this.height;
        if (this.backdrop) {
            const g = this.camera.camera.system.app.graphicsDevice;
            this.backdrop.fit(this.height, g.width / Math.max(1, g.height), this.camera.camera.farClip - 2);
        }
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
