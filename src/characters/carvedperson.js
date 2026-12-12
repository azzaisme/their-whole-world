// Carved wooden people (docs/reference/carved-wood.jpg): faceless figures whittled from one honey
// wood, their clothes carved as separate forms and stained in each person's colours, the hair a
// chiselled cap. Every piece is rigid and rides one pivot of the person's skeleton (people.js),
// so the chapters pose them exactly as before. Sizes are in the figure's own metres.

import { Color, Vec3 } from 'playcanvas';
import { lathe, rod, block, merge, transform, jitter, carved, woodMat } from '../world/carve.js';
import { LOOK } from '../look.js';

const F = () => LOOK.figure;
const mix = (a, b, k) => new Color(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k);

/** Radius of a (radius, y) profile at height y. */
function radiusAt(p, y) {
    if (y <= p[0][1]) return p[0][0];
    for (let i = 1; i < p.length; i++) {
        if (p[i][1] >= y) return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * ((y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]));
    }
    return p[p.length - 1][0];
}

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
    const g = { v, t };
    // Wind each face away from the tube's own centre line.
    for (const tr of t) {
        const [p, q, s] = tr.map(k => v[k]);
        const m = [(p[0] + q[0] + s[0]) / 3, (p[1] + q[1] + s[1]) / 3, (p[2] + q[2] + s[2]) / 3];
        const a = Math.atan2(m[0], m[2] / sz);
        const c = [Math.sin(a) * R, 0, Math.cos(a) * R * sz];
        const n = cross(sub(q, p), sub(s, p));
        if (dot(n, sub(m, c)) < 0) [tr[1], tr[2]] = [tr[2], tr[1]];
    }
    return jitter(g, rough, seed);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The head: an egg, the chin narrower, a touch deeper than wide. t runs chin (0) to crown (1). */
const EGG = [[0, 0], [0.06, 0.5], [0.16, 0.76], [0.32, 0.92], [0.5, 1], [0.68, 0.98], [0.82, 0.88], [0.93, 0.62], [1, 0]];
const eggR = t => {
    for (let i = 1; i < EGG.length; i++) if (EGG[i][0] >= t) return EGG[i - 1][1] + (EGG[i][1] - EGG[i - 1][1]) * ((t - EGG[i - 1][0]) / (EGG[i][0] - EGG[i - 1][0]));
    return 0;
};

/**
 * A carved cap of hair over the egg: the hairline sits at t = front over the brow, back at the
 * nape, and curves between them round the sides (`side` bends it: below 1 drops the sides lower).
 * The lower edge is cut thick, like a chisel stop. Head-local, the egg's chin at y0, length L.
 */
function hairCap(head, { front, back, side = 1, puff = 1.07, flare = 0, sides = 12, rows = 6, rough, seed }) {
    const { y0, L, R, sz, z0 } = head;
    const v = [], t = [];
    const n = rows + 2;
    for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2; // 0 faces front (+z)
        const k = Math.pow((1 - Math.cos(a)) / 2, side);
        const h = front + (back - front) * k;
        for (let i = 0; i < n; i++) {
            // Row 0 lies on the skin, row 1 is the cut edge standing proud, then up to the crown.
            const tt = i === 0 ? h : h + ((1 - h) * (i - 1)) / (n - 2);
            const lift = Math.max(0, 1 - (i - 1) / (n - 2));
            const r0 = eggR(Math.min(1, tt)) * R;
            const y = y0 + Math.min(1, tt) * L;
            // Out from the head's centre by a steady thickness (more where a bob flares at its ends).
            const d = i === 0 ? -R * 0.1 : R * ((puff - 1) * 1.6 + flare * lift * (1 - h));
            const dx = r0, dy = y - (y0 + L * 0.5);
            const dl = Math.hypot(dx, dy) || 1;
            const r = r0 + (dx / dl) * d;
            const yy = y + (dy / dl) * d;
            v.push([Math.sin(a) * r, yy, z0 + Math.cos(a) * r * sz]);
        }
    }
    for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides;
        for (let i = 0; i < n - 1; i++) t.push([j * n + i, j2 * n + i, j * n + i + 1], [j2 * n + i, j2 * n + i + 1, j * n + i + 1]);
    }
    // Built facing out: across (round the head) then up gives an outward normal; the cut edge faces down.
    return jitter({ v, t }, rough, seed);
}

