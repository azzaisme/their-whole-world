// Dressing the carved wooden people (people.js): each part of the figure (skin, hair, top,
// bottom, shoes, eyes) painted in the person's own colours, matte, like a painted wooden toy:
// a whisper of the carving's grain shows through the paint (the painted `toy` surface,
// tools/paint/paint.py). Also the carved extras: the pregnancy bump and the signature scarf.

import { Color } from 'playcanvas';
import { lathe, block, transform, carved, woodMat, jitter, fine } from '../world/carve.js';
import { LOOK } from '../look.js';

const mix = (a, b, k) => new Color(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k);

/** A painted colour: the person's colour with a little of the wood under it. */
export const paint = (c, k = LOOK.figure.paint) => mix(LOOK.figure.wood, c, k);

/** A painted-toy material for a figure's part. */
export function paintMat(color, { gloss = LOOK.figure.clothGloss, key = 'figure-cloth', spec = LOOK.figure.spec } = {}) {
    return woodMat(color, { tex: LOOK.figure.tex, gloss, spec, key });
}

/**
 * The people's small painted accents (eye dots, brows, spectacles, a bun): one material for all
 * of them, each piece painted its own colour per vertex, so a figure's accents draw as one batch.
 */
export function accentMat() {
    const L = LOOK.figure;
    const m = woodMat(new Color(1, 1, 1), { tex: L.tex, gloss: L.accentGloss, spec: L.spec, key: 'figure-accent' });
    if (!m.diffuseVertexColor) {
        m.diffuseVertexColor = true;
        m.vertexColorGamma = true; // the colours are written as painted (sRGB), like every material's
        m.update();
    }
    return m;
}
const rgb = c => [c.r, c.g, c.b];

/** A ring (torus) lying flat round the y axis: ring radius R, tube radius r, scaled in z by sz. */
export function torus(R, r, { sides = 14, tube = 6, sz = 1, rough = 0.001, seed = 1 } = {}) {
    const v = [], t = [];
    for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        for (let j = 0; j < tube; j++) {
            const b = ((j + (i % 2) * 0.5) / tube) * Math.PI * 2;
            const rr = R + Math.cos(b) * r;
            v.push([Math.sin(a) * rr, Math.sin(b) * r, Math.cos(a) * rr * sz]);
        }
    }
    for (let i = 0; i < sides; i++) {
        for (let j = 0; j < tube; j++) {
            const i2 = (i + 1) % sides, j2 = (j + 1) % tube;
            t.push([i * tube + j, i2 * tube + j, i * tube + j2], [i2 * tube + j, i2 * tube + j2, i * tube + j2]);
        }
    }
    // Wind each face away from the tube's own centre line.
    for (const tr of t) {
        const [p, q, s] = tr.map(k => v[k]);
        const m = [(p[0] + q[0] + s[0]) / 3, (p[1] + q[1] + s[1]) / 3, (p[2] + q[2] + s[2]) / 3];
        const a = Math.atan2(m[0], m[2] / sz);
        const c = [Math.sin(a) * R, 0, Math.cos(a) * R * sz];
        const n = cross(sub(q, p), sub(s, p));
        if (dot(n, sub(m, c)) < 0) [tr[1], tr[2]] = [tr[2], tr[1]];
    }
    return jitter({ v, t }, rough, seed, [1, 1, 1], 0);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A carved scarf: a thick roll round the neck and two ends hanging down the front. */
function scarf(chest, o, { put, H, neckR, collarY, front, seed }) {
    const m = paintMat(paint(o.scarf));
    put(chest, torus(neckR * 1.75, 0.03 * H, { sides: 44, tube: 16, sz: 0.95, rough: 0.0008 * H, seed }), m, 'scarf', { pos: [0, collarY + 0.005 * H, 0.004 * H], rot: [-8, 0, 0] });
    const ends = [[0.045, 0.13, 6], [0.015, 0.1, -5]];
    for (const [x, len, rz] of ends) {
        const y = collarY - 0.02 * H;
        const g = block(0.05 * H, len * H, 0.024 * H, { edge: 0.008 * H, rough: 0.0008 * H, cell: 0.006 * H, seed: seed + Math.round(x * 1000), centred: true });
        put(chest, g, m, 'scarf-tail', { pos: [x * H, y - (len * H) / 2, front(y - (len * H) / 2) + 0.012 * H], rot: [-6, 0, rz] });
    }
}

/**
 * Materials for each part of a wood figure, the pregnancy bump, the scarf. P: the pivots,
 * geo: the figure's joints and points in game metres (people.js), meshes: its mesh instances
 * by part name. Returns the `person` fields the Figure reads.
 */
