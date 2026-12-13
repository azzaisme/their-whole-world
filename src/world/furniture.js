// Carved, worn furniture and toys for the house (docs/reference/floating-nursery.jpg). Each
// builder keeps the origin, size and part names of the primitive prop it replaces (floor level,
// centred, facing +z), so chapters and marks are unchanged. Wood is woodMat over the weathered
// scans; fabric is the weave, quilt or rug scans; nothing is perfectly square.

import { CULLFACE_NONE, Color } from 'playcanvas';
import { block as carveBlock, lathe, rod, curve, merge, transform, carved, woodMat, rng, boxGeo, jitter, cloth as drapeCloth } from './carve.js';
import { node } from './build.js';
import { LOOK, PALETTE } from '../look.js';

const FUR = () => LOOK.furniture;

/**
 * Every furniture block gets at least a small, scale-aware bevel (a share of its thinnest side, up
 * to a cap), so edges catch a soft highlight instead of reading as ruled boxes.
 */
function block(w, h, d, o = {}) {
    const B = FUR().bevel;
    return carveBlock(w, h, d, { ...o, edge: Math.max(o.edge ?? 0.012, Math.min(B.max, Math.min(w, h, d) * B.share)) });
}

/** Put several carved pieces in one draw: parts are [geometry] already placed in the prop's space. */
function piece(parent, name, parts, material, opts = {}) {
    return carved(parent, merge(...parts), material, { name, ...opts });
}

const at = (g, x, y, z, o = {}) => transform(g, { pos: [x, y, z], ...o });

/**
 * Size a piece to the 67% people: the carving is built at its old size and its node scaled by
 * LOOK.interior.scale[key] ([across, up, deep] in its own frame). Returns the node.
 */
export function fit(e, key) {
    const s = key && LOOK.interior.scale[key];
    if (s) e.setLocalScale(s[0], s[1], s[2]);
    return e;
}

/**
 * A plump pillow or cushion w x h x d, centred, base at y 0: it swells top and bottom in the middle
 * and pinches thin toward its seamed edges and corners, like a stuffed cloth case.
 */
export function pillowGeo(w, h, d, seed = 1, { swell = 1 } = {}) {
    const g = block(w, h * 0.45, d, { edge: Math.min(w, d) * 0.12, rough: 0.002, cell: Math.min(w, d) / 6, seed, centred: true });
    for (const p of g.v) {
        const ex = (2 * p[0]) / w, ez = (2 * p[2]) / d;
        const mid = Math.max(0, 1 - ex * ex) * Math.max(0, 1 - ez * ez);
        p[1] = Math.sign(p[1]) * (h * 0.12 + h * 0.38 * swell * Math.sqrt(mid)) + h / 2;
        // Corners pull in a little where the case is sewn.
        const corner = Math.abs(ex * ez);
        p[0] *= 1 - 0.05 * corner;
        p[2] *= 1 - 0.05 * corner;
    }
    return g;
}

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
    carved(root, at(c, 0, seatY + 0.025, 0.01), woodMat(F.cushion, { tex: 'quilt', key: 'cushion' }), { name: 'cushion', texSize: 0.35, smooth: true });
    node(root, 'seat');
    return fit(root, 'rocking');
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
    carved(root, at(block(w - 0.06, 0.1, d - 0.07, { edge: 0.03, rough: 0.003, seed: 41 }), 0, 0.29, 0), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'mattress', texSize: 0.3, smooth: true });
    // The quilt: lofted and soft over the foot two thirds, its sides falling inside the slats and
    // its end hanging down by the foot board. Laid along the cot's length (x) by turning its node.
    const quiltMat = woodMat(new Color(1, 1, 1), { tex: 'quilt', key: 'cot-quilt', gloss: 0.04 });
    quiltMat.cull = CULLFACE_NONE;
    quiltMat.twoSidedLighting = true;
    quiltMat.update();
    const qn = node(root, 'quilt', [0, 0, 0], [0, 90, 0]);
    drapeCloth(qn, drape({ hw: d / 2 - 0.05, z0: -0.2, z1: w / 2 - 0.07, top: 0.392, loft: 0.03, r: 0.035, drop: 0.07, footDrop: 0.09, headDrop: 0.01, seed: 45, step: 0.03 }), quiltMat, { name: 'quilt-cloth', texSize: 0.45 });
    const pl = pillowGeo(0.22, 0.07, d * 0.6, 44);
    carved(root, at(pl, -w / 2 + 0.17, 0.39, 0), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'pillow', texSize: 0.3, smooth: true });
    return fit(root, 'cot');
}

/** A chest of drawers w x h x d (front faces +z, base on the floor): panelled drawer fronts, knobs. */
export function drawers(root, { w = 0.9, h = 0.76, d = 0.48, rows = 3, seed = 1, size = 'drawers' } = {}) {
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
    piece(root, 'knobs', knobs, woodMat(F.knob, { tex: 'satin' }), { shadows: false, texSize: 0.2 });
    return fit(root, size);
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
    return fit(root, 'shelf');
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
    carved(r, at(block(width - 0.08, 0.13, length - 0.1, { edge: 0.035, rough: 0.003, seed: 13 }), 0, 0.22, 0.01), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'mattress', texSize: 0.3, smooth: true });
    // The quilt: lofted, draped over the sides and the foot, turned back below the pillow.
    const tint = cover ? new Color(0.55 + cover.r * 0.5, 0.55 + cover.g * 0.5, 0.55 + cover.b * 0.5) : new Color(1, 1, 1);
    const quiltMat = woodMat(tint, { tex: 'quilt', key: `quilt-cloth-${tint.toString()}`, gloss: 0.04 });
    quiltMat.cull = CULLFACE_NONE;
    quiltMat.twoSidedLighting = true;
    quiltMat.update();
    // Wider than the frame, so it hangs down over the side boards; clear of the foot posts.
    const hw = width / 2 + 0.025;
    drapeCloth(r, drape({ hw, z0: -length / 2 + 0.42, z1: length / 2 - 0.13, top: 0.352, loft: 0.06, r: 0.07, drop: 0.13, footDrop: 0.09, headDrop: 0.02, seed: 14, step: 0.035 }), quiltMat, { name: 'cover', texSize: 0.6 });
    carved(r, at(pillowGeo(width * 0.64, 0.12, 0.3, 15), 0, 0.33, -length / 2 + 0.22, { rotX: -8 }), woodMat(F.sheet, { tex: 'weave', key: 'sheet' }), { name: 'pillow', texSize: 0.3, smooth: true });
    return fit(r, 'bed');
}

