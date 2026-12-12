// Outdoor pieces in the same carved, worn language as the house (docs/reference/floating-nursery.jpg):
// lawns with ragged edges over an earth chunk, paving slabs that have settled unevenly, a patched
// road with faded lines, brick and render houses under clay tiles, hand-made picket fences, whittled
// trees whose crowns are clumps of leaves, a bench, a pond, a bicycle. Nothing is square or new.
// Every piece keeps the origin, size and part names of the primitive it replaces.

import { Color, Entity } from 'playcanvas';
import { block, boxGeo, lathe, rod, curve, merge, transform, jitter, orient, carved, woodMat, rng } from './carve.js';
import { node } from './build.js';
import * as FUR from './furniture.js';
import { LOOK } from '../look.js';

const Y = () => LOOK.yard;
const at = (g, x, y, z, o = {}) => transform(g, { pos: [x, y, z], ...o });
const piece = (parent, name, parts, material, opts = {}) => carved(parent, merge(...parts), material, { name, ...opts });

/** A flat slab of ground, top at `top`, with knocked edges: lawn, the yard, a path. */
export function ground(parent, { x0, x1, z0, z1, top = 0, thick = 0.08, tex = 'lawn', color, seed = 1, name = 'ground', texSize = 1.4, ragged = 0.05, shadows = false } = {}) {
    const w = x1 - x0, d = z1 - z0;
    const g = boxGeo(w, thick, d, { cell: 0.35 });
    const r = rng(seed);
    for (const p of g.v) {
        const edgeX = Math.abs(Math.abs(p[0]) - w / 2) < 1e-6, edgeZ = Math.abs(Math.abs(p[2]) - d / 2) < 1e-6;
        // Sides wander in and out; the top stays level enough to stand on.
        if (edgeX) p[0] += (r() - 0.5) * ragged * 2;
        if (edgeZ) p[2] += (r() - 0.5) * ragged * 2;
        if (p[1] > 0 && !(edgeX || edgeZ)) p[1] += (r() - 0.5) * 0.004;
        if (p[1] > 0 && (edgeX || edgeZ)) p[1] -= r() * 0.012; // the rim is worn down a touch
    }
    transform(g, { pos: [(x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2] });
    return carved(parent, g, woodMat(color, { tex, key: name }), { name, texSize, grain: 'x', shadows });
}

/** Paving slabs along x between x0 and x1, z0..z1 deep: settled, chipped, three tones. */
export function slabs(parent, { x0, x1, z0, z1, size = 0.5, top = 0.012, seed = 2, color = Y().paving, name = 'pavement' } = {}) {
    const r = rng(seed);
    const tones = [[], [], []];
    const n = Math.max(1, Math.round((x1 - x0) / size));
    const rows = Math.max(1, Math.round((z1 - z0) / size));
    const sx = (x1 - x0) / n, sz = (z1 - z0) / rows;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < rows; j++) {
            const h = 0.05;
            const g = block(sx - 0.012, h, sz - 0.012, { edge: 0.008, rough: 0.003, cell: 0.25, seed: seed * 100 + i * 7 + j });
            transform(g, { pos: [x0 + sx * (i + 0.5), top - h + (r() - 0.6) * 0.006, z0 + sz * (j + 0.5)], rotX: (r() - 0.5) * 0.8, rotZ: (r() - 0.5) * 0.8 });
            tones[Math.floor(r() * 3)].push(g);
        }
    }
    const root = node(parent, name);
    tones.forEach((gs, k) => gs.length && piece(root, 'slabs', gs, woodMat(shade(color, [1, 0.93, 1.06][k]), { tex: 'paving', key: 'slab' }), { texSize: 1.1, shadows: false }));
    return root;
}

/** A row of kerb stones along x at z, top at `top`. */
export function kerb(parent, { x0, x1, z, top = 0.06, seed = 3 } = {}) {
    const n = Math.round((x1 - x0) / 0.62), s = (x1 - x0) / n;
    const r = rng(seed);
    const gs = [];
    for (let i = 0; i < n; i++) gs.push(at(block(s - 0.01, 0.16, 0.1, { edge: 0.014, rough: 0.004, cell: 0.2, seed: seed + i }), x0 + s * (i + 0.5), top - 0.16 + (r() - 0.5) * 0.008, z, { rotY: (r() - 0.5) * 1.2 }));
    return piece(parent, 'kerb', gs, woodMat(Y().kerb, { tex: 'paving', key: 'kerb' }), { texSize: 0.8 });
}

