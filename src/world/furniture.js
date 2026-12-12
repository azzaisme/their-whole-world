// Carved, worn furniture and toys for the house (docs/reference/floating-nursery.jpg). Each
// builder keeps the origin, size and part names of the primitive prop it replaces (floor level,
// centred, facing +z), so chapters and marks are unchanged. Wood is woodMat over the weathered
// scans; fabric is the weave, quilt or rug scans; nothing is perfectly square.

import { Color } from 'playcanvas';
import { block, lathe, rod, curve, merge, transform, carved, woodMat, rng, boxGeo, jitter } from './carve.js';
import { node } from './build.js';
import { LOOK, PALETTE } from '../look.js';

const FUR = () => LOOK.furniture;

/** Put several carved pieces in one draw: parts are [geometry] already placed in the prop's space. */
function piece(parent, name, parts, material, opts = {}) {
    return carved(parent, merge(...parts), material, { name, ...opts });
}

const at = (g, x, y, z, o = {}) => transform(g, { pos: [x, y, z], ...o });

/** A turned spindle or post: profile radius r, height h, standing at (x, z). */
function spindle(x, z, h, r, { y = 0, seed = 1, sides = 7, beads = true } = {}) {
    const prof = beads
        ? [[r * 1.1, 0], [r, h * 0.1], [r * 0.75, h * 0.2], [r * 0.9, h * 0.5], [r * 0.7, h * 0.8], [r * 1.05, h * 0.9], [r * 0.9, h]]
        : [[r, 0], [r * 0.9, h * 0.5], [r, h]];
    return at(lathe(prof, { sides, seed, rough: r * 0.06 }), x, y, z);
}

// ---------------------------------------------------------------------------------------------

/** The rocking chair: spindle back, arms, a cushion, curved rockers. Seat top at about 0.47. */
export function rockingChair(root) {
    const F = FUR().rocking, wood = woodMat(F.wood, { tex: 'grain' });
    const w = 0.54, d = 0.48, seatY = 0.42;
    const parts = [];
    parts.push(at(block(w, 0.045, d, { edge: 0.012, seed: 1 }), 0, seatY - 0.045, 0));
    // Legs, splayed a touch, from the rockers up to the seat; the back legs run on up as back posts.
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            const top = sz < 0 ? 1.05 : seatY;
            parts.push(rod([[sx * (w / 2 - 0.03), 0.06, sz * (d / 2 - 0.04)], [sx * (w / 2 - 0.035), top * 0.5, sz * (d / 2 - 0.035) - (sz < 0 ? 0.02 : 0)], [sx * (w / 2 - 0.04), top, sz * (d / 2 - 0.03) - (sz < 0 ? 0.08 : 0)]], 0.02, { sides: 7, seed: 10 + sx + sz * 3 }));
        }
        // Rocker: a long shallow curve under each side.
        parts.push(rod(curve([[sx * (w / 2 - 0.03), 0.1, -0.46], [sx * (w / 2 - 0.03), -0.035, 0], [sx * (w / 2 - 0.03), 0.09, 0.44]], 12), 0.022, { sides: 6, seed: 20 + sx }));
        // Arm: a slab from back post to a front post, a little higher at the back.
        parts.push(at(block(0.06, 0.03, d + 0.06, { edge: 0.01, seed: 30 + sx }), sx * (w / 2 - 0.01), seatY + 0.2, 0.01, { rotX: 4 }));
        parts.push(rod([[sx * (w / 2 - 0.02), seatY, d / 2 - 0.05], [sx * (w / 2 - 0.015), seatY + 0.2, d / 2 - 0.03]], 0.016, { sides: 6, seed: 40 + sx }));
    }
    // Back: a top rail and spindles, leaning back.
    parts.push(at(block(w - 0.02, 0.09, 0.035, { edge: 0.012, seed: 50 }), 0, 1.0, -d / 2 - 0.05, { rotX: -10 }));
    for (let i = 0; i < 5; i++) {
        const x = -0.18 + i * 0.09;
        parts.push(rod([[x, seatY, -d / 2 + 0.02], [x, 0.72, -d / 2 - 0.02], [x, 0.97, -d / 2 - 0.045]], 0.012, { sides: 6, seed: 60 + i }));
    }
    piece(root, 'frame', parts, wood, { grain: 'y', texSize: 0.6 });
    // A cushion, plump and a little lumpy, tied on.
    const c = boxGeo(w - 0.06, 0.06, d - 0.06, { cell: 0.08 });
    for (const p of c.v) p[1] *= 1 - 0.55 * Math.max(Math.abs(p[0]) / (w / 2), Math.abs(p[2]) / (d / 2)) ** 3;
    jitter(c, 0.004, 7);
    carved(root, at(c, 0, seatY + 0.025, 0.01), woodMat(F.cushion, { tex: 'quilt', key: 'cushion' }), { name: 'cushion', texSize: 0.35 });
    node(root, 'seat');
    return root;
}

