// Carved wood: the whole world is whittled from weathered wood (docs/reference/carved-wood.jpg).
// Shapes are built as coarse grids, rounded at the corners, nudged by a seeded jitter so no two
// facets lie quite flat, then flat-shaded: every triangle is its own chisel cut. Texture
// coordinates are projected per facet in metres, with the grain running along one axis, so a
// wood scan multiplied by a colour reads as a carved piece of timber at any size.
//
// Geometry is plain arrays ({ v: [[x,y,z]...], t: [[a,b,c]...] }) until toMesh() turns it into a
// PlayCanvas mesh. Everything is deterministic: the same seed always carves the same piece.

import { Entity, Mesh, MeshInstance, StandardMaterial, Color, Vec2, Texture, PIXELFORMAT_SRGBA8, calculateTangents } from 'playcanvas';
import { LOOK } from '../look.js';

// ---- Random -------------------------------------------------------------------------------

/** A small seeded random generator (mulberry32). */
export function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A hash of a position to 0..1, so shared corners move together whatever face they belong to. */
function hash3(x, y, z, seed) {
    let h = Math.imul(Math.round(x * 1000) | 0, 73856093) ^ Math.imul(Math.round(y * 1000) | 0, 19349663) ^ Math.imul(Math.round(z * 1000) | 0, 83492791) ^ Math.imul(seed | 0, 2654435761);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---- As built (the approved menu candle) --------------------------------------------------

/**
 * While on, the factories build exactly as before Phase G2: no added density, no swept bevels,
 * per-vertex wobble, flat facets and no material kinds. The menu candle's room is built this way
 * (owner: the menu candle is approved, leave it as it is).
 */
let asBuilt = false;
export function setAsBuilt(on) { asBuilt = !!on; }

// ---- Geometry -----------------------------------------------------------------------------

/** Merge vertices that land on the same spot, so the surface stays closed when it is jittered. */
function weld(geo) {
    const map = new Map(), v = [], remap = [];
    geo.v.forEach((p, i) => {
        const k = `${p[0].toFixed(5)},${p[1].toFixed(5)},${p[2].toFixed(5)}`;
        if (!map.has(k)) {
            map.set(k, v.length);
            v.push([...p]);
        }
        remap[i] = map.get(k);
    });
    return { v, t: geo.t.map(t => t.map(i => remap[i])).filter(t => t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) };
}

/**
 * A box surface centred on the origin, w x h x d, cut into cells no bigger than `cell`.
 * `rows` overrides the cell count per axis ([nx, ny, nz]).
 */
export function boxGeo(w, h, d, { cell = 0.12, rows = null, round = 0 } = {}) {
    const half = [w / 2, h / 2, d / 2];
    // Where each axis is cut: evenly by `cell`, and, for a box whose edges will be rounded to
    // `round` (chamfer), in LOOK.geometry.bevelSegs even angular steps across each rounded band,
    // so the bevel is a smooth quarter round rather than one knife cut.
    const coords = [w, h, d].map((s, k) => {
        if (rows) return Array.from({ length: rows[k] + 1 }, (_, i) => -half[k] + (s * i) / rows[k]);
        const r = asBuilt ? 0 : Math.min(round, s / 2.2);
        if (r <= 1e-5) {
            const m = Math.max(1, Math.round(s / cell));
            return Array.from({ length: m + 1 }, (_, i) => -half[k] + (s * i) / m);
        }
        // A bevel too small to show more than one step gets one (bevelStep metres per step).
        const G = LOOK.geometry, B = Math.max(1, Math.min(G.bevelSegs, Math.round(r / G.bevelStep))), inner = s / 2 - r, out = [];
        const band = Array.from({ length: B }, (_, i) => r * Math.tan(((B - i) / B) * (Math.PI / 4)));
        for (const b of band) out.push(-inner - b);
        // The flat middle needs no more rows than the hand-made wobble can show (flatCell).
        const m = Math.max(1, Math.round((2 * inner) / Math.max(cell, G.flatCell)));
        for (let i = 0; i <= m; i++) out.push(-inner + (2 * inner * i) / m);
        for (const b of band.slice().reverse()) out.push(inner + b);
        // The outer sample sits at the face (tan 45 = 1 puts it r beyond the band's start).
        return out.map(x => Math.max(-half[k], Math.min(half[k], x)));
    });
    const n = coords.map(c => c.length - 1);
    const v = [], t = [];
    // Each face: axis it faces, sign, and the two axes across it (ordered for outward winding).
    const faces = [[0, 1, 2, 1], [0, -1, 1, 2], [1, 1, 0, 2], [1, -1, 2, 0], [2, 1, 1, 0], [2, -1, 0, 1]];
    for (const [ax, s, ua, va] of faces) {
        const [u, vv] = s > 0 ? [ua, va] : [ua, va];
        const nu = n[u], nv = n[vv];
        const base = v.length;
        for (let j = 0; j <= nv; j++) {
            for (let i = 0; i <= nu; i++) {
                const p = [0, 0, 0];
                p[ax] = s * half[ax];
                p[u] = coords[u][i];
                p[vv] = coords[vv][j];
                v.push(p);
            }
        }
        for (let j = 0; j < nv; j++) {
            for (let i = 0; i < nu; i++) {
                const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1;
                t.push([a, b, e], [a, e, c]);
            }
        }
    }
    const g = weld({ v, t });
    return orient(g);
}

/** Make every triangle face away from the shape's centre (boxes and lathes are convex enough). */
export function orient(g, center = null) {
    const c = center ?? centroid(g);
    for (const tr of g.t) {
        const [a, b, cc] = tr.map(i => g.v[i]);
        const n = cross(sub(b, a), sub(cc, a));
        const m = [(a[0] + b[0] + cc[0]) / 3 - c[0], (a[1] + b[1] + cc[1]) / 3 - c[1], (a[2] + b[2] + cc[2]) / 3 - c[2]];
        if (dot(n, m) < 0) [tr[1], tr[2]] = [tr[2], tr[1]];
    }
    return g;
}

function centroid(g) {
    const c = [0, 0, 0];
    for (const p of g.v) for (let k = 0; k < 3; k++) c[k] += p[k] / g.v.length;
    return c;
}

/**
 * Round a box's edges and corners to radius r (a rounded box). With a coarse grid the rounding
 * comes out as a couple of chamfer facets, like the edge of a piece taken off with a knife.
 */
export function chamfer(g, r, [w, h, d]) {
    const inner = [w / 2 - r, h / 2 - r, d / 2 - r].map(x => Math.max(0, x));
    for (const p of g.v) {
        const q = p.map((x, k) => Math.max(-inner[k], Math.min(inner[k], x)));
        const dlt = sub(p, q);
        const l = Math.hypot(...dlt);
        if (l > 1e-6) for (let k = 0; k < 3; k++) p[k] = q[k] + (dlt[k] / l) * Math.min(r, l);
    }
    return g;
}

/**
 * Nudge every vertex by up to `amp` metres, so a piece is a little out of true like a hand-made
 * thing. The nudge is a smooth noise over cells `cell` metres across (LOOK.geometry.roughCell):
 * neighbouring vertices move together, so a dense, smooth-shaded surface wobbles gently instead
 * of speckling. cell 0 is the old per-vertex hash (the people's carved pieces keep it).
 * `axes` scales the nudge per axis.
 */
export function jitter(g, amp, seed = 1, axes = [1, 1, 1], cell = LOOK.geometry.roughCell) {
    if (!amp) return g;
    if (asBuilt) cell = 0;
    for (const p of g.v) {
        const [x, y, z] = p;
        for (let k = 0; k < 3; k++) {
            const n = cell > 0 ? smoothNoise(x / cell, y / cell, z / cell, seed * 3 + k) : hash3(x, y, z, seed * 3 + k);
            p[k] += (n - 0.5) * 2 * amp * axes[k];
        }
    }
    return g;
}

/** Trilinear value noise 0..1 on a unit lattice (smoothstepped), seeded. */
function smoothNoise(x, y, z, seed) {
    const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
    const s = t => t * t * (3 - 2 * t);
    const fx = s(x - x0), fy = s(y - y0), fz = s(z - z0);
    const h = (i, j, k) => hash3((x0 + i) / 1000, (y0 + j) / 1000, (z0 + k) / 1000, seed);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}

/** Sides a circle of radius r needs to look round at the closest zoom (LOOK.geometry). */
export function sidesFor(r, least = 0) {
    const G = LOOK.geometry;
    const n = Math.ceil(Math.PI * Math.sqrt(Math.max(0, r) / (2 * G.chord)));
    return Math.max(least, Math.min(G.maxSides, Math.max(G.minSides, n)));
}

/**
 * A lathe profile ([radius, y] pairs) refined along its smooth stretches: where the outline turns
 * by less than LOOK.geometry.crease at both ends of a span, Catmull-Rom points are added until
 * each step turns by about 8 degrees or the chord error is under LOOK.geometry.chord. Corners
 * (a step, a lip, a rim) are kept exactly.
 */
export function refineProfile(profile, size = 1) {
    const G = LOOK.geometry, n = profile.length;
    if (n < 3) return profile;
    const turn = i => {
        if (i <= 0 || i >= n - 1) return Math.PI; // the ends are corners
        const a = profile[i - 1], b = profile[i], c = profile[i + 1];
        const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
        const lu = Math.hypot(...u), lv = Math.hypot(...v);
        if (lu < 1e-9 || lv < 1e-9) return 0;
        return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv))));
    };
    const T = profile.map((_, i) => turn(i));
    const lim = (G.crease * Math.PI) / 180;
    const out = [];
    for (let i = 0; i < n - 1; i++) {
        out.push(profile[i]);
        const smooth0 = T[i] < lim, smooth1 = T[i + 1] < lim;
        if (!smooth0 && !smooth1) continue;
        const p1 = profile[i], p2 = profile[i + 1];
        const p0 = smooth0 ? profile[i - 1] : p1, p3 = smooth1 ? profile[i + 2] : p2;
        const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
        const bend = Math.max(smooth0 ? T[i] : 0, smooth1 ? T[i + 1] : 0);
        // Sagitta of an arc of this span: len * bend / 8; split until it is under the chord.
        const steps = Math.min(8, Math.ceil(Math.sqrt((len * size * bend) / 8 / G.chord)));
        for (let k = 1; k < steps; k++) {
            const t = k / steps, t2 = t * t, t3 = t2 * t;
            const f = j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
            out.push([Math.max(0, f(0)), f(1)]);
        }
    }
    out.push(profile[n - 1]);
    return out;
}

