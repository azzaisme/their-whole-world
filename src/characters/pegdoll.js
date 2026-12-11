// Peg-doll characters built from simple shapes. Readable through silhouette and posture,
// faces at most two dots. Age is scale and proportion; signature colour and hair shape stay for life.
// Every motion is a scripted tween on these pivots: no animation files.

import { Entity, Color, Vec3, Quat, Mat4, MeshInstance, Mesh, TorusGeometry } from 'playcanvas';
import { prim, node, mat, texMat } from '../world/build.js';
import { lathe, shape } from './shapes.js';
import { PALETTE } from '../look.js';
import { damp, lerp } from '../util.js';

const EYE = new Color(0.1, 0.07, 0.05);
const GREY = new Color(0.8, 0.79, 0.77);
const SHOE = new Color(0.22, 0.16, 0.13);
const SOLE = new Color(0.86, 0.82, 0.75);
const SOLE_SHOE = new Color(0.5, 0.4, 0.32);
const BUTTON = new Color(0.45, 0.3, 0.2);
const DEG = Math.PI / 180;

const shade = (c, k) => new Color(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k));

// Side profiles (radius, y) at adult scale. The torso is the top half of a soft pear: a narrow
// waist and rounded shoulders; the hips are a separate piece in the trouser colour, so the
// jumper's hem reads as a line.
const PROFILES = {
    jumper: [[0, 0.05], [0.138, 0.055], [0.156, 0.09], [0.148, 0.17], [0.138, 0.25], [0.148, 0.33], [0.158, 0.385], [0.143, 0.43], [0.095, 0.465], [0.05, 0.478], [0, 0.48]],
    hips: [[0, -0.07], [0.085, -0.065], [0.133, -0.03], [0.144, 0.03], [0.141, 0.1], [0, 0.12]],
    // Legs and sleeves are unit length (y 0 to -1) and scaled to the limb; radii stay in metres.
    thigh: [[0, 0.04], [0.05, 0.03], [0.068, 0], [0.064, -0.5], [0.058, -1], [0, -1.02]],
    shin: [[0, 0.02], [0.056, 0], [0.054, -0.5], [0.047, -0.92], [0.05, -0.98], [0, -1]],
    sleeve: [[0, 0.06], [0.04, 0.05], [0.058, 0.0], [0.054, -0.35], [0.046, -0.8], [0.05, -0.86], [0.047, -0.9], [0, -0.9]],
    neck: [[0, 0], [0.045, 0], [0.042, 0.06], [0.044, 0.1], [0, 0.1]],
    shoe: [[0, -0.04], [0.035, -0.04], [0.05, -0.025], [0.05, 0.0], [0.03, 0.025], [0, 0.03]],
    // A lock of hair: round at the root, tapering to a soft point. Unit length along +y, unit width.
    lock: [[0, -0.1], [0.28, -0.07], [0.45, 0.08], [0.5, 0.26], [0.42, 0.5], [0.25, 0.76], [0.08, 0.95], [0, 1]]
};

/** The jumper's front surface at height y (chest space, adult scale): where buttons and pockets sit. */
function frontZ(y) {
    const p = PROFILES.jumper;
    for (let i = 1; i < p.length; i++) {
        if (p[i][1] >= y) {
            const k = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]);
            return lerp(p[i - 1][0], p[i][0], k) * 0.74;
        }
    }
    return 0;
}

/** A slice of a body profile between y0 and y1, puffed out a little: a knitted stripe or band. */
function band(device, name, y0, y1, puff) {
    const p = PROFILES[name];
    const pts = [];
    for (let i = 0; i <= 6; i++) {
        const y = lerp(y0, y1, i / 6);
        pts.push([radiusAt(p, y) * puff, y]);
    }
    return lathe(device, `band-${name}-${y0}-${y1}-${puff}`, pts, { sz: 0.74, steps: 2 });
}
function radiusAt(p, y) {
    for (let i = 1; i < p.length; i++) {
        if (p[i][1] >= y) return lerp(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]));
    }
    return 0;
}

const knitCache = new Map();
/** Knitted cloth: the painted weave, plus a soft sheen at grazing angles like real wool. */
function knit(color, tiling = [5, 3]) {
    const key = `${color.toString()}|${tiling}`;
    if (knitCache.has(key)) return knitCache.get(key);
    const m = texMat(color, 'weave', tiling, { gloss: 0.12 }).clone();
    m.useSheen = true;
    m.sheen = new Color(0.25 + color.r * 0.35, 0.25 + color.g * 0.35, 0.25 + color.b * 0.35);
    m.sheenGloss = 0.3;
    m.update();
    knitCache.set(key, m);
    return m;
}