/** A table: worn top on four turned legs, with an apron. */
export function table(parent, pos, { w = 1.1, d = 0.7, h = 0.62, color = null, seed = 1, size = 'table' } = {}) {
    const r = node(parent, 'table', pos);
    const wood = woodMat(color ?? FUR().table, { tex: 'grain' });
    const parts = [at(block(w, 0.045, d, { edge: 0.014, rough: 0.004, seed }), 0, h - 0.045, 0)];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(spindle(sx * (w / 2 - 0.07), sz * (d / 2 - 0.07), h - 0.045, 0.028, { seed: seed + sx + sz * 2 }));
    parts.push(at(block(w - 0.12, 0.08, 0.025, { seed: seed + 5 }), 0, h - 0.125, d / 2 - 0.07), at(block(w - 0.12, 0.08, 0.025, { seed: seed + 6 }), 0, h - 0.125, -d / 2 + 0.07));
    piece(r, 'top', parts, wood, { grain: 'x', texSize: 0.7 });
    return fit(r, size);
}

/** A plain kitchen chair facing +z: seat at h, spindle back (unless back: false). */
export function chair(parent, pos, rot = 0, { h = 0.42, color = null, back = true, seed = 1, size = 'chair' } = {}) {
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
    return fit(r, size);
}

/**
 * The sofa: a carved wooden base and feet under soft, lumpy linen cushions. Same footprint and
 * seat as before (named seat, back, arm, cushion).
 */
export function sofa(parent, pos, rot = 0, color = null) {
    const F = FUR().sofa;
    const r = node(parent, 'sofa', pos, [0, rot, 0]);
    const cloth = woodMat(color ?? F.cloth, { tex: 'weave', key: 'sofa', bump: 1.3, gloss: 0.06 });
    const soft = (w, h, d, seed, round = 0.04) => {
        const g = block(w, h, d, { edge: round, rough: 0.004, cell: 0.08, seed, centred: true });
        for (const p of g.v) if (p[1] > 0) p[1] += 0.012 * (1 - ((2 * p[0]) / w) ** 2); // plump in the middle
        return g;
    };
    carved(r, at(soft(1.7, 0.3, 0.54, 1, 0.05), 0, 0.2, -0.08), cloth, { name: 'base', texSize: 0.22, smooth: true });
    // Two plump seat cushions and two back cushions leaning on a low back, rolled arms.
    for (const [x, sd] of [[-0.38, 2], [0.38, 3]]) carved(r, at(pillowGeo(0.76, 0.15, 0.5, sd, { swell: 0.7 }), x, 0.34, -0.04), cloth, { name: 'seat', texSize: 0.22, smooth: true });
    carved(r, at(soft(1.7, 0.42, 0.14, 4, 0.06), 0, 0.56, -0.3, { rotX: -6 }), cloth, { name: 'back', texSize: 0.22, smooth: true });
    for (const [x, sd] of [[-0.38, 8], [0.38, 9]]) carved(r, at(pillowGeo(0.74, 0.16, 0.4, sd), x, 0.52, -0.21, { rotX: 78 }), cloth, { name: 'back-cushion', texSize: 0.22, smooth: true });
    for (const x of [-0.8, 0.8]) {
        const arm = soft(0.17, 0.4, 0.56, 5 + x * 10, 0.075);
        for (const p of arm.v) if (p[1] > 0.1) p[0] *= 1 + 0.25 * (p[1] - 0.1) / 0.1; // rolled over at the top
        carved(r, at(arm, x, 0.42, -0.08), cloth, { name: 'arm', texSize: 0.22, smooth: true });
    }
    carved(r, at(pillowGeo(0.32, 0.12, 0.3, 6), -0.55, 0.52, -0.02, { rotX: 66, rotY: 10 }), woodMat(new Color(1, 1, 1), { tex: 'quilt', key: 'cushion' }), { name: 'cushion', texSize: 0.45, smooth: true });
    const feet = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) feet.push(at(lathe([[0.03, 0], [0.025, 0.03], [0.035, 0.06]], { sides: 6, seed: sx + sz * 2 }), sx * 0.78, -0.01, -0.08 + sz * 0.22));
    piece(r, 'feet', feet, woodMat(F.feet, { tex: 'grain' }), { shadows: false });
    return fit(r, 'sofa');
}

/** A child's wooden building block, painted and worn: cube, or an arch or roof piece. */
export function block3(parent, pos, color, size = 0.12, { shape = 'cube', seed = 1, rot = [0, 0, 0] } = {}) {
    const g = block(size, size, size, { edge: size * 0.12, rough: size * 0.015, cell: size, seed, centred: true });
    if (shape === 'roof') for (const p of g.v) if (p[1] > 0) p[0] *= 0.05;
    return carved(parent, g, woodMat(chalky(color), { tex: 'worn', key: 'paint', gloss: 0.08 }), { name: 'block', pos, rot, texSize: 0.25, shadows: size >= 0.1 });
}