/** Move, scale and turn (degrees about y) a geometry in place. */
export function transform(g, { pos = [0, 0, 0], scale = [1, 1, 1], rotY = 0, rotX = 0, rotZ = 0 } = {}) {
    const ry = (rotY * Math.PI) / 180, rx = (rotX * Math.PI) / 180, rz = (rotZ * Math.PI) / 180;
    for (const p of g.v) {
        let [x, y, z] = [p[0] * scale[0], p[1] * scale[1], p[2] * scale[2]];
        [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
        [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
        [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
        p[0] = x + pos[0];
        p[1] = y + pos[1];
        p[2] = z + pos[2];
    }
    return g;
}

/** Join several geometries into one (one draw, one material). */
export function merge(...gs) {
    const v = [], t = [];
    for (const g of gs) {
        const o = v.length;
        v.push(...g.v.map(p => [...p]));
        t.push(...g.t.map(tr => tr.map(i => i + o)));
    }
    return { v, t };
}

/**
 * A carved block: a box w x h x d (base at y = 0 unless centred), edges knifed off by `edge`,
 * its faces nudged by `rough`. The workhorse for planks, seats, slats and legs.
 */
export function block(w, h, d, { edge = 0.012, rough = 0.004, cell = 0.1, seed = 1, centred = false } = {}) {
    const r = Math.min(edge, w / 2.2, h / 2.2, d / 2.2);
    const g = chamfer(boxGeo(w, h, d, { cell, round: r }), r, [w, h, d]);
    jitter(g, rough, seed);
    if (!centred) transform(g, { pos: [0, h / 2, 0] });
    return g;
}

/**
 * A turned or whittled solid of revolution: profile is [radius, y] pairs from bottom to top,
 * spun round y in `sides` facets (few sides read as whittled, many as turned).
 */
export function lathe(profile, { sides = 10, rough = 0.003, seed = 1, sx = 1, sz = 1, cap = true, adapt = true, size = 1 } = {}) {
    if (asBuilt) adapt = false;
    // Shared density (LOOK.geometry): as many sides as its widest ring needs to look round, and
    // the profile refined along its smooth stretches. `adapt: false` keeps exactly what is asked
    // (the people's carved pieces, which are faceted on purpose).
    if (adapt) {
        // size: how much the piece is scaled up in the world when it is built at another scale.
        profile = refineProfile(profile, size);
        sides = sidesFor(Math.max(...profile.map(p => p[0])) * Math.max(sx, sz) * size, sides);
    }
    const v = [], t = [];
    const rows = profile.length;
    for (let i = 0; i < rows; i++) {
        const [r, y] = profile[i];
        for (let j = 0; j < sides; j++) {
            const a = ((j + (adapt ? 0 : (i % 2) * 0.5)) / sides) * Math.PI * 2; // the people's pieces keep staggered rows
            v.push([Math.sin(a) * r * sx, y, Math.cos(a) * r * sz]);
        }
    }
    for (let i = 0; i < rows - 1; i++) {
        for (let j = 0; j < sides; j++) {
            const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = (i + 1) * sides + j, d = (i + 1) * sides + ((j + 1) % sides);
            if (i % 2 === 0 || adapt) t.push([a, b, c], [b, d, c]);
            else t.push([a, b, d], [a, d, c]);
        }
    }
    if (cap) {
        for (const [i, y] of [[0, profile[0][1]], [rows - 1, profile[rows - 1][1]]]) {
            if (profile[i][0] < 1e-4) continue;
            const ci = v.length;
            v.push([0, y, 0]);
            for (let j = 0; j < sides; j++) t.push([ci, i * sides + j, i * sides + ((j + 1) % sides)]);
        }
    }
    const g = { v, t };
    // Wind each triangle away from the axis at its own height.
    for (const tr of g.t) {
        const [a, b, c] = tr.map(i => g.v[i]);
        const n = cross(sub(b, a), sub(c, a));
        const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        const ys = [profile[0][1], profile[rows - 1][1]];
        // A facet lying nearly flat (an end closing to the axis) faces up or down, away from the middle.
        const flat = Math.abs(n[1]) > 0.9 * Math.hypot(...n);
        const out = Math.hypot(m[0], m[2]) < 1e-4 || flat ? [0, m[1] - (ys[0] + ys[1]) / 2, 0] : [m[0], 0, m[2]];
        if (dot(n, out) < 0) [tr[1], tr[2]] = [tr[2], tr[1]];
    }
    jitter(g, rough, seed, [1, 1, 1], adapt ? undefined : 0);
    return g;
}

/**
 * A whittled rod along a path of points (rockers, bent spindles, branches, handles): `radius`
 * may be a number or a function of 0..1 along the path; `sides` facets round.
 */
export function rod(points, radius, { sides = 6, rough = 0.002, seed = 1, cap = true, adapt = true, size = 1 } = {}) {
    const v = [], t = [];
    const n = points.length;
    const rad = typeof radius === 'function' ? radius : () => radius;
    if (asBuilt) adapt = false;
    if (adapt) {
        let rmax = 0;
        for (let i = 0; i < n; i++) rmax = Math.max(rmax, rad(i / Math.max(1, n - 1)));
        sides = sidesFor(rmax * size, sides);
    }
    let prevSide = null;
    for (let i = 0; i < n; i++) {
        const p = points[i];
        const tan = norm(sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]));
        // A frame carried along the path, so the rod never twists.
        let side = prevSide ? norm(sub(prevSide, scale3(tan, dot(prevSide, tan)))) : norm(cross(tan, Math.abs(tan[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        prevSide = side;
        const up = cross(side, tan);
        const r = rad(i / (n - 1));
        for (let j = 0; j < sides; j++) {
            const a = ((j + (adapt ? 0 : (i % 2) * 0.5)) / sides) * Math.PI * 2;
            v.push([0, 1, 2].map(k => p[k] + (side[k] * Math.cos(a) + up[k] * Math.sin(a)) * r));
        }
    }
    for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < sides; j++) {
            const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = (i + 1) * sides + j, d = (i + 1) * sides + ((j + 1) % sides);
            t.push([a, c, b], [b, c, d]);
        }
    }
    if (cap) {
        for (const i of [0, n - 1]) {
            const ci = v.length;
            v.push([...points[i]]);
            for (let j = 0; j < sides; j++) t.push(i === 0 ? [ci, i * sides + j, i * sides + ((j + 1) % sides)] : [ci, i * sides + ((j + 1) % sides), i * sides + j]);
        }
    }
    const g = { v, t };
    // Wind outward from the path.
    for (const tr of g.t) {
        const [a, b, c] = tr.map(k => g.v[k]);
        const nn = cross(sub(b, a), sub(c, a));
        const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        // Caps are wound as built; a side faces away from the path point of its ring.
        if (Math.max(...tr) >= n * sides) continue;
        const best = points[Math.floor(Math.min(...tr) / sides)];
        if (dot(nn, sub(m, best)) < 0) [tr[1], tr[2]] = [tr[2], tr[1]];
    }
    jitter(g, rough, seed, [1, 1, 1], adapt ? undefined : 0);
    return g;
}

/** Points along a quadratic or cubic curve (for rockers and bent parts). */
export function curve(pts, steps = 8) {
    // At least a point every LOOK.geometry.curveStep metres along the control polygon (an upper
    // bound of the curve's length), so a long bent rod stays a smooth bend at any zoom.
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    if (!asBuilt) steps = Math.max(steps, Math.min(64, Math.ceil(len / LOOK.geometry.curveStep)));
    const out = [];
    for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        let q = pts.map(p => [...p]);
        while (q.length > 1) q = q.slice(1).map((p, k) => p.map((x, j) => q[k][j] * (1 - s) + x * s));
        out.push(q[0]);
    }
    return out;
}

// ---- Meshes and materials -----------------------------------------------------------------

/**
 * Turn a geometry into a flat-shaded PlayCanvas mesh. UVs are projected per facet in metres
 * (1 / texSize repeats per metre), with the grain (the texture's v) along `grain` ('x'|'y'|'z').
 */
export function toMesh(device, g, { texSize = 0.8, grain = 'x', uvSeed = 0, planar = null, smooth = false, flat = false, facet = 0, color = null } = {}) {
    const P = [], N = [], U = [], U1 = [], I = [], T = [];
    const ga = { x: 0, y: 1, z: 2 }[grain];
    const r = rng(uvSeed + 7);
    const off = [r(), r()];
    for (const tr of g.t) {
        const [a, b, c] = tr.map(i => g.v[i]);
        const raw = cross(sub(b, a), sub(c, a));
        // A facet closed to a point (a lathe's pole) has no direction to face: leave it out.
        if (Math.hypot(...raw) < 1e-12) continue;
        const n = norm(raw);
        // Project on the plane the facet most nearly faces; grain runs along v where it can.
        const absn = n.map(Math.abs);
        const ax = absn.indexOf(Math.max(...absn));
        const others = [0, 1, 2].filter(k => k !== ax);
        const vAxis = others.includes(ga) ? ga : others[1];
        const uAxis = others.find(k => k !== vAxis);
        for (const p of [a, b, c]) {
            P.push(p[0], p[1], p[2]);
            N.push(n[0], n[1], n[2]);
            // planar: one picture laid once across the piece (a rug, a quilt): [axis, start, length] for u and v.
            if (planar) U.push((p[planar.u[0]] - planar.u[1]) / planar.u[2], (p[planar.v[0]] - planar.v[1]) / planar.v[2]);
            else U.push(p[uAxis] / texSize + off[0], p[vAxis] / texSize + off[1]);
            // The second set is plain metres on the same projection: the surface library's broad
            // variation lies on it, continuous across pieces whatever their scan size.
            U1.push(p[uAxis], p[vAxis]);
        }
        // The tangent follows u exactly: u and v are each a straight measure along one axis, so the
        // tangent is that axis laid onto the facet. (Solving it from the UVs divides by the facet's
        // UV area, which on a sliver facet blows up and lights the facet white.)
        const [ua, us, va, vs] = planar ? [planar.u[0], Math.sign(planar.u[2]), planar.v[0], Math.sign(planar.v[2])] : [uAxis, 1, vAxis, 1];
        const eu = [0, 0, 0], ev = [0, 0, 0];
        eu[ua] = us;
        ev[va] = vs;
        let t = sub(eu, n.map(x => x * n[ua] * us));
        if (Math.hypot(...t) < 1e-6) t = sub(ev, n.map(x => x * n[va] * vs)); // u runs straight through the facet
        t = norm(t);
        const w = Math.sign(cross(n, t).reduce((s, x, i) => s + x * ev[i], 0)) || 1;
        for (let j = 0; j < 3; j++) T.push(t[0], t[1], t[2], w);
        const k = P.length / 3;
        I.push(k - 3, k - 2, k - 1);
    }
    // Shading (Phase G2): the world is smooth-shaded with real creases. Faces meeting at less than
    // LOOK.geometry.crease share one normal per corner (weighted by the corner's angle), so
    // rounded wood, turned legs and cushions roll the light; a true edge (a box's square corner, a
    // step) stays crisp. smooth: true smooths across every edge (soft cloth); flat: true keeps
    // one normal per triangle; `facet` is the people's carved facets.
    const groups = positionGroups(P);
    if (!facet && !flat && (smooth || !asBuilt)) creaseNormals(P, N, T, smooth ? 180 : LOOK.geometry.crease, groups);
    if (facet > 0) facetNormals(P, N, T, facet);
    // Corners that agree in every stream are one vertex: a dense mesh shades each once.
    const W = weldStreams(P, N, U, U1, T, groups);
    const mesh = new Mesh(device);
    mesh.setPositions(W.P);
    mesh.setNormals(W.N);
    mesh.setUvs(0, W.U);
    mesh.setUvs(1, W.U1);
    mesh.setIndices(W.I);
    mesh.setVertexStream('TANGENT', W.T, 4);
    if (color) {
        // A painted colour per vertex (the people's accents share one material: woodperson.js).
        const c = color.map ? color : [color.r, color.g, color.b];
        const C = new Uint8Array((W.P.length / 3) * 4);
        for (let i = 0; i < C.length; i += 4) C.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], i);
        mesh.setColors32(C);
    }
    mesh.update();
    return mesh;
}

