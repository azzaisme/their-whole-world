// Wordless guidance: a faint ring of light on the floor under something you can reach for.
// No arrows, no HUD. Body language and framing do most of the work; this is the gentle backup.

import { Entity, Color, StandardMaterial, BLEND_ADDITIVE } from 'playcanvas';
import { damp } from './util.js';
import { settings } from './settings.js';
import { denseMesh } from './world/build.js';

export class Hint {
    constructor(app) {
        this.root = new Entity('hint');
        const m = (this.mat = new StandardMaterial());
        m.diffuse = new Color(0, 0, 0);
        m.emissive = new Color(1, 0.72, 0.42);
        m.emissiveIntensity = 0;
        m.blendType = BLEND_ADDITIVE;
        m.depthWrite = false;
        m.update();
        // Two thin discs, one wider and fainter, so the edge reads as a soft ring of light.
        for (const [r, k] of [[0.9, 0.5], [0.62, 1]]) {
            const e = new Entity('ring');
            e.addComponent('render', { type: 'cylinder', material: m, castShadows: false, receiveShadows: false });
            e.render.meshInstances[0].mesh = denseMesh(app.graphicsDevice, 'cylinder'); // a round ring, not a 20-gon
            e.setLocalScale(r, 0.002, r);
            e.setLocalPosition(0, 0.03 + k * 0.002, 0);
            this.root.addChild(e);
        }
        app.root.addChild(this.root);
        this.target = null;
        this.level = 0;
        this.t = 0;
        this.size = 1;
    }

    /** Show the ring under a moving point (a function returning Vec3). */
    show(where, size = 1) {
        this.target = where;
        this.size = size;
    }

    hide() {
        this.target = null;
    }

    update(dt) {
        this.t += dt;
        const on = this.target ? 1 : 0;
        this.level = damp(this.level, on, 2.5, dt);
        if (this.target) {
            const p = this.target();
            this.root.setPosition(p.x, p.y ?? 0, p.z);
        }
        this.root.enabled = this.level > 0.01;
        if (!this.root.enabled) return; // nothing to write while it is hidden
        const wave = settings.reducedMotion ? 0 : Math.sin(this.t * 2.2); // still under reduced motion
        const s = this.size * (0.85 + 0.08 * wave);
        this.root.setLocalScale(s, 1, s);
        this.mat.emissiveIntensity = this.level * (0.35 + 0.15 * wave);
        this.mat.update();
    }
}
