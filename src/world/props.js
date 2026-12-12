// Props built from primitives. Each returns its root entity. Placeholders for kit models:
// swap one at a time and keep the same origins (floor level, centred, facing +z).

import { Color, Entity, SHADOWUPDATE_THISFRAME } from 'playcanvas';
import { prim, node, mat } from './build.js';
import { PALETTE, LOOK } from '../look.js';
import { model } from './models.js';

export const COLORS = {
    red: new Color(0.86, 0.32, 0.28),
    blue: new Color(0.3, 0.5, 0.82),
    yellow: PALETTE.childSignature,
    green: new Color(0.38, 0.7, 0.4),
    white: new Color(0.95, 0.93, 0.88),
    leaf: new Color(0.36, 0.58, 0.3),
    grass: new Color(0.33, 0.45, 0.26), // under the full sun this still reads as fresh green; brighter went lime
    stone: new Color(0.7, 0.68, 0.64),
    road: new Color(0.32, 0.32, 0.35),
    brick: new Color(0.68, 0.4, 0.32)
};

export function bed(parent, pos, rot = 0, { length = 1.6, width = 0.85, cover = new Color(0.55, 0.65, 0.78) } = {}) {
    const r = node(parent, 'bed', pos, [0, rot, 0]);
    prim(r, 'box', { pos: [0, 0.18, 0], scale: [width, 0.2, length], color: PALETTE.wood });
    prim(r, 'box', { name: 'mattress', pos: [0, 0.33, 0], scale: [width - 0.06, 0.12, length - 0.06], color: COLORS.white });
    prim(r, 'box', { name: 'cover', pos: [0, 0.4, 0.15], scale: [width - 0.02, 0.04, length * 0.7], color: cover });
    prim(r, 'box', { name: 'pillow', pos: [0, 0.43, -length / 2 + 0.2], scale: [width * 0.7, 0.08, 0.26], color: COLORS.white });
    prim(r, 'box', { name: 'headboard', pos: [0, 0.45, -length / 2 + 0.03], scale: [width, 0.7, 0.06], color: PALETTE.wood });
    return r;
}

export function sofa(parent, pos, rot = 0, color = new Color(0.45, 0.52, 0.62)) {
    const r = node(parent, 'sofa', pos, [0, rot, 0]);
    // Shallow enough that a figure sitting back on it has its knees past the front edge.
    prim(r, 'box', { pos: [0, 0.2, -0.08], scale: [1.7, 0.3, 0.54], color });
    prim(r, 'box', { name: 'seat', pos: [0, 0.4, -0.05], scale: [1.5, 0.12, 0.46], color: new Color(color.r * 1.1, color.g * 1.1, color.b * 1.1) });
    prim(r, 'box', { name: 'back', pos: [0, 0.62, -0.28], scale: [1.7, 0.6, 0.18], color });
    for (const x of [-0.8, 0.8]) prim(r, 'box', { name: 'arm', pos: [x, 0.42, -0.08], scale: [0.16, 0.42, 0.54], color });
    prim(r, 'box', { name: 'cushion', pos: [-0.55, 0.58, -0.16], rot: [-15, 10, 0], scale: [0.32, 0.3, 0.1], color: PALETTE.childSignature });
    return r;
}

export function table(parent, pos, { w = 1.1, d = 0.7, h = 0.62, color = PALETTE.wood } = {}) {
    const r = node(parent, 'table', pos);
    prim(r, 'box', { name: 'top', pos: [0, h, 0], scale: [w, 0.05, d], color });
    for (const [x, z] of [[-w / 2 + 0.06, -d / 2 + 0.06], [w / 2 - 0.06, -d / 2 + 0.06], [-w / 2 + 0.06, d / 2 - 0.06], [w / 2 - 0.06, d / 2 - 0.06]]) {
        prim(r, 'box', { pos: [x, h / 2, z], scale: [0.05, h, 0.05], color });
    }
    return r;
}

export function chair(parent, pos, rot = 0, { h = 0.42, color = null, back = true } = {}) {
    if (!color) {
        const k = model('chair', parent, { pos, rot, height: h * 1.9 });
        if (k) return k;
    }
    color ??= PALETTE.wood;
    const r = node(parent, 'chair', pos, [0, rot, 0]);
    prim(r, 'box', { name: 'seat', pos: [0, h, 0], scale: [0.42, 0.05, 0.42], color });
    if (back) prim(r, 'box', { name: 'back', pos: [0, h + 0.3, -0.19], scale: [0.42, 0.55, 0.04], color });
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) prim(r, 'box', { pos: [x, h / 2, z], scale: [0.04, h, 0.04], color });
    return r;
}

