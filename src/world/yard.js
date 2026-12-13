// Outdoor pieces in the same carved, worn language as the house (docs/reference/floating-nursery.jpg):
// lawns with ragged edges over an earth chunk, paving slabs that have settled unevenly, a patched
// road with faded lines, brick and render houses under clay tiles, hand-made picket fences, whittled
// trees whose crowns are clumps of leaves, a bench, a pond, a bicycle. Nothing is square or new.
// Every piece keeps the origin, size and part names of the primitive it replaces.

import { Color, Entity, Mesh, MeshInstance, StandardMaterial, CULLFACE_NONE } from 'playcanvas';
import { block, boxGeo, lathe, rod, curve, merge, transform, jitter, orient, carved, woodMat, rng, getWoodTextures } from './carve.js';
import { node } from './build.js';
import * as FUR from './furniture.js';
import { LOOK } from '../look.js';

const Y = () => LOOK.yard;
const at = (g, x, y, z, o = {}) => transform(g, { pos: [x, y, z], ...o });
const piece = (parent, name, parts, material, opts = {}) => carved(parent, merge(...parts), material, { name, ...opts });

/**
 * A flat slab of ground, top at `top`: lawn, the yard, a path. Its top edge is rounded (`edge`), so
 * where it meets the chunk's side it reads as a soft lip of turf over the soil, not a cut.
 */
export function ground(parent, { x0, x1, z0, z1, top = 0, thick = 0.08, tex = 'lawn', color, seed = 1, name = 'ground', texSize = 1.4, ragged = 0, edge = Y().lip, shadows = false } = {}) {
    const w = x1 - x0, d = z1 - z0;
    const g = boxGeo(w, thick, d, { cell: 0.35, rows: [Math.max(1, Math.round(w / 0.35)), 3, Math.max(1, Math.round(d / 0.35))] });
    // Round only the top edge: the underside stays square where it rests on the chunk.
    const e = Math.min(edge, thick * 0.9);
    for (const p of g.v) {
        const ys = (p[1] + thick / 2) / thick; // 0 bottom, 1 top
        p[1] = -thick / 2 + thick * (ys < 0.5 ? ys * 2 * (1 - e / thick) : (1 - e / thick) + (ys - 0.5) * 2 * (e / thick));
        const q = [Math.max(-(w / 2 - e), Math.min(w / 2 - e, p[0])), Math.min(thick / 2 - e, p[1]), Math.max(-(d / 2 - e), Math.min(d / 2 - e, p[2]))];
        const dl = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = Math.hypot(...dl);
        if (l > 1e-6 && p[1] > q[1] - 1e-9 && dl[1] > 0) for (let k = 0; k < 3; k++) p[k] = q[k] + (dl[k] / l) * Math.min(e, l);
    }
    const r = rng(seed);
    for (const p of g.v) {
        const edgeX = Math.abs(Math.abs(p[0]) - w / 2) < 1e-6, edgeZ = Math.abs(Math.abs(p[2]) - d / 2) < 1e-6;
        if (edgeX) p[0] += (r() - 0.5) * ragged * 2;
        if (edgeZ) p[2] += (r() - 0.5) * ragged * 2;
        if (p[1] > thick / 2 - 1e-4) p[1] += (r() - 0.5) * 0.003;
    }
    transform(g, { pos: [(x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2] });
    return carved(parent, g, woodMat(color, { tex, key: name }), { name, texSize, grain: 'x', shadows });
}

/**
 * Paving slabs along x between x0 and x1, z0..z1 deep, in three close tones, laid on a bed of pale
 * jointing so the seams between them read as fine grey lines (never the lawn showing through).
 */
export function slabs(parent, { x0, x1, z0, z1, size = 0.5, top = 0.012, seed = 2, color = Y().paving, name = 'pavement', bed = true } = {}) {
    const r = rng(seed);
    const P = Y().paver;
    const tones = [[], [], []];
    const n = Math.max(1, Math.round((x1 - x0) / size));
    const rows = Math.max(1, Math.round((z1 - z0) / size));
    const sx = (x1 - x0) / n, sz = (z1 - z0) / rows;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < rows; j++) {
            const h = 0.05;
            const g = block(sx - P.gap, h, sz - P.gap, { edge: P.edge, rough: 0.0015, cell: 0.25, seed: seed * 100 + i * 7 + j });
            transform(g, { pos: [x0 + sx * (i + 0.5), top - h + (r() - 0.5) * 0.002, z0 + sz * (j + 0.5)], rotX: (r() - 0.5) * 0.15, rotZ: (r() - 0.5) * 0.15 });
            tones[Math.floor(r() * 3)].push(g);
        }
    }
    const root = node(parent, name);
    tones.forEach((gs, k) => gs.length && piece(root, 'slabs', gs, woodMat(shade(color, [1, 0.95, 1.04][k]), { tex: 'paving', key: 'slab' }), { texSize: 1.1, shadows: false }));
    if (bed) carved(root, at(boxGeo(x1 - x0, 0.03, z1 - z0, { cell: 2 }), (x0 + x1) / 2, top - P.joint - 0.015, (z0 + z1) / 2) /* its top just under the slabs' rounded edges and above the lawn they are laid in */, woodMat(shade(color, P.jointTone), { tex: 'paving', key: 'joint' }), { name: 'joints', texSize: 1.1, shadows: false });
    return root;
}

/**
 * A row of kerb stones along x at z, top at `top`: a raised edge with a rounded top, laid true.
 * `returnAt` turns the kerb back along z at either end ([x, z0, z1]), so a pavement ends cleanly.
 */