/** The road: patched asphalt, its far edge broken off, its centre line worn into flakes. */
export function road(parent, { x0, x1, z0, z1, top = -0.02, seed = 4 } = {}) {
    const root = node(parent, 'road');
    ground(root, { x0, x1, z0, z1, top, thick: 0.1, tex: 'asphalt', color: Y().asphalt, seed, name: 'asphalt', texSize: 2.2, ragged: 0.06 });
    // Patches: slightly different tar, laid on later.
    const r = rng(seed + 1);
    const patches = [];
    for (let i = 0; i < Math.round((x1 - x0) / 6); i++) {
        const w = 0.4 + r() * 0.8, d = 0.3 + r() * 0.4;
        const g = boxGeo(w, 0.004, d, { cell: 0.3 });
        jitter(g, 0.05, seed + i, [1, 0, 1]);
        patches.push(at(g, x0 + r() * (x1 - x0), top + 0.002, z0 + 0.3 + r() * (z1 - z0 - 0.6)));
    }
    piece(root, 'patches', patches, woodMat(Y().patch, { tex: 'asphalt', key: 'patch' }), { texSize: 2.2, shadows: false });
    // Centre dashes, every 2 m, each a few flakes of old paint with gaps worn through.
    const flakes = [];
    const zc = (z0 + z1) / 2;
    for (let x = x0 + 1; x < x1 - 0.5; x += 2) {
        let u = -0.45;
        while (u < 0.45) {
            const l = 0.06 + r() * 0.16;
            if (r() > 0.18) {
                const g = boxGeo(Math.min(l, 0.45 - u), 0.003, 0.055 - r() * 0.015, { cell: 0.1 });
                jitter(g, 0.006, Math.round(x * 31 + u * 100), [1, 0, 1]);
                flakes.push(at(g, x + u + l / 2, top + 0.003, zc + (r() - 0.5) * 0.01));
            }
            u += l + 0.01 + r() * 0.03;
        }
    }
    piece(root, 'lines', flakes, woodMat(Y().linePaint, { tex: 'plaster', key: 'line', bump: 0.3 }), { texSize: 0.6, shadows: false });
    return root;
}

/** A gable roof along x over a w x d box whose walls stop at height h. Returns the parts in one piece. */
function gableRoof(w, d, h, { pitch = 0.42, over = 0.18, thick = 0.07, seed = 1 } = {}) {
    const rise = (d / 2) * pitch;
    const a = Math.atan2(rise, d / 2);
    const len = (d / 2 + over) / Math.cos(a);
    const ang = (a * 180) / Math.PI;
    const parts = [];
    for (const s of [-1, 1]) {
        const g = block(w + over * 2, thick, len, { edge: 0.02, rough: 0.008, cell: 0.4, seed: seed + s });
        // Sag between the rafters, as old roofs do.
        for (const p of g.v) p[1] -= 0.025 * (1 - ((2 * p[0]) / (w + over * 2)) ** 2) * (1 - Math.abs(2 * p[2] / len));
        transform(g, { pos: [0, 0, -s * len / 2] }); // hinge the slab at the ridge
        transform(g, { rotX: -s * ang });
        transform(g, { pos: [0, h + rise, 0] });
        parts.push(g);
    }
    return { parts, rise };
}

/** An extruded convex polygon (points [x, y] in the xy plane), depth along z, centred on z = 0. */
function prism(points, depth) {
    const v = [], t = [];
    for (const [x, y] of points) v.push([x, y, -depth / 2], [x, y, depth / 2]);
    const n = points.length;
    for (let i = 1; i < n - 1; i++) t.push([0, i * 2, (i + 1) * 2], [1, (i + 1) * 2 + 1, i * 2 + 1]);
    for (let i = 0; i < n; i++) {
        const a = i * 2, b = ((i + 1) % n) * 2;
        t.push([a, b, b + 1], [a, b + 1, a + 1]);
    }
    return orient({ v, t });
}

/**
 * A house front: walls (brick or painted render), a clay tile roof with a chimney, a panelled
 * door, framed windows and a step. pos is the centre of its footprint; the front faces +z.
 */