export function fridge(parent, pos, rot = 0) {
    const k = model('fridge', parent, { pos, rot, dims: [0.64, 1.4, 0.56] }); // a head taller than a grown-up, not half again their height
    if (k) {
        node(k, 'drawing-spot', [-0.05, 0.8, k.size.z / 2 + 0.012]);
        return k;
    }
    const r = node(parent, 'fridge', pos, [0, rot, 0]);
    prim(r, 'box', { pos: [0, 0.85, 0], scale: [0.7, 1.7, 0.62], color: COLORS.white, material: mat(COLORS.white, { gloss: 0.6 }) });
    prim(r, 'box', { pos: [0, 1.2, 0.315], scale: [0.66, 0.015, 0.01], color: new Color(0.7, 0.7, 0.7) });
    prim(r, 'box', { pos: [0.27, 0.9, 0.33], scale: [0.03, 0.4, 0.03], color: new Color(0.6, 0.6, 0.6) });
    // A spot on the door where the drawing goes.
    node(r, 'drawing-spot', [-0.05, 0.85, 0.322]);
    return r;
}

export function counter(parent, pos, length = 1.6, rot = 0) {
    const r = node(parent, 'counter', pos, [0, rot, 0]);
    const half = length / 2;
    if (model('counterSink', r, { pos: [-half / 2, 0, 0], dims: [half, 0.9, 0.62] }) && model('counter', r, { pos: [half / 2, 0, 0], dims: [half, 0.9, 0.62] })) return r;
    for (const c of [...r.children]) c.destroy();
    prim(r, 'box', { pos: [0, 0.42, 0], scale: [length, 0.84, 0.6], color: new Color(0.82, 0.8, 0.74) });
    prim(r, 'box', { pos: [0, 0.86, 0], scale: [length + 0.04, 0.05, 0.64], color: PALETTE.woodDark });
    // Kettle.
    prim(r, 'cylinder', { pos: [length / 2 - 0.3, 0.98, 0], scale: [0.18, 0.2, 0.18], color: COLORS.red });
    return r;
}

/** The garden tree. grow 0..1 scales it from sapling to a big shady tree; season tints its leaves. */
export function tree(parent, pos) {
    const r = node(parent, 'tree', pos);
    const trunk = prim(r, 'cylinder', { name: 'trunk', pos: [0, 0.5, 0], scale: [0.16, 1, 0.16], color: PALETTE.woodDark });
    const crown = node(r, 'crown', [0, 1.1, 0]);
    const blobs = [
        prim(crown, 'sphere', { pos: [0, 0.2, 0], scale: [1.1, 0.9, 1.1], color: COLORS.leaf }),
        prim(crown, 'sphere', { pos: [0.35, 0.0, 0.2], scale: [0.7, 0.6, 0.7], color: COLORS.leaf }),
        prim(crown, 'sphere', { pos: [-0.3, 0.05, -0.2], scale: [0.75, 0.65, 0.75], color: COLORS.leaf }),
        prim(crown, 'sphere', { pos: [0.05, 0.45, -0.1], scale: [0.7, 0.6, 0.7], color: COLORS.leaf })
    ];
    r.setGrowth = (grow, leaf = COLORS.leaf) => {
        const h = 0.6 + 1.6 * grow;
        trunk.setLocalScale(0.06 + 0.14 * grow, h, 0.06 + 0.14 * grow);
        trunk.setLocalPosition(0, h / 2, 0);
        const c = 0.35 + 0.85 * grow;
        crown.setLocalScale(c, c, c);
        crown.setLocalPosition(0, h, 0);
        const m = mat(leaf, { gloss: 0.15 });
        for (const b of blobs) b.render.meshInstances[0].material = m;
    };
    r.setGrowth(0.3);
    return r;
}

export function fence(parent, from, to, { h = 0.5, color = COLORS.white } = {}) {
    const r = node(parent, 'fence');
    const dx = to[0] - from[0], dz = to[1] - from[1];
    const len = Math.hypot(dx, dz);
    const n = Math.max(2, Math.round(len / 0.3));
    const rot = (Math.atan2(dx, dz) * 180) / Math.PI;
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        prim(r, 'box', { pos: [from[0] + dx * t, h / 2, from[1] + dz * t], rot: [0, rot, 0], scale: [0.05, h, 0.05], color });
    }
    for (const y of [h * 0.35, h * 0.8]) prim(r, 'box', { pos: [from[0] + dx / 2, y, from[1] + dz / 2], rot: [0, rot, 0], scale: [0.03, 0.05, len], color });
    return r;
}