/** Old paint: a toy colour faded and greyed toward the wood under it (LOOK.furniture.paint). */
export function chalky(c) {
    const { fade, wood } = FUR().paint;
    const g = (c.r + c.g + c.b) / 3;
    const m = (a, w) => (a * (1 - fade.grey) + g * fade.grey) * (1 - fade.wood) + w * fade.wood;
    return new Color(m(c.r, wood.r), m(c.g, wood.g), m(c.b, wood.b));
}

/** A worn rubber ball in painted bands, centred on its origin (so it can roll), radius r. */
export function ball(parent, pos, r = 0.1, colors = [new Color(0.8, 0.2, 0.15), new Color(0.92, 0.86, 0.72)]) {
    const e = node(parent, 'ball', pos);
    const bands = 6, sides = 14;
    const sets = colors.map(() => []);
    for (let b = 0; b < bands; b++) {
        const prof = [];
        for (let k = 0; k <= 3; k++) {
            const t = Math.PI * (b + k / 3) / bands;
            prof.push([Math.sin(t) * r, -Math.cos(t) * r]);
        }
        sets[b % colors.length].push(at(lathe(prof, { sides, seed: 40 + b, rough: r * 0.012 }), 0, 0, 0, { rotZ: 70 }));
    }
    colors.forEach((c, i) => piece(e, 'band', sets[i], woodMat(chalky(c), { tex: 'plaster', key: 'rubber', gloss: 0.3, bump: 0.5 }), { texSize: 0.2 }));
    return e;
}

/** A lamp: turned wooden stand, a cloth shade (returned so its material can be swapped). */
export function lampStand(root, { height = 0.3, floor = false, shadeOff }) {
    const wood = woodMat(FUR().lamp, { tex: 'grain' });
    const h = height;
    const prof = floor
        ? [[0.13, 0], [0.12, 0.03], [0.03, 0.05], [0.022, 0.4], [0.03, 0.42], [0.02, h * 0.8], [0.026, h]]
        : [[0.075, 0], [0.07, 0.025], [0.03, 0.04], [0.045, h * 0.4], [0.02, h * 0.7], [0.022, h]];
    carved(root, lathe(prof, { sides: 9, seed: floor ? 5 : 3 }), wood, { name: 'stand', grain: 'y', texSize: 0.4 });
    // A pleated cloth shade with a rolled hem: gathered pleats round it, a little uneven.
    const sh = lathe([[floor ? 0.172 : 0.132, -0.006], [floor ? 0.17 : 0.13, 0.004], [floor ? 0.15 : 0.11, 0.07], [floor ? 0.095 : 0.068, floor ? 0.216 : 0.156], [floor ? 0.09 : 0.065, floor ? 0.22 : 0.16]], { sides: 128, seed: 7, cap: false, rough: 0.0005 }); // 8 sides to each of the 16 pleats, so they are soft folds, not a zigzag
    for (const p of sh.v) {
        const a = Math.atan2(p[2], p[0]);
        const k = 1 + 0.018 * Math.cos(a * 16) + 0.006 * Math.sin(a * 3);
        p[0] *= k;
        p[2] *= k;
    }
    const shade = carved(root, sh, shadeOff, { name: 'shade', pos: [0, floor ? h - 0.04 : h - 0.03, 0], shadows: false, texSize: 0.3, smooth: true });
    fit(root, floor ? 'floorLamp' : 'lamp');
    return shade;
}

/**
 * A window in a wall (its face toward local +z): a wooden frame with a sill and glazing bars, and
 * a dark pane (named pane) the night and day colours are written into.
 */
export function windowFrame(root, { w = 1.0, h = 0.8, cols = 2, rows = 2, paneMaterial, frame: frameColor = null, reveal = 0, curtain = null, seed = 1 } = {}) {
    const wood = woodMat(frameColor ?? FUR().window, { tex: 'worn', key: frameColor ? 'window-trim' : '' });
    const parts = [];
    // reveal: how far the frame stands proud of the glass, so the pane reads set back in the wall,
    // with a lining round it and a deeper sill.
    const z = 0.02 + reveal;
    for (const sx of [-1, 1]) parts.push(at(block(0.06, h + 0.12, 0.06, { edge: 0.014, rough: 0.0015, seed: 2 + sx }), sx * (w / 2 + 0.03), -h / 2 - 0.06, z));
    parts.push(at(block(w + 0.18, 0.07, 0.07, { edge: 0.016, rough: 0.0015, seed: 4 }), 0, h / 2, z));
    parts.push(at(block(w + 0.26, 0.05, 0.14 + reveal, { edge: 0.016, rough: 0.0015, seed: 5 }), 0, -h / 2 - 0.08, 0.05 + reveal / 2)); // the sill
    if (reveal > 0) {
        for (const sx of [-1, 1]) parts.push(at(block(0.02, h, reveal + 0.02, { edge: 0.004, rough: 0, seed: 20 + sx }), sx * (w / 2 - 0.008), -h / 2, reveal / 2));
        parts.push(at(block(w, 0.02, reveal + 0.02, { edge: 0.004, rough: 0, seed: 23 }), 0, h / 2 - 0.02, reveal / 2));
    }
    for (let i = 1; i < cols; i++) parts.push(at(block(0.035, h, 0.035, { edge: 0.008, rough: 0, seed: 6 + i }), -w / 2 + (w / cols) * i, -h / 2, 0.02));
    for (let j = 1; j < rows; j++) parts.push(at(block(w, 0.035, 0.035, { edge: 0.008, rough: 0, seed: 9 + j }), 0, -h / 2 + (h / rows) * j - 0.017, 0.02));
    piece(root, 'frame', parts, wood, { grain: 'x', texSize: 0.6 });
    if (curtain) {
        // Curtains drawn back to either side behind the glass: soft gathered folds, a little sag.
        const C = FUR().curtain, folds = [];
        for (const sx of [-1, 1]) {
            const cw = w * C.width;
            const g = boxGeo(cw, h * 0.96, 0.02, { cell: 0.03 });
            for (const p of g.v) {
                const u = (p[0] / cw + 0.5); // 0..1 across
                p[2] += Math.sin(u * Math.PI * 2 * C.folds) * C.depth;
                p[0] += sx * Math.max(0, -p[1]) * C.tie * (sx > 0 ? 1 - u : u); // the inner edge drawn back toward the tie, low down
            }
            folds.push(at(g, sx * (w / 2 - cw / 2), 0, 0.016));
        }
        carved(root, merge(...folds), woodMat(curtain, { tex: 'weave', key: 'curtain', bump: 0.5 }), { name: 'curtains', shadows: false, smooth: true, texSize: 0.15 });
    }
    return carved(root, at(boxGeo(w, h, 0.02, { cell: 1 }), 0, 0, 0), paneMaterial, { name: 'pane', shadows: false });
}