export function house(parent, pos, { w, h, d, wall = 'brick', color, roofColor = Y().roof, door = null, windows = [], chimney = true, seed = 1, name = 'house', flatRoof = false } = {}) {
    const root = node(parent, name, pos);
    const wallG = block(w, h, d, { edge: 0.02, rough: 0.006, cell: 0.4, seed });
    carved(root, wallG, woodMat(color, { tex: wall, key: name }), { name: 'walls', texSize: wall === 'brick' ? 1.1 : 1.5, grain: 'x' });
    // A plinth of darker brick where the wall meets the ground, splashed with soil.
    carved(root, at(block(w + 0.03, 0.14, d + 0.03, { edge: 0.01, rough: 0.004, cell: 0.4, seed: seed + 9 }), 0, 0, 0), woodMat(shade(Y().plinth, 1), { tex: 'brick', key: 'plinth' }), { name: 'plinth', texSize: 1.1 });
    const roofMat = woodMat(roofColor, { tex: 'roof', key: 'roof' });
    const wood = woodMat(Y().trim, { tex: 'worn', key: 'trim' });
    if (flatRoof) {
        carved(root, at(block(w + 0.2, 0.16, d + 0.2, { edge: 0.03, rough: 0.008, cell: 0.4, seed: seed + 3 }), 0, h, 0), roofMat, { name: 'roof', texSize: 1.2, grain: 'z' });
        carved(root, at(block(w + 0.24, 0.06, d + 0.24, { edge: 0.01, seed: seed + 4 }), 0, h - 0.04, 0), wood, { name: 'eave', texSize: 0.6 });
    } else {
        const { parts, rise } = gableRoof(w, d, h, { seed: seed + 3 });
        piece(root, 'roof', parts, roofMat, { texSize: 1.2, grain: 'z' });
        // Gable ends in the wall's own material, and a ridge capping.
        const gable = [-1, 1].map(s => at(prism([[-d / 2, 0], [d / 2, 0], [0, rise]], 0.06), s * (w / 2 - 0.03), h, 0, { rotY: 90 }));
        carved(root, merge(...gable), woodMat(color, { tex: wall, key: name }), { name: 'gables', texSize: wall === 'brick' ? 1.1 : 1.5 });
        carved(root, at(rod([[-w / 2 - 0.18, 0, 0], [w / 2 + 0.18, 0, 0]], 0.05, { sides: 6, seed }), 0, h + rise + 0.06, 0), roofMat, { name: 'ridge', texSize: 0.5 });
        // Fascia boards under the eaves, painted and peeling.
        const fascia = [-1, 1].map(s => at(block(w + 0.36, 0.08, 0.03, { edge: 0.008, seed: seed + 5 + s }), 0, h - 0.05, s * (d / 2 + 0.17)));
        piece(root, 'fascia', fascia, wood, { texSize: 0.6 });
        if (chimney) {
            const cx = w * 0.28;
            carved(root, at(block(0.32, rise + 0.55, 0.32, { edge: 0.015, rough: 0.006, cell: 0.2, seed: seed + 6 }), cx, h + rise * 0.3, -d * 0.18), woodMat(Y().chimney, { tex: 'brick', key: 'chimney' }), { name: 'chimney', texSize: 1.1 });
            carved(root, at(lathe([[0.06, 0], [0.065, 0.12], [0.05, 0.14]], { sides: 8, seed }), cx, h + rise * 0.85 + 0.55, -d * 0.18), woodMat(Y().pot, { tex: 'plaster', key: 'pot' }), { name: 'pot', texSize: 0.3 });
        }
    }
    const front = d / 2;
    if (door) {
        const dr = node(root, 'door', [door.x, 0.12, front + 0.01], [0, -90, 0]);
        FUR.door(dr, { w: door.w ?? 0.62, h: door.h ?? 1.36 });
        carved(root, at(block((door.w ?? 0.62) + 0.3, 0.12, 0.3, { edge: 0.015, rough: 0.004, cell: 0.3, seed: seed + 7 }), door.x, 0, front + 0.15), woodMat(Y().step, { tex: 'paving', key: 'step' }), { name: 'door-step', texSize: 0.8 });
    }
    const glass = woodMat(Y().glass, { tex: 'plaster', gloss: 0.85, bump: 0.15, key: 'glass' });
    for (const [x, y, ww, wh, cols = 2, rows = 2] of windows) {
        const wn = node(root, 'window', [x, y, front + 0.005]);
        FUR.windowFrame(wn, { w: ww, h: wh, cols, rows, paneMaterial: glass });
    }
    return root;
}

/** A hand-made picket fence from `from` to `to` ([x, z]): posts, two rails, pointed pickets, old paint. */
export function picket(parent, from, to, { h = 0.5, color = Y().fence, seed = 5 } = {}) {
    const r = rng(seed + Math.round(from[0] * 13 + from[1] * 7));
    const dx = to[0] - from[0], dz = to[1] - from[1];
    const len = Math.hypot(dx, dz);
    const rot = (Math.atan2(dx, dz) * 180) / Math.PI;
    const root = node(parent, 'fence', [from[0], 0, from[1]], [0, rot, 0]);
    const parts = [];
    // Along local +z.
    const posts = Math.max(2, Math.round(len / 1.2) + 1);
    for (let i = 0; i < posts; i++) parts.push(at(block(0.07, h + 0.06, 0.07, { edge: 0.012, rough: 0.003, seed: seed + i }), (r() - 0.5) * 0.01, -0.02, (len * i) / (posts - 1), { rotX: (r() - 0.5) * 3, rotZ: (r() - 0.5) * 3 }));
    for (const y of [h * 0.28, h * 0.72]) parts.push(at(block(0.025, 0.06, len, { edge: 0.006, rough: 0.002, seed: seed + y * 10 }), -0.045, y, len / 2));
    const n = Math.max(2, Math.round(len / 0.13));
    // Repainted one summer at a time: pickets in three tones of the same warm paint.
    const tones = Y().fenceTones, groups = tones.map(() => []);
    for (let i = 0; i < n; i++) {
        if (r() < 0.04) continue; // one gone missing
        const ph = h * (0.9 + r() * 0.12);
        const g = block(0.022, ph, 0.075, { edge: 0.005, rough: 0.002, seed: seed * 7 + i });
        for (const p of g.v) if (p[1] > ph - 0.05) p[2] *= Math.max(0.05, (ph - p[1]) / 0.05); // the point
        groups[Math.floor(r() * tones.length)].push(at(g, -0.065, 0.02, (len * (i + 0.5)) / n, { rotX: (r() - 0.5) * 4 }));
    }
    const paint = k => {
        const c = new Color(color.r * k[0], color.g * k[1], color.b * k[2]);
        return woodMat(FUR.chalky(c), { tex: 'worn', key: `fence-${c.toString()}` });
    };
    piece(root, 'rails', parts, paint(tones[1]), { grain: 'y', texSize: 0.5 });
    groups.forEach((g, k) => g.length && piece(root, 'pickets', g, paint(tones[k]), { grain: 'y', texSize: 0.5 }));
    return root;
}

