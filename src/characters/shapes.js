// Smooth shapes for the characters: surfaces of revolution (lathes) made from a side profile.
// A profile is a list of [radius, y] points from bottom to top; it is smoothed, spun round the
// y axis and squashed to an oval (sx across, sz front to back). Meshes are cached by name.

import { Entity, Mesh, MeshInstance, calculateTangents } from 'playcanvas';
import { facetNormals } from '../world/carve.js';

const cache = new Map();

/** Catmull-Rom subdivision of a 2D polyline, keeping the end points. */
function smooth(points, steps) {
    const out = [];
    const n = points.length;
    for (let i = 0; i < n - 1; i++) {
        const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n - 1, i + 2)];
        for (let k = 0; k < steps; k++) {
            const t = k / steps, t2 = t * t, t3 = t2 * t;
            const f = j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
            out.push([Math.max(0, f(0)), f(1)]);
        }
    }
    out.push(points[n - 1]);
    return out;
}

/**
 * Carved facets on an indexed surface (the people are lit in small knife cuts, LOOK.figure.facet):
 * every triangle gets its own corners, neighbours facing about the same way within a cell `facet`
 * across (a number, or [x, y, z] in the mesh's own measure) share one flat normal. UVs are kept.
 */
function faceted(device, positions, uvs, indices, facet) {
    const P = [], N = [], U = [], T = [], I = [];
    for (let t = 0; t < indices.length; t += 3) {
        const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]];
        const pa = positions.slice(a * 3, a * 3 + 3), pb = positions.slice(b * 3, b * 3 + 3), pc = positions.slice(c * 3, c * 3 + 3);
        const e1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], e2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
        const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const l = Math.hypot(...n);
        if (l < 1e-14) continue; // a sliver closing to a pole
        for (const [k, p] of [[a, pa], [b, pb], [c, pc]]) {
            P.push(...p);
            N.push(n[0] / l, n[1] / l, n[2] / l);
            U.push(uvs[k * 2], uvs[k * 2 + 1]);
            T.push(1, 0, 0, 1);
            I.push(I.length);
        }
    }
    facetNormals(P, N, T, facet);
    const mesh = new Mesh(device);
    mesh.setPositions(P);
    mesh.setNormals(N);
    mesh.setUvs(0, U);
    mesh.setIndices(I);
    mesh.setVertexStream('TANGENT', calculateTangents(P, N, U, I), 4);
    mesh.update();
    mesh.incRefCount(); // shared by every figure: never freed when one figure is destroyed
    return mesh;
}

/**
 * A dense sphere 1 across, lit in carved facets, with the engine's sphere UVs (so the painted
 * peg-doll heads, woodhead.js, sit on it as on a primitive sphere). Cached by facet size.
 */
export function facetSphere(device, facet = 0.05, { lat = 36, lon = 64 } = {}) {
    const name = `facet-sphere-${facet}-${lat}-${lon}`;
    if (cache.has(name)) return cache.get(name);
    const positions = [], uvs = [], indices = [];
    for (let i = 0; i <= lat; i++) {
        const th = (i * Math.PI) / lat;
        const pole = i === 0 ? 0.5 / lon : i === lat ? -0.5 / lon : 0;
        for (let j = 0; j <= lon; j++) {
            const ph = (j * 2 * Math.PI) / lon - Math.PI / 2;
            positions.push(Math.cos(ph) * Math.sin(th) * 0.5, Math.cos(th) * 0.5, Math.sin(ph) * Math.sin(th) * 0.5);
            uvs.push(1 - j / lon + pole, i / lat);
        }
    }
    for (let i = 0; i < lat; i++) {
        for (let j = 0; j < lon; j++) {
            const a = i * (lon + 1) + j, b = a + lon + 1;
            if (i !== 0) indices.push(a + 1, b, a);
            if (i !== lat - 1) indices.push(a + 1, b + 1, b);
        }
    }
    const mesh = faceted(device, positions, uvs, indices, facet);
    cache.set(name, mesh);
    return mesh;
}

/**
 * A lathe mesh, dense and lit in carved facets. opts: segments around (default 56), steps of
 * smoothing per profile span (default 8), sx / sz oval squash, facet (cell size in the mesh's
 * own measure, a number or [x, y, z]).
 */
export function lathe(device, name, profile, { segments = 56, steps = 8, sx = 1, sz = 1, facet = 0.02 } = {}) {
    if (cache.has(name)) return cache.get(name);
    // Profiles run bottom to top; one drawn top-down (a limb hanging from its joint) is flipped
    // here, or its normals and winding come out inside-out and its end caps look hollow.
    if (profile[0][1] > profile[profile.length - 1][1]) profile = [...profile].reverse();
    const prof = smooth(profile, steps);
    const rows = prof.length;
    // Arc length down the profile for the v coordinate, and a normal for each profile point.
    const len = [0];
    for (let i = 1; i < rows; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const total = len[rows - 1] || 1;
    const pn = prof.map((p, i) => {
        const a = prof[Math.max(0, i - 1)], b = prof[Math.min(rows - 1, i + 1)];
        const dr = b[0] - a[0], dy = b[1] - a[1];
        const l = Math.hypot(dr, dy) || 1;
        return [dy / l, -dr / l]; // outward in (radial, y)
    });
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j <= segments; j++) {
            const a = (j / segments) * Math.PI * 2;
            const c = Math.cos(a), s = Math.sin(a);
            const [r, y] = prof[i];
            positions.push(r * s * sx, y, r * c * sz);
            // An oval squash scales the normal by the inverse.
            let nx = pn[i][0] * s / sx, ny = pn[i][1], nz = pn[i][0] * c / sz;
            const nl = Math.hypot(nx, ny, nz) || 1;
            normals.push(nx / nl, ny / nl, nz / nl);
            uvs.push(j / segments, len[i] / total);
        }
    }
    const w = segments + 1;
    for (let i = 0; i < rows - 1; i++) {
        for (let j = 0; j < segments; j++) {
            const a = i * w + j, b = a + w;
            indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
    }
    const mesh = faceted(device, positions, uvs, indices, facet);
    cache.set(name, mesh);
    return mesh;
}

/** A child entity rendering a mesh, positioned like prim(). */
export function shape(parent, mesh, material, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shadows = true, name = 'shape' } = {}) {
    const e = new Entity(name);
    e.addComponent('render', { meshInstances: [new MeshInstance(mesh, material)], castShadows: shadows, receiveShadows: true });
    e.setLocalPosition(...pos);
    e.setLocalEulerAngles(...rot);
    e.setLocalScale(...scale);
    parent.addChild(e);
    return e;
}