export function kerb(parent, { x0, x1, z, top = Y().kerbTop, seed = 3, returns = [] } = {}) {
    const K = Y().kerbShape;
    const n = Math.round((x1 - x0) / K.length), s = (x1 - x0) / n;
    const r = rng(seed);
    const gs = [];
    for (let i = 0; i < n; i++) gs.push(at(block(s - 0.008, K.height, K.width, { edge: K.edge, rough: 0.0015, cell: 0.2, seed: seed + i }), x0 + s * (i + 0.5), top - K.height + (r() - 0.5) * 0.003, z, { rotY: (r() - 0.5) * 0.3 }));
    for (const [x, za, zb] of returns) {
        const m = Math.max(1, Math.round((zb - za) / K.length)), t = (zb - za) / m;
        for (let i = 0; i < m; i++) gs.push(at(block(K.width, K.height, t - 0.008, { edge: K.edge, rough: 0.0015, cell: 0.2, seed: seed + 50 + i }), x, top - K.height, za + t * (i + 0.5)));
    }
    return piece(parent, 'kerb', gs, woodMat(Y().kerb, { tex: 'paving', key: 'kerb' }), { texSize: 0.8 });
}

/** The road: patched asphalt, its far edge broken off, its centre line worn into flakes. */
export function road(parent, { x0, x1, z0, z1, top = -0.02, seed = 4 } = {}) {
    const root = node(parent, 'road');
    ground(root, { x0, x1, z0, z1, top, thick: 0.1, tex: 'asphalt', color: Y().asphalt, seed, name: 'asphalt', texSize: 2.2 });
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
    // Centre dashes: clean, one length and width, evenly spaced, their ends gently softened.
    const D = Y().dash, dashes = [];
    const zc = (z0 + z1) / 2;
    for (let x = x0 + 1; x < x1 - 0.5; x += D.every) {
        const g = block(D.length, 0.003, D.width, { edge: 0.0015, rough: 0, cell: 0.5, seed: Math.round(x * 31), centred: true });
        for (const p of g.v) if (Math.abs(p[0]) > D.length / 2 - D.width / 2) p[2] *= 0.85; // rounded-ish ends
        dashes.push(at(g, x, top + 0.003, zc));
    }
    piece(root, 'lines', dashes, woodMat(Y().linePaint, { tex: 'plaster', key: 'line', bump: 0.2 }), { texSize: 0.6, shadows: false });
    return root;
}