/** A lumpy clump (a leaf mass or a bush): a whittled sphere pushed out of round. */
function clump(radius, seed, { sx = 1, sy = 0.85, sz = 1, sides = 9 } = {}) {
    const prof = [];
    for (let k = 0; k <= 6; k++) {
        const t = (Math.PI * k) / 6;
        prof.push([Math.max(0.001, Math.sin(t) * radius), -Math.cos(t) * radius * sy]);
    }
    prof[0][0] = 0;
    prof[6][0] = 0;
    const g = lathe(prof, { sides, seed, rough: radius * 0.16, sx, sz });
    jitter(g, radius * 0.12, seed + 3);
    return g;
}

/**
 * A tree: a crooked, tapering bark trunk forking into the crown, and the crown a pile of leaf
 * clumps. setGrowth(grow, leaf) scales sapling to old tree and sets the season's leaf colour
 * (same sizes as the primitive tree it replaces, so every chapter's framing holds).
 */
export function tree(parent, pos, { seed = 1 } = {}) {
    const r = node(parent, 'tree', pos);
    const rr = rng(seed);
    const lean = [(rr() - 0.5) * 0.12, (rr() - 0.5) * 0.12];
    // The trunk is built 1 tall and scaled by growth; its forks reach into the crown.
    const trunkG = [rod(curve([[0, 0, 0], [lean[0] * 0.5, 0.45, lean[1] * 0.5], [lean[0], 1.0, lean[1]]], 8), s => 0.75 * (1 - s * 0.45) + (s < 0.08 ? (0.08 - s) * 4 : 0), { sides: 9, seed, rough: 0.03 })];
    for (let i = 0; i < 3; i++) {
        const a = rr() * Math.PI * 2;
        trunkG.push(rod(curve([[lean[0], 0.85, lean[1]], [lean[0] + Math.cos(a) * 0.5, 1.15, lean[1] + Math.sin(a) * 0.5], [lean[0] + Math.cos(a) * 1.2, 1.35, lean[1] + Math.sin(a) * 1.2]], 6), s => 0.32 * (1 - s * 0.7), { sides: 6, seed: seed + i, rough: 0.01 }));
    }
    const trunk = carved(r, merge(...trunkG), woodMat(Y().bark, { tex: 'bark', key: 'bark' }), { name: 'trunk', grain: 'y', texSize: 0.35 });
    const crown = node(r, 'crown', [0, 1.1, 0]);
    // Crown laid out in the primitive tree's blobs (centre, two sides, top), each now a few clumps.
    const blobs = [[0, 0.2, 0, 0.55], [0.35, 0.0, 0.2, 0.36], [-0.3, 0.05, -0.2, 0.38], [0.05, 0.45, -0.1, 0.35], [-0.15, 0.1, 0.32, 0.3], [0.2, 0.3, -0.3, 0.3]];
    // Each clump is knobbed with smaller leaf clusters so the outline is leafy, not a boulder;
    // clumps fall into three tones by height (sunlit top, middle, shaded underside).
    const tones = [[], [], []];
    const addClump = (g, y) => tones[y > 0.3 ? 0 : y > 0.05 ? 1 : 2].push(g);
    blobs.forEach(([x, y, z, rad], i) => {
        const parts = [[x, y, z, rad, 1]];
        for (let k = 0; k < 2; k++) {
            const a = rr() * Math.PI * 2;
            parts.push([x + Math.cos(a) * rad * 0.8, y + (rr() - 0.3) * rad * 0.6, z + Math.sin(a) * rad * 0.8, rad * 0.5, 0.5]);
        }
        parts.forEach(([px, py, pz, pr, big], j) => {
            addClump(at(clump(pr, seed * 10 + i * 3 + j + (big < 1 ? 50 : 0), { sx: 1 + (rr() - 0.5) * 0.2, sz: 1 + (rr() - 0.5) * 0.2 }), px, py, pz), py + (rr() - 0.5) * 0.15);
            // Knobs on its upper and outer surface.
            const n = Math.round(Y().leafKnobs * big);
            for (let k = 0; k < n; k++) {
                const a = rr() * Math.PI * 2, el = (rr() * 1.2 - 0.35) * Math.PI / 2;
                const kr = pr * (0.28 + rr() * 0.14);
                const d = pr * 0.88;
                const ky = py + Math.sin(el) * d * 0.85;
                addClump(at(clump(kr, seed * 100 + i * 20 + j * 7 + k, { sides: 7 }), px + Math.cos(a) * Math.cos(el) * d, ky, pz + Math.sin(a) * Math.cos(el) * d), ky);
            }
        });
    });
    const toneMat = (leaf, k) => woodMat(new Color(leaf.r * Y().leafTones[k][0], leaf.g * Y().leafTones[k][1], leaf.b * Y().leafTones[k][2]), { tex: 'leaves', key: 'leaf' });
    const crownMeshes = tones.map((gs, k) => gs.length ? [k, carved(crown, merge(...gs), toneMat(Y().leaf, k), { name: 'leaves', texSize: 0.45 })] : null).filter(Boolean);
    r.setGrowth = (grow, leaf = Y().leaf) => {
        const h = 0.6 + 1.6 * grow;
        const t = 0.06 + 0.14 * grow; // the old trunk's width
        trunk.setLocalScale(t / 1, h, t / 1);
        const c = 0.35 + 0.85 * grow;
        crown.setLocalScale(c, c, c);
        crown.setLocalPosition(lean[0] * t, h, lean[1] * t);
        for (const [k, e] of crownMeshes) e.render.meshInstances[0].material = toneMat(leaf, k);
    };
    r.setGrowth(0.3);
    return r;
}