let _snood = null;
/** A fat unit ring for the scarf: ring radius 1, tube 0.5. */
function snoodMesh(device) {
    return (_snood ??= Mesh.fromGeometry(device, new TorusGeometry({ tubeRadius: 0.5, ringRadius: 1, segments: 28, sides: 14 })));
}

let _torus = null;
/** A unit ring for collars, cuffs, hems and the scarf: ring radius 1, tube 0.12, lying flat. */
function ringMesh(device) {
    return (_torus ??= Mesh.fromGeometry(device, new TorusGeometry({ tubeRadius: 0.12, ringRadius: 1, segments: 28, sides: 10 })));
}
function ring(parent, device, material, { pos, radius, tube, sz = 1, sy = 1, rot = [0, 0, 0], name = 'rib' }) {
    const e = new Entity(name);
    e.addComponent('render', { meshInstances: [new MeshInstance(ringMesh(device), material)], castShadows: true, receiveShadows: true });
    e.setLocalPosition(...pos);
    e.setLocalEulerAngles(...rot);
    // The tube is 0.12 of the ring radius across; y scale sets its height.
    e.setLocalScale(radius, (tube / 0.12) * sy, radius * sz);
    parent.addChild(e);
    return e;
}

/**
 * A figure of any age.
 * opts: height (metres; adult 1.15), headScale (bigger heads read younger; adults are 0.86),
 *       skin, top, bottom, hair, hairStyle ('bun' | 'bob' | 'tuft' | 'crop'),
 *       scarf (signature colour or null), garment ('jumper' | 'cardigan' | 'hoodie' | 'shirt'),
 *       stripe (a colour band across a jumper, or null)
 */
