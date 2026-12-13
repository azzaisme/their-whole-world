// The floating diorama's structure (docs/reference/floating-nursery.jpg): thick worn floor planks
// with gaps and ragged ends, joists poking out beneath, a chunk of earth and rock with roots
// hanging from it, faceted plaster walls with broken tops, and woven rugs with fringes.
// Everything is seeded, so the house is carved the same way every time it is built.

import { Color, MASK_AFFECT_DYNAMIC, MASK_AFFECT_LIGHTMAPPED } from 'playcanvas';
import { block, boxGeo, jitter, transform, merge, rod, curve, rng, carved, woodMat, orient } from './carve.js';
import { node } from './build.js';
import { LOOK } from '../look.js';

/**
 * Floor planks running along z between x0..x1 and z0..z1, top at y = 0. Each column of boards is
 * cut into lengths with butt joints; at a ragged edge the boards stop short or run on a little,
 * each end sawn at a slight angle. Boards are grouped by tone, one draw per tone.
 */
export function plankFloor(parent, { x0, x1, z0, z1, seed = 1, ragged = { front: true } } = {}) {
    const F = LOOK.diorama.floor;
    const r = rng(seed);
    const groups = F.tones.map(() => []);
    let x = x0;
    let col = 0;
    while (x < x1 - 0.02) {
        const w = Math.min(x1 - x, F.plank[0] + r() * (F.plank[1] - F.plank[0]));
        let z = z0 - (ragged.back ? r() * F.overhang : 0);
        const zEnd = z1 + (ragged.front ? (r() - 0.35) * F.overhang * 2 : 0);
        while (z < zEnd - 0.05) {
            let len = F.length[0] + r() * (F.length[1] - F.length[0]);
            if (zEnd - (z + len) < 0.4) len = zEnd - z; // no slivers at the end of a run
            const g = block(w - F.gap, F.thick, len - F.gap, { edge: F.edge, rough: F.rough, cell: 0.28, seed: seed * 100 + col * 7 + Math.round(z * 10) });
            // Saw each end a touch off square, and let the board cup and sag a little.
            const skew = [(r() - 0.5) * F.skew, (r() - 0.5) * F.skew];
            const sag = (r() - 0.5) * F.sag;
            for (const p of g.v) {
                const end = p[2] > 0 ? 1 : 0;
                if (Math.abs(Math.abs(p[2]) - (len - F.gap) / 2) < 0.02) p[2] += (p[0] / w) * skew[end] * 2;
                p[1] += sag * (1 - (2 * p[2] / len) ** 2) - Math.abs(p[0] / w) * F.cup;
            }
            transform(g, { pos: [x + w / 2, -F.thick, z + len / 2] });
            groups[Math.floor(r() * F.tones.length)].push(g);
            z += len;
        }
        x += w;
        col++;
    }
    const root = node(parent, 'planks');
    groups.forEach((gs, i) => {
        if (gs.length) carved(root, merge(...gs), woodMat(F.tones[i], { tex: i % 2 ? 'worn' : 'grain' }), { name: 'planks', grain: 'z', texSize: F.texSize, shadows: false });
    });
    return root;
}

/**
 * The light-mask bit of the night light that reaches only the underside (earth, roots, joists).
 * The engine allows only its own three bits; nothing here is lightmapped, so that one is free.
 */
export const UNDERSIDE_MASK = MASK_AFFECT_LIGHTMAPPED;
/** Let a carved underside piece take the night light: kept out of the static batches, which drop masks. */
export function underside(e) {
    for (const mi of e.render.meshInstances) mi.mask = MASK_AFFECT_DYNAMIC | UNDERSIDE_MASK;
    e.tags.add('nobatch');
    return e;
}

/** Joists under the floor, running along x and poking out past both ends. */
export function joists(parent, { x0, x1, zs, seed = 2 } = {}) {
    const J = LOOK.diorama.joist;
    const r = rng(seed);
    const gs = zs.map((z, i) => {
        const len = x1 - x0 + J.out * 2 * (0.6 + r() * 0.8);
        const g = block(len, J.size, J.size * 0.9, { edge: 0.015, rough: 0.006, cell: 0.3, seed: seed * 10 + i });
        return transform(g, { pos: [(x0 + x1) / 2 + (r() - 0.5) * J.out, -LOOK.diorama.floor.thick - J.size - 0.004, z] });
    });
    return underside(carved(parent, merge(...gs), woodMat(J.color, { tex: 'worn' }), { name: 'joists', grain: 'x', texSize: 0.9 }));
}