/** A child's bicycle, built facing +z, wheels on the floor. */
export function bicycle(parent, pos = [0, 0, 0], color = COLORS.red) {
    const r = node(parent, 'bicycle', pos);
    const wheels = [];
    for (const z of [-0.33, 0.33]) {
        const w = node(r, 'wheel', [0, 0.2, z]);
        prim(w, 'cylinder', { rot: [0, 0, 90], scale: [0.4, 0.04, 0.4], color: new Color(0.15, 0.15, 0.17) });
        prim(w, 'cylinder', { rot: [0, 0, 90], scale: [0.26, 0.05, 0.26], color: new Color(0.7, 0.7, 0.72) });
        prim(w, 'box', { scale: [0.06, 0.3, 0.03], color: new Color(0.5, 0.5, 0.52) });
        wheels.push(w);
    }
    prim(r, 'box', { name: 'frame', pos: [0, 0.32, 0], rot: [-12, 0, 0], scale: [0.05, 0.05, 0.6], color });
    prim(r, 'box', { pos: [0, 0.3, -0.18], rot: [20, 0, 0], scale: [0.05, 0.26, 0.05], color });
    prim(r, 'box', { pos: [0, 0.36, 0.3], rot: [-15, 0, 0], scale: [0.05, 0.32, 0.05], color });
    node(r, 'seat-spot', [0, 0.42, -0.16]);
    prim(r, 'box', { name: 'seat', pos: [0, 0.41, -0.16], scale: [0.1, 0.04, 0.18], color: new Color(0.15, 0.13, 0.12) });
    prim(r, 'box', { name: 'bars', pos: [0, 0.52, 0.3], scale: [0.36, 0.03, 0.03], color: new Color(0.2, 0.2, 0.22) });
    node(r, 'grip-left', [0.17, 0.52, 0.3]);
    node(r, 'grip-right', [-0.17, 0.52, 0.3]);
    // The crank: two arms and two pedals that turn as the bike rolls (the chapter turns it).
    const crank = node(r, 'crank', [0, 0.23, -0.02]);
    const dark = new Color(0.2, 0.2, 0.22);
    prim(crank, 'cylinder', { name: 'chainring', rot: [0, 0, 90], scale: [0.09, 0.02, 0.09], color: new Color(0.6, 0.6, 0.62) });
    r.pedals = [];
    for (const side of [1, -1]) {
        prim(crank, 'box', { name: 'crank-arm', pos: [side * 0.04, side * -0.03, 0], scale: [0.015, 0.075, 0.02], color: dark });
        const pedal = node(crank, side > 0 ? 'pedal-left' : 'pedal-right', [side * 0.065, side * -0.065, 0]);
        prim(pedal, 'box', { scale: [0.05, 0.015, 0.035], color: dark });
        r.pedals.push(pedal);
    }
    r.crank = crank;
    r.wheels = wheels;
    return r;
}

export function block(parent, pos, color, size = 0.12) {
    return prim(parent, 'box', { name: 'block', pos, scale: [size, size, size], color });
}

export function box(parent, pos, rot = 0, size = [0.45, 0.35, 0.4]) {
    const k = model('box', parent, { pos, rot, dims: size });
    if (k) return k;
    const r = node(parent, 'box', pos, [0, rot, 0]);
    prim(r, 'box', { pos: [0, size[1] / 2, 0], scale: size, color: new Color(0.72, 0.56, 0.38) });
    prim(r, 'box', { pos: [0, size[1] + 0.005, 0], scale: [size[0] + 0.01, 0.01, 0.06], color: new Color(0.82, 0.72, 0.55) });
    return r;
}