export function createFigure(app, opts = {}) {
    const o = {
        height: 1.15,
        headScale: 0.86,
        skin: PALETTE.skin[0],
        top: PALETTE.parentTop,
        bottom: new Color(0.3, 0.28, 0.32),
        hair: PALETTE.parentHair,
        hairStyle: 'bun',
        scarf: null,
        garment: 'jumper',
        stripe: null,
        name: 'figure',
        ...opts
    };
    const d = app.graphicsDevice;
    const L = name => lathe(d, `figure-${name}`, PROFILES[name], { sz: name === 'jumper' || name === 'hips' ? 0.74 : 1 });
    const s = o.height / 1.15; // proportions are tuned at adult height 1.15
    const hs = o.headScale;
    // Children have short legs and big heads; grown-ups have long legs and smaller heads.
    const legLen = (0.36 * s) / (hs > 1 ? Math.sqrt(hs) : hs);
    const armLen = 0.42 * s * (hs < 1 ? 1.05 : 1);
    const topM = knit(o.top), bottomM = knit(o.bottom, [4, 4]);
    const ribM = knit(shade(o.top, 0.82), [10, 2]);
    const skinM = mat(o.skin, { gloss: 0.4 });
    const shoeM = mat(SHOE, { gloss: 0.5 });
    const soleM = mat(SOLE_SHOE, { gloss: 0.2 });

    const root = new Entity(o.name);
    app.root.addChild(root);

    // body: bobs, sways and pitches (crawling, reclining). The root only moves and turns.
    const body = node(root, 'body');
    const hips = node(body, 'hips', [0, legLen, 0]);
    shape(hips, L('hips'), bottomM, { name: 'pelvis', scale: [s, s, s] });

    // Legs: two of them, each a thigh and a shin, bending at the knee to sit, kneel and stride.
    // legPivot turns both together (sitting); each leg also swings on its own hip (walking).
    const legPivot = node(hips, 'legs');
    const legs = [], knees = [];
    for (const side of [1, -1]) {
        const leg = node(legPivot, side > 0 ? 'leg-left' : 'leg-right', [side * 0.07 * s, 0, 0]);
        shape(leg, L('thigh'), bottomM, { name: 'thigh', scale: [s, legLen * 0.5, s] });
        const knee = node(leg, 'knee', [0, -legLen * 0.5, 0]);
        shape(knee, L('shin'), bottomM, { name: 'shin', scale: [s, legLen * 0.47, s] });
        ring(knee, d, bottomM, { name: 'turn-up', pos: [0, -legLen * 0.44, 0], radius: 0.052 * s, tube: 0.012 * s });
        // A rounded shoe on a pale sole, toes forward.
        const foot = -legLen * 0.47;
        shape(knee, L('shoe'), shoeM, { name: 'shoe', pos: [0, foot, 0.03 * s], scale: [s * 1.25, s, s * 2.0] });
        shape(knee, L('shoe'), soleM, { name: 'sole', pos: [0, foot - 0.03 * s, 0.03 * s], scale: [s * 1.28, s * 0.28, s * 2.04] });
        legs.push(leg);
        knees.push(knee);
    }

    const chest = node(hips, 'chest', [0, 0.02 * s, 0]);
    shape(chest, L('jumper'), topM, { name: 'torso', scale: [s, s, s] });
    // Ribbed hem and collar: the line that makes it a knitted jumper and not a tube.
    ring(chest, d, ribM, { name: 'hem', pos: [0, 0.07 * s, 0], radius: 0.148 * s, tube: 0.02 * s, sz: 0.74 });
    if (o.stripe) shape(chest, band(d, 'jumper', 0.245, 0.3, 1.012), knit(o.stripe, [10, 1]), { name: 'stripe', scale: [s, s, s] });
    buildGarment(chest, d, o, s, ribM, skinM);

    const neck = node(chest, 'neck', [0, 0.47 * s, 0]);
    shape(neck, L('neck'), skinM, { name: 'neck-skin', pos: [0, -0.04 * s, 0], scale: [s, s * hs, s] });
    const head = node(neck, 'head', [0, 0.13 * s * hs, 0]);
    head.setLocalScale(hs, hs, hs);
    // A soft egg: a touch wider at the cheeks than the crown, small ears.
    prim(head, 'sphere', { name: 'face', scale: [0.25 * s, 0.27 * s, 0.245 * s], material: skinM });
    prim(head, 'sphere', { name: 'cheeks', pos: [0, -0.04 * s, 0.01 * s], scale: [0.235 * s, 0.19 * s, 0.23 * s], material: skinM });
    for (const side of [-1, 1]) prim(head, 'sphere', { name: 'ear', pos: [side * 0.122 * s, -0.01 * s, -0.005 * s], scale: [0.04 * s, 0.06 * s, 0.035 * s], material: skinM });
    // Two glossy dots: they catch the light, which is most of what makes them look alive.
    const eyeM = mat(EYE, { gloss: 0.92 });
    const eyes = [-1, 1].map(side => prim(head, 'sphere', { name: 'eye', pos: [side * 0.048 * s, -0.005 * s, 0.116 * s], scale: [0.026 * s, 0.034 * s, 0.02 * s], material: eyeM, shadows: false }));
    const hair = buildHair(head, d, o.hairStyle, o.hair, s);

        if (o.scarf) {
        // A chunky knitted snood resting on the shoulders: big enough to read from the camera.
        const scarfM = knit(o.scarf, [10, 2]);
        const e = new Entity('scarf');
        e.addComponent('render', { meshInstances: [new MeshInstance(snoodMesh(d), scarfM)], castShadows: true, receiveShadows: true });
        e.setLocalPosition(0, -0.035 * s, 0.004 * s);
        e.setLocalEulerAngles(-6, 0, 0);
        e.setLocalScale(0.074 * s, 0.085 * s, 0.07 * s);
        neck.addChild(e);
    }

    // Arms: a pivot at each shoulder, the arm hangs down -y, a mitten hand at its end.
    const arms = {};
    for (const side of ['left', 'right']) {
        const sx = side === 'left' ? 1 : -1;
        const shoulder = node(chest, `shoulder-${side}`, [sx * 0.172 * s, 0.4 * s, 0]);
        shape(shoulder, L('sleeve'), topM, { name: 'arm', scale: [s, armLen, s] });
        ring(shoulder, d, ribM, { name: 'cuff', pos: [0, -armLen * 0.86, 0], radius: 0.047 * s, tube: 0.011 * s });
        const hand = node(shoulder, 'hand', [0, -armLen, 0]);
        prim(hand, 'sphere', { name: 'mitten', pos: [0, -0.012 * s, 0.004 * s], scale: [0.066 * s, 0.088 * s, 0.058 * s], material: skinM });
        prim(hand, 'sphere', { name: 'thumb', pos: [-sx * 0.012 * s, 0.0, 0.026 * s], scale: [0.03 * s, 0.045 * s, 0.03 * s], material: skinM });
        arms[side] = { shoulder, hand };
    }

    return new Figure(root, { body, hips, legPivot, legs, knees, knee: knees[0], chest, neck, head, eyes, hair, arms, scale: s, legLen, opts: o });
}