/**
 * Dress a skeleton (people.js) as a carved wooden figure. P holds the pivots; J the joints in
 * figure metres; o the person's options. Returns what the Figure class reads.
 */
export function carvePerson(app, o, P, J, info, k) {
    const L = F();
    const H = o.height;
    // Limbs thicken less than they lengthen as a child grows: radii follow height to a power.
    const u = Math.pow(H / 1.56, L.girth);
    const seed = [...(o.model ?? o.name ?? 'x')].reduce((a, c) => a + c.charCodeAt(0), 0);
    const rough = L.rough * u;
    const honey = L.wood;
    const skinM = woodMat(mix(honey, o.skin ?? honey, L.skinTint), { tex: 'fine', gloss: L.skinGloss, spec: L.spec, key: 'figure-skin' });
    const top = o.top ?? new Color(0.6, 0.45, 0.35), bottom = o.bottom ?? new Color(0.35, 0.3, 0.3);
    const topM = woodMat(mix(honey, top, L.stain), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' });
    const ribM = woodMat(mix(honey, top, L.stain).mulScalar(L.rib), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' });
    const bottomM = woodMat(mix(honey, bottom, L.stain), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' });
    const shoeM = woodMat(L.shoe, { tex: 'fine', gloss: 0.3, spec: L.spec, key: 'figure-shoe' });
    // The hair has its own material, so greying one person greys no one else.
    const hairColor = o.hair ?? new Color(0.3, 0.2, 0.12);
    const hairM = woodMat(mix(honey, hairColor, L.hairStain), { tex: 'fine', gloss: 0.08, spec: L.spec * 0.5, key: `figure-hair-${o.name}-${seed}` }).clone();
    hairM.update();
    const ts = { texSize: L.texSize * Math.max(0.6, u), grain: 'x' };
    const put = (parent, g, m, name, extra = {}) => carved(parent, g, m, { name, ...ts, uvSeed: seed, ...extra });
    const rel = (a, b) => J[a].clone().sub(J[b]);

    // ---- Pelvis and trousers -------------------------------------------------------------
    const legX = Math.abs(J['leg-left'].x);
    const thighR = L.thigh * u;
    const hipW = legX + thighR * 0.62;
    const waist = hipW * 0.97;
    const pelvis = [[0, -0.012 * H], [hipW * 0.85, -0.01 * H], [hipW * 0.95, 0.005 * H], [hipW * 0.95, 0.03 * H], [waist * 0.9, 0.075 * H], [waist * 0.8, 0.1 * H], [0, 0.11 * H]];
    put(P.hips, lathe(pelvis, { sides: 12, sz: L.depth * 0.88, rough, seed }), bottomM, 'pelvis');

    // ---- Torso: the top, carved as one form from the hem to the collar ------------------
    const c = J.chest;
    const yh = J.hips.y - c.y, yn = J.neck.y - c.y, ysh = J['shoulder-left'].y - c.y;
    const armR = L.arm * u;
    const shW = Math.abs(J['shoulder-left'].x) + armR * 0.55;
    const neckR = L.neck * u;
    const torso = [[0, yh + 0.03 * H], [waist * 1.04, yh + 0.032 * H], [waist * 1.03, yh + 0.07 * H], [waist * 0.97, yh + (ysh - yh) * 0.35], [shW * 0.9, ysh - 0.09 * H],
        [shW, ysh - 0.03 * H], [shW * 0.86, ysh + 0.025 * H], [neckR * 1.7, yn - 0.015 * H], [0, yn - 0.008 * H]];
    // A stripe across the chest is cut from the same carving, so it can never fight the top for depth.
    const stripe = o.stripe ? [ysh - 0.16 * H, ysh - 0.11 * H] : null;
    if (stripe) {
        for (const y of stripe) torso.splice(torso.findIndex(p => p[1] > y), 0, [radiusAt(torso, y), y]);
    }
    const gTorso = lathe(torso, { sides: 14, sz: L.depth, rough, seed: seed + 1 });
    // The hips pivot sits forward of the chest's: lean the top's lower edge over the pelvis.
    const dz = J.hips.z - c.z;
    for (const p of gTorso.v) p[2] += dz * Math.max(0, Math.min(1, 1 - (p[1] - yh) / (ysh - yh)));
    if (stripe) {
        const mid = tr => (gTorso.v[tr[0]][1] + gTorso.v[tr[1]][1] + gTorso.v[tr[2]][1]) / 3;
        const band = { v: gTorso.v, t: gTorso.t.filter(tr => mid(tr) > stripe[0] && mid(tr) < stripe[1]) };
        gTorso.t = gTorso.t.filter(tr => !(mid(tr) > stripe[0] && mid(tr) < stripe[1]));
        put(P.chest, band, woodMat(mix(honey, o.stripe, L.stain), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' }), 'stripe');
    }
    put(P.chest, gTorso, topM, 'torso');
    put(P.chest, torus(waist * 1.03, 0.011 * H, { sz: L.depth, sides: 16 }), ribM, 'hem', { pos: [0, yh + 0.05 * H, dz * (1 - (0.05 * H) / (ysh - yh))] });
    const lean = y => dz * Math.max(0, Math.min(1, 1 - (y - yh) / (ysh - yh)));
    const front = y => radiusAt(torso, y) * L.depth + lean(y);
    garment(P.chest, o, { put, topM, ribM, skinM, H, u, torso, front, yn, ysh, neckR, waist, seed });

    // The bump: a dome on the lower belly, its base sunk into the jumper, grown from there.
    const by = yh + L.bump.y * H;
    const dome = lathe([[1, 0], [0.96, 0.3], [0.82, 0.6], [0.52, 0.86], [0, 1]].map(([r, y]) => [r * L.bump.radius * H, y * L.bump.depth * H]), { sides: 14, sz: 1.1, rough, seed });
    transform(dome, { rotX: 90 });
    const bump = put(P.chest, dome, topM, 'bump', { pos: [0, by, front(by) - L.bump.sink * H] });
    bump.setLocalScale(0.001, 0.001, 0.001);
    bump.enabled = false;
    const setBump = w => {
        const s = Math.max(0.001, Math.min(1, w / L.bump.full));
        bump.enabled = w > 0.01;
        bump.setLocalScale(s, s, s);
    };

    // ---- Neck and head -------------------------------------------------------------------
    const crown = info.crown * k;
    const Lh = (crown - J.neck.y) * L.headLength;
    const R = Lh * L.headWidth;
    const hy = J.head.y;
    const head = { y0: crown - hy - Lh, L: Lh, R, sz: L.headDepth, z0: L.headForward * Lh };
    put(P.neck, rod([[0, -0.03 * H, 0], [0, (J.head.y - J.neck.y) * 0.7, 0.01 * H]], neckR, { sides: 8, rough, seed }), skinM, 'neck-skin');
    const egg = lathe(EGG.map(([t, r]) => [r * R, head.y0 + t * Lh]), { sides: 12, sz: head.sz, rough: rough * 0.7, seed: seed + 3 });
    transform(egg, { pos: [0, 0, head.z0] });
    const face = put(P.head, egg, skinM, 'face');
    const hair = hairStyle(P.head, o.hairStyle, head, { put, hairM, H, rough: rough * L.hairRough, seed });

    // ---- Arms ------------------------------------------------------------------------------
    for (const side of ['left', 'right']) {
        const a = P.arms[side];
        put(a.shoulder, lathe([[0, -armR * 1.0], [armR * 0.95, -armR * 0.8], [armR * 1.04, 0], [armR * 0.95, armR * 0.7], [0, armR * 1.0]], { sides: 9, rough, seed }), topM, 'shoulder');
        put(a.shoulder, rod([[0, 0, 0], [0, -a.upper * 0.5, 0], [0, -a.upper, 0]], t => armR * (1 - 0.18 * t), { sides: 8, rough, seed: seed + 5 }), topM, 'arm');
        put(a.elbow, lathe([[0, -armR * 0.9], [armR * 0.88, -armR * 0.6], [armR * 0.92, 0], [armR * 0.88, armR * 0.6], [0, armR * 0.9]], { sides: 8, rough, seed }), topM, 'elbow-knit');
        const fr = armR * 0.84;
        const sleeve = o.garment === 'shirt' && o.short ? 0.3 : 0.86;
        put(a.elbow, rod([[0, 0, 0], [0, -a.lower * sleeve, 0]], t => fr * (1 - 0.15 * t), { sides: 8, rough, seed: seed + 6 }), topM, 'forearm');
        put(a.elbow, torus(fr * 0.9, 0.18 * fr, { sides: 10, tube: 5 }), ribM, 'cuff', { pos: [0, -a.lower * sleeve, 0] });
        put(a.elbow, rod([[0, -a.lower * sleeve, 0], [0, -a.lower + 0.012 * H, 0]], fr * 0.62, { sides: 7, rough, seed }), skinM, 'wrist');
        // A mitten hand: a flat paddle round the palm and a thumb, palm toward the body.
        const hl = L.hand * u;
        const mitt = lathe([[0, hl * 0.42], [0.3, hl * 0.4], [0.42, hl * 0.18], [0.46, -hl * 0.12], [0.4, -hl * 0.42], [0.26, -hl * 0.55], [0.12, -hl * 0.6]].map(([r, y]) => [r * hl, y]), { sides: 10, sx: 0.5, sz: 1, rough: rough * 0.6, seed });
        const thumb = rod([[0, hl * 0.12, hl * 0.12], [0, -hl * 0.06, hl * 0.25], [0, -hl * 0.2, hl * 0.27]], t => hl * (0.11 - 0.03 * t), { sides: 6, rough: rough * 0.5, seed });
        a.mitten = put(a.hand, merge(mitt, thumb), skinM, 'bead', { pos: [0, -hl * 0.1, 0] });
    }

    // ---- Legs ------------------------------------------------------------------------------
    for (let i = 0; i < 2; i++) {
        const leg = P.legs[i], knee = P.knees[i], ankle = P.ankles[i];
        const thigh = P.thigh, shin = P.shin;
        put(leg, rod([[0, 0.055 * H, 0], [0, -thigh * 0.5, 0], [0, -thigh, 0]], t => thighR * (1 - 0.28 * t), { sides: 9, rough, seed: seed + 8 + i }), bottomM, 'thigh');
        const kr = thighR * 0.76;
        put(knee, lathe([[0, -kr], [kr * 0.95, -kr * 0.6], [kr, 0], [kr * 0.95, kr * 0.6], [0, kr]], { sides: 9, rough, seed }), bottomM, 'kneecap');
        put(knee, rod([[0, 0, 0], [0, -shin * 0.55, 0.004 * H], [0, -shin * 0.9, 0]], t => kr * (0.95 - 0.18 * t), { sides: 9, rough, seed: seed + 10 + i }), bottomM, 'shin');
        put(knee, torus(kr * 0.82, 0.12 * kr, { sides: 10, tube: 5 }), bottomM, 'turn-up', { pos: [0, -shin * 0.86, 0] });
        // A carved shoe from heel to toe, flat on the floor at rest.
        const side = i === 0 ? 'left' : 'right';
        const te = info.extra[`toe-${side}`];
        const toe = new Vec3(te[0] * k, te[1] * k, te[2] * k).sub(J[`ankle-${side}`]);
        const ah = J[`ankle-${side}`].y;
        const len = toe.z + 0.06 * H * Math.max(0.8, u), sh = L.shoeHeight * u + ah * 0.35;
        const w = L.shoeWidth * u;
        const g = block(w, sh, len, { edge: Math.min(w, sh) * 0.32, rough: rough * 0.6, cell: w * 0.5, seed: seed + i });
        put(ankle, g, shoeM, 'shoe', { pos: [toe.x * 0.3, -ah, toe.z + 0.035 * H * Math.max(0.8, u) - len / 2] });
    }

    const tintHair = color => {
        hairM.diffuse.copy(mix(honey, color, L.hairStain));
        hairM.update();
    };
    // Morph-like weights the chapters already drive: a closing grip and the bump.
    const grips = ['left', 'right'].map(sd => P.arms[sd]);
    const gripper = { setWeight: (_i, w) => grips.forEach(a => a.mitten.setLocalScale(1 - 0.25 * w, 1 - 0.15 * w, 1)) };
    return {
        face, hair,
        person: {
            carved: true, info, k, mats: { hair: [] }, meshes: { shoes: [] }, tintHair,
            morphs: { pregnant: [[{ setWeight: (_i, w) => setBump(w) }, 0]], grip: [[gripper, 0]] },
            setAge: () => {},
            eyeY: head.y0 + Lh * 0.55
        }
    };
}

/** What makes each person's top theirs, carved: a cardigan's buttons, a hoodie's hood and pocket, a shirt's collar. */
function garment(chest, o, { put, topM, ribM, skinM, H, u, torso, front, yn, ysh, neckR, waist, seed }) {
    const L = F();
    const collarY = yn - 0.03 * H;
    const btn = woodMat(L.button, { tex: 'fine', gloss: 0.4, spec: L.spec, key: 'figure-button' });
    if (o.garment === 'cardigan') {
        // An open V at the neck, a raised placket and four wooden buttons.
        const y0 = collarY - 0.09 * H, y1 = collarY;
        put(chest, rod([[-0.045 * H, y1, front(y1) * 0.8], [0, y0, front(y0) + 0.002 * H], [0.045 * H, y1, front(y1) * 0.8]], 0.011 * H, { sides: 5, seed }), ribM, 'collar');
        const pl = [];
        for (let i = 0; i <= 6; i++) {
            const y = y0 - ((y0 - (torso[0][1] + 0.04 * H)) * i) / 6;
            pl.push([0, y, front(y) + 0.002 * H]);
        }
        put(chest, rod(pl, 0.011 * H, { sides: 4, seed }), ribM, 'placket');
        const yb = torso[0][1] + 0.06 * H;
        for (let i = 0; i < 4; i++) {
            const y = y0 - 0.03 * H - ((y0 - 0.03 * H - yb) * i) / 3;
            put(chest, lathe([[0, -0.003 * H], [0.008 * H, -0.0015 * H], [0.008 * H, 0.002 * H], [0, 0.0035 * H]], { sides: 7 }), btn, 'button', { pos: [0, y, front(y) + 0.011 * H], rot: [90, 0, 0] });
        }
    } else if (o.garment === 'hoodie') {
        put(chest, torus(neckR * 1.6, 0.016 * H, { sides: 12, sz: 0.9 }), ribM, 'collar', { pos: [0, collarY, 0] });
        if (!o.scarf) put(chest, lathe([[0, -0.05], [0.6, -0.045], [0.9, 0], [0.7, 0.05], [0, 0.06]].map(([r, y]) => [r * 0.1 * H, y * H]), { sides: 10, sz: 0.55, seed }), topM, 'hood', { pos: [0, collarY - 0.01 * H, -0.06 * H], rot: [20, 0, 0] });
        const py = torso[0][1] + 0.08 * H;
        put(chest, block(waist * 1.1, 0.07 * H, 0.02 * H, { edge: 0.008 * H, cell: 0.05 * H, seed, centred: true }), ribM, 'pocket', { pos: [0, py, front(py) - 0.002 * H] });
        for (const x of [-0.025, 0.025]) put(chest, rod([[x * H, collarY - 0.01 * H, front(collarY - 0.01 * H) + 0.004 * H], [x * H * 1.1, collarY - 0.09 * H, front(collarY - 0.09 * H) + 0.004 * H]], 0.004 * H, { sides: 4 }), btn, 'drawstring');
    } else if (o.garment === 'shirt') {
        for (const x of [-1, 1]) put(chest, block(0.05 * H, 0.035 * H, 0.012 * H, { edge: 0.004 * H, cell: 0.05 * H, seed, centred: true }), ribM, 'collar-point', { pos: [x * 0.032 * H, collarY - 0.005 * H, front(collarY) * 0.85], rot: [-25, 0, x * 32] });
        put(chest, torus(neckR * 1.45, 0.012 * H, { sides: 12, sz: 0.9 }), ribM, 'collar', { pos: [0, collarY, 0] });
        for (const y of [collarY - 0.06 * H, collarY - 0.13 * H, collarY - 0.2 * H]) put(chest, lathe([[0, -0.003 * H], [0.008 * H, -0.001 * H], [0, 0.003 * H]], { sides: 6 }), btn, 'button', { pos: [0, y, front(y) + 0.003 * H], rot: [90, 0, 0] });
    } else {
        put(chest, torus(neckR * 1.55, 0.018 * H, { sides: 12, sz: 0.9 }), ribM, 'collar', { pos: [0, collarY, 0] });
    }
    if (o.scarf) scarf(chest, o, { put, H, neckR, collarY, front, seed });
}

/** A carved scarf: a thick roll round the neck and two ends hanging down the front. */
export function scarf(chest, o, { put, H, neckR, collarY, front, seed }) {
    const L = F();
    const m = woodMat(mix(L.wood, o.scarf, L.stain), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' });
    put(chest, torus(neckR * 1.75, 0.03 * H, { sides: 14, tube: 7, sz: 0.95, rough: 0.002 * H, seed }), m, 'scarf', { pos: [0, collarY + 0.005 * H, 0.004 * H], rot: [-8, 0, 0] });
    const ends = [[0.045, 0.13, 6], [0.015, 0.1, -5]];
    for (const [x, len, rz] of ends) {
        const y = collarY - 0.02 * H;
        const g = block(0.05 * H, len * H, 0.024 * H, { edge: 0.005 * H, cell: 0.03 * H, seed: seed + Math.round(x * 1000), centred: true });
        put(chest, g, m, 'scarf-tail', { pos: [x * H, y - (len * H) / 2, front(y - (len * H) / 2) + 0.012 * H], rot: [-6, 0, rz] });
    }
}

/** Hair, carved as a cap over the head, per style. Returns the pieces (they grey with age). */
function hairStyle(parent, style, head, { put, hairM, H, rough, seed }) {
    const S = F().hair[style] ?? F().hair.crop;
    const out = [put(parent, hairCap(head, { ...S, rough, seed }), hairM, 'hair')];
    const { y0, L, R, sz, z0 } = head;
    if (style === 'bun') {
        const b = lathe([[0, -0.5], [0.55, -0.42], [0.82, -0.18], [0.85, 0.08], [0.68, 0.34], [0.36, 0.5], [0, 0.54]].map(([r, y]) => [r * R * 0.62, y * R * 0.62]), { sides: 10, rough: rough * 1.4, seed: seed + 11 });
        out.push(put(parent, b, hairM, 'bun', { pos: [0, y0 + L * 0.86, z0 - R * sz * 0.78], rot: [-35, 0, 0] }));
    } else if (style === 'tuft') {
        // A forelock swept up off the brow.
        const tuft = rod([[0, y0 + L * 0.9, z0 + R * 0.5], [R * 0.08, y0 + L * 1.0, z0 + R * 0.62], [R * 0.2, y0 + L * 1.06, z0 + R * 0.55]], t => R * (0.24 - 0.16 * t), { sides: 6, rough, seed: seed + 12 });
        out.push(put(parent, tuft, hairM, 'tuft'));
    }
    return out;
}