/** A gable roof along x over a w x d box whose walls stop at height h. Returns the parts in one piece. */
function gableRoof(w, d, h, { pitch = 0.42, over = 0.18, thick = 0.07, edge = 0.02, seed = 1 } = {}) {
    const rise = (d / 2) * pitch;
    const a = Math.atan2(rise, d / 2);
    const len = (d / 2 + over) / Math.cos(a);
    const ang = (a * 180) / Math.PI;
    const parts = [];
    for (const s of [-1, 1]) {
        const g = block(w + over * 2, thick, len, { edge, rough: 0.005, cell: 0.4, seed: seed + s });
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
 * A house front: walls (brick or painted render), a shingled roof with a chimney, a panelled
 * door, framed windows and a step. pos is the centre of its footprint; the front faces +z.
 */
export function house(parent, pos, { w, h, d, wall = 'brick', color, roofColor = Y().roof, door = null, windows = [], chimney = true, seed = 1, name = 'house', flatRoof = false } = {}) {
    const root = node(parent, name, pos);
    const B = Y().building;
    const wallG = block(w, h, d, { edge: B.wallEdge, rough: 0.004, cell: 0.4, seed });
    carved(root, wallG, woodMat(color, { tex: wall, key: name }), { name: 'walls', texSize: wall === 'brick' ? 1.1 : 1.5, grain: wall === 'brick' ? 'y' : 'x' }); // brick courses lie level: the texture's v runs up the wall
    // A plinth of darker brick where the wall meets the ground, splashed with soil.
    carved(root, at(block(w + 0.04, 0.14, d + 0.04, { edge: B.plinthEdge, rough: 0.003, cell: 0.4, seed: seed + 9 }), 0, 0, 0), woodMat(shade(Y().plinth, 1), { tex: 'brick', key: 'plinth' }), { name: 'plinth', texSize: 1.1, grain: 'y' });
    const roofMat = woodMat(roofColor, { tex: flatRoof ? 'roof' : Y().roofTex ?? 'roof', key: 'roof' });
    const wood = woodMat(Y().trim, { tex: 'worn', key: 'trim' });
    if (flatRoof) {
        carved(root, at(block(w + 0.2, 0.16, d + 0.2, { edge: B.roofEdge * 1.6, rough: 0.005, cell: 0.4, seed: seed + 3 }), 0, h, 0), roofMat, { name: 'roof', texSize: 1.2, grain: 'z' });
        carved(root, at(block(w + 0.24, 0.06, d + 0.24, { edge: 0.02, seed: seed + 4 }), 0, h - 0.04, 0), wood, { name: 'eave', texSize: 0.6 });
    } else {
        const { parts, rise } = gableRoof(w, d, h, { seed: seed + 3, thick: B.roofThick, edge: B.roofEdge });
        piece(root, 'roof', parts, roofMat, { texSize: 1.2, grain: 'z' });
        // Gable ends in the wall's own material, and a ridge capping.
        const gable = [-1, 1].map(s => at(prism([[-d / 2, 0], [d / 2, 0], [0, rise]], 0.06), s * (w / 2 - 0.03), h, 0, { rotY: 90 }));
        carved(root, merge(...gable), woodMat(color, { tex: wall, key: name }), { name: 'gables', texSize: wall === 'brick' ? 1.1 : 1.5, grain: wall === 'brick' ? 'y' : 'x' });
        carved(root, at(rod([[-w / 2 - 0.18, 0, 0], [w / 2 + 0.18, 0, 0]], 0.05, { sides: 6, seed }), 0, h + rise + 0.06, 0), roofMat, { name: 'ridge', texSize: 0.5 });
        // Fascia boards under the eaves, painted and peeling.
        const fascia = [-1, 1].map(s => at(block(w + 0.36, 0.09, 0.035, { edge: 0.012, seed: seed + 5 + s }), 0, h - 0.05, s * (d / 2 + 0.17)));
        piece(root, 'fascia', fascia, wood, { texSize: 0.6 });
        if (chimney) {
            const cx = w * 0.28;
            carved(root, at(block(0.32, rise + 0.55, 0.32, { edge: 0.015, rough: 0.006, cell: 0.2, seed: seed + 6 }), cx, h + rise * 0.3, -d * 0.18), woodMat(Y().chimney, { tex: 'brick', key: 'chimney' }), { name: 'chimney', texSize: 1.1, grain: 'y' });
            carved(root, at(lathe([[0.06, 0], [0.065, 0.12], [0.05, 0.14]], { sides: 8, seed }), cx, h + rise * 0.85 + 0.55, -d * 0.18), woodMat(Y().pot, { tex: 'plaster', key: 'pot' }), { name: 'pot', texSize: 0.3 });
        }
    }
    const front = d / 2;
    if (door) {
        const dw = door.w ?? 0.62;
        const dr = node(root, 'door', [door.x, B.plinth, front + 0.01], [0, -90, 0]);
        FUR.door(dr, { w: dw, h: door.h ?? 1.36, leaf: door.color, tex: Y().doors.tex, frame: Y().trim });
        // The step: one clear rise from the path to the threshold, its nose rounded, sitting on a
        // slightly wider, lower plinth stone so it grounds rather than floats.
        const sw = dw + B.stepOver * 2;
        carved(root, merge(at(block(sw, B.plinth, B.stepDepth, { edge: B.stepEdge, rough: 0.002, cell: 0.3, seed: seed + 7 }), door.x, 0, front + B.stepDepth / 2), at(block(sw + 0.08, 0.03, B.stepDepth + 0.06, { edge: 0.012, rough: 0.002, cell: 0.3, seed: seed + 8 }), door.x, -0.012, front + B.stepDepth / 2 + 0.01)), woodMat(Y().step, { tex: 'paving', key: 'step' }), { name: 'door-step', texSize: 0.8 });
    }
    const glass = woodMat(Y().glass, { tex: 'plaster', gloss: Y().glassGloss, bump: 0.1, key: 'glass' });
    windows.forEach(([x, y, ww, wh, cols = 2, rows = 2], i) => {
        const wn = node(root, 'window', [x, y, front + 0.005]);
        FUR.windowFrame(wn, { w: ww, h: wh, cols, rows, paneMaterial: glass, frame: Y().trim, reveal: B.reveal, curtain: Y().curtains[(seed + i) % Y().curtains.length] });
    });
    return root;
}

/** One picket board w wide, t thick, h tall, its top a soft round (local: width along z, base at 0). */
function picketGeo(w, t, h, seed) {
    const F = Y().fenceShape, pts = [];
    const rr = w / 2, k = F.arc;
    pts.push([-w / 2, 0], [w / 2, 0]);
    for (let i = 0; i <= k; i++) {
        const a = (i / k) * Math.PI;
        pts.push([Math.cos(a) * rr, h - rr + Math.sin(a) * rr * F.round]);
    }
    const g = prism(pts, t);
    return jitter(transform(g, { rotY: 90 }), 0.0008, seed);
}

/** A fence post with a rounded cap, `h` tall to the cap's top, standing on 0. */
function postGeo(size, h, seed) {
    const F = Y().fenceShape;
    return merge(block(size, h - F.cap[1], size, { edge: size * 0.18, rough: 0.0015, seed, centred: false }), at(block(size + F.cap[0], F.cap[1], size + F.cap[0], { edge: F.cap[1] * 0.45, rough: 0.001, seed: seed + 1 }), 0, h - F.cap[1], 0));
}

const fencePaint = (color, k) => {
    const c = new Color(color.r * k[0], color.g * k[1], color.b * k[2]);
    return woodMat(FUR.chalky(c), { tex: 'worn', key: `fence-${c.toString()}` });
};

/**
 * A picket fence from `from` to `to` ([x, z]): capped posts at even spacing, two rails, and
 * evenly spaced round-topped pickets on one top line, in close tones of one paint.
 */
export function picket(parent, from, to, { h = 0.5, color = Y().fence, seed = 5 } = {}) {
    const F = Y().fenceShape;
    const r = rng(seed + Math.round(from[0] * 13 + from[1] * 7));
    const dx = to[0] - from[0], dz = to[1] - from[1];
    const len = Math.hypot(dx, dz);
    const rot = (Math.atan2(dx, dz) * 180) / Math.PI;
    const root = node(parent, 'fence', [from[0], 0, from[1]], [0, rot, 0]);
    const posts = [], rails = [];
    // Along local +z.
    const nPosts = Math.max(2, Math.round(len / F.postEvery) + 1);
    for (let i = 0; i < nPosts; i++) posts.push(at(postGeo(F.post, h + F.postOver, seed + i * 3), 0, 0, (len * i) / (nPosts - 1)));
    for (const y of [h * 0.26, h * 0.7]) rails.push(at(block(F.rail[0], F.rail[1], len, { edge: 0.008, rough: 0.001, seed: seed + y * 10 }), -F.post / 2 - F.rail[0] / 2 + 0.004, y, len / 2));
    const n = Math.max(2, Math.round(len / F.every));
    const tones = Y().fenceTones, groups = tones.map(() => []);
    for (let i = 0; i < n; i++) {
        const z = (len * (i + 0.5)) / n;
        // Skip the ones that would sit inside a post.
        if (Array.from({ length: nPosts }, (_, k) => (len * k) / (nPosts - 1)).some(pz => Math.abs(pz - z) < F.post / 2 + F.width / 2)) continue;
        const g = picketGeo(F.width, F.thick, h, seed * 7 + i);
        groups[Math.floor(r() * tones.length)].push(at(g, -F.post / 2 - F.rail[0] - F.thick / 2 + 0.004, F.lift, z, { rotX: (r() - 0.5) * 1.2 }));
    }
    piece(root, 'rails', [...posts, ...rails], fencePaint(color, tones[1]), { grain: 'y', texSize: 0.5 });
    groups.forEach((g, k) => g.length && piece(root, 'pickets', g, fencePaint(color, tones[k]), { grain: 'y', texSize: 0.5 }));
    return root;
}

/**
 * A gateway from x0 to x1 along z: two stout capped posts and a gently curved arch between them,
 * thick enough to read at the game's zoom. Painted in `color` (cream trim).
 */
export function gateway(parent, { x0, x1, z, h = 1.0, color = Y().trim, seed = 62 } = {}) {
    const G = Y().gate;
    const parts = [x0, x1].map((x, k) => at(postGeo(G.post, h, seed + k * 5), x, 0, z));
    // The arch: a board of rectangular section swept along a shallow curve, springing from the caps.
    const steps = 14, rise = G.rise, pts = [];
    for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        pts.push([x0 + (x1 - x0) * u, h - 0.02 + Math.sin(u * Math.PI) * rise, z]);
    }
    for (let i = 0; i < steps; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.012;
        const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        parts.push(transform(block(len, G.arch[1], G.arch[0], { edge: 0.014, rough: 0, cell: 0.2, seed: seed + 20 + i, centred: true }), { rotZ: ang, pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z] }));
    }
    return piece(parent, 'gate-posts', parts, woodMat(FUR.chalky(color), { tex: 'worn', key: 'gateway' }), { grain: 'y', texSize: 0.5 });
}