/** What makes each person's top theirs: a cardigan's buttons, a hoodie's pocket, a shirt's collar. */
function buildGarment(chest, d, o, s, ribM, skinM) {
    const front = y => (frontZ(y) + 0.004) * s;
    if (o.garment === 'cardigan') {
        // A V of skin at the neck, a placket and wooden buttons.
        prim(chest, 'cone', { name: 'v-neck', pos: [0, 0.43 * s, front(0.43) - 0.012 * s], rot: [180 - 12, 0, 0], scale: [0.07 * s, 0.1 * s, 0.02 * s], material: skinM, shadows: false });
        ring(chest, d, ribM, { name: 'collar', pos: [0, 0.455 * s, 0], radius: 0.072 * s, tube: 0.018 * s, sz: 0.8 });
        for (const y of [0.13, 0.21, 0.29, 0.37]) {
            prim(chest, 'box', { name: 'placket', pos: [0, (y + 0.04) * s, front(y + 0.04) - 0.002 * s], scale: [0.03 * s, 0.085 * s, 0.006 * s], material: ribM, shadows: false });
            prim(chest, 'sphere', { name: 'button', pos: [0, y * s, front(y) + 0.003 * s], scale: [0.02 * s, 0.02 * s, 0.01 * s], material: mat(BUTTON, { gloss: 0.6 }), shadows: false });
        }
    } else if (o.garment === 'hoodie') {
        ring(chest, d, ribM, { name: 'collar', pos: [0, 0.455 * s, 0], radius: 0.075 * s, tube: 0.02 * s, sz: 0.8 });
        // The hood bunched behind the neck (under a scarf, there's no room for it).
        if (!o.scarf) prim(chest, 'sphere', { name: 'hood', pos: [0, 0.45 * s, -0.075 * s], rot: [20, 0, 0], scale: [0.21 * s, 0.11 * s, 0.11 * s], material: knit(o.top) });
        prim(chest, 'sphere', { name: 'pocket', pos: [0, 0.15 * s, front(0.15) - 0.008 * s], scale: [0.19 * s, 0.09 * s, 0.03 * s], material: ribM });
        for (const x of [-0.03, 0.03]) prim(chest, 'cylinder', { name: 'drawstring', pos: [x * s, 0.4 * s, front(0.4) + 0.004 * s], rot: [-8, 0, 0], scale: [0.008 * s, 0.09 * s, 0.008 * s], color: SOLE, shadows: false });
    } else if (o.garment === 'shirt') {
        // Two collar points over a crew neck, and small pale buttons.
        for (const x of [-1, 1]) prim(chest, 'box', { name: 'collar-point', pos: [x * 0.04 * s, 0.445 * s, front(0.445) - 0.004 * s], rot: [-20, 0, x * 35], scale: [0.06 * s, 0.04 * s, 0.01 * s], material: knit(shade(o.top, 1.08)) });
        ring(chest, d, knit(shade(o.top, 1.08)), { name: 'collar', pos: [0, 0.46 * s, 0], radius: 0.07 * s, tube: 0.016 * s, sz: 0.8 });
        for (const y of [0.16, 0.26, 0.36]) prim(chest, 'sphere', { name: 'button', pos: [0, y * s, front(y) + 0.002 * s], scale: [0.014 * s, 0.014 * s, 0.008 * s], color: SOLE, shadows: false });
    } else {
        ring(chest, d, ribM, { name: 'collar', pos: [0, 0.455 * s, 0], radius: 0.075 * s, tube: 0.022 * s, sz: 0.8 });
    }
}

// ---- Hair: sculpted from locks, each a soft teardrop laid on the scalp. ----

const HEAD = new Vec3(0.125, 0.135, 0.1225); // the face sphere's radii at adult scale
const _m = new Mat4(), _x = new Vec3(), _y = new Vec3(), _z = new Vec3();

/** A point on the scalp. az: 0 is the front, +90 the figure's left; el: 0 the equator, 90 the crown. */
function scalp(az, el, k = 0.94) {
    const a = az * DEG, e = el * DEG;
    return new Vec3(HEAD.x * Math.cos(e) * Math.sin(a) * k, HEAD.y * Math.sin(e) * k, HEAD.z * Math.cos(e) * Math.cos(a) * k);
}
function normalAt(p) {
    return new Vec3(p.x / (HEAD.x * HEAD.x), p.y / (HEAD.y * HEAD.y), p.z / (HEAD.z * HEAD.z)).normalize();
}
/** Direction along the scalp from p toward `toward`, lifted off the surface by `lift`. */
function along(p, toward, lift = 0.25) {
    const n = normalAt(p);
    const t = toward.clone().sub(p);
    t.sub(n.clone().mulScalar(t.dot(n))).normalize();
    return t.add(n.mulScalar(lift)).normalize();
}

/**
 * Lay one lock. root: where it grows from; dir: the way it falls; len and wid in metres;
 * flat: how flat it lies against the head (0..1 of its width).
 */
function lock(head, d, m, s, root, dir, len, wid, flat = 0.55) {
    const e = new Entity('hair-lock');
    e.addComponent('render', { meshInstances: [new MeshInstance(lathe(d, 'figure-lock', PROFILES.lock, { segments: 12 }), m)], castShadows: true, receiveShadows: true });
    // Its own frame: y along the lock, z out from the scalp, so it lies flat on the head.
    _y.copy(dir).normalize();
    _z.copy(normalAt(root));
    _z.sub(_y.clone().mulScalar(_z.dot(_y))).normalize();
    _x.cross(_y, _z);
    const md = _m.data;
    md[0] = _x.x; md[1] = _x.y; md[2] = _x.z; md[3] = 0;
    md[4] = _y.x; md[5] = _y.y; md[6] = _y.z; md[7] = 0;
    md[8] = _z.x; md[9] = _z.y; md[10] = _z.z; md[11] = 0;
    md[12] = 0; md[13] = 0; md[14] = 0; md[15] = 1;
    e.setLocalRotation(new Quat().setFromMat4(_m));
    e.setLocalPosition(root.x * s, root.y * s, root.z * s);
    e.setLocalScale(wid * s, len * s, wid * flat * s);
    head.addChild(e);
    return e;
}

