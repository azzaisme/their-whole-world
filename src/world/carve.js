// Carved wood: the whole world is whittled from weathered wood (docs/reference/carved-wood.jpg).
// Shapes are built as coarse grids, rounded at the corners, nudged by a seeded jitter so no two
// facets lie quite flat, then flat-shaded: every triangle is its own chisel cut. Texture
// coordinates are projected per facet in metres, with the grain running along one axis, so a
// wood scan multiplied by a colour reads as a carved piece of timber at any size.
//
// Geometry is plain arrays ({ v: [[x,y,z]...], t: [[a,b,c]...] }) until toMesh() turns it into a
// PlayCanvas mesh. Everything is deterministic: the same seed always carves the same piece.

import { Entity, Mesh, MeshInstance, StandardMaterial, Color, Vec2, calculateTangents } from 'playcanvas';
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
export function boxGeo(w, h, d, { cell = 0.12, rows = null } = {}) {
    const n = rows ?? [w, h, d].map(s => Math.max(1, Math.round(s / cell)));
    const half = [w / 2, h / 2, d / 2];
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
                p[u] = -half[u] + (2 * half[u] * i) / nu;
                p[vv] = -half[vv] + (2 * half[vv] * j) / nv;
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
 * Nudge every vertex by up to `amp` metres (seeded by its position), so the facets catch the light
 * at slightly different angles. `axes` scales the nudge per axis.
 */
export function jitter(g, amp, seed = 1, axes = [1, 1, 1]) {
    for (const p of g.v) {
        const [x, y, z] = p;
        for (let k = 0; k < 3; k++) p[k] += (hash3(x, y, z, seed * 3 + k) - 0.5) * 2 * amp * axes[k];
    }
    return g;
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
    const g = chamfer(boxGeo(w, h, d, { cell }), Math.min(edge, w / 2.2, h / 2.2, d / 2.2), [w, h, d]);
    jitter(g, rough, seed);
    if (!centred) transform(g, { pos: [0, h / 2, 0] });
    return g;
}

/**
 * A turned or whittled solid of revolution: profile is [radius, y] pairs from bottom to top,
 * spun round y in `sides` facets (few sides read as whittled, many as turned).
 */
export function lathe(profile, { sides = 10, rough = 0.003, seed = 1, sx = 1, sz = 1, cap = true } = {}) {
    const v = [], t = [];
    const rows = profile.length;
    for (let i = 0; i < rows; i++) {
        const [r, y] = profile[i];
        for (let j = 0; j < sides; j++) {
            const a = ((j + (i % 2) * 0.5) / sides) * Math.PI * 2; // staggered rows: facets, not stripes
            v.push([Math.sin(a) * r * sx, y, Math.cos(a) * r * sz]);
        }
    }
    for (let i = 0; i < rows - 1; i++) {
        for (let j = 0; j < sides; j++) {
            const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = (i + 1) * sides + j, d = (i + 1) * sides + ((j + 1) % sides);
            if (i % 2 === 0) t.push([a, b, c], [b, d, c]);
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
    jitter(g, rough, seed);
    return g;
}

/**
 * A whittled rod along a path of points (rockers, bent spindles, branches, handles): `radius`
 * may be a number or a function of 0..1 along the path; `sides` facets round.
 */
export function rod(points, radius, { sides = 6, rough = 0.002, seed = 1, cap = true } = {}) {
    const v = [], t = [];
    const n = points.length;
    const rad = typeof radius === 'function' ? radius : () => radius;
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
            const a = ((j + (i % 2) * 0.5) / sides) * Math.PI * 2;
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
        let best = points[0], bd = Infinity;
        for (const p of points) {
            const dd = Math.hypot(...sub(m, p));
            if (dd < bd) { bd = dd; best = p; }
        }
        if (dot(nn, sub(m, best)) < 0) [tr[1], tr[2]] = [tr[2], tr[1]];
    }
    jitter(g, rough, seed);
    return g;
}

/** Points along a quadratic or cubic curve (for rockers and bent parts). */
export function curve(pts, steps = 8) {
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
export function toMesh(device, g, { texSize = 0.8, grain = 'x', uvSeed = 0, planar = null, smooth = false, facet = 0, color = null } = {}) {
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
    if (smooth) {
        // Soft things (pillows, cushions, mattresses): one normal per corner, shared by the facets
        // that meet there, so the light rolls over them instead of breaking at each facet.
        const key = i => `${P[i].toFixed(4)},${P[i + 1].toFixed(4)},${P[i + 2].toFixed(4)}`;
        const sum = new Map();
        for (let i = 0; i < P.length; i += 3) {
            const k = key(i), s0 = sum.get(k) ?? [0, 0, 0];
            s0[0] += N[i]; s0[1] += N[i + 1]; s0[2] += N[i + 2];
            sum.set(k, s0);
        }
        for (let i = 0; i < P.length; i += 3) {
            const n = norm(sum.get(key(i)));
            N[i] = n[0]; N[i + 1] = n[1]; N[i + 2] = n[2];
            const t = norm(sub([T[i / 3 * 4], T[i / 3 * 4 + 1], T[i / 3 * 4 + 2]], scale3(n, dot(n, [T[i / 3 * 4], T[i / 3 * 4 + 1], T[i / 3 * 4 + 2]]))));
            T[i / 3 * 4] = t[0]; T[i / 3 * 4 + 1] = t[1]; T[i / 3 * 4 + 2] = t[2];
        }
    }
    if (facet > 0) facetNormals(P, N, T, facet);
    const mesh = new Mesh(device);
    mesh.setPositions(P);
    mesh.setNormals(N);
    mesh.setUvs(0, U);
    mesh.setUvs(1, U1);
    mesh.setIndices(I);
    mesh.setVertexStream('TANGENT', T, 4);
    if (color) {
        // A painted colour per vertex (the people's accents share one material: woodperson.js).
        const c = color.map ? color : [color.r, color.g, color.b];
        const C = new Uint8Array((P.length / 3) * 4);
        for (let i = 0; i < C.length; i += 4) C.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], i);
        mesh.setColors32(C);
    }
    mesh.update();
    return mesh;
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

/**
 * Wood: a colour multiplied over a grey grain scan, with its normal map and its roughness and
 * occlusion. tex is 'grain' (weathered), 'toy' (the painted people), 'fine' (the menu candle's brass, wick and match), 'worn' (old boards) or 'weave'.
 * Without the textures it falls back to the plain colour.
 */
export function woodMat(color, { tex = 'grain', gloss = null, bump = null, key = '', glow = null, spec = null } = {}) {
    const W = LOOK.carve;
    const k = `${tex}|${color.toString()}|${gloss}|${bump}|${key}|${glow?.toString()}|${spec}`;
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
export function carved(parent, g, material, { name = 'carved', pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shadows = true, texSize, grain, uvSeed, planar, smooth, facet, color } = {}) {
    const mesh = toMesh(carved.device, g, { texSize, grain, uvSeed, planar, smooth, facet, color });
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