/** A sheet of paper with coloured strokes on it. No legible marks, ever. */
export function drawing(parent, pos, rot = [0, 0, 0], colors = []) {
    const r = node(parent, 'drawing', pos, rot);
    prim(r, 'box', { scale: [0.3, 0.004, 0.22], color: COLORS.white, shadows: false });
    r.strokes = node(r, 'strokes');
    r.setColors = cs => {
        for (const c of [...r.strokes.children]) c.destroy();
        cs.forEach((c, i) => {
            // A sun, a house, a person: just loose shapes in the chosen colours.
            if (i === 0) {
                prim(r.strokes, 'cylinder', { pos: [0.08, 0.004, -0.05], scale: [0.07, 0.003, 0.07], color: c, shadows: false });
                for (let k = 0; k < 3; k++) prim(r.strokes, 'box', { pos: [-0.08 + k * 0.05, 0.004, 0.05], rot: [0, 30 + k * 40, 0], scale: [0.06, 0.003, 0.012], color: c, shadows: false });
            } else {
                // Two stick people holding hands, a big one and a small one: unmistakably people,
                // never a stroke that could be read as a number or a letter.
                const line = (x, z, len, deg) => prim(r.strokes, 'box', { pos: [x, 0.004, z], rot: [0, deg, 0], scale: [len, 0.003, 0.01], color: c, shadows: false });
                const person = (x, k) => {
                    prim(r.strokes, 'cylinder', { pos: [x, 0.004, -0.06 * k], scale: [0.034 * k, 0.003, 0.034 * k], color: c, shadows: false });
                    line(x, -0.005 * k, 0.07 * k, 90); // body
                    line(x, -0.02 * k, 0.07 * k, 0); // arms
                    line(x - 0.014 * k, 0.045 * k, 0.045 * k, 60); // legs
                    line(x + 0.014 * k, 0.045 * k, 0.045 * k, -60);
                };
                person(-0.1, 1);
                person(-0.035, 0.7);
            }
        });
    };
    r.setColors(colors);
    return r;
}

export function crayon(parent, pos, color) {
    const r = prim(parent, 'cylinder', { name: 'crayon', pos, rot: [0, 0, 90], scale: [0.025, 0.12, 0.025], color });
    r.color = color;
    return r;
}

/** A framed photo: only colour shapes inside the frame, never anything legible. */
export function photo(parent, pos, rot = [0, 0, 0], tint = COLORS.blue) {
    const r = node(parent, 'photo', pos, rot);
    prim(r, 'box', { scale: [0.2, 0.26, 0.025], color: PALETTE.woodDark });
    prim(r, 'box', { pos: [0, 0, 0.014], scale: [0.16, 0.22, 0.005], color: new Color(0.85, 0.82, 0.74), shadows: false });
    // A little tower of blocks in the photo.
    [COLORS.red, COLORS.blue, PALETTE.childSignature].forEach((c, i) => prim(r, 'box', { pos: [0, -0.07 + i * 0.045, 0.018], scale: [0.04, 0.04, 0.004], color: c, shadows: false }));
    return r;
}

export function softToy(parent, pos, rot = [0, 0, 0]) {
    const k = model('plushie', parent, { pos, rot, height: 0.3 });
    if (k) return k;
    const r = node(parent, 'soft-toy', pos, rot);
    const fur = new Color(0.72, 0.55, 0.42);
    prim(r, 'sphere', { pos: [0, 0.07, 0], scale: [0.16, 0.15, 0.13], color: fur });
    prim(r, 'sphere', { pos: [0, 0.18, 0], scale: [0.12, 0.11, 0.11], color: fur });
    prim(r, 'sphere', { pos: [-0.05, 0.24, 0], scale: [0.045, 0.045, 0.03], color: new Color(0.6, 0.44, 0.33) });
    prim(r, 'sphere', { pos: [0.05, 0.24, 0], scale: [0.045, 0.045, 0.03], color: new Color(0.6, 0.44, 0.33) });
    return r;
}

export function guitar(parent, pos, rot = [0, 0, 0]) {
    const k = model('guitar', parent, { pos, rot, height: 0.9 });
    if (k) return k;
    const r = node(parent, 'guitar', pos, rot);
    prim(r, 'sphere', { pos: [0, 0.16, 0], scale: [0.3, 0.32, 0.1], color: new Color(0.7, 0.4, 0.2) });
    prim(r, 'sphere', { pos: [0, 0.36, 0], scale: [0.22, 0.22, 0.09], color: new Color(0.7, 0.4, 0.2) });
    prim(r, 'box', { pos: [0, 0.62, 0], scale: [0.05, 0.42, 0.03], color: PALETTE.woodDark });
    return r;
}

/** A poster: blocks of colour, nothing legible. */
export function poster(parent, pos, rot = [0, 0, 0], a = COLORS.blue, b = COLORS.red) {
    const r = node(parent, 'poster', pos, rot);
    prim(r, 'box', { scale: [0.4, 0.55, 0.01], color: a, shadows: false });
    prim(r, 'cylinder', { pos: [0, 0.06, 0.007], rot: [90, 0, 0], scale: [0.2, 0.004, 0.2], color: b, shadows: false });
    prim(r, 'box', { pos: [0, -0.18, 0.007], scale: [0.3, 0.06, 0.004], color: COLORS.white, shadows: false });
    return r;
}