const range = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1)));

/** Push a point onto the head's surface, k times out (1 = on the skin). */
function onHead(p, k) {
    const f = Math.hypot(p.x / HEAD.x, p.y / HEAD.y, p.z / HEAD.z) || 1;
    return p.clone().mulScalar(k / f);
}

/** Points along the scalp from a to b (head space), lying k out from the skin. */
function overHead(a, b, n, k = 1.03) {
    return range(0, 1, n).map(t => onHead(new Vec3().lerp(a, b, t), k));
}

function buildHair(head, d, style, color, s) {
    const m = mat(color, { gloss: 0.55 });
    const parts = [];
    const add = (type, name, pos, scale, rot = [0, 0, 0]) => parts.push(prim(head, type, { name, pos: pos.map(v => v * s), rot, scale: scale.map(v => v * s), material: m }));
    /** A strand: overlapping locks along a path, tapering from w0 to w1. */
    const strand = (pts, w0, w1, flat = 0.4) => {
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], dir = pts[i + 1].clone().sub(a);
            const len = dir.length();
            const root = a.clone().sub(dir.clone().mulScalar(0.12));
            parts.push(lock(head, d, m, s, root, dir, len * 1.5, lerp(w0, w1, i / Math.max(1, pts.length - 2)), flat));
        }
    };
    // A cap over the back and top of the head, under the strands, so no scalp shows between them.
    add('sphere', 'hair', [0, 0.035, -0.028], [0.262, 0.258, 0.258]);

    if (style === 'bun') {
        // Combed back from a soft hairline into a bun high on the back of the head.
        const bun = new Vec3(0, 0.125, -0.105);
        for (const az of range(-84, 84, 9)) strand(overHead(scalp(az, 24 + Math.abs(az) * 0.08, 1), bun, 5), 0.085, 0.06);
        for (const az of range(105, 255, 6)) strand(overHead(scalp(az, -12, 1), bun, 4), 0.09, 0.07);
        add('sphere', 'bun', [0, 0.135, -0.11], [0.12, 0.115, 0.12]);
        parts.push(ring(head, d, m, { name: 'bun-wrap', pos: [0, 0.12 * s, -0.1 * s], rot: [-50, 0, 0], radius: 0.058 * s, tube: 0.018 * s, sy: 1.6 }));
        // One loose strand by the ear.
        strand([scalp(-70, 22, 1.03), scalp(-78, 0, 1.08), scalp(-80, -25, 1.12)], 0.04, 0.03, 0.6);
    } else if (style === 'bob') {
        // Full at the sides and back down to the jaw, open at the face, a straight fringe.
        add('sphere', 'bob', [0, 0.0, -0.035], [0.28, 0.255, 0.258]);
        for (const az of range(58, 302, 13)) {
            const pts = overHead(scalp(az, 78), scalp(az, 5), 4, 1.04);
            pts.push(scalp(az, -22, 1.12), scalp(az * 0.97, -38, 1.1));
            strand(pts, 0.1, 0.085, 0.45);
        }
        for (const az of range(-50, 50, 6)) strand([scalp(az * 0.3, 84, 1.03), scalp(az * 0.8, 66, 1.04), scalp(az, 48, 1.07), scalp(az, 36, 1.08)], 0.085, 0.07);
    } else if (style === 'tuft') {
        // Short and tousled from a whorl at the crown, a fringe pushed to one side and a cowlick.
        const whorl = scalp(170, 72, 1.0);
        for (const az of range(-170, 170, 14)) {
            const jag = ((az * 37) % 11) - 5; // fixed, uneven lengths
            strand(overHead(whorl, scalp(az + 12, 34 + jag, 1), 4, 1.035), 0.085, 0.065, 0.45);
        }
        for (const az of range(-45, 45, 5)) strand([scalp(az - 10, 60, 1.04), scalp(az + 5, 48, 1.06), scalp(az + 18, 40, 1.08)], 0.07, 0.055);
        parts.push(lock(head, d, m, s, scalp(150, 78, 1.0), new Vec3(-0.25, 1, -0.4), 0.1, 0.05, 0.6));
        parts.push(lock(head, d, m, s, scalp(185, 76, 1.0), new Vec3(0.3, 1, -0.3), 0.08, 0.045, 0.6));
    } else if (style === 'crop') {
        // Close to the head, a side parting, the front swept across.
        // The front sweep stays above the brow, so the eyes are always clear.
        const part = 40;
        for (const el of range(52, 82, 5)) strand(overHead(scalp(part, el, 1), scalp(-75, 46 + (el - 52) * 0.6, 1), 5, 1.03), 0.085, 0.07, 0.35);
        for (const az of range(-95, -70, 2)) strand(overHead(scalp(az + 30, 70, 1), scalp(az, 10, 1), 4, 1.025), 0.085, 0.075, 0.35);
        for (const az of range(part + 12, 265, 10)) strand(overHead(scalp(az, 82, 1), scalp(az, 6, 1), 4, 1.025), 0.09, 0.08, 0.35);
    }
    return parts;
}

