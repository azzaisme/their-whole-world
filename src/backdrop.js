// The backdrop: a soft vertical gradient behind the floating chunk, so ordinary chapters sit in a
// lit, quiet space instead of a black void. A card at the far end of the orthographic view, sized
// to fill it. Its colours come from the stage's lighting preset; in the narrative presets it is
// black, and true black stays true black.

import { Entity, StandardMaterial, Texture, Color, PIXELFORMAT_SRGBA8, FILTER_LINEAR, ADDRESS_CLAMP_TO_EDGE } from 'playcanvas';

const STEPS = 64;

export class Backdrop {
    constructor(app, camera) {
        this.camera = camera;
        this.tex = new Texture(app.graphicsDevice, {
            name: 'backdrop', width: 1, height: STEPS, format: PIXELFORMAT_SRGBA8, mipmaps: false,
            minFilter: FILTER_LINEAR, magFilter: FILTER_LINEAR, addressU: ADDRESS_CLAMP_TO_EDGE, addressV: ADDRESS_CLAMP_TO_EDGE
        });
        const m = new StandardMaterial();
        m.useLighting = false;
        m.useSkybox = false;
        m.useFog = false;
        m.diffuse = new Color(0, 0, 0);
        m.specular = new Color(0, 0, 0);
        m.emissive = new Color(1, 1, 1);
        m.emissiveMap = this.tex;
        m.update();
        this.entity = new Entity('backdrop');
        this.entity.addComponent('render', { type: 'plane', material: m, castShadows: false, receiveShadows: false });
        this.entity.setLocalEulerAngles(90, 0, 0); // the plane faces the lens
        camera.addChild(this.entity);
        this._key = '';
        this.set([0, 0, 0], [0, 0, 0]);
    }

    /** Top and bottom colours (sRGB 0..1). Only re-uploads when they visibly change. */
    set(top, bottom) {
        const q = v => Math.round(v * 255);
        const key = [...top, ...bottom].map(q).join(',');
        if (key === this._key) return;
        this._key = key;
        const px = this.tex.lock();
        for (let i = 0; i < STEPS; i++) {
            // Row 0 lands at the top of the card. Smoothstep so the middle carries most of the blend.
            const t = 1 - i / (STEPS - 1), k = t * t * (3 - 2 * t);
            for (let c = 0; c < 3; c++) px[i * 4 + c] = q(bottom[c] + (top[c] - bottom[c]) * k);
            px[i * 4 + 3] = 255;
        }
        this.tex.unlock();
        this.black = key.split(',').every(v => v === '0');
    }

    /** Fill an orthographic view of this height and aspect, at this distance from the lens. */
    fit(orthoHeight, aspect, distance) {
        this.entity.setLocalPosition(0, 0, -distance);
        this.entity.setLocalScale(orthoHeight * 2 * aspect * 1.1, 1, orthoHeight * 2 * 1.1);
    }
}