export function lampLight(parent, pos, color, intensity = 1, range = 3, { shadows = false } = {}) {
    const e = new Entity('lamp-light');
    e.addComponent('light', {
        type: 'omni', color, intensity, range, falloffMode: 0,
        castShadows: shadows,
        shadowResolution: LOOK.light.lamp.shadowResolution,
        shadowBias: 0.2,
        normalOffsetBias: 0.05,
        // A lamp never moves: its shadow of the room is drawn once per scene, not every frame.
        shadowUpdateMode: SHADOWUPDATE_THISFRAME
    });
    if (shadows) e.tags.add('static-shadow');
    e.setLocalPosition(...pos);
    parent.addChild(e);
    return e;
}

export function backpack(parent, color = COLORS.blue) {
    const r = node(parent, 'backpack', [0, 0.22, -0.16]);
    prim(r, 'box', { scale: [0.24, 0.26, 0.12], color });
    prim(r, 'box', { pos: [0, -0.06, -0.065], scale: [0.18, 0.1, 0.02], color: new Color(color.r * 0.8, color.g * 0.8, color.b * 0.8) });
    return r;
}

/** Hospital bed: a raised mattress with a backrest. */
export function hospitalBed(parent, pos, rot = 0) {
    const r = node(parent, 'hospital-bed', pos, [0, rot, 0]);
    const frame = new Color(0.82, 0.84, 0.86);
    prim(r, 'box', { pos: [0, 0.32, 0], scale: [0.9, 0.16, 1.9], color: frame });
    prim(r, 'box', { name: 'mattress', pos: [0, 0.46, 0.15], scale: [0.84, 0.12, 1.5], color: COLORS.white });
    prim(r, 'box', { name: 'backrest', pos: [0, 0.66, -0.72], rot: [35, 0, 0], scale: [0.84, 0.06, 0.55], color: frame });
    prim(r, 'box', { name: 'pillow', pos: [0, 0.8, -0.8], rot: [35, 0, 0], scale: [0.46, 0.1, 0.26], color: COLORS.white });
    // A thick duvet from the hips to the foot, deep enough that legs lying under it stay hidden.
    const duvet = new Color(0.62, 0.74, 0.8);
    prim(r, 'box', { name: 'blanket', pos: [0, 0.6, 0.33], scale: [0.88, 0.22, 1.04], color: duvet });
    // Soft, rolled long edges and a turned-down white hem at the top, so it reads as a duvet, not a slab.
    for (const x of [-0.44, 0.44]) prim(r, 'cylinder', { pos: [x, 0.6, 0.33], rot: [90, 0, 0], scale: [0.2, 1.04, 0.22], color: duvet, shadows: false });
    prim(r, 'cylinder', { name: 'hem', pos: [0, 0.69, -0.17], rot: [0, 0, 90], scale: [0.09, 0.96, 0.12], color: COLORS.white, shadows: false });
    for (const [x, z] of [[-0.4, -0.85], [0.4, -0.85], [-0.4, 0.85], [0.4, 0.85]]) prim(r, 'cylinder', { pos: [x, 0.13, z], scale: [0.05, 0.26, 0.05], color: frame });
    prim(r, 'box', { pos: [0, 0.75, -0.98], scale: [0.95, 0.6, 0.05], color: frame });
    return r;
}

/** A soft ring of light on the floor that marks something you can reach for. */
export function ringMesh(parent) {
    const r = node(parent, 'hint-ring');
    const m = mat(new Color(1, 0.85, 0.6), { emissive: new Color(1, 0.75, 0.45), emissiveIntensity: 1.2, opacity: 0.35 });
    prim(r, 'cylinder', { scale: [0.5, 0.004, 0.5], material: m, shadows: false });
    return r;
}

/** A deep, worn armchair: where the grandparent sits at the end. */
export function armchair(parent, pos, rot = 0) {
    return model('armchair', parent, { pos, rot, height: 0.95 }) ?? chair(parent, pos, rot, { h: 0.44, color: PALETTE.wood });
}

/** A kit tree for the street and the park (the garden tree stays procedural: it grows with the eras). */
export function kitTree(parent, pos, kind = 'tree1', height = 3, rot = 0) {
    return model(kind, parent, { pos, rot, height }) ?? tree(parent, pos);
}

/** Small scenery: bushes, rocks, tufts of grass. Silently skipped if the kit isn't loaded. */
export function scatter(parent, items) {
    // Tufts and pebbles under a quarter metre cast nothing worth a shadow draw.
    for (const [kind, x, z, size, rot = 0] of items) model(kind, parent, { pos: [x, 0, z], rot, height: size, shadows: size >= 0.25 });
}