/**
 * The cot: turned posts, arched ends, slatted sides (the wall side let down), a mattress under a
 * patchwork quilt and a pillow. Keeps w 1.1, d 0.62, h 0.85 and the mattress top at about 0.4.
 */
export function cot(root) {
    const F = FUR().cot, wood = woodMat(F.wood, { tex: 'grain' });
    const w = 1.1, d = 0.62, h = 0.85;
    const parts = [];
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
        parts.push(spindle(x, z, h + 0.06, 0.03, { seed: 3 + x * 10 + z * 7 }));
        parts.push(at(lathe([[0.03, 0], [0.04, 0.02], [0.025, 0.05], [0, 0.06]], { sides: 7 }), x, h + 0.06, z)); // finials
    }
    // Arched solid ends at the head and foot.
    for (const sx of [-1, 1]) {
        const g = boxGeo(0.03, 0.5, d - 0.06, { cell: 0.06 });
        for (const p of g.v) if (p[1] > 0) p[1] += 0.12 * (1 - ((2 * p[2]) / (d - 0.06)) ** 2);
        jitter(g, 0.002, 9 + sx);
        parts.push(at(g, sx * (w / 2), 0.33 + 0.25, 0));
        parts.push(at(block(0.04, 0.05, d, { edge: 0.01, seed: 12 + sx }), sx * (w / 2), 0.26, 0));
    }
    // Long sides: bottom rail, top rail, slats. The side toward the wall (z < 0) is let down.
    for (const sz of [-1, 1]) {
        const top = sz < 0 ? LOOK.house.cotDropSide : h - 0.03;
        parts.push(at(block(w, 0.045, 0.04, { edge: 0.01, seed: 20 + sz }), 0, top - 0.02, sz * (d / 2)));
        parts.push(at(block(w, 0.04, 0.035, { edge: 0.01, seed: 22 + sz }), 0, 0.28, sz * (d / 2)));
        const n = 10;
        for (let i = 1; i < n; i++) {
            const x = -w / 2 + (w / n) * i;
            parts.push(rod([[x, 0.3, sz * (d / 2)], [x + 0.002, (0.3 + top) / 2, sz * (d / 2)], [x, top - 0.02, sz * (d / 2)]], 0.011, { sides: 5, seed: 30 + i + sz * 20 }));
        }
    }
    piece(root, 'frame', parts, wood, { grain: 'y', texSize: 0.5 });
    // Mattress (named: chapters lay the baby on it) and the quilt over most of it.
    carved(root, at(block(w - 0.06, 0.1, d - 0.07, { edge: 0.03, rough: 0.003, seed: 41 }), 0, 0.29, 0), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'mattress', texSize: 0.3 });
    const q = boxGeo(w * 0.66, 0.03, d - 0.02, { cell: 0.06 });
    for (const p of q.v) {
        const edge = Math.abs(p[2]) / ((d - 0.02) / 2);
        p[1] -= edge ** 4 * 0.035; // the quilt drapes down at the sides
        if (edge > 0.98) p[2] *= 1.04;
    }
    jitter(q, 0.006, 43, [0.4, 1, 0.4]);
    carved(root, at(q, 0.14, 0.405, 0), woodMat(new Color(1, 1, 1), { tex: 'quilt', key: 'quilt' }), { name: 'quilt', planar: { u: [0, -0.4, 0.6], v: [2, -0.35, 0.6] } });
    const pl = block(0.22, 0.06, d * 0.6, { edge: 0.025, rough: 0.004, seed: 44 });
    carved(root, at(pl, -w / 2 + 0.17, 0.39, 0), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'pillow', texSize: 0.3 });
    return root;
}