const DOWN = new Vec3(0, -1, 0);
const UP = new Vec3(0, 1, 0);
const _inv = new Mat4(), _local = new Vec3(), _q = new Quat(), _cur = new Quat(), _axis = new Vec3();

/** The shortest rotation taking unit vector a onto unit vector b. */
function fromTo(a, b) {
    const d = Math.min(1, Math.max(-1, a.dot(b)));
    _axis.cross(a, b);
    if (_axis.lengthSq() < 1e-8) _axis.set(1, 0, 0);
    _axis.normalize();
    return new Quat().setFromAxisAngle(_axis, (Math.acos(d) * 180) / Math.PI);
}

const POSE_KEYS = ['lean', 'sway', 'headTilt', 'headTurn', 'bob', 'sit', 'seatHeight', 'pitch', 'kneel', 'stride'];

/**
 * Pose control. Arm poses are Euler angles at the shoulder (x = forward swing, negative is forward;
 * z = sideways). Poses blend toward targets every frame, so a moment can say "put your hand here"
 * and it eases there.
 */
export class Figure {
    constructor(root, parts) {
        this.root = root;
        this.parts = parts;
        this.pose = {
            left: new Vec3(0, 0, 4),
            right: new Vec3(0, 0, -4),
            lean: 0, // forward lean of the chest, degrees
            sway: 0, // side to side, degrees
            headTilt: 0, // nod down (+)
            headTurn: 0, // turn left (+)
            bob: 0, // vertical offset
            sit: 0, // 0 standing .. 1 seated on seatHeight
            seatHeight: 0.45,
            pitch: 0, // whole-body tilt forward (+) or back (-), for crawling and reclining
            kneel: 0, // 0 .. 1 knees bent under (crawling)
            stride: 0 // walking: the left leg swings forward (-) and back (+), the right leg opposite
        };
        this.target = {
            left: this.pose.left.clone(),
            right: this.pose.right.clone()
        };
        for (const k of POSE_KEYS) this.target[k] = this.pose[k];
        this.rate = 6;
        this.blinkTimer = 2 + Math.random() * 3;
        this.eyesClosed = 0;
        this.eyesClosedTarget = 0;
        this.aim = { left: null, right: null }; // functions returning world positions a hand reaches for
        this.waving = null; // 'left' | 'right' | null
        this.lookTarget = null; // function returning a world position the head turns toward
        this._t = Math.random() * 10;
        this._hairColor = parts.opts.hair.clone();
    }

    get scale() {
        return this.parts.scale;
    }

    setArm(side, x, z = side === 'left' ? 4 : -4, y = 0) {
        this.target[side].set(x, y, z);
        this.aim[side] = null;
    }

    armsDown() {
        this.setArm('left', 0, 4);
        this.setArm('right', 0, -4);
    }

    /** Reach a hand toward a world position (a function returning Vec3), or null to go back to the pose. */
    reachFor(side, getTarget) {
        this.aim[side] = getTarget;
    }

    /** Both arms forward and in: a hug. */
    hugPose() {
        this.setArm('left', -80, -40);
        this.setArm('right', -80, 40);
        this.target.lean = 8;
    }

    wave(side = 'right') {
        this.waving = side;
    }

    stopWave() {
        if (this.waving) this.setArm(this.waving, 0, this.waving === 'left' ? 4 : -4);
        this.waving = null;
    }

    standPose() {
        this.target.sit = 0;
        this.target.pitch = 0;
        this.target.kneel = 0;
        this.target.lean = 0;
        this.target.headTilt = 0;
    }

    sitPose(seatHeight = 0.45) {
        this.target.sit = 1;
        this.target.seatHeight = seatHeight;
        this.target.pitch = 0;
        this.target.kneel = 0;
    }

    crawlPose() {
        this.target.sit = 0;
        this.target.kneel = 1;
        this.target.pitch = 62;
        this.setArm('left', 60, 6);
        this.setArm('right', 60, -6);
        this.target.headTilt = -45;
    }