/**
 * Smooth normals with creases: P, N, T are toMesh's flat per-corner streams (N holds each
 * triangle's own normal on entry). Each corner's normal becomes the angle-weighted sum of the
 * normals of the triangles round the same point that face within `crease` degrees of its own.
 * Tangents are re-squared to the new normal.
 */
export function creaseNormals(P, N, T, crease, groups = positionGroups(P)) {
    const nv = P.length / 3, cosL = Math.cos((Math.min(179.9, crease) * Math.PI) / 180);
    const F = Float32Array.from(N), A = new Float32Array(nv);
    for (let t0 = 0; t0 < nv; t0 += 3) {
        // Each corner's angle: how much of the point this triangle covers.
        for (let c = 0; c < 3; c++) {
            const i = t0 + c, j = t0 + ((c + 1) % 3), k = t0 + ((c + 2) % 3);
            const ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2];
            const bx = P[k * 3] - P[i * 3], by = P[k * 3 + 1] - P[i * 3 + 1], bz = P[k * 3 + 2] - P[i * 3 + 2];
            const l = Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz);
            A[i] = l > 0 ? Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / l))) : 0;
        }
    }
    for (const g of groups) {
        for (const i of g) {
            let x = 0, y = 0, z = 0;
            for (const j of g) {
                const d = F[i * 3] * F[j * 3] + F[i * 3 + 1] * F[j * 3 + 1] + F[i * 3 + 2] * F[j * 3 + 2];
                if (d < cosL) continue;
                x += F[j * 3] * A[j]; y += F[j * 3 + 1] * A[j]; z += F[j * 3 + 2] * A[j];
            }
            const l = Math.hypot(x, y, z);
            if (l < 1e-9) continue;
            const nx = x / l, ny = y / l, nz = z / l;
            N[i * 3] = nx; N[i * 3 + 1] = ny; N[i * 3 + 2] = nz;
            let tx = T[i * 4], ty = T[i * 4 + 1], tz = T[i * 4 + 2];
            const dd = nx * tx + ny * ty + nz * tz;
            tx -= nx * dd; ty -= ny * dd; tz -= nz * dd;
            let tl = Math.hypot(tx, ty, tz);
            if (tl < 1e-6) { const q = norm(cross([nx, ny, nz], Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0])); [tx, ty, tz] = q; tl = 1; }
            T[i * 4] = tx / tl; T[i * 4 + 1] = ty / tl; T[i * 4 + 2] = tz / tl;
        }
    }
}