/** A chest of drawers w x h x d (front faces +z, base on the floor): panelled drawer fronts, knobs. */
export function drawers(root, { w = 0.9, h = 0.76, d = 0.48, rows = 3, seed = 1 } = {}) {
    const F = FUR().drawers, wood = woodMat(F.wood, { tex: 'grain' }), front = woodMat(F.front, { tex: 'worn' });
    const body = [
        at(block(w, h - 0.08, d - 0.02, { edge: 0.008, seed }), 0, 0.06, -0.01),
        at(block(w + 0.04, 0.035, d + 0.02, { edge: 0.012, seed: seed + 1 }), 0, h - 0.035, 0)
    ];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.push(at(lathe([[0.03, 0], [0.022, 0.03], [0.03, 0.06]], { sides: 6, seed: seed + sx + sz }), sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05)));
    piece(root, 'body', body, wood, { grain: 'x', texSize: 0.6 });
    const fronts = [], knobs = [];
    const dh = (h - 0.14) / rows;
    for (let i = 0; i < rows; i++) {
        const y = 0.08 + i * dh;
        fronts.push(at(block(w - 0.06, dh - 0.02, 0.02, { edge: 0.006, seed: seed + 10 + i }), 0, y + 0.01, d / 2 - 0.005));
        fronts.push(at(block(w - 0.2, dh - 0.09, 0.01, { edge: 0.004, seed: seed + 20 + i }), 0, y + 0.045, d / 2 + 0.008));
        for (const sx of rows > 2 ? [-1, 1] : [0]) knobs.push(at(lathe([[0.012, 0], [0.02, 0.012], [0.016, 0.025], [0, 0.028]], { sides: 7, seed: seed + i }), sx * w * 0.25, y + dh / 2, d / 2 + 0.01, { rotX: 90 }));
    }
    piece(root, 'fronts', fronts, front, { grain: 'x', texSize: 0.5 });
    piece(root, 'knobs', knobs, woodMat(F.knob, { tex: 'fine' }), { shadows: false, texSize: 0.2 });
    return root;
}

/** A wall shelf: a worn board on two carved brackets, its back against the wall (local -z). */
export function shelf(root, { w = 0.9, d = 0.22 } = {}) {
    const wood = woodMat(FUR().shelf, { tex: 'grain' });
    const parts = [at(block(w, 0.035, d, { edge: 0.008, seed: 3 }), 0, -0.02, 0)];
    for (const sx of [-1, 1]) {
        const g = boxGeo(0.03, 0.16, d - 0.03, { cell: 0.05 });
        for (const p of g.v) if (p[1] < 0) p[2] = Math.min(p[2], -d / 2 + 0.02 + (p[1] + 0.08) * 1.2); // a sloped bracket
        parts.push(at(g, sx * (w / 2 - 0.1), -0.1, -0.01));
    }
    piece(root, 'board', parts, wood, { grain: 'x', texSize: 0.6 });
    return root;
}

/** A bed (headboard at local -z): carved frame and legs, mattress, a quilt in `cover`, pillow. */
export function bed(parent, pos, rot = 0, { length = 1.6, width = 0.85, cover = null } = {}) {
    const F = FUR().bed;
    const r = node(parent, 'bed', pos, [0, rot, 0]);
    const wood = woodMat(F.wood, { tex: 'grain' });
    const parts = [];
    for (const sx of [-1, 1]) parts.push(at(block(0.05, 0.16, length, { edge: 0.012, seed: 4 + sx }), sx * (width / 2 - 0.02), 0.1, 0));
    parts.push(at(block(width, 0.16, 0.05, { edge: 0.012, seed: 7 }), 0, 0.1, length / 2 - 0.02));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(spindle(sx * (width / 2 - 0.02), sz * (length / 2 - 0.02), sz < 0 ? 0.85 : 0.42, 0.032, { seed: 10 + sx * 2 + sz, beads: sz < 0 }));
    const hb = boxGeo(width - 0.06, 0.42, 0.035, { cell: 0.08 });
    for (const p of hb.v) if (p[1] > 0) p[1] += 0.08 * (1 - ((2 * p[0]) / (width - 0.06)) ** 2);
    jitter(hb, 0.002, 12);
    parts.push(at(hb, 0, 0.5, -length / 2 + 0.02));
    piece(r, 'frame', parts, wood, { grain: 'y', texSize: 0.6 });
    carved(r, at(block(width - 0.08, 0.13, length - 0.1, { edge: 0.035, rough: 0.003, seed: 13 }), 0, 0.22, 0.01), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'mattress', texSize: 0.3 });
    // The quilt: draped over the sides and foot, turned down below the pillow.
    const q = boxGeo(width - 0.02, 0.035, length * 0.72, { cell: 0.08 });
    for (const p of q.v) {
        const ex = Math.abs(p[0]) / ((width - 0.02) / 2);
        p[1] -= ex ** 5 * 0.06;
    }
    jitter(q, 0.006, 14, [0.4, 1, 0.4]);
    const tint = cover ? new Color(0.55 + cover.r * 0.5, 0.55 + cover.g * 0.5, 0.55 + cover.b * 0.5) : new Color(1, 1, 1);
    carved(r, at(q, 0, 0.355, length * 0.13), woodMat(tint, { tex: 'quilt', key: 'quilt' }), { name: 'cover', planar: { u: [0, -width / 2, 0.6], v: [2, -length / 2, 0.6] } });
    carved(r, at(block(width * 0.62, 0.08, 0.28, { edge: 0.035, rough: 0.005, seed: 15 }), 0, 0.35, -length / 2 + 0.22), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'pillow', texSize: 0.3 });
    return r;
}