    /** Grey the hair: 0 none, 1 white. The parent ages through this, a slight stoop and a slower walk. */
    setGrey(amount) {
        const c = new Color().lerp(this._hairColor, GREY, amount);
        const m = mat(c, { gloss: 0.35 });
        for (const h of this.parts.hair) h.render.meshInstances[0].material = m;
    }

    snap() {
        this.update(10);
    }

    update(dt) {
        this._t += dt;
        const p = this.pose, t = this.target, r = this.rate;
        const parts = this.parts;
        const s = parts.scale;

        for (const k of POSE_KEYS) p[k] = damp(p[k], t[k], r, dt);

        // Body: seat it, kneel it, pitch it.
        const standHip = parts.legLen;
        const sitDrop = (p.seatHeight - standHip) * p.sit;
        const kneelDrop = -parts.legLen * 0.5 * p.kneel;
        parts.body.setLocalPosition(0, p.bob + sitDrop + kneelDrop, 0);
        parts.body.setLocalEulerAngles(0, 0, p.sway);
        parts.hips.setLocalEulerAngles(p.pitch, 0, 0);
        // Legs: forward at the hip to sit; under the body to kneel; flat along a bed when reclined.
        const recline = Math.min(1, Math.max(0, -p.pitch / 40));
        parts.legPivot.setLocalEulerAngles(p.sit * (-88 - Math.min(0, p.pitch)) - p.kneel * p.pitch, 0, 0);
        const bend = 88 * p.sit * (1 - recline) + 90 * p.kneel;
        const swing = p.stride * (1 - p.sit) * (1 - p.kneel);
        for (let i = 0; i < 2; i++) {
            const a = i === 0 ? swing : -swing;
            parts.legs[i].setLocalEulerAngles(a, 0, 0);
            // The leg behind bends at the knee, so the foot lifts as it comes through.
            parts.knees[i].setLocalEulerAngles(bend + Math.max(0, a) * 0.9, 0, 0);
        }
        parts.chest.setLocalEulerAngles(p.lean, 0, 0);

        // Head: optional look-at (yaw only, clamped), plus tilt and turn.
        let turn = p.headTurn;
        if (this.lookTarget) {
            const tgt = this.lookTarget();
            const pos = this.root.getPosition();
            const yawWorld = (Math.atan2(tgt.x - pos.x, tgt.z - pos.z) * 180) / Math.PI;
            const rootYaw = this.root.getEulerAngles().y;
            let rel = ((yawWorld - rootYaw + 540) % 360) - 180;
            rel = Math.max(-70, Math.min(70, rel));
            this._look = damp(this._look ?? 0, rel, 4, dt);
            turn += this._look;
        } else {
            this._look = damp(this._look ?? 0, 0, 4, dt);
            turn += this._look;
        }
        parts.head.setLocalEulerAngles(p.headTilt, turn, 0);

        // Arms.
        for (const side of ['left', 'right']) {
            const shoulder = parts.arms[side].shoulder;
            if (this.aim[side]) {
                // Point the arm (which hangs along -y) at the target, in the chest's local space.
                const target = this.aim[side]();
                _inv.copy(parts.chest.getWorldTransform()).invert();
                _inv.transformPoint(target, _local);
                _local.sub(shoulder.getLocalPosition()).normalize();
                _q.copy(fromTo(DOWN, _local));
                _cur.copy(shoulder.getLocalRotation());
                _cur.slerp(_cur, _q, 1 - Math.exp(-r * dt));
                shoulder.setLocalRotation(_cur);
                const e = _cur.getEulerAngles();
                p[side].set(e.x, e.y, e.z);
            } else {
                if (this.waving === side) {
                    t[side].set(-165, 0, (side === 'left' ? -1 : 1) * (12 + Math.sin(this._t * 9) * 22));
                }
                p[side].x = damp(p[side].x, t[side].x, r, dt);
                p[side].y = damp(p[side].y, t[side].y, r, dt);
                p[side].z = damp(p[side].z, t[side].z, r, dt);
                shoulder.setLocalEulerAngles(p[side].x, p[side].y, p[side].z);
            }
        }

        // Blinking, and closing the eyes to sleep.
        this.blinkTimer -= dt;
        let blink = 0;
        if (this.blinkTimer < 0.12) blink = 1;
        if (this.blinkTimer < 0) this.blinkTimer = 2.5 + Math.random() * 4;
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 2, dt);
        const open = 1 - Math.max(blink, this.eyesClosed) * 0.85;
        for (const e of parts.eyes) {
            const sc = e.getLocalScale();
            e.setLocalScale(sc.x, 0.034 * s * open, sc.z);
        }
    }

    destroy() {
        this.root.destroy();
    }
}

/**
 * The newborn: swaddled in a signature colour, a round head, one tiny hand that reaches out.
 * Built lying along its local x axis so it sits across a parent's arms.
 */