export function dressWood(app, o, P, geo, meshes) {
    const L = LOOK.figure;
    const { J } = geo;
    const H = o.height;
    // Proportions: sizes of carved extras follow the adult-height share of the body they sit on.
    const B = LOOK.people.ages[geo.age] ?? LOOK.people.ages.adult;
    const seed = [...(o.model ?? o.name ?? 'x')].reduce((a, c) => a + c.charCodeAt(0), 0);
    const top = o.top ?? new Color(0.6, 0.45, 0.35), bottom = o.bottom ?? new Color(0.35, 0.3, 0.3);
    const topM = paintMat(paint(top));
    const mats = {
        skin: paintMat(paint(o.skin ?? L.wood, L.skinPaint), { gloss: L.skinGloss, key: 'figure-skin' }),
        top: topM,
        bottom: paintMat(paint(bottom)),
        shoes: paintMat(paint(o.shoes ?? L.shoe), { gloss: L.shoeGloss, key: 'figure-shoe' }),
        eyes: paintMat(L.eyes, { gloss: L.eyeGloss, key: 'figure-eyes' })
    };
    // The hair has its own material, so greying one person greys no one else.
    const hairColor = o.hair ?? new Color(0.3, 0.2, 0.12);
    const hairM = paintMat(paint(hairColor, L.hairPaint), { gloss: L.hairGloss, key: `figure-hair-${o.name}-${seed}` }).clone();
    hairM.update();
    mats.hair = hairM;
    const ts = { texSize: L.texSize, grain: 'x', uvSeed: seed };
    // One hair part shows per person (tools/people/wood.py HAIR carves the styles from each
    // figure's own hair): the carving's own, or a bob, a quiff or curls; a bun is a carved knot
    // at the nape over the bob.
    const style = LOOK.people.hair[o.hairStyle] ?? LOOK.people.hair.default;
    for (const [name, list] of Object.entries(meshes)) {
        const isHair = name === 'hair' || name.startsWith('hair-');
        for (const mi of list) {
            mi.material = isHair ? hairM : mats[name] ?? mats.skin;
            if (isHair) mi.visible = name === (meshes[style.part] ? style.part : 'hair');
            // The skin carries the carving's older face as a morph (tools/people/wood.py): in old
            // age the jaw and cheeks settle. One part, one draw, at every age.
            if (mi.morphInstance) mi.morphInstance.setWeight(0, B.old ? 1 : 0);
        }
    }
    // Carved accents: dense, lit in small facets about the size of the figure's own (LOOK.figure.facet,
    // in units of the carving), painted per vertex on one shared material (accentMat).
    const fs = L.facet * geo.k;
    const accent = accentMat();
    const hairPaintC = () => rgb(paint(hairColor, L.hairPaint));
    const hairAccents = [];
    const onHair = e => (hairAccents.push(e.render.meshInstances[0].mesh), e);
    if (style.bun && meshes[style.part]) {
        const hs = geo.headSize, [bx, by, bz, br] = style.bun;
        const knot = lathe(fine([[0, -1], [0.62, -0.86], [0.95, -0.4], [1, 0.05], [0.86, 0.55], [0.5, 0.88], [0, 1]], 4).map(([r, y]) => [r * br * hs, y * br * hs * 0.86]), { sides: 40, rough: 0.0003, seed, adapt: false });
        transform(knot, { rotX: 70 });
        onHair(carved(P.head, knot, accent, { name: 'bun', pos: [bx * hs, by * hs, bz * hs], shadows: false, facet: fs * 0.8, color: hairPaintC(), ...ts }));
    }

    // The front of the body at a height above the chest pivot (chest space).
    const fr = geo.front.map(([y, z]) => [y - J.chest.y, z - J.chest.z]);
    const front = y => {
        if (y <= fr[0][0]) return fr[0][1];
        for (let i = 1; i < fr.length; i++) {
            if (fr[i][0] >= y) return fr[i - 1][1] + (fr[i][1] - fr[i - 1][1]) * ((y - fr[i - 1][0]) / (fr[i][0] - fr[i - 1][0]));
        }
        return fr[fr.length - 1][1];
    };

    // The bump: a dome on the lower belly, its base sunk into the top, grown from there.
    const Bp = L.woodBump;
    const by = J.hips.y - J.chest.y + Bp.y * H;
    const dome = lathe(fine([[1, 0], [0.96, 0.3], [0.82, 0.6], [0.52, 0.86], [0, 1]], 5).map(([r, y]) => [r * Bp.radius * H, y * Bp.depth * H]), { sides: 48, sz: 1.1, rough: 0.0003, seed, adapt: false });
    transform(dome, { rotX: 90 });
    const bump = carved(P.chest, dome, topM, { name: 'bump', pos: [0, by, front(by) - Bp.sink * H], facet: fs * 1.3, ...ts });
    bump.setLocalScale(0.001, 0.001, 0.001);
    bump.enabled = false;
    const setBump = w => {
        const s = Math.max(0.001, Math.min(1, w / Bp.full));
        bump.enabled = w > 0.01;
        bump.setLocalScale(s, s, s);
    };

    // Two painted dots for eyes, flush with the face (the carving has none): soft dark brown, a
    // little gloss like wet paint. They close to a line to blink and sleep.
    const E = L.eyeDot;
    const dot = Array.from({ length: 9 }, (_, k) => { const a = (k / 8 - 0.5) * Math.PI; return [0.5 * Math.cos(a), 0.5 * Math.sin(a)]; });
    const dots = geo.eyes.map((p, i) => {
        const side = i === 0 ? 1 : -1;
        const sz = E.size.map(v => v * geo.headSize * (o.eyeScale ?? 1));
        return carved(P.head, lathe(dot, { sides: 20, rough: 0, seed, adapt: false }), accent, { name: 'eye', pos: [p.x * E.apart, p.y + E.up * geo.headSize, p.z - E.sink * geo.headSize], rot: [E.tilt, side * E.turn, 0], scale: sz, shadows: false, smooth: true, color: rgb(L.eyes), ...ts });
    });
    const blink = { setWeight: (_i, w) => dots.forEach(d => { const sc = d.getLocalScale(); d.setLocalScale(sc.x, E.size[1] * geo.headSize * (1 - 0.88 * Math.min(1, w)), sc.z); }) };

    // Growing older: carved brows from the middle years (in the hair's paint, so they grey with
    // it), and round spectacles in old age.
    if (geo.age === 'midlife' || geo.age === 'elder') {
        const Bw = L.brows, hs = geo.headSize;
        geo.eyes.forEach((p, i) => {
            const side = i === 0 ? 1 : -1;
            const g = block(Bw.size[0] * hs, Bw.size[1] * hs, Bw.size[2] * hs, { edge: Bw.size[1] * hs * 0.45, rough: 0.0002, cell: Bw.size[1] * hs * 0.25, seed: seed + i, centred: true });
            onHair(carved(P.head, g, accent, { name: 'brow', pos: [p.x * E.apart, p.y + Bw.up * hs, p.z + Bw.fwd * hs], rot: [0, side * E.turn * 0.8, -side * (B.old ? Bw.old : Bw.droop)], shadows: false, facet: fs * 0.4, color: hairPaintC(), ...ts }));
        });
        if (B.old) {
            const S = L.specs;
            const sc = { color: rgb(S.color), shadows: false, smooth: true, ...ts };
            geo.eyes.forEach((p, i) => {
                const side = i === 0 ? 1 : -1;
                const ring = torus(S.ring * hs, S.wire * hs, { sides: 40, tube: 8, rough: 0, seed: seed + 3 + i });
                transform(ring, { rotX: 90 });
                carved(P.head, ring, accent, { name: 'specs', pos: [p.x * E.apart, p.y, p.z + S.fwd * hs], rot: [0, side * E.turn * 0.55, 0], ...sc });
            });
            const [a, b] = geo.eyes;
            const mid = [(a.x * E.apart + b.x * E.apart) / 2, (a.y + b.y) / 2 + S.ring * hs * 0.35, Math.max(a.z, b.z) + S.fwd * hs * 1.15];
            carved(P.head, transform(block(Math.abs(a.x - b.x) * E.apart - 2 * S.ring * hs, S.wire * hs * 1.6, S.wire * hs * 1.6, { edge: S.wire * hs * 0.7, rough: 0, cell: S.wire * hs * 0.6, centred: true }), {}), accent, { name: 'specs-bridge', pos: mid, ...sc });
        }
    }

    if (o.scarf) {
        // Sized to the body it wraps: metres per unit of the adult figure, times the age's girth
        // (a child's head is a bigger share of their height; their neck and chest are not).
        const sH = geo.k * (B.girth ?? 1);
        const neckR = L.woodNeck * geo.k * (B.neckGirth ?? B.girth ?? 1);
        const collarY = J.neck.y - J.chest.y - 0.005 * sH;
        const put = (parent, g, m, name, extra = {}) => carved(parent, g, m, { name, facet: fs, ...ts, ...extra });
        scarf(P.chest, o, { put, H: sH, neckR, collarY, front, seed });
    }

    return {
        carved: true, wood: true, k: geo.k, geo, mats: { hair: [hairM] }, meshes: { shoes: meshes.shoes ?? [] },
        tintHair: color => {
            hairM.diffuse.copy(paint(color, L.hairPaint));
            hairM.update();
            // The brows and a bun are painted per vertex: repaint them (the figure rebuilds its batch).
            const c = rgb(paint(color, L.hairPaint)).map(v => Math.round(Math.min(1, v) * 255));
            for (const mesh of hairAccents) {
                const n = mesh.vertexBuffer.numVertices, C = new Uint8Array(n * 4);
                for (let i = 0; i < C.length; i += 4) C.set([c[0], c[1], c[2], 255], i);
                mesh.setColors32(C);
                mesh.update();
            }
        },
        morphs: { pregnant: [[{ setWeight: (_i, w) => setBump(w) }, 0]], blink: [[blink, 0]] },
        setAge: () => {},
        eyeY: geo.eyeY
    };
}
