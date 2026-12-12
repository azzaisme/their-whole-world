// Smooth shapes for the characters: surfaces of revolution (lathes) made from a side profile.
// A profile is a list of [radius, y] points from bottom to top; it is smoothed, spun round the
// y axis and squashed to an oval (sx across, sz front to back). Meshes are cached by name.

import { Entity, Mesh, MeshInstance } from 'playcanvas';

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
 * A lathe mesh. opts: segments around (default 20), steps of smoothing per profile span
 * (default 4), sx / sz oval squash.
 */
export function lathe(device, name, profile, { segments = 20, steps = 4, sx = 1, sz = 1 } = {}) {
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
    const mesh = new Mesh(device);
    mesh.setPositions(positions);
    mesh.setNormals(normals);
    mesh.setUvs(0, uvs);
    mesh.setIndices(indices);
    mesh.update();
    mesh.incRefCount(); // shared by every figure: never freed when one figure is destroyed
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