/**
 * The chunk of earth the world floats on: a rounded slab whose top edge is softly bevelled under
 * the grass or planks above (so they overhang it a touch, a tidy lip), with straight sides of one
 * depth (`band`) and below that a gentle taper to a rounded underside. Smooth shaded, with only a
 * slow wander in its outline, so it reads as a crafted base and never as torn rock.
 */
export function earth(parent, { x0, x1, z0, z1, seed = 3, top = -LOOK.diorama.floor.thick - LOOK.diorama.joist.size - 0.02, depth = null } = {}) {
    const E = { ...LOOK.diorama.earth, ...(depth ? { depth } : {}) };
    const w = x1 - x0, d = z1 - z0, hw = w / 2, hd = d / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const r = rng(seed);
    const ph = [r() * 6.3, r() * 6.3, r() * 6.3];
    // Inset of the outline and its corner radius at s metres below the top.
    const shape = s => {
        let inset = 0;
        if (s < E.bevel) inset = E.bevel - Math.sqrt(Math.max(0, E.bevel ** 2 - (E.bevel - s) ** 2));
        const t = Math.max(0, (s - E.band) / (E.depth - E.band));
        const f = 1 - E.pinch * Math.pow(t, E.curve);
        return { hx: (hw - inset) * f, hz: (hd - inset) * f, rc: E.corner + (1 - f) * Math.min(hw, hd) * 0.5, t };
    };
    // Rows from the top down: the bevel, the straight band, then the taper.
    const rows = [0, E.bevel * 0.15, E.bevel * 0.4, E.bevel * 0.7, E.bevel];
    for (let k = 1; k <= 2; k++) rows.push(E.bevel + (E.band - E.bevel) * k / 2);
    for (let k = 1; k <= E.rows; k++) rows.push(E.band + (E.depth - E.band) * (k / E.rows) ** 0.85);
    // A rounded rectangle with a fixed number of points per side and per corner, so rows line up.
    const nx = Math.max(2, Math.round(w / E.cell)), nz = Math.max(2, Math.round(d / E.cell)), nc = 5;
    const ring = (y, s) => {
        const { hx, hz, rc: rc0, t } = shape(s);
        const rc = Math.min(rc0, hx * 0.9, hz * 0.9);
        const pts = [];
        const sides = [[[hx, -hz + rc], [hx, hz - rc], nz, [hx - rc, hz - rc], 0], [[hx - rc, hz], [-hx + rc, hz], nx, [-hx + rc, hz - rc], 90], [[-hx, hz - rc], [-hx, -hz + rc], nz, [-hx + rc, -hz + rc], 180], [[-hx + rc, -hz], [hx - rc, -hz], nx, [hx - rc, -hz + rc], 270]];
        for (const [a, b, n, cc, deg] of sides) {
            for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
            for (let i = 0; i < nc; i++) {
                const ang = ((deg + 90 * i / nc) * Math.PI) / 180;
                pts.push([cc[0] + Math.cos(ang) * rc, cc[1] + Math.sin(ang) * rc]);
            }
        }
        // A slow wander, nothing at the top (the lip stays tidy), more toward the underside.
        const amp = E.wander[0] + (E.wander[1] - E.wander[0]) * t;
        return pts.map(([x, z]) => {
            const u = Math.atan2(z / hz, x / hx);
            const k = 1 + amp * (Math.sin(u * 3 + ph[0] + s * 2) * 0.5 + Math.sin(u * 7 + ph[1] - s * 3) * 0.3 + Math.sin(u * 13 + ph[2]) * 0.2) / Math.min(hx, hz);
            return [cx + x * k, y, cz + z * k];
        });
    };
    const v = [], tr = [];
    let n = 0;
    rows.forEach((s, j) => {
        const pts = ring(top - s, s);
        n = pts.length;
        v.push(...pts);
        if (j > 0) for (let i = 0; i < n; i++) {
            const a = (j - 1) * n + i, b = (j - 1) * n + (i + 1) % n, c = j * n + i, e = j * n + (i + 1) % n;
            tr.push([a, c, b], [b, c, e]);
        }
    });
    // Close the top (hidden under the ground) and round off the bottom to a low point.
    const topC = v.length; v.push([cx, top, cz]);
    const botC = v.length; v.push([cx, top - E.depth - E.depth * E.drop, cz]);
    const last = (rows.length - 1) * n;
    for (let i = 0; i < n; i++) {
        tr.push([topC, i, (i + 1) % n]);
        tr.push([botC, last + (i + 1) % n, last + i]);
    }
    const g = orient({ v, t: tr }, [cx, top - E.depth * 0.5, cz]);
    const surface = (x, z, s) => {
        // A point on the side at depth s nearest (x, z): for the roots.
        const { hx, hz } = shape(s);
        const dx = x - cx, dz = z - cz;
        const k = Math.min(hx / Math.max(1e-6, Math.abs(dx)), hz / Math.max(1e-6, Math.abs(dz)));
        return [cx + dx * k * 0.97, cz + dz * k * 0.97];
    };
    const root = node(parent, 'earth');
    // Soil laid once from the top down (its bands follow the depth), wrapping round the sides.
    underside(carved(root, g, woodMat(E.color, { tex: E.tex, glow: E.glow, key: 'earth' }), { name: 'earth-chunk', planar: { u: [0, x0, E.bandsAcross], v: [1, top, -E.bandDepth] }, shadows: false, smooth: true }));
    // Roots: thin, crooked, tapering, hanging from the sides and underneath.
    const roots = [];
    for (let i = 0; i < E.roots; i++) {
        const u = r(), side = Math.floor(r() * 3);
        const x = side === 0 ? x0 + 0.3 + u * (w - 0.6) : side === 1 ? x0 + 0.25 : x1 - 0.25;
        const z = side === 0 ? z1 - 0.25 : z0 + 0.3 + u * (d - 0.6);
        const t0 = 0.3 + r() * 0.5;
        const [sx, sz] = surface(x, z, E.depth * t0);
        const y = top - E.depth * t0;
        const len = E.rootLength[0] + r() * (E.rootLength[1] - E.rootLength[0]);
        const out = [(sx - (x0 + x1) / 2) * 0.08, (sz - (z0 + z1) / 2) * 0.08];
        const pts = curve([[sx, y, sz], [sx + out[0] + (r() - 0.5) * 0.2, y - len * 0.4, sz + out[1] + (r() - 0.5) * 0.2], [sx + (r() - 0.5) * 0.3, y - len * 0.7, sz + (r() - 0.5) * 0.3], [sx + (r() - 0.5) * 0.4, y - len, sz + (r() - 0.5) * 0.4]], 10);
        roots.push(rod(pts, s => E.rootRadius * (1 - s * 0.85), { sides: 5, seed: seed + i }));
        // A side shoot.
        const k = 3 + Math.floor(r() * 4);
        const b = pts[k];
        roots.push(rod(curve([b, [b[0] + (r() - 0.5) * 0.25, b[1] - 0.12, b[2] + (r() - 0.5) * 0.25], [b[0] + (r() - 0.5) * 0.35, b[1] - 0.3, b[2] + (r() - 0.5) * 0.35]], 6), s => E.rootRadius * 0.5 * (1 - s * 0.8), { sides: 4, seed: seed + i + 50 }));
    }
    if (roots.length) underside(carved(root, merge(...roots), woodMat(E.rootColor, { tex: 'grain', glow: E.glow }), { name: 'roots', grain: 'y', texSize: 0.4, shadows: false }));
    return root;
}