/** A panelled wooden door in its frame, facing local +x (it sits on the -x wall). */
export function door(root, { w = 0.82, h = 1.86, leaf: leafColor = null, tex = 'grain', frame: frameColor = null, sill = true } = {}) {
    const F = FUR().door, D = F.shape;
    const frame = [], leaf = [];
    // The architrave: two jambs and a head that runs a little past them, all with softened edges.
    const fw = D.frameWidth, fd = D.frameDepth;
    for (const sz of [-1, 1]) frame.push(at(block(fd, h + fw * 0.5, fw, { edge: D.frameEdge, rough: 0.0015, seed: 2 + sz }), 0.005, 0, sz * (w / 2 + fw / 2)));
    frame.push(at(block(fd + 0.012, fw * 1.1, w + fw * 2 + 0.05, { edge: D.frameEdge, rough: 0.0015, seed: 5 }), 0.008, h, 0));
    // A hardwood threshold under the leaf: the line you step over.
    if (sill) frame.push(at(block(0.09, 0.025, w + fw * 1.6, { edge: 0.009, rough: 0.001, seed: 6 }), 0.035, 0, 0));
    piece(root, 'frame', frame, woodMat(frameColor ?? F.frame, { tex: 'worn', key: 'door-frame' }), { grain: 'y', texSize: 0.6 });
    // The leaf: a slab with four raised, bevelled panels laid out on its own height, so a short
    // front door and a tall inside door are both panelled properly (never poking out of the top).
    const slab = [at(block(0.035, h, w, { edge: 0.01, rough: 0.0015, seed: 7 }), 0, 0, 0)];
    const m = Math.max(0.07, w * D.margin), mid = h * D.rail, top = h - m, bot = m;
    const pw = (w - m * 3) / 2;
    for (const [y0, y1] of [[bot, mid - m / 2], [mid + m / 2, top]]) {
        for (const sz of [-1, 1]) leaf.push(at(block(0.012, y1 - y0, pw, { edge: 0.006, rough: 0.001, cell: 0.2, seed: 9 + Math.round(y0 * 10) + sz }), 0.022, y0, sz * (m / 2 + pw / 2)));
    }
    const lc = leafColor ?? F.leaf, k = D.panelTone;
    piece(root, 'leaf', slab, woodMat(lc, { tex }), { grain: 'y', texSize: 0.7 });
    // The panels a shade deeper than the stiles and rails, so they read at the game's zoom.
    piece(root, 'panels', leaf, woodMat(new Color(lc.r * k, lc.g * k, lc.b * k), { tex }), { grain: 'y', texSize: 0.7 });
    // A simple handle: a small backplate and a round knob, at hand height for the door's size.
    const hy = Math.min(0.95, h * 0.52), hz = w / 2 - Math.max(0.06, m * 0.8);
    const handle = [at(block(0.008, 0.13, 0.038, { edge: 0.004, rough: 0, seed: 12, centred: true }), 0.022, hy, hz), at(lathe([[0.014, 0], [0.022, 0.018], [0.018, 0.04], [0, 0.044]], { sides: 10, rough: 0 }), 0.024, hy, hz, { rotZ: -90 })];
    piece(root, 'knob', handle, woodMat(F.knob, { tex: 'satin', gloss: 0.5 }), { shadows: false });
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
    piece(r, 'eyes', eyes, woodMat(new Color(0.06, 0.04, 0.03), { tex: 'satin', gloss: 0.6 }), { shadows: false });
    return r;
}