/** Corners (of toMesh's flat streams) grouped by the point they sit on. */
function positionGroups(P) {
    const map = new Map(), q = 1e4;
    for (let i = 0; i < P.length / 3; i++) {
        const k = `${Math.round(P[i * 3] * q)},${Math.round(P[i * 3 + 1] * q)},${Math.round(P[i * 3 + 2] * q)}`;
        const g = map.get(k);
        if (g) g.push(i);
        else map.set(k, [i]);
    }
    return [...map.values()];
}

/** Merge corners equal in every stream into one indexed vertex (compared within each point's group). */
function weldStreams(P, N, U, U1, T, groups) {
    const nv = P.length / 3, remap = new Int32Array(nv).fill(-1), out = { P: [], N: [], U: [], U1: [], T: [], I: new Array(nv) };
    const same = (i, j) => Math.abs(N[i * 3] - N[j * 3]) < 1e-3 && Math.abs(N[i * 3 + 1] - N[j * 3 + 1]) < 1e-3 && Math.abs(N[i * 3 + 2] - N[j * 3 + 2]) < 1e-3
        && Math.abs(U[i * 2] - U[j * 2]) < 1e-4 && Math.abs(U[i * 2 + 1] - U[j * 2 + 1]) < 1e-4
        && Math.abs(T[i * 4] - T[j * 4]) < 1e-3 && Math.abs(T[i * 4 + 1] - T[j * 4 + 1]) < 1e-3 && Math.abs(T[i * 4 + 2] - T[j * 4 + 2]) < 1e-3 && T[i * 4 + 3] === T[j * 4 + 3];
    for (const g of groups) {
        const kept = [];
        for (const i of g) {
            const k = kept.find(j => same(i, j));
            if (k !== undefined) { remap[i] = remap[k]; continue; }
            remap[i] = out.P.length / 3;
            kept.push(i);
            out.P.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
            out.N.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
            out.U.push(U[i * 2], U[i * 2 + 1]);
            out.U1.push(U1[i * 2], U1[i * 2 + 1]);
            out.T.push(T[i * 4], T[i * 4 + 1], T[i * 4 + 2], T[i * 4 + 3]);
        }
    }
    for (let i = 0; i < nv; i++) out.I[i] = remap[i];
    return out;
}