export function createNewborn(app, { skin = PALETTE.skin[0], hair = PALETTE.childHair, swaddle = PALETTE.childSignature } = {}) {
    const root = new Entity('newborn');
    app.root.addChild(root);
    const body = node(root, 'body');
    const fold = new Color(Math.min(1, swaddle.r + 0.05), Math.min(1, swaddle.g + 0.05), Math.min(1, swaddle.b + 0.2));
    const wrap = texMat(swaddle, 'weave', [4, 3], { gloss: 0.1 });
    prim(body, 'capsule', { name: 'swaddle', rot: [0, 0, 90], scale: [0.2, 0.19, 0.18], material: wrap });
    prim(body, 'sphere', { name: 'swaddle-fold', pos: [0.06, 0.04, 0.02], scale: [0.16, 0.1, 0.15], material: texMat(fold, 'weave', [3, 2], { gloss: 0.1 }) });
    const head = node(body, 'head', [-0.2, 0.04, 0]);
    prim(head, 'sphere', { name: 'face', scale: [0.15, 0.15, 0.15], color: skin });
    prim(head, 'sphere', { name: 'hair', pos: [-0.03, 0.035, -0.035], scale: [0.11, 0.08, 0.1], material: mat(hair, { gloss: 0.35 }) });
    // The swaddle's hood, round the back of the head so the face peeks out.
    prim(head, 'sphere', { name: 'hood', pos: [-0.03, 0.012, -0.045], scale: [0.185, 0.18, 0.16], material: wrap });
    const eyes = [-1, 1].map(() => prim(head, 'sphere', { name: 'eye', scale: [0.014, 0.018, 0.012], color: EYE, shadows: false }));
    eyes[0].setLocalPosition(0.035, 0.01, 0.065);
    eyes[1].setLocalPosition(-0.01, 0.01, 0.07);

    // The hand that grabs a finger. Its pivot sits at the shoulder under the swaddle.
    const shoulder = node(body, 'shoulder', [-0.08, 0.05, 0.06]);
    const arm = node(shoulder, 'arm');
    prim(arm, 'capsule', { pos: [0, 0.08, 0], scale: [0.05, 0.085, 0.05], color: swaddle });
    const hand = node(arm, 'hand', [0, 0.17, 0]);
    const handMesh = prim(hand, 'sphere', { scale: [0.06, 0.06, 0.06], color: skin });

    return new Newborn(root, { body, head, eyes, shoulder, arm, hand, handMesh });
}

export class Newborn {
    constructor(root, parts) {
        this.root = root;
        this.parts = parts;
        this.reach = 0; // 0 tucked in, 1 reaching
        this.reachTarget = 0;
        this.grip = 0; // 0 open hand, 1 holding a finger
        this.gripTarget = 0;
        this.restless = 0.6; // wriggling before they settle
        this.restlessTarget = 0.6;
        this.eyesClosed = 0;
        this.eyesClosedTarget = 0;
        this.reachTo = null; // a function returning the world position the hand reaches for
        this.t = Math.random() * 10;
    }

    update(dt) {
        this.t += dt;
        this.reach = damp(this.reach, this.reachTarget, 5, dt);
        this.grip = damp(this.grip, this.gripTarget, 8, dt);
        this.restless = damp(this.restless, this.restlessTarget, 1.5, dt);
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 1.2, dt);

        const w = this.restless;
        this.parts.body.setLocalEulerAngles(Math.sin(this.t * 2.3) * 6 * w, 0, Math.sin(this.t * 1.7) * 4 * w);
        this.parts.head.setLocalEulerAngles(0, Math.sin(this.t * 1.3) * 12 * w, Math.sin(this.t * 0.9) * 6 * w);
        const wave = Math.sin(this.t * 6) * 14 * w * this.reach * (1 - this.grip);
        // Tucked: the arm lies along the swaddle. Reaching: it points at the target.
        _q.setFromEulerAngles(0, 0, 80);
        if (this.reachTo) {
            _inv.copy(this.parts.shoulder.getWorldTransform()).invert();
            _inv.transformPoint(this.reachTo(), _local);
            _local.normalize();
            _cur.copy(fromTo(UP, _local));
            _q.slerp(_q, _cur, this.reach);
        }
        _cur.setFromEulerAngles(wave, 0, wave * 0.5);
        _q.mul(_cur);
        this.parts.arm.setLocalRotation(_q);
        const g = 1 - this.grip * 0.3;
        this.parts.handMesh.setLocalScale(0.06 * g, 0.06, 0.06 * g);

        const open = 1 - this.eyesClosed * 0.9;
        for (const e of this.parts.eyes) e.setLocalScale(0.014, 0.018 * open, 0.012);
    }

    destroy() {
        this.root.destroy();
    }
}

export { lerp };