/** The fridge: an old rounded enamel fridge on little feet, a chrome handle; drawing-spot on its door. */
export function fridge(parent, pos, rot = 0, { w = 0.64, h = 1.4, d = 0.56 } = {}) {
    const F = FUR().kitchen;
    const r = node(parent, 'fridge', pos, [0, rot, 0]);
    const enamel = woodMat(F.enamel, { tex: 'plaster', gloss: 0.45, key: 'enamel' });
    carved(r, at(block(w, h - 0.06, d, { edge: 0.07, rough: 0.003, cell: 0.12, seed: 3 }), 0, 0.06, 0), enamel, { name: 'body', texSize: 1.2 });
    carved(r, at(block(w - 0.03, 0.012, 0.01, { seed: 4 }), 0, h * 0.68, d / 2 + 0.001), woodMat(new Color(0.25, 0.22, 0.2), { tex: 'satin' }), { name: 'seam', shadows: false });
    const metal = woodMat(F.chrome, { tex: 'satin', gloss: 0.7, key: 'chrome', kind: 'metal' });
    carved(r, rod([[w / 2 - 0.08, h * 0.74, d / 2], [w / 2 - 0.07, h * 0.76, d / 2 + 0.035], [w / 2 - 0.07, h * 0.86, d / 2 + 0.035], [w / 2 - 0.08, h * 0.88, d / 2]], 0.012, { sides: 6 }), metal, { name: 'handle', shadows: false });
    const feet = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) feet.push(at(lathe([[0.022, 0], [0.018, 0.06]], { sides: 6 }), sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)));
    piece(r, 'feet', feet, metal, { shadows: false });
    node(r, 'drawing-spot', [-0.05, 0.85, d / 2 + 0.012]);
    return fit(r, 'fridge');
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
    piece(r, 'knobs', knobs, woodMat(F.chrome, { tex: 'satin', gloss: 0.6, key: 'chrome', kind: 'metal' }), { shadows: false });
    carved(r, at(block(length + 0.04, 0.045, d + 0.02, { edge: 0.01, rough: 0.003, seed: 30 }), 0, h - 0.045, 0), woodMat(F.top, { tex: 'grain' }), { name: 'top', grain: 'x', texSize: 0.7 });
    // The sink: an enamel basin let into the top on the left.
    carved(r, at(block(0.44, 0.02, 0.36, { edge: 0.03, seed: 31 }), -length / 2 + 0.36, h - 0.005, 0.02), woodMat(F.enamel, { tex: 'plaster', gloss: 0.5, key: 'enamel' }), { name: 'sink', shadows: false });
    carved(r, at(block(0.36, 0.01, 0.28, { edge: 0.02, seed: 32 }), -length / 2 + 0.36, h + 0.012, 0.02), woodMat(new Color(0.3, 0.3, 0.3), { tex: 'plaster', gloss: 0.4 }), { name: 'basin', shadows: false });
    carved(r, rod(curve([[-length / 2 + 0.36, h, -0.2], [-length / 2 + 0.36, h + 0.25, -0.2], [-length / 2 + 0.36, h + 0.22, -0.05]], 6), 0.012, { sides: 6 }), woodMat(F.chrome, { tex: 'satin', gloss: 0.7, key: 'chrome', kind: 'metal' }), { name: 'tap', shadows: false });
    // A dented enamel kettle on the right.
    const kettle = [at(lathe([[0.08, 0], [0.09, 0.03], [0.085, 0.1], [0.05, 0.15], [0.02, 0.17], [0, 0.18]], { sides: 10, seed: 33 }), length / 2 - 0.3, h, 0)];
    kettle.push(rod(curve([[length / 2 - 0.36, h + 0.13, 0], [length / 2 - 0.3, h + 0.24, 0], [length / 2 - 0.24, h + 0.13, 0]], 6), 0.01, { sides: 5 }));
    kettle.push(rod([[length / 2 - 0.22, h + 0.06, 0], [length / 2 - 0.16, h + 0.13, 0]], 0.012, { sides: 5 }));
    piece(r, 'kettle', kettle, woodMat(F.kettle, { tex: 'plaster', gloss: 0.5, key: 'kettle' }), { shadows: false });
    return fit(r, 'counter');
}

/** A cardboard box, scuffed, with a strip of tape: size [w, h, d], base on the floor. */
export function box(parent, pos, rot = 0, size = [0.45, 0.35, 0.4]) {
    const F = FUR().box;
    const r = node(parent, 'box', pos, [0, rot, 0]);
    const g = block(size[0], size[1], size[2], { edge: 0.008, rough: 0.004, cell: 0.12, seed: Math.round(size[0] * 100) });
    for (const p of g.v) if (p[1] > size[1] - 0.01) p[1] -= 0.012 * (1 - ((2 * p[0]) / size[0]) ** 2) * (1 - ((2 * p[2]) / size[2]) ** 2); // the lid sags
    carved(r, g, woodMat(F.card, { tex: 'plaster', key: 'card', bump: 0.4, gloss: 0.06 }), { name: 'card', texSize: 0.6 });
    carved(r, at(block(0.06, 0.004, size[2] + 0.004, { seed: 2 }), 0, size[1] - 0.012, 0), woodMat(F.tape, { tex: 'weave', key: 'tape', gloss: 0.4 }), { name: 'tape', shadows: false, texSize: 0.2 });
    // The tape runs on down both ends, over the flaps' seam, a little crooked.
    const ends = [-1, 1].map(sz => at(block(0.06, 0.1, 0.004, { seed: 3 + sz }), sz * 0.004, size[1] - 0.11, sz * (size[2] / 2 + 0.002), { rotZ: sz * 1.5 }));
    carved(r, ends[0], woodMat(F.tape, { tex: 'weave', key: 'tape', gloss: 0.4 }), { name: 'tape', shadows: false, texSize: 0.2 });
    carved(r, ends[1], woodMat(F.tape, { tex: 'weave', key: 'tape', gloss: 0.4 }), { name: 'tape', shadows: false, texSize: 0.2 });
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
    piece(r, 'body', body, woodMat(FUR().guitar.body, { tex: 'satin', gloss: 0.45 }), { texSize: 0.4 });
    const neck = [at(block(0.05, 0.42, 0.025, { edge: 0.006, seed: 3 }), 0, 0.46, -0.02), at(block(0.07, 0.12, 0.02, { edge: 0.006, seed: 4 }), 0, 0.87, -0.022)];
    piece(r, 'neck', neck, woodMat(FUR().guitar.neck, { tex: 'grain' }), { grain: 'y', texSize: 0.4 });
    carved(r, at(lathe([[0.04, 0], [0.04, 0.005]], { sides: 10 }), 0, 0.33, -0.024, { rotX: 90 }), woodMat(new Color(0.05, 0.04, 0.03), { tex: 'satin' }), { name: 'hole', shadows: false });
    return fit(r, 'guitar');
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
    return fit(r, 'stack');
}