/**
 * Carved facets on a dense surface (the people, owner 13 Dec): neighbouring triangles that face
 * about the same way within a cell `size` metres across are lit as one flat plane, so a fine,
 * round mesh shades as small knife cuts while its outline stays smooth. P, N, T are the flat
 * per-corner streams toMesh builds (three corners per triangle); N and T are rewritten.
 */
export function facetNormals(P, N, T, size) {
    const nt = P.length / 9;
    const sz = Array.isArray(size) ? size : [size, size, size]; // a cell may be longer one way (a limb built at unit length)
    const off = [0.37 * sz[0], 0.61 * sz[1], 0.13 * sz[2]];
    const sums = new Map(), keys = new Array(nt);
    for (let t = 0; t < nt; t++) {
        const o = t * 9;
        const a = [P[o], P[o + 1], P[o + 2]], b = [P[o + 3], P[o + 4], P[o + 5]], c = [P[o + 6], P[o + 7], P[o + 8]];
        const raw = cross(sub(b, a), sub(c, a));
        const n = [N[o], N[o + 1], N[o + 2]];
        const m = [0, 1, 2].map(k => Math.floor(((a[k] + b[k] + c[k]) / 3 + off[k]) / sz[k]));
        // A cell holds one facet per direction (the two sides of a thin piece stay apart).
        const key = `${m[0]},${m[1]},${m[2]}|${Math.round(n[0] * 1.3)},${Math.round(n[1] * 1.3)},${Math.round(n[2] * 1.3)}`;
        keys[t] = key;
        const s0 = sums.get(key) ?? [0, 0, 0];
        s0[0] += raw[0]; s0[1] += raw[1]; s0[2] += raw[2];
        sums.set(key, s0);
    }
    for (let t = 0; t < nt; t++) {
        const n = norm(sums.get(keys[t]));
        if (!Number.isFinite(n[0])) continue;
        for (let j = 0; j < 3; j++) {
            const i = t * 3 + j;
            N[i * 3] = n[0]; N[i * 3 + 1] = n[1]; N[i * 3 + 2] = n[2];
            const tt = [T[i * 4], T[i * 4 + 1], T[i * 4 + 2]];
            let q = sub(tt, scale3(n, dot(n, tt)));
            if (Math.hypot(...q) < 1e-6) q = norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
            q = norm(q);
            T[i * 4] = q[0]; T[i * 4 + 1] = q[1]; T[i * 4 + 2] = q[2];
        }
    }
}

