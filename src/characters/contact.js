// Soft contact shadows under the feet (Phase G2): a small, soft darkening on the floor under each
// foot, so people read as standing on the floor even where the sun's shadow falls away from them
// or there is no sun (the warm pool, a lamp-lit evening). It is a contact cue, not a shadow: it
// lies where the foot meets the floor, fades as the foot lifts (a step, a swing, a kick), and is
// absent when the person is off the floor (carried, lifted, in a bed). Values in LOOK.contact.

import { AppBase, Entity, StandardMaterial, Texture, Color, BLEND_NORMAL, PIXELFORMAT_RGBA8, ADDRESS_CLAMP_TO_EDGE } from 'playcanvas';
import { LOOK } from '../look.js';

let shared = null;

/** One soft round darkening (alpha falls off smoothly to nothing at the rim), shared by every foot. */
function sharedMaterial(device) {
    if (shared) return shared;
    const N = 64, px = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const r = Math.hypot((x + 0.5) / N * 2 - 1, (y + 0.5) / N * 2 - 1);
        const t = Math.max(0, 1 - r);
        const a = t * t * (3 - 2 * t); // smooth, densest at the middle
        px.set([0, 0, 0, Math.round(a * 255)], (y * N + x) * 4);
    }
    const tex = new Texture(device, { name: 'contact-shadow', width: N, height: N, format: PIXELFORMAT_RGBA8, mipmaps: true, addressU: ADDRESS_CLAMP_TO_EDGE, addressV: ADDRESS_CLAMP_TO_EDGE });
    tex.lock().set(px);
    tex.unlock();
    const m = new StandardMaterial();
    m.diffuse = new Color(0, 0, 0);
    m.emissive = new Color(0, 0, 0);
    m.useLighting = false;
    m.useFog = false;
    m.opacityMap = tex;
    m.opacityMapChannel = 'a';
    m.opacity = 1;
    m.blendType = BLEND_NORMAL;
    m.depthWrite = false;
    m.update();
    shared = m;
    return m;
}

/**
 * Give a figure its contact shadows. root: the figure's root (stands on its support, y = the
 * floor under it); ankles: the two ankle pivots; height: the person's height in metres;
 * ankleRest: the ankle's height over the floor standing (metres; LOOK.contact.ankle x height if unknown).
 */
export function addContact(root, ankles, height, ankleRest = null) {
    const app = AppBase.getApplication();
    if (!app || !ankles?.length) return;
    const C = LOOK.contact;
    const mat = sharedMaterial(app.graphicsDevice);
    const blobs = ankles.map(() => {
        const e = new Entity('contact-shadow');
        e.addComponent('render', { type: 'plane', material: mat, castShadows: false, receiveShadows: false });
        app.root.addChild(e);
        return e;
    });
    const rest = ankleRest ?? C.ankle * height; // the ankle's height over the floor, standing
    const update = () => {
        const on = root.enabled && root.parent === app.root && root.getPosition().y <= C.maxFloor;
        for (let i = 0; i < blobs.length; i++) {
            const b = blobs[i];
            if (!on) { if (b.enabled) b.enabled = false; continue; }
            const floor = root.getPosition().y;
            const p = ankles[i].getPosition();
            const lift = p.y - floor;
            const k = Math.max(0, Math.min(1, 1 - (lift - rest - C.lift[0]) / (C.lift[1] - C.lift[0])));
            if (k <= 0.01) { if (b.enabled) b.enabled = false; continue; }
            if (!b.enabled) b.enabled = true;
            const r = C.radius * height * (1 + (1 - k) * C.spread);
            // Under the ball of the foot, a little ahead of the ankle (figures face +z).
            const f = root.forward, ahead = C.ahead * height;
            b.setPosition(p.x - f.x * ahead, floor + C.above, p.z - f.z * ahead);
            b.setLocalScale(r * 2, 1, r * 2);
            const mi = b.render.meshInstances[0];
            mi.setParameter('material_opacity', C.strength * k);
        }
    };
    app.on('postupdate', update);
    root.once('destroy', () => {
        app.off('postupdate', update);
        for (const b of blobs) b.destroy();
    });
}