/** A glazed clay jar of crayons, base on the shelf. */
export function jar(parent, pos) {
    const r = node(parent, 'jar', pos);
    carved(r, lathe([[0.045, 0], [0.055, 0.02], [0.058, 0.09], [0.05, 0.13], [0.054, 0.15], [0.046, 0.152], [0.04, 0.02]], { sides: 11, seed: 3, rough: 0.002 }), woodMat(chalky(new Color(0.45, 0.6, 0.55)), { tex: 'plaster', gloss: 0.35, key: 'glaze' }), { name: 'clay', texSize: 0.2 });
    const cols = [new Color(0.8, 0.25, 0.2), new Color(0.25, 0.4, 0.75), new Color(0.95, 0.75, 0.2)];
    cols.forEach((c, i) => carved(r, rod([[Math.cos(i * 2.1) * 0.02, 0.06, Math.sin(i * 2.1) * 0.02], [Math.cos(i * 2.1) * 0.034, 0.2, Math.sin(i * 2.1) * 0.034]], 0.007, { sides: 6 }), woodMat(chalky(c), { tex: 'plaster', key: 'wax' }), { name: 'crayon', shadows: false }));
    return r;
}

/** A row of worn books standing on a shelf, leaning a little; centred on x. */
export function books(parent, pos, { n = 6, seed = 1 } = {}) {
    const r = node(parent, 'books', pos);
    const rr = rng(seed), cols = FUR().covers;
    const sets = cols.map(() => []);
    let x = -0.2;
    for (let i = 0; i < n; i++) {
        const t = 0.035 + rr() * 0.03, h = 0.17 + rr() * 0.06, d = 0.13 + rr() * 0.04;
        const lean = i === n - 1 ? -14 : (rr() - 0.5) * 4;
        sets[(i + seed) % cols.length].push(at(block(t, h, d, { edge: 0.004, rough: 0.001, seed: seed * 10 + i }), x + t / 2, 0, 0, { rotZ: lean }));
        x += t + 0.004 + (i === n - 2 ? 0.02 : 0);
    }
    cols.forEach((c, i) => sets[i].length && piece(r, 'book', sets[i], woodMat(c, { tex: 'weave', key: 'cloth', bump: 0.6 }), { texSize: 0.15 }));
    return r;
}

/** A small wooden picture frame, faced +z, centred: returns { root, face } where face sits on the print. */
export function frame(parent, pos, rot = [0, 0, 0], { w = 0.2, h = 0.26, depth = 0.025, paper = null, seed = 1 } = {}) {
    const r = node(parent, 'photo', pos, rot);
    const b = 0.025;
    const rails = [
        at(block(w, b, depth, { edge: 0.004, seed }), 0, h / 2 - b, 0),
        at(block(w, b, depth, { edge: 0.004, seed: seed + 1 }), 0, -h / 2, 0),
        at(block(b, h - 2 * b, depth, { edge: 0.004, seed: seed + 2 }), -w / 2 + b / 2, -h / 2 + b, 0),
        at(block(b, h - 2 * b, depth, { edge: 0.004, seed: seed + 3 }), w / 2 - b / 2, -h / 2 + b, 0)
    ];
    piece(r, 'frame', rails, woodMat(FUR().frame, { tex: 'satin' }), { grain: 'x', texSize: 0.3 });
    carved(r, at(block(w - 2 * b + 0.004, h - 2 * b + 0.004, 0.004, { seed: seed + 4 }), 0, -h / 2 + b - 0.002, depth / 2 - 0.008), woodMat(paper ?? FUR().paper, { tex: 'plaster', key: 'paper', bump: 0.3 }), { name: 'print', shadows: false, texSize: 0.3 });
    return { root: r, face: node(r, 'face', [0, 0, depth / 2 - 0.003]) };
}

/** A poster tacked to a wall: a slightly curled sheet in faded print (art is laid on its face). */
export function poster(parent, pos, rot = [0, 0, 0], { w = 0.4, h = 0.55, color, seed = 1 } = {}) {
    const r = node(parent, 'poster', pos, rot);
    const g = boxGeo(w, h, 0.004, { cell: 0.1 });
    for (const p of g.v) { const u = p[0] / w, v = p[1] / h; p[2] += 0.012 * (u * u * 4) * (0.5 + v) + 0.006 * Math.max(0, v - 0.8) * 5; }
    carved(r, g, woodMat(chalky(color), { tex: 'plaster', key: 'paper', bump: 0.3, gloss: 0.1 }), { name: 'sheet', shadows: false, texSize: 0.4 });
    const tacks = [[-w / 2 + 0.02, h / 2 - 0.02], [w / 2 - 0.02, h / 2 - 0.02]].map(([x, y]) => at(lathe([[0.008, 0], [0, 0.006]], { sides: 6 }), x, y, 0.004, { rotX: 90 }));
    piece(r, 'tacks', tacks, woodMat(new Color(0.8, 0.2, 0.2), { tex: 'satin', gloss: 0.5 }), { shadows: false });
    r.face = node(r, 'face', [0, 0, 0.004]);
    return fit(r, 'poster');
}

/**
 * The hospital bed: a painted steel tube frame on castors, a mattress, a raised backrest, a pillow
 * and a thick duvet from the hips down with rolled edges and a turned-down hem. Same heights and
 * part names as the primitive bed (the partner lies in it in chapter 8).
 */