/** A bush: a few leaf clumps sitting on the ground, about `size` tall. */
export function bush(parent, pos, size = 0.4, seed = 1, rot = 0) {
    const rr = rng(seed);
    const gs = [];
    const n = 3 + Math.floor(rr() * 3);
    for (let i = 0; i < n; i++) {
        const rad = size * (0.35 + rr() * 0.25);
        const a = (i / n) * Math.PI * 2 + rr();
        const [x, y, z] = [Math.cos(a) * size * 0.3, rad * 0.8, Math.sin(a) * size * 0.3];
        gs.push(at(clump(rad, seed + i), x, y, z));
        // Leafy knobs over its top and sides, so it reads as a shrub and not a stone.
        for (let k = 0; k < Y().leafKnobs; k++) {
            const b = rr() * Math.PI * 2, el = (rr() * 1.1 - 0.2) * Math.PI / 2, d = rad * 0.88;
            gs.push(at(clump(rad * (0.28 + rr() * 0.14), seed * 31 + i * 17 + k, { sides: 7 }), x + Math.cos(b) * Math.cos(el) * d, y + Math.sin(el) * d * 0.85, z + Math.sin(b) * Math.cos(el) * d));
        }
    }
    return carved(parent, merge(...gs), woodMat(shade(Y().bush, 0.9 + rr() * 0.2), { tex: 'leaves', key: 'bush' }), { name: 'bush', pos, rot: [0, rot, 0], texSize: 0.35, shadows: size >= 0.25 });
}

/** A field stone, half sunk. */
export function rock(parent, pos, size = 0.25, seed = 1, rot = 0) {
    const g = clump(size / 2, seed, { sy: 0.6, sx: 1.2, sides: 7 });
    jitter(g, size * 0.08, seed + 9);
    return carved(parent, g, woodMat(Y().rock, { tex: 'rock', key: 'stone' }), { name: 'rock', pos: [pos[0], size * 0.12, pos[2]], rot: [0, rot, 0], texSize: 0.5, shadows: size >= 0.25 });
}

/** A tuft of long grass: a fan of bent blades. */
export function tuft(parent, pos, size = 0.2, seed = 1) {
    const rr = rng(seed);
    const gs = [];
    for (let i = 0; i < 9; i++) {
        const a = rr() * Math.PI * 2, out = 0.3 + rr() * 0.6, hh = size * (0.6 + rr() * 0.5);
        gs.push(rod(curve([[Math.cos(a) * 0.01, 0, Math.sin(a) * 0.01], [Math.cos(a) * size * 0.15 * out, hh * 0.6, Math.sin(a) * size * 0.15 * out], [Math.cos(a) * size * 0.4 * out, hh, Math.sin(a) * size * 0.4 * out]], 4), s => 0.008 * (1 - s * 0.9), { sides: 3, seed: seed + i }));
    }
    return carved(parent, merge(...gs), woodMat(Y().tuft, { tex: 'leaves', key: 'tuft' }), { name: 'tuft', pos, texSize: 0.2, shadows: false });
}

/** The old kit's scatter list ([kind, x, z, size, rot]) as carved bushes, stones and tufts. */
export function scatter(parent, items) {
    items.forEach(([kind, x, z, size, rot = 0], i) => {
        const seed = Math.round(x * 31 + z * 17) + i;
        if (kind.startsWith('bush')) bush(parent, [x, 0, z], size, seed, rot);
        else if (kind.startsWith('rock')) rock(parent, [x, 0, z], size, seed, rot);
        else tuft(parent, [x, 0, z], size, seed);
    });
}

