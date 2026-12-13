// Props built from primitives. Each returns its root entity. Placeholders for kit models:
// swap one at a time and keep the same origins (floor level, centred, facing +z).

import { Color, Entity, SHADOWUPDATE_THISFRAME } from 'playcanvas';
import { prim, node, mat } from './build.js';
import { PALETTE, LOOK } from '../look.js';
import * as F from './furniture.js';
import * as Yd from './yard.js';
import { block as carveBlock, rod, curve, merge, transform, carved, woodMat } from './carve.js';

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

export function bed(parent, pos, rot = 0, opts = {}) {
    return F.bed(parent, pos, rot, opts);
}

export function sofa(parent, pos, rot = 0, color = null) {
    return F.sofa(parent, pos, rot, color);
}

export function table(parent, pos, opts = {}) {
    return F.table(parent, pos, opts);
}

export function chair(parent, pos, rot = 0, opts = {}) {
    return F.chair(parent, pos, rot, opts);
}

export function fridge(parent, pos, rot = 0) {
    return F.fridge(parent, pos, rot); // the drawing-spot node sits on its door
}

export function counter(parent, pos, length = 1.6, rot = 0) {
    return F.counter(parent, pos, length, rot);
}

/** The garden tree. grow 0..1 scales it from sapling to a big shady tree; season tints its leaves. */
export function tree(parent, pos) {
    return Yd.tree(parent, pos, { seed: Math.round(pos[0] * 7 + pos[2] * 3) });
}

export function fence(parent, from, to, { h = 0.5, color = COLORS.white } = {}) {
    return Yd.picket(parent, from, to, { h, color });
}

/** A child's bicycle, built facing +z, wheels on the floor. */
export function bicycle(parent, pos = [0, 0, 0], color = COLORS.red) {
    return Yd.bicycle(parent, pos, color);
}

export function block(parent, pos, color, size = 0.12) {
    return F.block3(parent, pos, color, size, { seed: Math.round((pos[0] * 7 + pos[2] * 13 + color.r * 5) * 100) });
}

export function box(parent, pos, rot = 0, size = [0.45, 0.35, 0.4]) {
    return F.box(parent, pos, rot, size);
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
    const { root, face } = F.frame(parent, pos, rot, { seed: Math.round(pos[0] * 10) });
    // A little tower of blocks in the photo, its colours gone soft with years of sun.
    [COLORS.red, tint, PALETTE.childSignature].forEach((c, i) => prim(face, 'box', { pos: [0, -0.07 + i * 0.045, 0], scale: [0.04, 0.04, 0.003], color: F.chalky(c), shadows: false }));
    return F.fit(root, 'photo');
}

export function softToy(parent, pos, rot = [0, 0, 0]) {
    return F.teddy(parent, pos, rot);
}

export function guitar(parent, pos, rot = [0, 0, 0]) {
    return F.guitar(parent, pos, rot);
}

/** A poster: blocks of colour, nothing legible. */
export function poster(parent, pos, rot = [0, 0, 0], a = COLORS.blue, b = COLORS.red) {
    const r = F.poster(parent, pos, rot, { color: a, seed: Math.round(pos[2] * 10) });
    prim(r.face, 'cylinder', { pos: [0, 0.06, 0], rot: [90, 0, 0], scale: [0.2, 0.003, 0.2], color: F.chalky(b), shadows: false });
    prim(r.face, 'box', { pos: [0, -0.18, 0], scale: [0.3, 0.06, 0.003], color: F.chalky(COLORS.white), shadows: false });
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

/** A child's school bag: faded canvas, padded, a front pocket and a flap, straps into the shoulders. */
export function backpack(parent, color = LOOK.yard.backpack) {
    const r = node(parent, 'backpack', [0, 0.22, -0.16]);
    const soft = (w, h, d, seed, round, puff) => {
        const g = carveBlock(w, h, d, { edge: round, rough: 0.002, cell: 0.05, seed, centred: true });
        for (const p of g.v) if (p[2] < 0) p[2] -= puff * (1 - ((2 * p[0]) / w) ** 2) * (1 - ((2 * p[1]) / h) ** 2);
        return g;
    };
    const canvas = woodMat(color, { tex: 'weave', key: 'backpack', bump: 1.1, gloss: 0.06 });
    const trim = woodMat(new Color(color.r * 0.72, color.g * 0.72, color.b * 0.72), { tex: 'weave', key: 'backpack-trim', bump: 1.1, gloss: 0.06 });
    carved(r, soft(0.24, 0.27, 0.1, 1, 0.035, 0.02), canvas, { name: 'bag', texSize: 0.12 });
    carved(r, transform(soft(0.17, 0.1, 0.03, 2, 0.012, 0.012), { pos: [0, -0.06, -0.07] }), trim, { name: 'pocket', texSize: 0.12 });
    // The flap over the top, hanging a little down the back.
    const flap = carveBlock(0.21, 0.016, 0.12, { edge: 0.006, rough: 0.002, cell: 0.04, seed: 3, centred: true });
    for (const p of flap.v) if (p[2] < -0.02) p[1] -= (-p[2] - 0.02) * 1.4;
    carved(r, transform(flap, { pos: [0, 0.135, -0.01] }), trim, { name: 'flap', texSize: 0.12 });
    const straps = [rod(curve([[-0.04, 0.13, -0.005], [0, 0.17, 0.0], [0.04, 0.13, -0.005]], 6), 0.007, { sides: 5 })];
    for (const sx of [-1, 1]) straps.push(rod(curve([[sx * 0.07, 0.12, 0.05], [sx * 0.075, 0.15, 0.09], [sx * 0.08, 0.14, 0.13]], 5), 0.012, { sides: 5 }));
    carved(r, merge(...straps), trim, { name: 'straps', texSize: 0.12 });
    return r;
}

/** Hospital bed: a raised mattress with a backrest. */
export function hospitalBed(parent, pos, rot = 0) {
    return F.hospitalBed(parent, pos, rot);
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
    return F.armchair(parent, pos, rot);
}

/** A kit tree for the street and the park (the garden tree stays procedural: it grows with the eras). */
export function kitTree(parent, pos, kind = 'tree1', height = 3, rot = 0) {
    // A grown tree as tall as the kit tree it replaces (the crown top sits near 0.93 + 2.41 x growth).
    const t = Yd.tree(parent, pos, { seed: Math.round(rot) + kind.length });
    t.setGrowth(Math.max(0.2, Math.min(1, (height - 0.93) / 2.41)));
    t.setLocalEulerAngles(0, rot % 360, 0);
    return t;
}

/** Small scenery: bushes, rocks, tufts of grass. Silently skipped if the kit isn't loaded. */
export function scatter(parent, items) {
    Yd.scatter(parent, items);
}