/** A table: worn top on four turned legs, with an apron. */
export function table(parent, pos, { w = 1.1, d = 0.7, h = 0.62, color = null, seed = 1 } = {}) {
    const r = node(parent, 'table', pos);
    const wood = woodMat(color ?? FUR().table, { tex: 'grain' });
    const parts = [at(block(w, 0.045, d, { edge: 0.014, rough: 0.004, seed }), 0, h - 0.045, 0)];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(spindle(sx * (w / 2 - 0.07), sz * (d / 2 - 0.07), h - 0.045, 0.028, { seed: seed + sx + sz * 2 }));
    parts.push(at(block(w - 0.12, 0.08, 0.025, { seed: seed + 5 }), 0, h - 0.125, d / 2 - 0.07), at(block(w - 0.12, 0.08, 0.025, { seed: seed + 6 }), 0, h - 0.125, -d / 2 + 0.07));
    piece(r, 'top', parts, wood, { grain: 'x', texSize: 0.7 });
    return r;
}

/** A plain kitchen chair facing +z: seat at h, spindle back (unless back: false). */
export function chair(parent, pos, rot = 0, { h = 0.42, color = null, back = true, seed = 1 } = {}) {
    const r = node(parent, 'chair', pos, [0, rot, 0]);
    const wood = woodMat(color ?? FUR().chair, { tex: 'grain' });
    const s = 0.42;
    const parts = [at(block(s, 0.04, s, { edge: 0.012, seed }), 0, h - 0.04, 0)];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const top = back && sz < 0 ? h + 0.5 : h - 0.04;
        parts.push(rod([[sx * (s / 2 - 0.03), 0, sz * (s / 2 - 0.03)], [sx * (s / 2 - 0.035), top, sz * (s / 2 - 0.035) - (back && sz < 0 ? 0.03 : 0)]], 0.018, { sides: 6, seed: seed + sx * 3 + sz }));
    }
    if (back) {
        parts.push(at(block(s - 0.02, 0.07, 0.025, { seed: seed + 9 }), 0, h + 0.44, -s / 2 - 0.0));
        for (let i = 0; i < 3; i++) parts.push(rod([[-0.08 + i * 0.08, h - 0.02, -s / 2 + 0.03], [-0.08 + i * 0.08, h + 0.44, -s / 2 + 0.005]], 0.01, { sides: 5, seed: seed + 20 + i }));
    }
    parts.push(at(block(s - 0.08, 0.02, 0.02, { seed: seed + 30 }), 0, 0.14, s / 2 - 0.03));
    piece(r, 'frame', parts, wood, { grain: 'y', texSize: 0.5 });
    return r;
}

/**
 * The sofa: a carved wooden base and feet under soft, lumpy linen cushions. Same footprint and
 * seat as before (named seat, back, arm, cushion).
 */