/** A clump of flowers: thin stems and little five-petal heads, in faded colours. */
export function flowers(parent, pos, { n = 9, spread = 0.3, colors, seed = 6 } = {}) {
    const root = node(parent, 'flowers', pos);
    const rr = rng(seed);
    const stems = [], heads = colors.map(() => []);
    for (let i = 0; i < n; i++) {
        const x = (rr() - 0.5) * spread * 2, z = (rr() - 0.5) * spread * 2, h = 0.12 + rr() * 0.1;
        stems.push(rod(curve([[x, 0, z], [x + (rr() - 0.5) * 0.03, h * 0.6, z], [x + (rr() - 0.5) * 0.05, h, z + (rr() - 0.5) * 0.05]], 4), 0.004, { sides: 3, seed: seed + i }));
        for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            heads[i % colors.length].push(at(clump(0.014, seed + i * 5 + k, { sy: 0.4, sides: 5 }), x + Math.cos(a) * 0.016, h, z + Math.sin(a) * 0.016));
        }
    }
    piece(root, 'stems', stems, woodMat(Y().stem, { tex: 'leaves', key: 'stem' }), { texSize: 0.2, shadows: false });
    colors.forEach((c, i) => heads[i].length && piece(root, 'petals', heads[i], woodMat(FUR.chalky(c), { tex: 'plaster', key: 'petal', bump: 0.3 }), { texSize: 0.1, shadows: false }));
    return root;
}

/** A park bench: weathered slats on cast-iron ends. Centred, seat front toward +z, seat top 0.43. */
export function bench(parent, pos, { w = 1.32 } = {}) {
    const root = node(parent, 'bench', pos);
    const slats = [];
    for (let i = 0; i < 4; i++) slats.push(at(block(w, 0.03, 0.075, { edge: 0.008, rough: 0.003, seed: 20 + i }), 0, 0.4, -0.13 + i * 0.088));
    for (let i = 0; i < 3; i++) slats.push(at(block(w, 0.075, 0.03, { edge: 0.008, rough: 0.003, seed: 30 + i }), 0, 0.52 + i * 0.1, -0.2 - i * 0.02, { rotX: -12 }));
    piece(root, 'slats', slats, woodMat(Y().benchWood, { tex: 'grain', key: 'bench' }), { grain: 'x', texSize: 0.6 });
    // Cast-iron ends painted a deep park green, worn: splayed legs on scrolled feet, a seat rail,
    // a curved back standard and an arm that ends in a curl, capped with a wooden arm rest.
    const iron = [], arms = [];
    const curl = (x, z, dir) => curve([[x, 0.06, z], [x, 0.015, z + dir * 0.035], [x, 0.03, z + dir * 0.07], [x, 0.06, z + dir * 0.06]], 4);
    // The ends stand clear of whoever sits at either side (chapter 5 seats two, 0.42 apart).
    for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) {
        iron.push(rod(curve([[x, 0.02, 0.22], [x, 0.2, 0.18], [x, 0.4, 0.16]], 5), 0.026, { sides: 7 }));
        iron.push(rod(curve([[x, 0.02, -0.21], [x, 0.3, -0.18], [x, 0.55, -0.22], [x, 0.8, -0.28]], 7), 0.026, { sides: 7 }));
        iron.push(rod(curl(x, 0.22, 1), 0.02, { sides: 6 }), rod(curl(x, -0.21, -1), 0.02, { sides: 6 }));
        iron.push(rod([[x, 0.385, 0.18], [x, 0.385, -0.2]], 0.02, { sides: 6 }));
        iron.push(rod(curve([[x, 0.4, 0.16], [x, 0.5, 0.2], [x, 0.58, 0.16], [x, 0.6, 0.0], [x, 0.6, -0.12]], 6), 0.017, { sides: 6 }));
        iron.push(rod(curve([[x, 0.5, 0.2], [x, 0.46, 0.235], [x, 0.43, 0.21], [x, 0.45, 0.19]], 4), 0.013, { sides: 6 }));
        arms.push(at(block(0.05, 0.025, 0.3, { edge: 0.01, rough: 0.003, seed: 40 + x * 10 }), x, 0.605, 0.02));
    }
    piece(root, 'iron', iron, woodMat(Y().iron, { tex: 'worn', key: 'iron', gloss: 0.3, bump: 0.4 }), { texSize: 0.3 });
    piece(root, 'arms', arms, woodMat(Y().benchWood, { tex: 'grain', key: 'bench' }), { grain: 'z', texSize: 0.4 });
    return root;
}

/** A fire hydrant, chipped red paint. */
export function hydrant(parent, pos, rot = 0) {
    const root = node(parent, 'hydrant', pos, [0, rot, 0]);
    const body = [lathe([[0.09, 0], [0.09, 0.04], [0.07, 0.05], [0.07, 0.3], [0.08, 0.32], [0.075, 0.36], [0.04, 0.42], [0, 0.44]], { sides: 10, seed: 4, rough: 0.002 })];
    for (const s of [-1, 1]) body.push(at(lathe([[0.03, 0], [0.032, 0.06], [0.04, 0.065], [0, 0.07]], { sides: 7 }), s * 0.06, 0.24, 0, { rotZ: -s * 90 }));
    piece(root, 'body', body, woodMat(FUR.chalky(Y().hydrant), { tex: 'plaster', key: 'hydrant', gloss: 0.3 }), { texSize: 0.25 });
    return root;
}