/** A profile ([radius, y] pairs) made finer: Catmull-Rom, `steps` points per span. */
export function fine(profile, steps = 4) {
    const out = [];
    const n = profile.length;
    for (let i = 0; i < n - 1; i++) {
        const p0 = profile[Math.max(0, i - 1)], p1 = profile[i], p2 = profile[i + 1], p3 = profile[Math.min(n - 1, i + 2)];
        for (let k = 0; k < steps; k++) {
            const t = k / steps, t2 = t * t, t3 = t2 * t;
            const f = j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
            out.push([Math.max(0, f(0)), f(1)]);
        }
    }
    out.push(profile[n - 1]);
    return out;
}

const woodTextures = new Map(); // name -> { diff, nor, arm, broad }
export const setWoodTextures = (name, set) => woodTextures.set(name, set);
export const hasWood = () => woodTextures.size > 0;
export const getWoodTextures = name => woodTextures.get(name) ?? null;

const mats = new Map();
const metalMats = new Set();
let metalLight = 0, envTex = null;

/** How much of the soft room bare metal reflects: the stage sets it from the preset's fill (0 in the black). */
export function setMetalLight(k) {
    if (Math.abs(k - metalLight) < 1e-3) return;
    metalLight = k;
    for (const [m, r] of metalMats) { m.reflectivity = k * r; m.update(); }
}