export function sofa(parent, pos, rot = 0, color = null) {
    const F = FUR().sofa;
    const r = node(parent, 'sofa', pos, [0, rot, 0]);
    const cloth = woodMat(color ?? F.cloth, { tex: 'weave', key: 'sofa' });
    const soft = (w, h, d, seed, round = 0.04) => {
        const g = block(w, h, d, { edge: round, rough: 0.004, cell: 0.08, seed, centred: true });
        for (const p of g.v) if (p[1] > 0) p[1] += 0.012 * (1 - ((2 * p[0]) / w) ** 2); // plump in the middle
        return g;
    };
    carved(r, at(soft(1.7, 0.3, 0.54, 1, 0.03), 0, 0.2, -0.08), cloth, { name: 'base', texSize: 0.35 });
    for (const [x, sd] of [[-0.38, 2], [0.38, 3]]) carved(r, at(soft(0.74, 0.12, 0.46, sd), x, 0.41, -0.05), cloth, { name: 'seat', texSize: 0.35 });
    carved(r, at(soft(1.7, 0.6, 0.18, 4, 0.06), 0, 0.62, -0.28, { rotX: -6 }), cloth, { name: 'back', texSize: 0.35 });
    for (const x of [-0.8, 0.8]) carved(r, at(soft(0.16, 0.42, 0.54, 5 + x * 10, 0.06), x, 0.42, -0.08), cloth, { name: 'arm', texSize: 0.35 });
    carved(r, at(soft(0.32, 0.3, 0.1, 6, 0.04), -0.55, 0.58, -0.16, { rotX: -15, rotY: 10 }), woodMat(PALETTE.childSignature, { tex: 'weave', key: 'cushion' }), { name: 'cushion', texSize: 0.3 });
    const feet = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) feet.push(at(lathe([[0.03, 0], [0.025, 0.03], [0.035, 0.06]], { sides: 6, seed: sx + sz * 2 }), sx * 0.78, -0.01, -0.08 + sz * 0.22));
    piece(r, 'feet', feet, woodMat(F.feet, { tex: 'grain' }), { shadows: false });
    return r;
}

/** A child's wooden building block, painted and worn: cube, or an arch or roof piece. */
export function block3(parent, pos, color, size = 0.12, { shape = 'cube', seed = 1, rot = [0, 0, 0] } = {}) {
    const g = block(size, size, size, { edge: size * 0.12, rough: size * 0.015, cell: size, seed, centred: true });
    if (shape === 'roof') for (const p of g.v) if (p[1] > 0) p[0] *= 0.05;
    return carved(parent, g, woodMat(color, { tex: 'worn', key: 'paint' }), { name: 'block', pos, rot, texSize: 0.25, shadows: size >= 0.1 });
}

/** A lamp: turned wooden stand, a cloth shade (returned so its material can be swapped). */
export function lampStand(root, { height = 0.3, floor = false, shadeOff }) {
    const wood = woodMat(FUR().lamp, { tex: 'grain' });
    const h = height;
    const prof = floor
        ? [[0.13, 0], [0.12, 0.03], [0.03, 0.05], [0.022, 0.4], [0.03, 0.42], [0.02, h * 0.8], [0.026, h]]
        : [[0.075, 0], [0.07, 0.025], [0.03, 0.04], [0.045, h * 0.4], [0.02, h * 0.7], [0.022, h]];
    carved(root, lathe(prof, { sides: 9, seed: floor ? 5 : 3 }), wood, { name: 'stand', grain: 'y', texSize: 0.4 });
    const sh = lathe([[floor ? 0.17 : 0.13, 0], [floor ? 0.15 : 0.11, 0.06], [floor ? 0.09 : 0.065, floor ? 0.22 : 0.16]], { sides: 12, seed: 7, cap: false });
    const shade = carved(root, sh, shadeOff, { name: 'shade', pos: [0, floor ? h - 0.04 : h - 0.03, 0], shadows: false, texSize: 0.3 });
    return shade;
}

/**
 * A window in a wall (its face toward local +z): a wooden frame with a sill and glazing bars, and
 * a dark pane (named pane) the night and day colours are written into.
 */
export function windowFrame(root, { w = 1.0, h = 0.8, cols = 2, rows = 2, paneMaterial }) {
    const wood = woodMat(FUR().window, { tex: 'worn' });
    const parts = [];
    for (const sx of [-1, 1]) parts.push(at(block(0.06, h + 0.12, 0.06, { edge: 0.01, seed: 2 + sx }), sx * (w / 2 + 0.03), -h / 2 - 0.06, 0.02));
    parts.push(at(block(w + 0.18, 0.07, 0.07, { edge: 0.012, seed: 4 }), 0, h / 2, 0.02));
    parts.push(at(block(w + 0.26, 0.05, 0.14, { edge: 0.012, seed: 5 }), 0, -h / 2 - 0.08, 0.05)); // the sill
    for (let i = 1; i < cols; i++) parts.push(at(block(0.035, h, 0.035, { seed: 6 + i }), -w / 2 + (w / cols) * i, -h / 2, 0.02));
    for (let j = 1; j < rows; j++) parts.push(at(block(w, 0.035, 0.035, { seed: 9 + j }), 0, -h / 2 + (h / rows) * j - 0.017, 0.02));
    piece(root, 'frame', parts, wood, { grain: 'x', texSize: 0.6 });
    return carved(root, at(boxGeo(w, h, 0.02, { cell: 1 }), 0, 0, 0), paneMaterial, { name: 'pane', shadows: false });
}