/** A small pond: dark water in an oval of stones. Returns the water entity. */
export function pond(parent, pos, rx, rz, { seed = 8 } = {}) {
    const root = node(parent, 'pond', pos);
    const water = carved(root, orient(lathe([[rx, 0], [rx * 0.98, 0.01], [0, 0.012]], { sides: 28, seed, rough: 0.002, sz: rz / rx }), [0, -1, 0]), woodMat(Y().water, { tex: 'plaster', key: 'water', gloss: 0.9, bump: 0.1 }), { name: 'water', texSize: 2, shadows: false });
    const rr = rng(seed);
    const stones = [];
    const n = Math.round((rx + rz) * 7);
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rr() * 0.1;
        const s = 0.08 + rr() * 0.07;
        stones.push(at(clump(s, seed + i, { sy: 0.55, sides: 6 }), Math.cos(a) * (rx + 0.02), s * 0.15, Math.sin(a) * (rz + 0.02)));
    }
    piece(root, 'stones', stones, woodMat(Y().rock, { tex: 'rock', key: 'stone' }), { texSize: 0.5, shadows: false });
    return water;
}

/** A gravel path round an ellipse (centre c [x, z], radii rx, rz), `width` wide. */
export function pathRing(parent, { c, rx, rz, width = 0.62, top = 0.012, seed = 9 } = {}) {
    const segs = 72, v = [], t = [];
    const rr = rng(seed);
    for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wob = (rr() - 0.5) * 0.06;
        const inR = [(rx - width / 2 + wob) * Math.cos(a), (rz - width / 2 + wob) * Math.sin(a)];
        const outR = [(rx + width / 2 + wob + (rr() - 0.5) * 0.06) * Math.cos(a), (rz + width / 2 + wob + (rr() - 0.5) * 0.06) * Math.sin(a)];
        v.push([c[0] + inR[0], top, c[1] + inR[1]], [c[0] + outR[0], top, c[1] + outR[1]]);
        const j = ((i + 1) % segs) * 2, k = i * 2;
        t.push([k, j, j + 1], [k, j + 1, k + 1]);
    }
    const g = orient({ v, t }, [c[0], -10, c[1]]);
    return carved(parent, g, woodMat(Y().gravel, { tex: 'paving', key: 'gravel' }), { name: 'path', texSize: 0.9, shadows: false });
}

/**
 * A child's bicycle with the primitive's part names: wheel nodes (turned about x), a crank with two
 * pedals, seat-spot, grip-left and grip-right. Painted frame, chipped; rubber tyres; spoked wheels.
 */