/**
 * A gate leaf hung on its hinge post at `hinge` [x, z], `w` wide, closed along +x and swung `open`
 * degrees in toward -z: a frame of two rails and a brace, round-topped pickets, two hinge straps
 * and a latch on its free end.
 */
export function gateLeaf(parent, { hinge, w = 0.8, h = 0.62, open = 75, color = Y().fence, seed = 64 } = {}) {
    const F = Y().fenceShape;
    const root = node(parent, 'gate', [hinge[0], 0, hinge[1]], [0, open, 0]);
    // Local: the leaf runs along +x from the hinge, its face toward +z.
    const frame = [];
    for (const y of [0.1, h * 0.72]) frame.push(at(block(w, F.rail[1], F.rail[0], { edge: 0.008, rough: 0.001, seed: seed + y * 10 }), w / 2, y, -0.012));
    for (const x of [0.03, w - 0.03]) frame.push(at(block(0.05, h - 0.02, F.rail[0], { edge: 0.01, rough: 0.001, seed: seed + x * 10 }), x, 0.04, -0.012));
    // The brace, from low at the hinge to high at the latch side.
    const ang = (Math.atan2(h * 0.72 - 0.1, w - 0.1) * 180) / Math.PI;
    frame.push(transform(block(Math.hypot(w - 0.1, h * 0.72 - 0.1), 0.05, F.rail[0], { edge: 0.008, rough: 0, seed: seed + 3, centred: true }), { rotZ: ang, pos: [w / 2, (0.1 + h * 0.72) / 2 + 0.03, -0.012] }));
    const n = Math.max(3, Math.round(w / F.every));
    for (let i = 0; i < n; i++) frame.push(at(transform(picketGeo(F.width, F.thick, h, seed + i), { rotY: 90 }), (w * (i + 0.5)) / n, 0.04, 0.012));
    piece(root, 'leaf', frame, fencePaint(color, [1, 1, 1]), { grain: 'y', texSize: 0.5 });
    // Iron: two hinge straps and a ring latch, dark satin.
    const iron = [0.16, h * 0.62].map(y => at(block(0.16, 0.025, 0.012, { edge: 0.004, rough: 0, seed: seed + 9 }), 0.08, y, 0.03));
    iron.push(at(lathe([[0.016, 0], [0.02, 0.012], [0.016, 0.024], [0, 0.026]], { sides: 8, rough: 0 }), w - 0.05, h * 0.5, 0.03, { rotX: 90 }));
    piece(root, 'ironwork', iron, woodMat(Y().iron, { tex: 'worn', key: 'iron', gloss: Y().ironGloss, bump: 0.3, spec: 0.6 }), { shadows: false });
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
 * A soft foliage volume: a smooth, slightly squashed ball with only a slow wobble in its outline,
 * shaded smooth (see `leafy`), so a bush or a crown reads as a cluster of rounded leaf masses.
 */
function foliage(radius, seed, { sy = 0.86, sides = 18, rings = 11 } = {}) {
    const prof = [];
    for (let k = 0; k <= rings; k++) {
        const t = (Math.PI * k) / rings;
        prof.push([Math.max(0.001, Math.sin(t) * radius), -Math.cos(t) * radius * sy]);
    }
    prof[0][0] = 0;
    prof[rings][0] = 0;
    const g = lathe(prof, { sides, seed, rough: 0 });
    const ph = rng(seed)() * 6.3;
    for (const p of g.v) {
        const a = Math.atan2(p[2], p[0]);
        const k = 1 + Y().plant.wobble * (Math.sin(a * 3 + ph) * 0.6 + Math.sin(a * 5 - ph + p[1] * 9) * 0.4);
        p[0] *= k;
        p[2] *= k;
        if (p[1] < -radius * sy * 0.5) p[1] = -radius * sy * 0.5 + (p[1] + radius * sy * 0.5) * 0.4; // a flatter underside
    }
    return g;
}

/** A plant's own tint: plants differ from each other a little in hue and value, never within one. */
function plantTint(c, seed, spread) {
    // One of a few set variants (not a fresh colour per plant): each variant is one material, so
    // the static batches still merge plants of a kind into a few draws.
    const n = Y().plant.variants, k = ((Math.round(seed) % n) + n) % n;
    const v = 1 + (k / Math.max(1, n - 1) - 0.5) * spread[0], h = (((k * 2) % n) / Math.max(1, n - 1) - 0.5) * spread[1];
    return new Color(c.r * v * (1 + h), c.g * v, c.b * v * (1 - h));
}

/**
 * Foliage as soft green cotton (owner, 13 Dec): the painted fluff surface (tools/paint/paint.py
 * cotton), fully matte, with a soft fabric sheen at grazing angles so the puffs' edges glow a
 * little paler, like cotton wool, never like leaves or plastic.
 */
const leafMat = (c, key) => {
    const C = Y().plant.cotton;
    const m = woodMat(c, { tex: C.tex, key: `cotton-${key}`, bump: Y().plant.bump });
    if (!m.useSheen) {
        m.useSheen = true;
        m.sheenGloss = C.sheenGloss;
    }
    m.sheen.set(Math.min(1, c.r * C.sheen + C.sheenLift), Math.min(1, c.g * C.sheen + C.sheenLift), Math.min(1, c.b * C.sheen + C.sheenLift));
    m.update();
    return m;
};

/**
 * A tree like a handcrafted storybook miniature (owner, 13 Dec, with a reference picture): a warm,
 * twisting trunk that flares into roots and forks into branches reaching out to the crown; the
 * crown a few soft, felted clumps in tiers (a big mass on top, others overlapping round and below
 * it, the lowest hanging at the branch ends), each a rounded cloud with a scalloped lower edge,
 * yellow-green where the light falls and deeper green beneath, shaded where the clumps press
 * together and round where the branches go in; a few small leaf pairs on top; grass tufts, little
 * flowers and pebbles at its foot. setGrowth(grow, leaf) scales sapling to old tree and sets the
 * season's colour (same overall sizes as before, so every chapter's framing holds).
 */
export function tree(parent, pos, { seed = 1, dressing = true, rot = 0 } = {}) {
    const r = node(parent, 'tree', pos);
    r.setLocalEulerAngles(0, rot, 0);
    // The camera's direction in the tree's own space (the sprigs sit on the rim it sees).
    const V = Y().canopy.sprigs.view, ra = (rot * Math.PI) / 180;
    const view = [V[0] * Math.cos(ra) - V[2] * Math.sin(ra), V[1], V[0] * Math.sin(ra) + V[2] * Math.cos(ra)];
    const rr = rng(seed);
    const C = Y().canopy;
    const T = Y().plant;
    const barkMat = woodMat(plantTint(C.bark, seed, T.barkSpread), { tex: C.barkTex, key: 'bark-sculpt', bump: C.barkBump });
    // The trunk, built 1 tall (x and z in trunk widths) and scaled by growth: a twisting S-bend,
    // a soft flare at the foot, tapering up to the fork.
    const lean = [(rr() - 0.5) * 0.3, (rr() - 0.5) * 0.3];
    const tw = rr() * Math.PI * 2, bend = [Math.cos(tw) * C.twist * 0.5, Math.sin(tw) * C.twist * 0.5]; // an S-twist: one way low, back the other way higher
    const top = [lean[0] * 2, C.fork, lean[1] * 2];
    const trunkG = [rod(curve([[0, 0, 0], [0, 0.1, 0], [0, 0.18, 0], [bend[0] * 0.5, 0.34, bend[1] * 0.5], [-bend[0] * 0.4 + lean[0], 0.5, -bend[1] * 0.4 + lean[1]], top], 22),
        s => C.trunkRadius * (1 - s * 0.45) + C.flare * Math.max(0, 1 - s / 0.2) ** 2.4, { sides: 18, seed, rough: 0.004, size: 0.2 })]; // built in trunk widths (at most 0.2 m) and flaring softly into the ground
    const trunk = carved(r, merge(...trunkG), barkMat, { name: 'trunk', grain: 'y', texSize: 0.35, smooth: true });
    // The crown's clumps (crown space): a big mass on top, others round and below it.
    const crown = node(r, 'crown', [0, 1.1, 0]);
    const turn = rr() * Math.PI * 2;
    const clumps = C.clumps.map(([x, y, z, rad], i) => {
        const a = Math.atan2(z, x) + turn + (rr() - 0.5) * 0.4, d = Math.hypot(x, z) * (0.9 + rr() * 0.2);
        return { c: [Math.cos(a) * d, y + (rr() - 0.5) * 0.06, Math.sin(a) * d], r: rad * (0.9 + rr() * 0.2), seed: seed * 17 + i };
    });
    // Branches from the top of the trunk (lift below the crown's origin) out to the clumps that
    // hang lowest, ending inside each clump's underside; and one up into the top mass.
    const branchG = [], entries = [];
    const reach = clumps.filter(k => k.c[1] < C.branchTo).concat([clumps[0]]);
    reach.forEach((k, i) => {
        const end = [k.c[0] * 0.85, k.c[1] - k.r * 0.35, k.c[2] * 0.85];
        const y0 = -C.lift + 0.02 * i;
        branchG.push(rod(curve([[0, y0, 0], [end[0] * 0.25, y0 + (end[1] - y0) * 0.55, end[2] * 0.25], [end[0] * 0.7, end[1] - 0.03, end[2] * 0.7], end], 10),
            sb => C.branchRadius * (1 - sb * 0.68), { sides: 10, seed: seed + i, rough: 0.002 }));
        entries.push(end);
    });
    carved(crown, merge(...branchG), barkMat, { name: 'branches', grain: 'y', texSize: 0.25, smooth: true });
    const vary = plantTint(new Color(1, 1, 1), seed + 1, T.leafSpread);
    const leaves = new Entity('leaves');
    const spots = [];
    leaves.addComponent('render', { meshInstances: [new MeshInstance(canopy(clumps, entries, spots, view), canopyMat(Y().leaf, vary))], castShadows: true, receiveShadows: true });
    crown.addChild(leaves);
    // A few small leaf pairs resting on the sunlit tops of the clumps.
    const sprigs = new Entity('sprigs');
    sprigs.addComponent('render', { meshInstances: [new MeshInstance(sprigMesh(spots, seed, view), canopyMat(Y().leaf, vary, true))], castShadows: false, receiveShadows: true });
    crown.addChild(sprigs);
    // At its foot: grass, a few little flowers, pebbles (at world size, never scaled by growth).
    if (dressing) {
        const D = C.dressing;
        for (let i = 0; i < D.tufts; i++) {
            const a = rr() * Math.PI * 2, d = D.ring[0] + rr() * (D.ring[1] - D.ring[0]);
            tuft(r, [Math.cos(a) * d, 0, Math.sin(a) * d], D.tuftSize * (0.8 + rr() * 0.4), seed * 3 + i);
        }
        flowers(r, [0, 0, 0], { n: D.flowers, spread: D.ring[1], colors: [D.flower], seed: seed * 5 + 1 });
        for (let i = 0; i < D.pebbles; i++) {
            const a = rr() * Math.PI * 2, d = D.ring[0] + rr() * (D.ring[1] - D.ring[0]) * 0.8;
            carved(r, clump(D.pebble * (0.7 + rr() * 0.6), seed * 7 + i, { sy: 0.55, sides: 8 }), woodMat(D.pebbleColor, { tex: 'plaster', key: 'pebble', bump: 0.3 }), { name: 'pebble', pos: [Math.cos(a) * d, 0.004, Math.sin(a) * d], texSize: 0.2, shadows: false });
        }
    }
    r.setGrowth = (grow, leaf = Y().leaf) => {
        const h = 0.6 + 1.6 * grow;
        const t = 0.06 + 0.14 * grow; // the old trunk's width
        trunk.setLocalScale(t, h, t);
        const c = 0.35 + 0.85 * grow;
        crown.setLocalScale(c, c, c);
        // The crown sits on the branches: its lowest clumps hang just above the fork, so they show.
        crown.setLocalPosition(top[0] * t, h * C.fork + C.lift * c, top[2] * t);
        leaves.render.meshInstances[0].material = canopyMat(leaf, vary);
        sprigs.render.meshInstances[0].material = canopyMat(leaf, vary, true);
    };
    r.setGrowth(0.3);
    return r;
}

/** The crown's material: the season's leaf colour over the felt, the painted light in its vertices. */
const canopyMats = new Map();
function canopyMat(leaf, vary, sprig = false) {
    const C = Y().canopy;
    const k = sprig ? C.sprigTint : [1, 1, 1];
    const g = C.gain; // vertex colours are stored 0..1: the painted light is divided by this, the colour multiplied
    const c = new Color(leaf.r * vary.r * k[0] * g, leaf.g * vary.g * k[1] * g, leaf.b * vary.b * k[2] * g);
    const key = `${c.toString()}|${sprig}`;
    if (canopyMats.has(key)) return canopyMats.get(key);
    const m = new StandardMaterial();
    m.diffuse = c;
    m.diffuseVertexColor = true;
    const felt = getWoodTextures(C.tex);
    if (felt && !sprig) m.diffuseMap = felt.diff;
    m.useMetalness = true;
    m.metalness = 0;
    m.gloss = C.gloss;
    m.useMetalnessSpecularColor = true;
    m.specular = new Color(1, 1, 1);
    m.specularityFactor = sprig ? 0 : C.spec; // a glint on a sprig reads as a scratch
    if (!sprig) {
        // A soft fabric sheen: felt catches a little light at its edges.
        m.useSheen = true;
        m.sheenGloss = C.sheenGloss;
        m.sheen = new Color(c.r * C.sheen, c.g * C.sheen, c.b * C.sheen);
    }
    if (sprig) m.cull = CULLFACE_NONE; // the little leaves are single sheets
    m.update();
    canopyMats.set(key, m);
    return m;
}

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The crown as one mesh of soft felted clumps (crown space). Each clump is a dense, smooth shell
 * round its centre: a little uneven (a few broad lobes), flatter beneath, its lower edge broken
 * into soft scallops like the edge of a cloud. Vertex colours carry the painted light (warm
 * yellow-green facing the sky, deeper green beneath), the shade where clumps press into each
 * other, and the shade round where the branches (entries) go in.
 */
/** Does a ray from p along d (unit) pass through the sphere (c, r)? */
function rayHits(p, d, c, r) {
    const o = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
    const t = dot3(o, d);
    return t > 0 && dot3(o, o) - t * t < r * r;
}

function canopy(clumps, entries, spots = [], view = Y().canopy.sprigs.view) {
    const C = Y().canopy;
    const pos = [], nor = [], col = [], uv = [], idx = [];
    const sun = (() => { const l = C.light, m = Math.hypot(...l); return l.map(v => v / m); })();
    const ys = clumps.map(k => k.c[1]), yLo = Math.min(...ys) - 0.3, yHi = Math.max(...ys) + 0.4;
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (const k of clumps) {
        const rr = rng(k.seed);
        const lobes = [];
        for (let i = 0; i < C.lobes; i++) {
            const az = rr() * Math.PI * 2, el = -0.1 + rr() * 1.2;
            lobes.push({ u: [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], a: C.lobeSize[0] + rr() * (C.lobeSize[1] - C.lobeSize[0]), p: 3 + rr() * 4 });
        }
        // Scallops round the lower edge: a ring of soft bulges just below the clump's middle.
        const scal = [];
        const ns = C.scallops[0] + Math.floor(rr() * (C.scallops[1] - C.scallops[0] + 1));
        for (let i = 0; i < ns; i++) {
            const az = (i / ns) * Math.PI * 2 + rr() * 0.3, el = -0.45 + rr() * 0.35;
            scal.push({ u: [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], a: C.scallopSize * (0.8 + rr() * 0.4), p: C.scallopSharp });
        }
        const radius = d => {
            let b = 0;
            for (const L of lobes) b += L.a * Math.max(0, dot3(d, L.u)) ** L.p;
            for (const L of scal) b += L.a * Math.max(0, dot3(d, L.u)) ** L.p;
            let rad = k.r * (1 + b) * (1 + C.stretchY * d[1] * d[1] * Math.sign(d[1]));
            if (d[1] < 0) rad *= 1 - C.flat * Math.min(1, -d[1]) ** 1.6;
            return rad;
        };
        const rows = C.rows, cols = C.cols, base = pos.length / 3;
        const P = [];
        for (let i = 0; i <= rows; i++) {
            const th = (Math.PI * i) / rows;
            for (let j = 0; j <= cols; j++) {
                const ph = (2 * Math.PI * j) / cols;
                const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
                const rad = radius(d);
                P.push([k.c[0] + d[0] * rad, k.c[1] + d[1] * rad, k.c[2] + d[2] * rad]);
                // The felt laid round the clump, its scale in crown units.
                uv.push((ph * k.r) / C.texSize, (th * k.r) / C.texSize);
            }
        }
        const at2 = (i, j) => i * (cols + 1) + j;
        const local = [];
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
            const a = at2(i, j), b = at2(i, j + 1), c = at2(i + 1, j), e = at2(i + 1, j + 1);
            if (i > 0) local.push(a, c, b);
            if (i < rows - 1) local.push(b, c, e);
        }
        const N = P.map(() => [0, 0, 0]);
        for (let t = 0; t < local.length; t += 3) {
            const [a, b, c] = [P[local[t]], P[local[t + 1]], P[local[t + 2]]];
            const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            for (const q of [local[t], local[t + 1], local[t + 2]]) { N[q][0] += n[0]; N[q][1] += n[1]; N[q][2] += n[2]; }
        }
        for (let i = 0; i <= rows; i++) {
            const a = N[at2(i, 0)], b = N[at2(i, cols)];
            for (let q = 0; q < 3; q++) a[q] = b[q] = a[q] + b[q];
        }
        // Face outward whichever way the grid wound.
        let outward = 0;
        P.forEach((p, q) => { outward += dot3(N[q], [p[0] - k.c[0], p[1] - k.c[1], p[2] - k.c[2]]) > 0 ? 1 : -1; });
        const flip = outward < 0;
        for (let t = 0; t < local.length; t += 3) idx.push(base + local[t], base + local[flip ? t + 2 : t + 1], base + local[flip ? t + 1 : t + 2]);
        P.forEach((p, q) => {
            const m = Math.hypot(...N[q]) || 1;
            const n = N[q].map(v => (flip ? -v : v) / m);
            pos.push(...p);
            nor.push(...n);
            // Painted light: deeper green beneath, yellow-green where it faces the light and high up.
            const lit = Math.max(0, Math.min(1, 0.5 + 0.5 * dot3(n, sun)));
            const high = Math.max(0, Math.min(1, (p[1] - yLo) / (yHi - yLo)));
            const t = Math.max(0, Math.min(1, lit * 0.7 + high * 0.3));
            let c = t < 0.5 ? mix(C.below, C.middle, t / 0.5) : mix(C.middle, C.above, (t - 0.5) / 0.5);
            // Shade where this clump presses into another.
            let occ = 0;
            for (const o of clumps) {
                if (o === k) continue;
                const dd = Math.hypot(p[0] - o.c[0], p[1] - o.c[1], p[2] - o.c[2]) / (o.r * 1.45);
                occ += Math.max(0, 1 - dd) ** 1.5 * (o.c[1] > p[1] - 0.05 ? 1 : 0.5);
            }
            // And round where the branches go in, underneath.
            let br = 0;
            for (const e of entries) br = Math.max(br, Math.max(0, 1 - Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) / 0.22));
            const ao = (1 - C.crease * Math.min(1, occ)) * (1 - C.branchShade * br * Math.max(0, -n[1] + 0.3));
            // Spots for the little leaves: on the upper rim as the camera sees it (so they poke out
            // past the outline, as in a storybook tree), not in a crease.
            if (Math.abs(dot3(n, view) - C.sprigs.rimAt) < C.sprigs.rim && n[1] > C.sprigs.minUp && ao > 0.9 && clumps.indexOf(k) < C.sprigs.clumps
                && clumps.every(o => o === k || !rayHits(p, view, o.c, o.r * 1.1))) spots.push([p, n]); // and no clump in front of it
            c = c.map(v => Math.min(1, (v * ao) / C.gain));
            col.push(c[0], c[1], c[2], 1);
        });
    }
    const mesh = new Mesh(carved.device);
    mesh.setPositions(pos);
    mesh.setNormals(nor);
    mesh.setColors(col);
    mesh.setUvs(0, uv);
    mesh.setIndices(idx);
    mesh.update();
    return mesh;
}