/** A panelled wooden door in its frame, facing local +x (it sits on the -x wall). */
export function door(root, { w = 0.82, h = 1.86 } = {}) {
    const F = FUR().door;
    const frame = [], leaf = [];
    for (const sz of [-1, 1]) frame.push(at(block(0.05, h + 0.06, 0.08, { edge: 0.01, seed: 2 + sz }), 0.005, 0, sz * (w / 2 + 0.04)));
    frame.push(at(block(0.05, 0.08, w + 0.16, { edge: 0.01, seed: 5 }), 0.005, h + 0.02, 0));
    piece(root, 'frame', frame, woodMat(F.frame, { tex: 'worn' }), { grain: 'y', texSize: 0.6 });
    leaf.push(at(block(0.035, h, w, { edge: 0.008, seed: 7 }), 0, 0, 0));
    for (const [y, ph] of [[0.12, 0.7], [0.98, 0.72]]) for (const sz of [-1, 1]) leaf.push(at(block(0.012, ph, w / 2 - 0.12, { edge: 0.004, seed: 9 + y * 10 + sz }), 0.022, y, sz * (w / 4 - 0.005)));
    piece(root, 'leaf', leaf, woodMat(F.leaf, { tex: 'grain' }), { grain: 'y', texSize: 0.7 });
    carved(root, at(lathe([[0.018, 0], [0.026, 0.02], [0.02, 0.04], [0, 0.045]], { sides: 8 }), 0.02, 0.95, w / 2 - 0.08, { rotZ: -90 }), woodMat(F.knob, { tex: 'fine', gloss: 0.5 }), { name: 'knob', shadows: false });
    return root;
}

/** A soft teddy bear, worn fleece, about 0.3 tall, sitting (faces +z). */
export function teddy(parent, pos, rot = [0, 0, 0], { height = 0.3 } = {}) {
    const k = height / 0.3;
    const r = node(parent, 'soft-toy', pos, rot);
    const fur = woodMat(FUR().teddy.fur, { tex: 'weave', key: 'fur', bump: 1.4 });
    const parts = [
        at(lathe([[0, 0], [0.06, 0.01], [0.075, 0.05], [0.07, 0.1], [0.05, 0.14], [0, 0.15]], { sides: 10, seed: 1, sz: 0.85 }), 0, 0.0, 0),
        at(lathe([[0, 0], [0.05, 0.01], [0.062, 0.05], [0.05, 0.095], [0, 0.11]], { sides: 10, seed: 2 }), 0, 0.14, 0.005),
        at(lathe([[0, 0], [0.025, 0.005], [0.028, 0.025], [0, 0.04]], { sides: 8, seed: 3 }), 0, 0.17, 0.045, { rotX: 80 }) // muzzle
    ];
    for (const sx of [-1, 1]) {
        parts.push(at(lathe([[0, 0], [0.022, 0.005], [0.024, 0.015], [0, 0.022]], { sides: 7, seed: 4 + sx }), sx * 0.042, 0.235, -0.005, { rotX: 70 }));
        parts.push(rod([[sx * 0.055, 0.12, 0.0], [sx * 0.08, 0.08, 0.03], [sx * 0.075, 0.045, 0.05]], 0.022, { sides: 7, seed: 6 + sx }));
        parts.push(rod([[sx * 0.04, 0.03, 0.02], [sx * 0.05, 0.022, 0.08], [sx * 0.052, 0.025, 0.11]], 0.026, { sides: 7, seed: 8 + sx }));
    }
    for (const g of parts) transform(g, { scale: [k, k, k] });
    piece(r, 'bear', parts, fur, { texSize: 0.12 });
    const eyes = [-1, 1].map(sx => at(lathe([[0, 0], [0.008, 0.003], [0, 0.007]], { sides: 6 }), sx * 0.024 * k, 0.2 * k, 0.05 * k, { rotX: 80 }));
    piece(r, 'eyes', eyes, woodMat(new Color(0.06, 0.04, 0.03), { tex: 'fine', gloss: 0.6 }), { shadows: false });
    return r;
}