export function hospitalBed(parent, pos, rot = 0) {
    const F = FUR().hospital;
    const r = node(parent, 'hospital-bed', pos, [0, rot, 0]);
    const paint = woodMat(F.frame, { tex: 'plaster', key: 'bedframe', gloss: 0.45, bump: 0.3 });
    const tubes = [];
    for (const sx of [-1, 1]) {
        tubes.push(rod([[sx * 0.43, 0.3, -0.93], [sx * 0.43, 0.3, 0.93]], 0.022, { sides: 7 }));
        tubes.push(rod([[sx * 0.43, 0.36, -0.93], [sx * 0.43, 0.36, 0.93]], 0.016, { sides: 7 }));
        for (const z of [-0.85, 0.85]) tubes.push(rod([[sx * 0.4, 0.05, z], [sx * 0.4, 0.3, z]], 0.02, { sides: 7 }));
    }
    for (const z of [-0.9, 0.9]) tubes.push(rod([[-0.43, 0.3, z], [0.43, 0.3, z]], 0.02, { sides: 7 }));
    // Head and foot boards: tube frames with a panel.
    for (const [z, hh] of [[-0.98, 1.05], [0.95, 0.7]]) {
        tubes.push(rod(curve([[-0.46, 0.05, z], [-0.46, hh, z], [-0.4, hh + 0.04, z], [0.4, hh + 0.04, z], [0.46, hh, z], [0.46, 0.05, z]], 4), 0.022, { sides: 7 }));
    }
    piece(r, 'frame', tubes, paint, { texSize: 0.3 });
    const panels = [at(block(0.86, 0.5, 0.025, { edge: 0.01, seed: 3 }), 0, 0.5, -0.98), at(block(0.86, 0.28, 0.025, { edge: 0.01, seed: 4 }), 0, 0.38, 0.95)];
    piece(r, 'boards', panels, woodMat(F.panel, { tex: 'satin', key: 'bedpanel', gloss: 0.3 }), { texSize: 0.5 });
    const castors = [];
    for (const sx of [-1, 1]) for (const z of [-0.85, 0.85]) castors.push(at(lathe([[0, -0.03], [0.035, -0.025], [0.04, 0], [0.035, 0.025], [0, 0.03]], { sides: 8 }), sx * 0.4, 0.04, z, { rotZ: 90 }));
    piece(r, 'castors', castors, woodMat(new Color(0.15, 0.15, 0.16), { tex: 'rock', key: 'castor' }), { shadows: false, texSize: 0.1 });
    const cloth = c => woodMat(c, { tex: 'weave', key: 'sheet', bump: 0.6, gloss: 0.08 });
    const soft = (w, h, d, seed, round, puff = 0.015) => {
        const g = block(w, h, d, { edge: round, rough: 0.004, cell: 0.08, seed, centred: true });
        for (const p of g.v) if (p[1] > 0) p[1] += puff * (1 - ((2 * p[0]) / w) ** 2) * (1 - ((2 * p[2]) / d) ** 4);
        return g;
    };
    carved(r, at(soft(0.84, 0.12, 1.5, 5, 0.04), 0, 0.46, 0.15), cloth(F.sheet), { name: 'mattress', texSize: 0.3, smooth: true });
    carved(r, at(soft(0.84, 0.06, 0.55, 6, 0.025), 0, 0.66, -0.72, { rotX: 35 }), cloth(F.sheet), { name: 'backrest', texSize: 0.3, smooth: true });
    carved(r, at(pillowGeo(0.5, 0.14, 0.3, 7), 0, 0.72, -0.8, { rotX: 35 }), cloth(F.sheet), { name: 'pillow', texSize: 0.25, smooth: true });
    // The duvet: lofted and soft, draped over the mattress's sides and foot so it hangs down over
    // the frame in loose folds, rising over the legs beneath it; the sheet turned down over its top.
    const D = F.drape;
    const soft2 = m => { m.cull = CULLFACE_NONE; m.twoSidedLighting = true; m.update(); return m; };
    const duvetMat = soft2(woodMat(F.duvet, { tex: 'weave', key: 'duvet-cloth', bump: D.bump, gloss: 0.04 }));
    const sheetMat = soft2(woodMat(F.sheet, { tex: 'weave', key: 'sheet-cloth', bump: D.bump, gloss: 0.04 }));
    // The legs under it (bed units, measured with tools/bedfit.js on the person lying there, both
    // variants): two long ridges over the legs from the hips to the ankles, a mound over the feet
    // and a swell at the hips (D.legs).
    const Lg = D.legs;
    const legs = (x, z) => {
        const ridge = cx => Math.exp(-(((x - cx) / 0.095) ** 2));
        const along = Math.min(1, Math.max(0, (z - Lg.hips + 0.16) / 0.12)) * Math.min(1, Math.max(0, (Lg.feet + 0.08 - z) / 0.1));
        const feet = Math.exp(-(((z - Lg.feet) / 0.07) ** 2)) * 0.05;
        const hips = Math.exp(-(((z - Lg.hips) / 0.18) ** 2)) * Math.exp(-(((x - (Lg.x[0] + Lg.x[1]) / 2) / 0.24) ** 2)) * 0.03;
        return (ridge(Lg.x[0]) + ridge(Lg.x[1])) * (0.072 * along + feet) + hips;
    };
    // Hung outside the side rails (x 0.43) so the cloth falls over them, never through them.
    drapeCloth(r, drape({ hw: 0.48, z0: -0.4, z1: 0.86, top: 0.53, loft: D.loft, r: D.bend, drop: D.drop, footDrop: D.footDrop, headDrop: 0.02, lump: legs, seed: 8 }), duvetMat, { name: 'blanket', texSize: D.texSize });
    drapeCloth(r, drape({ hw: 0.49, z0: -0.44, z1: -0.28, top: 0.53 + D.loft + 0.012, loft: 0.006, r: 0.03, drop: D.drop * 0.3, footDrop: 0.015, headDrop: 0.015, lump: (x, z) => legs(x, z) * 0.9, seed: 9, step: 0.03 }), sheetMat, { name: 'hem', texSize: D.texSize, shadows: false });
    return fit(r, 'hospitalBed');
}