/**
 * A plaster wall from `a` to `b` ([x, z] on the floor), `thick` deep, centred on the line. Its faces
 * are cut into broad facets and its top edge is broken, so it reads as the rough-cut edge of the
 * diorama rather than a ruled box.
 */
export function plasterWall(parent, a, b, { height, thick, color, seed = 4, brokenTop = true, brokenEnd = [false, false], name = 'wall' } = {}) {
    const W = LOOK.diorama.wall;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // The broken outline is a function of position only, so the brick core inside follows it.
    const topAt = along => (Math.sin(along * 2.1 + seed) * 0.5 + Math.sin(along * 5.3 + seed * 2) * 0.3 + Math.sin(along * 13.7 + seed * 3) * 0.2) * W.broken;
    const endAt = (y, s) => s * (Math.sin(y * 4 + seed) * 0.5 + Math.sin(y * 11.3 + seed * 5) * 0.3) * W.broken * 0.8;
    const shape = (t, lift, grow) => {
        const g = boxGeo(len, height, t, { cell: W.cell });
        for (const p of g.v) {
            const along = p[0] + len / 2;
            const atTop = brokenTop && p[1] > height / 2 - 0.01;
            if (atTop) p[1] += topAt(along) + lift;
            for (const [end, s] of [[0, -1], [1, 1]]) {
                if (brokenEnd[end] && Math.abs(p[0] - (s * len) / 2) < 0.01) p[0] += endAt(p[1], s) + s * grow;
            }
        }
        return g;
    };
    const g = shape(thick, 0, 0);
    // Where the plaster broke, its face edges crumbled back and rounded, showing the brick core.
    if (brokenTop || brokenEnd[0] || brokenEnd[1]) {
        for (const p of g.v) {
            if (Math.abs(Math.abs(p[2]) - thick / 2) > 0.002) continue;
            if (brokenTop && p[1] > height / 2 - 0.3) p[1] -= W.crumble;
            for (const [end, s] of [[0, -1], [1, 1]]) if (brokenEnd[end] && s * p[0] > len / 2 - 0.3) p[0] -= s * W.crumble;
        }
    }
    jitter(g, W.rough, seed, [1, 1, 0.6]);
    transform(g, { pos: [0, height / 2, 0] });
    const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const lifted = new Color(Math.min(1, color.r * W.lift), Math.min(1, color.g * W.lift), Math.min(1, color.b * W.lift));
    const at = { pos: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], rot: [0, -ang, 0] };
    const e = carved(parent, g, woodMat(lifted, { tex: 'plaster', key: 'plaster' }), { name, ...at, grain: 'y', texSize: W.texSize });
    if (brokenTop || brokenEnd[0] || brokenEnd[1]) {
        const core = shape(thick * W.coreThick, W.coreRise, W.coreRise);
        jitter(core, W.rough * 0.5, seed + 1, [1, 1, 0.3]);
        transform(core, { pos: [0, height / 2, 0] });
        carved(e, core, woodMat(W.core, { tex: 'brick', key: 'wall-core' }), { name: 'core', grain: 'y', texSize: W.coreTex, shadows: false }); // brick courses level
    }
    return e;
}