/** The fridge: an old rounded enamel fridge on little feet, a chrome handle; drawing-spot on its door. */
export function fridge(parent, pos, rot = 0, { w = 0.64, h = 1.4, d = 0.56 } = {}) {
    const F = FUR().kitchen;
    const r = node(parent, 'fridge', pos, [0, rot, 0]);
    const enamel = woodMat(F.enamel, { tex: 'plaster', gloss: 0.45, key: 'enamel' });
    carved(r, at(block(w, h - 0.06, d, { edge: 0.07, rough: 0.003, cell: 0.12, seed: 3 }), 0, 0.06, 0), enamel, { name: 'body', texSize: 1.2 });
    carved(r, at(block(w - 0.03, 0.012, 0.01, { seed: 4 }), 0, h * 0.68, d / 2 + 0.001), woodMat(new Color(0.25, 0.22, 0.2), { tex: 'fine' }), { name: 'seam', shadows: false });
    const metal = woodMat(F.chrome, { tex: 'fine', gloss: 0.7, key: 'chrome' });
    carved(r, rod([[w / 2 - 0.08, h * 0.74, d / 2], [w / 2 - 0.07, h * 0.76, d / 2 + 0.035], [w / 2 - 0.07, h * 0.86, d / 2 + 0.035], [w / 2 - 0.08, h * 0.88, d / 2]], 0.012, { sides: 6 }), metal, { name: 'handle', shadows: false });
    const feet = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) feet.push(at(lathe([[0.022, 0], [0.018, 0.06]], { sides: 6 }), sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)));
    piece(r, 'feet', feet, metal, { shadows: false });
    node(r, 'drawing-spot', [-0.05, 0.85, d / 2 + 0.012]);
    r.size = { x: w, y: h, z: d };
    return r;
}

/** Kitchen cupboards with a worn wooden worktop, a sink and a kettle; length along x. */
export function counter(parent, pos, length = 1.6, rot = 0) {
    const F = FUR().kitchen;
    const r = node(parent, 'counter', pos, [0, rot, 0]);
    const d = 0.6, h = 0.88;
    const body = [at(block(length, h - 0.12, d - 0.04, { edge: 0.006, seed: 1 }), 0, 0.08, -0.02)];
    body.push(at(block(length - 0.02, 0.08, d - 0.1, { edge: 0.004, seed: 2 }), 0, 0, -0.05)); // the kick board
    piece(r, 'cupboards', body, woodMat(F.cupboard, { tex: 'worn' }), { grain: 'y', texSize: 0.6 });
    const doors = [], knobs = [];
    const n = Math.max(2, Math.round(length / 0.45));
    for (let i = 0; i < n; i++) {
        const x = -length / 2 + (length / n) * (i + 0.5);
        doors.push(at(block(length / n - 0.03, h - 0.2, 0.018, { edge: 0.005, seed: 10 + i }), x, 0.1, d / 2 - 0.03));
        doors.push(at(block(length / n - 0.13, h - 0.32, 0.01, { edge: 0.003, seed: 20 + i }), x, 0.16, d / 2 - 0.015));
        knobs.push(at(lathe([[0.01, 0], [0.016, 0.01], [0, 0.02]], { sides: 6 }), x + (i % 2 ? -1 : 1) * (length / n / 2 - 0.05), h - 0.2, d / 2 - 0.02, { rotX: 90 }));
    }
    piece(r, 'doors', doors, woodMat(F.door, { tex: 'worn' }), { grain: 'y', texSize: 0.6 });
    piece(r, 'knobs', knobs, woodMat(F.chrome, { tex: 'fine', gloss: 0.6, key: 'chrome' }), { shadows: false });
    carved(r, at(block(length + 0.04, 0.045, d + 0.02, { edge: 0.01, rough: 0.003, seed: 30 }), 0, h - 0.045, 0), woodMat(F.top, { tex: 'grain' }), { name: 'top', grain: 'x', texSize: 0.7 });
    // The sink: an enamel basin let into the top on the left.
    carved(r, at(block(0.44, 0.02, 0.36, { edge: 0.03, seed: 31 }), -length / 2 + 0.36, h - 0.005, 0.02), woodMat(F.enamel, { tex: 'plaster', gloss: 0.5, key: 'enamel' }), { name: 'sink', shadows: false });
    carved(r, at(block(0.36, 0.01, 0.28, { edge: 0.02, seed: 32 }), -length / 2 + 0.36, h + 0.012, 0.02), woodMat(new Color(0.3, 0.3, 0.3), { tex: 'plaster', gloss: 0.4 }), { name: 'basin', shadows: false });
    carved(r, rod(curve([[-length / 2 + 0.36, h, -0.2], [-length / 2 + 0.36, h + 0.25, -0.2], [-length / 2 + 0.36, h + 0.22, -0.05]], 6), 0.012, { sides: 6 }), woodMat(F.chrome, { tex: 'fine', gloss: 0.7, key: 'chrome' }), { name: 'tap', shadows: false });
    // A dented enamel kettle on the right.
    const kettle = [at(lathe([[0.08, 0], [0.09, 0.03], [0.085, 0.1], [0.05, 0.15], [0.02, 0.17], [0, 0.18]], { sides: 10, seed: 33 }), length / 2 - 0.3, h, 0)];
    kettle.push(rod(curve([[length / 2 - 0.36, h + 0.13, 0], [length / 2 - 0.3, h + 0.24, 0], [length / 2 - 0.24, h + 0.13, 0]], 6), 0.01, { sides: 5 }));
    kettle.push(rod([[length / 2 - 0.22, h + 0.06, 0], [length / 2 - 0.16, h + 0.13, 0]], 0.012, { sides: 5 }));
    piece(r, 'kettle', kettle, woodMat(F.kettle, { tex: 'plaster', gloss: 0.5, key: 'kettle' }), { shadows: false });
    return r;
}