/** A few small leaf sprigs poking out of the upper rim of the top clumps (crown space). */
function sprigMesh(spots, seed, view = Y().canopy.sprigs.view) {
    const C = Y().canopy, S = C.sprigs, rr = rng(seed * 29 + 3);
    const V = view.map(v => v / Math.hypot(...view)); // towards the camera
    const norm = a => { const m = Math.hypot(...a); return a.map(v => v / m); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const pos = [], nor = [], col = [], idx = [];
    const leaf = (centre, ax, size) => {
        // An almond leaf: a fan of triangles from its stem, its face turned to the camera, cupped a
        // little and the tip curling towards the viewer; darker at the stem, lighter at the tip.
        const base = pos.length / 3, n = 8;
        const ac = norm(cross(ax, V)), face = norm(cross(ac, ax));
        const P = [[0, 0, 0]];
        for (let i = 0; i <= n; i++) {
            const t = i / n, w = Math.sin(Math.PI * t) ** 0.7 * S.width;
            P.push([t, S.lift * t * t, w], [t, S.lift * t * t, -w]);
        }
        for (const [u, v, w] of P) {
            pos.push(...[0, 1, 2].map(i => centre[i] + (ax[i] * u + face[i] * (v + Math.abs(w) * S.cup) + ac[i] * w) * size));
            nor.push(...norm(face.map((f, i) => f + ax[i] * 0.15)));
            const k = S.stem + (1 - S.stem) * u;
            col.push(...C.sprigColour.map(v => Math.min(1, (v * k) / C.gain)), 1);
        }
        for (let i = 0; i < n; i++) {
            const a = 1 + i * 2, b = a + 2;
            idx.push(base, b, a, base, a + 1, b + 1, a, b, a + 1, b, b + 1, a + 1);
        }
    };
    // A few spots on the sunlit front of the top clumps, spread apart.
    const chosen = [];
    for (let tries = 0; tries < 200 && chosen.length < S.count && spots.length; tries++) {
        const [p, n] = spots[Math.floor(rr() * spots.length)];
        if (chosen.some(([q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < S.apart)) continue;
        chosen.push([p, n]);
    }
    for (const [p, n] of chosen) {
        const size = S.size * (0.8 + rr() * 0.4);
        // Rooted a little inside the felt, reaching outwards and up, fanned round the view axis.
        const at = p.map((v, i) => v - n[i] * size * S.root);
        // Outwards and up, flattened into the picture plane so no leaf points at the camera.
        const o = [n[0], n[1] + S.up, n[2]], ov = dot3(o, V);
        const out = norm(o.map((v, i) => v - V[i] * ov));
        const side = norm(cross(out, V));
        for (let l = 0; l < 3; l++) {
            const a = (l - 1) * S.fan + (rr() - 0.5) * 0.3, ca = Math.cos(a), sa = Math.sin(a);
            leaf(at, norm(out.map((v, i) => v * ca + side[i] * sa)), size * (l === 1 ? 1 : 0.78));
        }
    }
    const mesh = new Mesh(carved.device);
    mesh.setPositions(pos);
    mesh.setNormals(nor);
    mesh.setColors(col);
    mesh.setUvs(0, pos.map(() => 0).slice(0, (pos.length / 3) * 2));
    mesh.setIndices(idx);
    mesh.update();
    return mesh;
}

/**
 * A shrub, about `size` tall: a cluster of overlapping rounded leaf masses, wider low down, in two
 * tones (sunlit top, shaded base), each bush its own shade of green from LOOK.yard.bushes.
 */
export function bush(parent, pos, size = 0.4, seed = 1, rot = 0) {
    const T = Y().plant, rr = rng(seed);
    const top = [], low = [];
    const n = T.bushMasses[0] + Math.floor(rr() * (T.bushMasses[1] - T.bushMasses[0] + 1));
    for (let i = 0; i < n; i++) {
        const ring = i < n - 2;
        const a = (i / Math.max(1, n - 2)) * Math.PI * 2 + rr() * 0.8;
        const rad = size * (ring ? 0.36 + rr() * 0.12 : 0.42 + rr() * 0.1);
        const out = ring ? size * (0.32 + rr() * 0.1) : size * 0.1 * rr();
        const y = ring ? rad * 0.7 : size * 0.45 + rr() * size * 0.12;
        (y > size * 0.4 ? top : low).push(at(foliage(rad, seed * 7 + i), Math.cos(a) * out, y, Math.sin(a) * out));
    }
    const base = Y().bushes[((seed % Y().bushes.length) + Y().bushes.length) % Y().bushes.length]; // a few set greens, one material each
    const root = node(parent, 'bush', pos, [0, rot, 0]);
    const shadows = size >= 0.25;
    if (top.length) carved(root, merge(...top), leafMat(shade(base, T.bushTones[0]), 'bush'), { name: 'bush', texSize: 0.35, shadows, smooth: true });
    if (low.length) carved(root, merge(...low), leafMat(shade(base, T.bushTones[1]), 'bush'), { name: 'bush', texSize: 0.35, shadows, smooth: true });
    return root;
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
    piece(root, 'iron', iron, woodMat(Y().iron, { tex: 'worn', key: 'iron', gloss: Y().ironGloss, bump: 0.3, spec: 0.6 }), { texSize: 0.3 });
    piece(root, 'arms', arms, woodMat(Y().benchWood, { tex: 'grain', key: 'bench' }), { grain: 'z', texSize: 0.4 });
    return FUR.fit(root, 'bench');
}

/** A fire hydrant: a satin coral body with a domed bonnet, a collar and two side nozzles; smooth turned shapes. */
export function hydrant(parent, pos, rot = 0) {
    const root = node(parent, 'hydrant', pos, [0, rot, 0]);
    const body = [lathe([[0.095, 0], [0.095, 0.035], [0.072, 0.05], [0.07, 0.29], [0.085, 0.3], [0.085, 0.325], [0.074, 0.335], [0.07, 0.36], [0.055, 0.4], [0.03, 0.425], [0.014, 0.44], [0.016, 0.46], [0, 0.465]], { sides: 16, seed: 4, rough: 0 })];
    for (const s of [-1, 1]) body.push(at(lathe([[0.03, 0], [0.03, 0.05], [0.038, 0.052], [0.038, 0.07], [0, 0.072]], { sides: 12, rough: 0 }), s * 0.06, 0.22, 0, { rotZ: -s * 90 }));
    piece(root, 'body', body, woodMat(FUR.chalky(Y().hydrant), { tex: 'plaster', key: 'hydrant', gloss: Y().hydrantGloss, bump: 0.15, spec: 0.6 }), { texSize: 0.25, smooth: true });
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
    return carved(parent, g, woodMat(Y().gravel, { tex: 'gravel', key: 'gravel' }), { name: 'path', texSize: 0.9, shadows: false });
}

/**
 * A child's bicycle with the primitive's part names: wheel nodes (turned about x), a crank with two
 * pedals, seat-spot, grip-left and grip-right. Painted frame, chipped; rubber tyres; spoked wheels.
 */
export function bicycle(parent, pos = [0, 0, 0], color) {
    const r = node(parent, 'bicycle', pos);
    const paint = woodMat(FUR.chalky(color), { tex: 'plaster', key: 'bike', gloss: 0.4, bump: 0.3 });
    const metal = woodMat(Y().steel, { tex: 'satin', key: 'steel', gloss: 0.6, bump: 0.2, kind: 'metal' });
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
    // A child's bike: a tall stem and bars swept back toward the rider, so a small child's hands
    // reach the grips with the elbows a little bent (tools/grip.js measures it).
    const steel = [rod([[0, 0.45, -0.14], [0, 0.4, -0.16]], 0.01, { sides: 5 }), rod([[0, 0.46, 0.27], [0, 0.55, 0.3]], 0.011, { sides: 5 }),
        rod(curve([[0.15, 0.578, 0.15], [0.15, 0.565, 0.29], [0, 0.55, 0.31], [-0.15, 0.565, 0.29], [-0.15, 0.578, 0.15]], 10), 0.009, { sides: 5 })];
    piece(r, 'bars', steel, metal, { shadows: false, texSize: 0.2 });
    // Grips and the saddle.
    const grips = [-1, 1].map(s => rod([[s * 0.15, 0.578, 0.18], [s * 0.155, 0.58, 0.1]], 0.014, { sides: 6 }));
    piece(r, 'grips', grips, rubber, { shadows: false, texSize: 0.1 });
    const saddle = block(0.09, 0.035, 0.17, { edge: 0.015, rough: 0.002, seed: 3 });
    for (const p of saddle.v) if (p[2] > 0.03) p[0] *= 1 - (p[2] - 0.03) * 4;
    carved(r, at(saddle, 0, 0.395, -0.16), woodMat(Y().saddle, { tex: 'satin', key: 'saddle', gloss: 0.35 }), { name: 'seat', texSize: 0.2 });
    node(r, 'seat-spot', [0, 0.42, -0.16]);
    node(r, 'grip-left', [0.152, 0.58, 0.14]);
    node(r, 'grip-right', [-0.152, 0.58, 0.14]);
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