/** A skirting board along a wall face: a carved board from a to b, standing on the floor. */
export function skirting(parent, a, b, { color, seed = 5, height = 0.1, depth = 0.025 } = {}) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const g = block(len, height, depth, { edge: 0.008, rough: 0.002, cell: 0.4, seed });
    const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    return carved(parent, g, woodMat(color, { tex: 'worn' }), { name: 'skirting', pos: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], rot: [0, -ang, 0], grain: 'x', texSize: 0.7, shadows: false });
}

/**
 * A woven rug w x d centred at pos, the pattern laid once across it, lying a little lumpy, with a
 * fringe along both short ends.
 */
export function rug(parent, pos, { w, d, rot = 0, seed = 6, tex = 'rug', fringe = new Color(0.86, 0.8, 0.68), name = 'rug' } = {}) {
    const R = LOOK.diorama.rug;
    const g = boxGeo(w, R.thick, d, { cell: 0.14 });
    jitter(g, R.lump, seed, [0.3, 1, 0.3]);
    for (const p of g.v) if (p[1] < 0) p[1] = -R.thick / 2; // the underside stays flat on the floor
    transform(g, { pos: [0, R.thick / 2, 0] });
    const root = node(parent, name, pos, [0, rot, 0]);
    carved(root, g, woodMat(new Color(1, 1, 1), { tex, key: 'rug' }), { name: 'rug-weave', planar: { u: [0, -w / 2, w], v: [2, -d / 2, d] }, shadows: false });
    const r = rng(seed);
    const threads = [];
    for (const s of [-1, 1]) {
        for (let z = -d / 2 + 0.02; z < d / 2 - 0.01; z += R.fringeStep) {
            const l = R.fringe * (0.7 + r() * 0.6);
            const x = (s * w) / 2;
            const bend = (r() - 0.5) * 0.04;
            threads.push(rod([[x - s * 0.005, R.thick * 0.6, z], [x + s * l * 0.5, 0.004, z + bend * 0.5], [x + s * l, 0.003, z + bend]], 0.0035, { sides: 3, cap: false, rough: 0.0008, seed: seed + Math.round(z * 100) }));
        }
    }
    carved(root, merge(...threads), woodMat(fringe, { tex: 'weave', key: 'fringe' }), { name: 'fringe', texSize: 0.2, shadows: false });
    return root;
}