/** The soft room bare metal reflects: a sphere map of sky above, a warm wall band, the floor below (LOOK.materials.metalEnv). */
function metalEnv(device) {
    if (envTex) return envTex;
    const E = LOOK.materials.metalEnv, N = 64;
    const px = new Uint8Array(N * N * 4);
    const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        // Sphere-map texel -> reflected direction's height (ny).
        const u = (x + 0.5) / N * 2 - 1, v = 1 - (y + 0.5) / N * 2, r2 = u * u + v * v;
        const ny = r2 >= 1 ? 0 : v * Math.sqrt(1 - r2) * 2 - 0; // up component, -1..1 (approx.)
        const c = ny > 0 ? mix(E.horizon, E.sky, Math.min(1, ny * 1.4)) : mix(E.horizon, E.floor, Math.min(1, -ny * 2));
        const k = (y * N + x) * 4;
        for (let j = 0; j < 3; j++) px[k + j] = Math.round(Math.min(1, c[j]) * 255);
        px[k + 3] = 255;
    }
    envTex = new Texture(device, { name: 'metal-env', width: N, height: N, format: PIXELFORMAT_SRGBA8, mipmaps: true });
    envTex.lock().set(px);
    envTex.unlock();
    return envTex;
}

/**
 * Wood: a colour multiplied over a grey grain scan, with its normal map and its roughness and
 * occlusion. tex is 'grain' (weathered), 'toy' (the painted people), 'fine' (the menu candle's brass, wick and match), 'worn' (old boards) or 'weave'.
 * Without the textures it falls back to the plain colour.
 */
