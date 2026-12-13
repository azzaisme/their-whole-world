// The air around and inside the diorama (docs/reference/floating-nursery.jpg and carved-wood.jpg):
// fireflies drifting round the floating chunk in the dark, and dust hanging in the sunbeams. Each
// is one GPU particle system (one draw). Neither carries meaning or asks anything of the player.

import { Entity, Color, Vec3, Texture, Curve, CurveSet, EMITTERSHAPE_BOX, BLEND_ADDITIVE, PIXELFORMAT_SRGBA8 } from 'playcanvas';
import { LOOK } from '../look.js';

let dot = null;

/** A soft round spot, drawn once. */
function dotTexture(device) {
    if (dot) return dot;
    const n = 32, data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
            const a = Math.max(0, 1 - d) ** 2;
            const i = (y * n + x) * 4;
            data[i] = data[i + 1] = data[i + 2] = 255;
            data[i + 3] = Math.round(a * 255);
        }
    }
    dot = new Texture(device, { width: n, height: n, format: PIXELFORMAT_SRGBA8, mipmaps: true, levels: [data] });
    return dot;
}

function system(app, parent, name, pos, opts) {
    const e = new Entity(name);
    e.setLocalPosition(...pos);
    parent.addChild(e);
    e.addComponent('particlesystem', {
        autoPlay: true,
        loop: true,
        preWarm: true,
        emitterShape: EMITTERSHAPE_BOX,
        blendType: BLEND_ADDITIVE,
        depthWrite: false,
        lighting: false,
        colorMap: dotTexture(app.graphicsDevice),
        ...opts
    });
    return e;
}

/**
 * Fireflies round a floating chunk whose footprint is x0..x1, z0..z1 (in parent space): they hang
 * in a shell round the sides and under it, never in the rooms, blinking slowly as they drift.
 */
export function fireflies(app, parent, { x0, x1, z0, z1 }) {
    const A = LOOK.air.fireflies;
    const blink = new Curve([0, 0, 0.15, 1, 0.3, 0.35, 0.45, 1, 0.65, 0.5, 0.8, 1, 1, 0]);
    const c = A.color;
    const m = A.margin;
    const root = new Entity('fireflies');
    root.tags.add('fireflies'); // the stage sets their brightness from the light preset
    parent.addChild(root);
    // One thin emitter along each side, just outside the chunk's edge (a hollow box emitter puts a
    // third of them on its top face, over the rooms).
    const sides = [
        [(x0 + x1) / 2, z1 + m / 2, x1 - x0 + 2 * m, m],
        [(x0 + x1) / 2, z0 - m / 2, x1 - x0 + 2 * m, m],
        [x0 - m / 2, (z0 + z1) / 2, m, z1 - z0],
        [x1 + m / 2, (z0 + z1) / 2, m, z1 - z0]
    ];
    for (const [x, z, w, d] of sides) {
        const n = Math.max(3, Math.round(Math.max(w, d) * A.perMetre * 0.5));
        system(app, root, 'side', [x, A.y, z], {
            numParticles: n,
            lifetime: A.life,
            rate: A.life / n,
            rate2: (A.life / n) * 1.5,
            emitterExtents: new Vec3(w, A.height, d),
            startAngle: 0,
            startAngle2: 0,
            // Slow, wandering drift: a little random velocity that changes over each life.
            velocityGraph: new CurveSet([[0, -A.drift, 1, A.drift], [0, -A.drift * 0.5, 1, A.drift * 0.6], [0, A.drift, 1, -A.drift]]),
            velocityGraph2: new CurveSet([[0, A.drift, 1, -A.drift], [0, A.drift * 0.6, 1, -A.drift * 0.5], [0, -A.drift, 1, A.drift]]),
            scaleGraph: new Curve([0, A.size]),
            scaleGraph2: new Curve([0, A.size * 1.6]),
            alphaGraph: blink,
            colorGraph: new CurveSet([[0, c.r], [0, c.g], [0, c.b]]),
            intensity: A.intensity
        });
    }
    return root;
}

/**
 * Dust hanging in a window's sunbeam: a box of slow motes in front of the window (`win` faces +z),
 * from the floor to the top of the glass. Returns a setter for the daylight through the window.
 */
export function sunbeamDust(app, win, { width = 1.0, floorY = 1.35 } = {}) {
    const A = LOOK.air.dust;
    const e = system(app, win, 'dust', [0, -floorY / 2 + 0.1, A.depth / 2 + 0.1], {
        numParticles: A.count,
        lifetime: A.life,
        rate: A.life / A.count,
        rate2: (A.life / A.count) * 1.4,
        emitterExtents: new Vec3(width + 0.3, floorY + 0.3, A.depth),
        startAngle: 0,
        startAngle2: 0,
        velocityGraph: new CurveSet([[0, -A.drift, 1, A.drift], [0, -A.drift * 0.4, 1, A.drift * 0.2], [0, A.drift, 1, -A.drift]]),
        velocityGraph2: new CurveSet([[0, A.drift, 1, -A.drift], [0, A.drift * 0.2, 1, -A.drift * 0.4], [0, -A.drift, 1, A.drift]]),
        scaleGraph: new Curve([0, A.size]),
        scaleGraph2: new Curve([0, A.size * 1.8]),
        alphaGraph: new Curve([0, 0, 0.25, 1, 0.75, 1, 1, 0]),
        colorGraph: new CurveSet([[0, A.color.r], [0, A.color.g], [0, A.color.b]]),
        intensity: 0
    });
    // The beam's brightness sets the motes'; with no daylight they are gone.
    return light => {
        const lum = (light[0] + light[1] + light[2]) / 3;
        const k = A.intensity * Math.min(1, lum / A.fullAt);
        if (Math.abs(e.particlesystem.intensity - k) > 1e-4) e.particlesystem.intensity = k;
    };
}

export { Color };