/** A cardboard box, scuffed, with a strip of tape: size [w, h, d], base on the floor. */
export function box(parent, pos, rot = 0, size = [0.45, 0.35, 0.4]) {
    const F = FUR().box;
    const r = node(parent, 'box', pos, [0, rot, 0]);
    const g = block(size[0], size[1], size[2], { edge: 0.008, rough: 0.004, cell: 0.12, seed: Math.round(size[0] * 100) });
    for (const p of g.v) if (p[1] > size[1] - 0.01) p[1] -= 0.012 * (1 - ((2 * p[0]) / size[0]) ** 2) * (1 - ((2 * p[2]) / size[2]) ** 2); // the lid sags
    carved(r, g, woodMat(F.card, { tex: 'worn', key: 'card' }), { name: 'card', texSize: 0.5 });
    carved(r, at(block(0.06, 0.004, size[2] + 0.004, { seed: 2 }), 0, size[1] - 0.012, 0), woodMat(F.tape, { tex: 'weave', key: 'tape', gloss: 0.4 }), { name: 'tape', shadows: false, texSize: 0.2 });
    r.size = { x: size[0], y: size[1], z: size[2] };
    return r;
}

/** An acoustic guitar leaning (its back toward local -z), about 0.9 tall. */
export function guitar(parent, pos, rot = [0, 0, 0]) {
    const r = node(parent, 'guitar', pos, rot);
    const body = [
        at(lathe([[0, -0.001], [0.16, 0.0], [0.17, 0.02], [0.16, 0.05], [0, 0.051]], { sides: 12, seed: 1, rough: 0.001 }), 0, 0.17, 0, { rotX: 90, scale: [1, 1, 1] }),
        at(lathe([[0, -0.001], [0.12, 0.0], [0.125, 0.02], [0.12, 0.05], [0, 0.051]], { sides: 12, seed: 2, rough: 0.001 }), 0, 0.38, 0, { rotX: 90 })
    ];
    piece(r, 'body', body, woodMat(FUR().guitar.body, { tex: 'fine', gloss: 0.45 }), { texSize: 0.4 });
    const neck = [at(block(0.05, 0.42, 0.025, { edge: 0.006, seed: 3 }), 0, 0.46, -0.02), at(block(0.07, 0.12, 0.02, { edge: 0.006, seed: 4 }), 0, 0.87, -0.022)];
    piece(r, 'neck', neck, woodMat(FUR().guitar.neck, { tex: 'grain' }), { grain: 'y', texSize: 0.4 });
    carved(r, at(lathe([[0.04, 0], [0.04, 0.005]], { sides: 10 }), 0, 0.33, -0.024, { rotX: 90 }), woodMat(new Color(0.05, 0.04, 0.03), { tex: 'fine' }), { name: 'hole', shadows: false });
    return r;
}

/** A stack of comic books / magazines: thin covers in faded colours, squared off by nobody. */
export function stack(parent, pos, rot = 0, { n = 5, w = 0.22, d = 0.3, seed = 1 } = {}) {
    const r = node(parent, 'stack', pos, [0, rot, 0]);
    const rr = rng(seed);
    const cols = FUR().covers;
    cols.forEach((c, ci) => {
        const gs = [];
        for (let i = ci; i < n; i += cols.length) gs.push(at(block(w, 0.016, d, { edge: 0.002, seed: seed + i }), (rr() - 0.5) * 0.03, i * 0.017, (rr() - 0.5) * 0.03, { rotY: (rr() - 0.5) * 14 }));
        if (gs.length) piece(r, 'covers', gs, woodMat(c, { tex: 'worn', key: 'paper' }), { shadows: false, texSize: 0.3 });
    });
    return r;
}