export function woodMat(color, { tex = 'grain', gloss = null, bump = null, key = '', glow = null, spec = null, kind = null } = {}) {
    const W = LOOK.carve;
    // The shared definition of the material's kind (LOOK.materials): what it is made of decides
    // its sheen and specular unless the caller asks otherwise.
    const M = LOOK.materials, K = asBuilt ? null : M.kinds[kind ?? M.byTex[tex]] ?? null;
    if (asBuilt) key += '|as-built';
    gloss ??= K?.gloss ?? null;
    spec ??= K?.spec ?? null;
    const k = `${tex}|${color.toString()}|${gloss}|${bump}|${key}|${glow?.toString()}|${spec}|${kind}`;
    if (mats.has(k)) return mats.get(k);
    const m = new StandardMaterial();
    m.diffuse = color.clone();
    const t = woodTextures.get(tex);
    if (t?.broad) {
        // Broad variation over metres (src/world/surfaces.js), its average tint divided back out
        // of the colour so the surface keeps the colour LOOK gives it.
        const b = t.broad;
        m.diffuseDetailMap = b.tex;
        m.diffuseDetailMapUv = 1;
        m.diffuseDetailMapTiling = new Vec2(1 / b.size, 1 / b.size);
        m.diffuseDetailMode = 'mul';
        m.diffuse.set(color.r / b.mean[0], color.g / b.mean[1], color.b / b.mean[2]);
    }
    m.useMetalness = true;
    m.metalness = 0;
    if (glow && glow.r + glow.g + glow.b <= 0) glow = null; // a black glow is none (and no emissive map)
    if (glow) {
        // A faint glow of its own: for things outside every lamp that must still read in the dark.
        m.emissive = glow.clone();
        m.emissiveIntensity = 1;
    }
    if (t && glow) m.emissiveMap = t.diff;
    if (t) {
        m.diffuseMap = t.diff;
        m.normalMap = t.nor;
        m.bumpiness = bump ?? W.bump[tex] ?? 1;
        m.aoMap = t.arm;
        m.aoMapChannel = 'r';
        m.aoIntensity = LOOK.surfaces.ao[tex] ?? W.ao;
        m.glossMap = t.arm;
        m.glossMapChannel = 'g';
        // Inverted, the engine shows 1 - gloss x map: so gloss here scales the roughness map, set
        // for the map's mean to give the glossiness asked for (a raw 0.18 would read as 0.9: a mirror).
        m.glossInvert = true;
        m.gloss = Math.min(1.1, (1 - (gloss ?? W.gloss)) / (W.roughMean[tex] ?? 0.7));
    } else {
        m.gloss = 0.25;
    }
    if (K?.metalness) {
        // Bare metal (chrome, bike steel): metalness 1, its colour is its reflectance, and it
        // reflects a soft room (metalEnv) whose strength follows the light preset (setMetalLight).
        m.metalness = K.metalness;
        m.sphereMap = metalEnv(carved.device);
        m.reflectivity = metalLight * K.reflect;
        metalMats.add([m, K.reflect]);
    }
    if (spec !== null) {
        // Less shine than bare varnish: a flat facet must never flash white in a low sun.
        // (The engine reads the factor only with the metalness specular colour on; white keeps it untinted.)
        m.useMetalnessSpecularColor = true;
        m.specular = new Color(1, 1, 1);
        m.specularityFactor = spec;
    }
    m.update();
    mats.set(k, m);
    return m;
}

/** A child entity that renders a carved geometry with a material. */
export function carved(parent, g, material, { name = 'carved', pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shadows = true, texSize, grain, uvSeed, planar, smooth, flat, facet, color } = {}) {
    const mesh = toMesh(carved.device, g, { texSize, grain, uvSeed, planar, smooth, flat, facet, color });
    const e = new Entity(name);
    e.addComponent('render', { meshInstances: [new MeshInstance(mesh, material)], castShadows: shadows, receiveShadows: true });
    e.setLocalPosition(...pos);
    e.setLocalEulerAngles(...rot);
    e.setLocalScale(...scale);
    parent.addChild(e);
    return e;
}

/**
 * Soft cloth: a grid of points (rows of cols) laid out by the caller, shaded smooth (normals
 * averaged over the grid, not one per facet) with its texture following the cloth itself, so a
 * blanket's weave runs over the edge and down the drop without a seam. uv holds [u, v] in metres.
 */
export function cloth(parent, { pts, uv, rows, cols }, material, { name = 'cloth', texSize = 0.3, shadows = true, facing = null } = {}) {
    const P = [], N = new Array(rows * cols * 3).fill(0), U = [], I = [];
    for (const p of pts) P.push(p[0], p[1], p[2]);
    for (const q of uv) U.push(q[0] / texSize, q[1] / texSize);
    for (let i = 0; i < rows - 1; i++) {
        for (let j = 0; j < cols - 1; j++) {
            const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
            I.push(a, c, b, b, c, d);
        }
    }
    // Wind every facet to face up and out (away from the cloth's own middle), or toward `facing`
    // for a hanging sheet (where up and out would flip neighbours and leave dark seams), then smooth.
    const mid = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length);
    mid[1] -= 1;
    for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map(k => pts[k]);
        const n = cross(sub(b, a), sub(c, a));
        const m = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3);
        if (dot(n, facing ?? sub(m, mid)) < 0) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]];
        const n2 = cross(sub(pts[I[t + 1]], pts[I[t]]), sub(pts[I[t + 2]], pts[I[t]]));
        for (const k of [I[t], I[t + 1], I[t + 2]]) for (let j = 0; j < 3; j++) N[k * 3 + j] += n2[j];
    }
    for (let k = 0; k < N.length; k += 3) {
        const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1;
        N[k] /= l; N[k + 1] /= l; N[k + 2] /= l;
    }
    const mesh = new Mesh(carved.device);
    mesh.setPositions(P);
    mesh.setNormals(N);
    mesh.setUvs(0, U);
    mesh.setIndices(I);
    mesh.setVertexStream('TANGENT', calculateTangents(P, N, U, I), 4);
    mesh.update();
    const e = new Entity(name);
    e.addComponent('render', { meshInstances: [new MeshInstance(mesh, material)], castShadows: shadows, receiveShadows: true });
    parent.addChild(e);
    return e;
}

/** The graphics device carved() builds on; set once at start-up. */
carved.device = null;

// ---- Small vector helpers -------------------------------------------------------------------
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function scale3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
export const color = (r, g, b) => new Color(r, g, b);