/** A deep, worn wingback armchair: faded cloth, a sagging seat cushion, turned feet. Seat top 0.44. */
export function armchair(parent, pos, rot = 0) {
    const F = FUR().armchair;
    const r = node(parent, 'armchair', pos, [0, rot, 0]);
    const cloth = woodMat(F.cloth, { tex: 'weave', key: 'armchair', bump: 1.3, gloss: 0.06 });
    const soft = (w, h, d, seed, round = 0.04, puff = 0.012) => {
        const g = block(w, h, d, { edge: round, rough: 0.004, cell: 0.07, seed, centred: true });
        for (const p of g.v) if (p[1] > 0) p[1] += puff * (1 - ((2 * p[0]) / w) ** 2);
        return g;
    };
    carved(r, at(soft(0.74, 0.26, 0.66, 1, 0.03), 0, 0.22, 0), cloth, { name: 'base', texSize: 0.22 });
    const seat = soft(0.5, 0.1, 0.56, 2, 0.04, 0.02);
    for (const p of seat.v) if (p[1] > 0) p[1] -= 0.02 * (1 - ((2 * p[0]) / 0.5) ** 2) * (1 - ((2 * p[2]) / 0.56) ** 2); // worn hollow
    carved(r, at(seat, 0, 0.39, 0.04), cloth, { name: 'seat', texSize: 0.22 });
    carved(r, at(soft(0.74, 0.62, 0.16, 3, 0.07), 0, 0.64, -0.27, { rotX: -8 }), cloth, { name: 'back', texSize: 0.22 });
    for (const sx of [-1, 1]) {
        carved(r, at(soft(0.12, 0.26, 0.6, 4 + sx, 0.05), sx * 0.31, 0.48, 0.02), cloth, { name: 'arm', texSize: 0.22 });
        carved(r, at(soft(0.1, 0.36, 0.26, 6 + sx, 0.05), sx * 0.33, 0.82, -0.18, { rotY: sx * 12 }), cloth, { name: 'wing', texSize: 0.22 });
    }
    carved(r, at(soft(0.36, 0.28, 0.09, 8, 0.04), 0.06, 0.6, -0.17, { rotX: -14, rotY: -8 }), woodMat(new Color(1, 1, 1), { tex: 'quilt', key: 'cushion' }), { name: 'cushion', texSize: 0.4, smooth: true });
    const feet = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) feet.push(at(lathe([[0.025, 0], [0.03, 0.03], [0.022, 0.06], [0.035, 0.09]], { sides: 7, seed: sx + sz * 2 }), sx * 0.31, 0, sz * 0.26));
    piece(r, 'feet', feet, woodMat(F.feet, { tex: 'grain' }), { shadows: false });
    return fit(r, 'armchair');
}

/**
 * A blanket laid over a bed: a grid over the top (hw either side of x = 0, z0 to z1, at height
 * top + loft in the middle) whose edges round over a bend of radius r and hang straight down by
 * drop at the sides, footDrop at the foot and headDrop at the head, swinging into loose folds the
 * further they fall. lump(x, z) lifts the top where something lies beneath. Seeded.
 */
export function drape({ hw, z0, z1, top, loft, r, drop, footDrop, headDrop = 0, lump = () => 0, seed = 1, step = 0.035 }) {
    const rr = rng(seed);
    const ph = [rr() * 6.3, rr() * 6.3, rr() * 6.3];
    const arc = Math.PI / 2 * r;
    // One edge: a coordinate e past the flat part goes round the bend, then straight down.
    const bend = (e, half, hang) => {
        const a = Math.abs(e), sg = Math.sign(e) || 1;
        if (a <= half - r) return [e, 0, 0];
        const k = a - (half - r);
        if (k < arc) { const g = k / r; return [sg * (half - r + r * Math.sin(g)), -r + r * Math.cos(g), 0]; }
        const t = Math.min(hang, k - arc);
        return [sg * (half + t * 0.12), -r - t, t];
    };
    const halfZ = (z1 - z0) / 2, cz = (z0 + z1) / 2;
    const uMax = hw - r + arc + drop, vMin = -(halfZ - r + arc + headDrop), vMax = halfZ - r + arc + footDrop;
    const cols = Math.ceil((2 * uMax) / step) + 1, rows = Math.ceil((vMax - vMin) / step) + 1;
    const pts = [], uv = [];
    for (let i = 0; i < rows; i++) {
        const v = vMin + ((vMax - vMin) * i) / (rows - 1);
        for (let j = 0; j < cols; j++) {
            const u = -uMax + (2 * uMax * j) / (cols - 1);
            const [x, yx, tx] = bend(u, hw, drop);
            const [zl, yz, tz] = bend(v, halfZ, v > 0 ? footDrop : headDrop);
            const z = cz + zl;
            // Lofted in the middle, settling toward the edges; lifted where legs lie under it.
            const flat = Math.max(0, 1 - (Math.abs(yx) + Math.abs(yz)) / r);
            let y = top + yx + yz + (loft * (1 - (x / hw) ** 4) + lump(x, z) + 0.004 * Math.sin(x * 23 + z * 11 + ph[0])) * flat;
            // Loose folds that swing wider the further the cloth falls; the hem dips unevenly.
            const fx = tx / Math.max(drop, 1e-3), fz = tz / Math.max(Math.max(footDrop, headDrop), 1e-3);
            const sx = Math.sign(x) * 0.03 * fx * (0.65 * Math.sin(z * 15 + ph[1]) + 0.35 * Math.sin(z * 37 + ph[2] + Math.sin(z * 7) * 2));
            const sz = Math.sign(zl) * 0.03 * fz * (0.65 * Math.sin(x * 15 + ph[2]) + 0.35 * Math.sin(x * 37 + ph[1]));
            y -= 0.02 * (fx + fz) * (0.5 + 0.5 * Math.sin(x * 13 + z * 17 + ph[0]));
            pts.push([x + sx, y, z + sz]);
            uv.push([u, v]);
        }
    }
    return { pts, uv, rows, cols };
}