export function bicycle(parent, pos = [0, 0, 0], color) {
    const r = node(parent, 'bicycle', pos);
    const paint = woodMat(FUR.chalky(color), { tex: 'plaster', key: 'bike', gloss: 0.4, bump: 0.3 });
    const metal = woodMat(Y().steel, { tex: 'fine', key: 'steel', gloss: 0.6, bump: 0.2 });
    const rubber = woodMat(Y().tyre, { tex: 'rock', key: 'tyre', gloss: 0.15, bump: 0.5 });
    const wheels = [];
    for (const z of [-0.33, 0.33]) {
        const w = node(r, 'wheel', [0, 0.2, z]);
        const R = 0.19, ring = [];
        const n = 20;
        const pts = [];
        for (let i = 0; i <= n; i++) pts.push([0, Math.cos((i / n) * Math.PI * 2) * R, Math.sin((i / n) * Math.PI * 2) * R]);
        carved(w, rod(pts, 0.022, { sides: 6, cap: false }), rubber, { name: 'tyre', texSize: 0.2 });
        for (let i = 0; i <= n; i++) ring.push([0, Math.cos((i / n) * Math.PI * 2) * (R - 0.025), Math.sin((i / n) * Math.PI * 2) * (R - 0.025)]);
        const spokes = [rod(ring, 0.008, { sides: 4, cap: false })];
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            spokes.push(rod([[(i % 2 ? 0.012 : -0.012), 0, 0], [0, Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03)]], 0.002, { sides: 3 }));
        }
        spokes.push(at(lathe([[0.02, -0.025], [0.02, 0.025]], { sides: 8 }), 0, 0, 0, { rotZ: 90 }));
        piece(w, 'spokes', spokes, metal, { shadows: false, texSize: 0.2 });
        wheels.push(w);
    }
    // The frame: a diamond of tubes, a fork, a seat post and a stem.
    const frame = [
        rod([[0, 0.23, -0.02], [0, 0.43, 0.26]], 0.016, { sides: 6 }),   // down tube
        rod([[0, 0.43, -0.13], [0, 0.45, 0.26]], 0.015, { sides: 6 }),   // top tube
        rod([[0, 0.23, -0.02], [0, 0.45, -0.14]], 0.016, { sides: 6 }),  // seat tube
        rod([[0, 0.23, -0.02], [0.03, 0.2, -0.33]], 0.011, { sides: 5 }),  // chain stays
        rod([[0, 0.43, -0.13], [0.03, 0.2, -0.33]], 0.01, { sides: 5 }),  // seat stays
        rod([[0, 0.48, 0.28], [0.03, 0.2, 0.33]], 0.013, { sides: 6 }),   // fork
        rod([[0, 0.48, 0.28], [-0.03, 0.2, 0.33]], 0.013, { sides: 6 })
    ];
    piece(r, 'frame', frame, paint, { texSize: 0.2 });
    const steel = [rod([[0, 0.45, -0.14], [0, 0.4, -0.16]], 0.01, { sides: 5 }), rod([[0, 0.46, 0.27], [0, 0.52, 0.3]], 0.011, { sides: 5 }), rod(curve([[0.18, 0.53, 0.27], [0.1, 0.52, 0.32], [0, 0.52, 0.3], [-0.1, 0.52, 0.32], [-0.18, 0.53, 0.27]], 6), 0.009, { sides: 5 })];
    piece(r, 'bars', steel, metal, { shadows: false, texSize: 0.2 });
    // Grips and the saddle.
    const grips = [-1, 1].map(s => rod([[s * 0.13, 0.53, 0.29], [s * 0.19, 0.53, 0.27]], 0.014, { sides: 6 }));
    piece(r, 'grips', grips, rubber, { shadows: false, texSize: 0.1 });
    const saddle = block(0.09, 0.035, 0.17, { edge: 0.015, rough: 0.002, seed: 3 });
    for (const p of saddle.v) if (p[2] > 0.03) p[0] *= 1 - (p[2] - 0.03) * 4;
    carved(r, at(saddle, 0, 0.395, -0.16), woodMat(Y().saddle, { tex: 'fine', key: 'saddle', gloss: 0.35 }), { name: 'seat', texSize: 0.2 });
    node(r, 'seat-spot', [0, 0.42, -0.16]);
    node(r, 'grip-left', [0.17, 0.52, 0.3]);
    node(r, 'grip-right', [-0.17, 0.52, 0.3]);
    // The crank turns as the bike rolls (the chapter turns it).
    const crank = node(r, 'crank', [0, 0.23, -0.02]);
    const ringPts = [];
    for (let i = 0; i <= 14; i++) ringPts.push([0.02, Math.cos((i / 14) * Math.PI * 2) * 0.07, Math.sin((i / 14) * Math.PI * 2) * 0.07]);
    const crankParts = [rod(ringPts, 0.008, { sides: 4, cap: false })];
    r.pedals = [];
    for (const side of [1, -1]) {
        crankParts.push(rod([[side * 0.03, 0, 0], [side * 0.05, side * -0.065, 0]], 0.008, { sides: 5 }));
        const pedal = node(crank, side > 0 ? 'pedal-left' : 'pedal-right', [side * 0.065, side * -0.065, 0]);
        carved(pedal, block(0.05, 0.014, 0.035, { edge: 0.004, seed: 4 + side, centred: true }), rubber, { name: 'pedal', shadows: false, texSize: 0.1 });
        r.pedals.push(pedal);
    }
    piece(crank, 'crank-parts', crankParts, metal, { shadows: false, texSize: 0.2 });
    r.crank = crank;
    r.wheels = wheels;
    return r;
}

/** A child's bike helmet lying on the ground: a vented dome, a strap. */
export function helmet(parent, pos, rot = 0, color) {
    const root = node(parent, 'helmet', pos, [0, rot, 0]);
    const prof = [];
    for (let k = 0; k <= 5; k++) {
        const t = (Math.PI / 2) * (k / 5);
        prof.push([Math.cos(t) * 0.11, Math.sin(t) * 0.1]);
    }
    prof.push([0, 0.1]);
    const shell = lathe(prof, { sides: 12, seed: 3, rough: 0.002, sz: 1.25 });
    carved(root, at(shell, 0, 0.01, 0, { rotX: -8 }), woodMat(FUR.chalky(color), { tex: 'plaster', key: 'helmet', gloss: 0.45, bump: 0.3 }), { name: 'shell', texSize: 0.2 });
    carved(root, rod(curve([[-0.09, 0.02, 0.02], [-0.05, 0.0, 0.1], [0.05, 0.0, 0.1], [0.09, 0.02, 0.02]], 6), 0.006, { sides: 4 }), woodMat(Y().tyre, { tex: 'weave', key: 'strap' }), { name: 'strap', shadows: false, texSize: 0.1 });
    return root;
}

/** A colour lighter or darker by k. */
export function shade(c, k) {
    return new Color(c.r * k, c.g * k, c.b * k);
}

export { Entity };
