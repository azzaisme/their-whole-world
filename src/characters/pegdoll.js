// Peg-doll characters built from simple shapes. Readable through silhouette and posture,
// faces at most two dots. Age is scale and proportion; signature colour and hair shape stay for life.
// Every motion is a scripted tween on these pivots: no animation files.
// The wooden people (people.js) are posed on the same pivots; a peg doll only stands in if a
// figure's file fails to load, painted the same way (woodperson.js paint): matte toy paint over
// the wood, natural skin, painted eye dots.

import { Entity, Color, Vec3, Quat, Mat4, MeshInstance } from 'playcanvas';
import { prim, node, mat } from '../world/build.js';
import { lathe, shape, facetSphere } from './shapes.js';
import { woodHeadMaterial } from './woodhead.js';
import { PALETTE, LOOK } from '../look.js';
import { damp, lerp } from '../util.js';
import { buildPerson, hasPerson } from './people.js';
import { torus, paint, paintMat } from './woodperson.js';
import { addContact } from './contact.js';
import { lathe as carveLathe, carved, woodMat, fine, toMesh } from '../world/carve.js';

const GREY = new Color(0.8, 0.79, 0.77);
const SOLE = new Color(0.86, 0.82, 0.75);
const SOLE_SHOE = new Color(0.5, 0.4, 0.32);
const BUTTON = new Color(0.45, 0.3, 0.2);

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
    // An arm is two halves meeting at a knitted elbow; each is unit length and scaled to half the arm.
    upperArm: [[0, 0.12], [0.04, 0.1], [0.058, 0.0], [0.055, -0.5], [0.052, -1.0], [0, -1.06]],
    forearm: [[0, 0.06], [0.05, 0.04], [0.051, 0.0], [0.046, -0.6], [0.05, -0.72], [0.047, -0.8], [0, -0.8]],
    neck: [[0, 0], [0.045, 0], [0.042, 0.06], [0.044, 0.1], [0, 0.1]],
    shoe: [[0, -0.04], [0.035, -0.04], [0.05, -0.025], [0.05, 0.0], [0.03, 0.025], [0, 0.03]],
    // A lock of hair: round at the root, tapering to a soft point. Unit length along +y, unit width.
    lock: [[0, -0.1], [0.28, -0.07], [0.45, 0.08], [0.5, 0.26], [0.42, 0.5], [0.25, 0.76], [0.08, 0.95], [0, 1]]
};

// The primitive capsule's shape (2 tall, 1 across) as a lathe profile, for the faceted stand-in.
const CAPSULE = [[0, -1], [0.3, -0.92], [0.45, -0.75], [0.5, -0.5], [0.5, 0.5], [0.45, 0.75], [0.3, 0.92], [0, 1]];

/**
 * A ball for the peg doll (as prim's sphere, 1 across), dense and lit in carved facets about the
 * people's size (LOOK.figure.facet). Small balls cast no shadow, as with prim.
 */
function ball(parent, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], material = null, color = null, shadows = 'auto', name = 'sphere' } = {}) {
    const big = Math.max(...scale.map(Math.abs));
    const f = Math.max(0.04, Math.min(0.3, Math.round(((LOOK.figure.facet * 0.9) / Math.max(big, 1e-3)) * 50) / 50));
    const casts = shadows === 'auto' ? big >= LOOK.shadowMinSize : !!shadows;
    return shape(parent, facetSphere(carved.device, f), material ?? mat(color), { pos, rot, scale, shadows: casts, name });
}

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

/** Clothes: the person's colour in matte toy paint over the wood, as on the wooden people. */
function knit(color) {
    return paintMat(paint(color));
}
/** Skin, hands and the hair bun: painted like the wooden people's (LOOK.figure). */
const skinPaint = c => paintMat(paint(c, LOOK.figure.skinPaint), { gloss: LOOK.figure.skinGloss, key: 'figure-skin' });
const hairPaint = c => paintMat(paint(c, LOOK.figure.hairPaint), { gloss: LOOK.figure.hairGloss, key: 'figure-hair' });

/** A cached mesh is shared by every figure: hold a reference so destroying one figure can't free it. */
function keep(mesh) {
    mesh.incRefCount();
    return mesh;
}

let _snood = null;
/** A fat unit ring for the scarf: ring radius 1, tube 0.5. */
function snoodMesh(device) {
    return (_snood ??= keep(toMesh(device, torus(1, 0.5, { sides: 56, tube: 20, rough: 0 }), { facet: 0.15 })));
}

let _torus = null;
/** A unit ring for collars, cuffs, hems and the scarf: ring radius 1, tube 0.12, lying flat. */
function ringMesh(device) {
    return (_torus ??= keep(toMesh(device, torus(1, 0.12, { sides: 56, tube: 12, rough: 0 }), { facet: [0.15, 0.5, 0.15] })));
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
    if (hasPerson(o.model)) {
        // A detailed person (tools/people), posed on the same pivots as the peg doll.
        const parts = buildPerson(app, o);
        if (parts) {
            const s = o.height / 1.15;
            o.hair ??= parts.person.mats.hair?.[0]?.diffuse.clone() ?? new Color(0.3, 0.2, 0.12);
            return new Figure(parts.root, { ...parts, scale: s, opts: o, device: d });
        }
    }
    // Dense and lit in carved facets (LOOK.figure.facet); limbs are built at unit length, so their
    // facets are longer in that measure.
    const unitLong = ['thigh', 'shin', 'upperArm', 'forearm', 'lock'];
    const F = LOOK.figure.facet;
    const L = name => lathe(d, `figure-${name}`, PROFILES[name], { sz: name === 'jumper' || name === 'hips' ? 0.74 : 1, facet: unitLong.includes(name) ? [F, F * 5, F] : F });
    const s = o.height / 1.15; // proportions are tuned at adult height 1.15
    const hs = o.headScale;
    // Children have short legs and big heads; grown-ups have long legs and smaller heads.
    const legLen = (0.36 * s) / (hs > 1 ? Math.sqrt(hs) : hs);
    const armLen = 0.42 * s * (hs < 1 ? 1.05 : 1);
    const topM = knit(o.top), bottomM = knit(o.bottom);
    const ribM = knit(shade(o.top, 0.82));
    const skinM = skinPaint(o.skin);
    const shoeM = paintMat(paint(LOOK.figure.shoe), { gloss: LOOK.figure.shoeGloss, key: 'figure-shoe' });
    const soleM = knit(SOLE_SHOE);

    const root = new Entity(o.name);
    app.root.addChild(root);

    // body: bobs, sways and pitches (crawling, reclining). The root only moves and turns.
    const body = node(root, 'body');
    const hips = node(body, 'hips', [0, legLen, 0]);
    shape(hips, L('hips'), bottomM, { name: 'pelvis', scale: [s, s, s] });

    // Legs: two of them, each a thigh and a shin, bending at the knee to sit, kneel and stride.
    // legPivot turns both together (sitting); each leg also swings on its own hip (walking).
    const legPivot = node(hips, 'legs');
    const legs = [], knees = [], ankles = [];
    for (const side of [1, -1]) {
        const leg = node(legPivot, side > 0 ? 'leg-left' : 'leg-right', [side * 0.07 * s, 0, 0]);
        shape(leg, L('thigh'), bottomM, { name: 'thigh', scale: [s, legLen * 0.5, s] });
        const knee = node(leg, 'knee', [0, -legLen * 0.5, 0]);
        // A round knee covers the join, so a bent leg never shows the flat ends of its two halves.
        ball(knee, { name: 'kneecap', scale: [0.12 * s, 0.12 * s, 0.12 * s], material: bottomM });
        shape(knee, L('shin'), bottomM, { name: 'shin', scale: [s, legLen * 0.47, s] });
        ring(knee, d, bottomM, { name: 'turn-up', pos: [0, -legLen * 0.44, 0], radius: 0.052 * s, tube: 0.012 * s });
        // A rounded shoe on a pale sole, toes forward.
        // The shoe turns at an ankle, so a kneeling foot lies flat behind instead of digging in.
        const ankle = node(knee, 'ankle', [0, -legLen * 0.47, 0]);
        shape(ankle, L('shoe'), shoeM, { name: 'shoe', pos: [0, 0, 0.03 * s], scale: [s * 1.25, s, s * 2.0] });
        shape(ankle, L('shoe'), soleM, { name: 'sole', pos: [0, -0.03 * s, 0.03 * s], scale: [s * 1.28, s * 0.28, s * 2.04] });
        legs.push(leg);
        knees.push(knee);
        ankles.push(ankle);
    }

    const chest = node(hips, 'chest', [0, 0.02 * s, 0]);
    shape(chest, L('jumper'), topM, { name: 'torso', scale: [s, s, s] });
    // Ribbed hem and collar: the line that makes it a knitted jumper and not a tube.
    ring(chest, d, ribM, { name: 'hem', pos: [0, 0.07 * s, 0], radius: 0.148 * s, tube: 0.02 * s, sz: 0.74 });
    if (o.stripe) shape(chest, band(d, 'jumper', 0.245, 0.3, 1.012), knit(o.stripe), { name: 'stripe', scale: [s, s, s] });
    buildGarment(chest, d, o, s, ribM, skinM);

    const neck = node(chest, 'neck', [0, 0.47 * s, 0]);
    shape(neck, L('neck'), skinM, { name: 'neck-skin', pos: [0, -0.04 * s, 0], scale: [s, s * hs, s] });
    const head = node(neck, 'head', [0, 0.13 * s * hs, 0]);
    head.setLocalScale(hs, hs, hs);
    // A turned wooden bead, painted: skin, the hair and soft cheeks.
    const face = ball(head, { name: 'face', scale: [0.26 * s, 0.26 * s, 0.26 * s], material: woodHeadMaterial(d, { skin: o.skin, hair: o.hair, style: o.hairStyle }) });
    // Two painted dots, as on the wooden people: a soft dark brown, a little gloss. (Discs, so they can still blink.)
    const eyeM = paintMat(LOOK.figure.eyes, { gloss: LOOK.figure.eyeGloss, key: 'figure-eyes' });
    const eyes = [-1, 1].map(side => prim(head, 'sphere', { name: 'eye', pos: [side * LOOK.face.eyeApart * s, LOOK.face.eyeHeight * s, 0.1195 * s], rot: [5, side * 21, 0], scale: [0.026 * s, 0.034 * s, 0.01 * s], material: eyeM, shadows: false }));
    // Only a bun or an updo stands proud of the bead: a second little bead, painted the hair colour.
    const hair = [];
    if (o.hairStyle === 'bun' || o.hairStyle === 'updo') hair.push(ball(head, { name: 'bun', pos: [0, (o.hairStyle === 'bun' ? 0.02 : 0.1) * s, -0.1 * s], scale: [0.115 * s, 0.11 * s, 0.115 * s], material: hairPaint(o.hair) }));

        if (o.scarf) {
        // A chunky knitted snood resting on the shoulders: big enough to read from the camera.
        const scarfM = knit(o.scarf);
        const e = new Entity('scarf');
        e.addComponent('render', { meshInstances: [new MeshInstance(snoodMesh(d), scarfM)], castShadows: true, receiveShadows: true });
        e.setLocalPosition(0, -0.035 * s, 0.004 * s);
        e.setLocalEulerAngles(-6, 0, 0);
        e.setLocalScale(0.074 * s, 0.085 * s, 0.07 * s);
        neck.addChild(e);
    }

    // Arms: a pivot at each shoulder, the arm hangs down -y and bends at the elbow (the forearm
    // swings forward), a wooden bead for a hand at its end.
    const arms = {};
    const half = armLen * 0.5;
    for (const side of ['left', 'right']) {
        const sx = side === 'left' ? 1 : -1;
        const shoulder = node(chest, `shoulder-${side}`, [sx * 0.172 * s, 0.4 * s, 0]);
        shape(shoulder, L('upperArm'), topM, { name: 'arm', scale: [s, half, s] });
        const elbow = node(shoulder, 'elbow', [0, -half, 0]);
        ball(elbow, { name: 'elbow-knit', scale: [0.104 * s, 0.104 * s, 0.104 * s], material: topM });
        shape(elbow, L('forearm'), topM, { name: 'forearm', scale: [s, half, s] });
        ring(elbow, d, ribM, { name: 'cuff', pos: [0, -half * 0.72, 0], radius: 0.047 * s, tube: 0.011 * s });
        const hand = node(elbow, 'hand', [0, -half, 0]);
        ball(hand, { name: 'bead', pos: [0, -0.01 * s, 0], scale: [0.074 * s, 0.074 * s, 0.074 * s], material: skinM });
        arms[side] = { shoulder, elbow, hand, upper: half, lower: half, length: armLen, side: sx };
    }

    return new Figure(root, { body, hips, legPivot, legs, knees, ankles, knee: knees[0], chest, neck, head, face, eyes, hair, arms, scale: s, legLen, opts: o, device: d });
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
        if (!o.scarf) ball(chest, { name: 'hood', pos: [0, 0.45 * s, -0.075 * s], rot: [20, 0, 0], scale: [0.21 * s, 0.11 * s, 0.11 * s], material: knit(o.top) });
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

const DOWN = new Vec3(0, -1, 0);
const UP = new Vec3(0, 1, 0);
const _inv = new Mat4(), _local = new Vec3(), _q = new Quat(), _q2 = new Quat(), _cur = new Quat(), _axis = new Vec3();
const _dir = new Vec3(), _pole = new Vec3(), _tmp = new Vec3(), _up = new Vec3(), _fwd = new Vec3(), _xAx = new Vec3(), _yAx = new Vec3(), _m = new Mat4();
const clamp = v => Math.max(-1, Math.min(1, v));
/** A relaxed arm is never ruler-straight. */
const REST_BEND = 10;

/** The shortest rotation taking unit vector a onto unit vector b. */
function fromTo(a, b) {
    const d = Math.min(1, Math.max(-1, a.dot(b)));
    _axis.cross(a, b);
    if (_axis.lengthSq() < 1e-8) _axis.set(1, 0, 0);
    _axis.normalize();
    return new Quat().setFromAxisAngle(_axis, (Math.acos(d) * 180) / Math.PI);
}

const POSE_KEYS = ['lean', 'sway', 'headTilt', 'headRoll', 'headTurn', 'bob', 'sit', 'seatHeight', 'pitch', 'kneel', 'stride', 'legsOut'];

/**
 * Pose control. Arm poses are Euler angles at the shoulder (x = forward swing, negative is forward;
 * z = sideways). Poses blend toward targets every frame, so a moment can say "put your hand here"
 * and it eases there.
 */
export class Figure {
    constructor(root, parts) {
        this.root = root;
        this.parts = parts;
        addContact(root, parts.ankles, parts.opts?.height ?? 1, parts.ankleY); // soft contact shadows under the feet
        this.pose = {
            left: new Vec3(0, 0, 4),
            right: new Vec3(0, 0, -4),
            lean: 0, // forward lean of the chest, degrees
            sway: 0, // side to side, degrees
            headTilt: 0, // nod down (+)
            headRoll: 0, // rest the head toward the figure's own left (+), like sway
            headTurn: 0, // turn left (+)
            bob: 0, // vertical offset
            sit: 0, // 0 standing .. 1 seated on seatHeight
            seatHeight: 0.45,
            pitch: 0, // whole-body tilt forward (+) or back (-), for crawling and reclining
            kneel: 0, // 0 .. 1 knees bent under (crawling)
            stride: 0, // walking: the left leg swings forward (-) and back (+), the right leg opposite
            legsOut: 0 // seated with straight legs (a small child on a sofa), 0 .. 1
        };
        // Elbow bend in degrees (0 straight; the forearm swings forward).
        this.pose.bend = { left: REST_BEND, right: REST_BEND };
        this.target = {
            left: this.pose.left.clone(),
            right: this.pose.right.clone(),
            bend: { left: REST_BEND, right: REST_BEND }
        };
        for (const k of POSE_KEYS) this.target[k] = this.pose[k];
        this.rate = 6;
        this.blinkTimer = 2 + Math.random() * 3;
        this.eyesClosed = 0;
        this.eyesClosedTarget = 0;
        this.aim = { left: null, right: null }; // functions returning world positions a hand reaches for
        this.handTurn = { left: null, right: null }; // wrist turns (degrees) while reaching
        this.aimPole = { left: null, right: null };
        this.aimRate = { left: null, right: null };
        this.waving = null; // 'left' | 'right' | null
        this.lookTarget = null; // function returning a world position the head turns toward
        this.feet = null; // [left, right] functions returning world positions the feet rest on (pedals)
        this._t = Math.random() * 10;
        this._hairColor = parts.opts.hair.clone();
        this._batchParts();
    }

    /**
     * Draw the figure's parts in a few calls: parts that share a material are merged into one
     * dynamic batch, whose pieces still follow their own pivots. Props put in a hand later are
     * not part of it. A material swap (setGrey) rebuilds the batch.
     */
    _batchParts() {
        const app = this.root._app;
        if (!LOOK.characters?.batch || !app?.batcher) return;
        Figure._count = (Figure._count ?? 0) + 1;
        this._batch = app.batcher.addGroup(`figure-${Figure._count}`, true, 4);
        this._app = app;
        this.root.forEach(e => {
            if (e.render && !e.render.meshInstances.some(mi => mi.skinInstance)) e.render.batchGroupId = this._batch.id;
        });
    }

    get scale() {
        return this.parts.scale;
    }

    setArm(side, x, z = side === 'left' ? 4 : -4, y = 0, bend = REST_BEND) {
        this.target[side].set(x, y, z);
        this.target.bend[side] = bend;
        this.aim[side] = null;
    }

    armsDown() {
        this.setArm('left', 0, 4);
        this.setArm('right', 0, -4);
    }

    /** Reach a hand toward a world position (a function returning Vec3), or null to go back to the pose. */
    reachFor(side, getTarget, { tight = false, turn = null, pole = null } = {}) {
        this.aim[side] = getTarget;
        // Where the elbow goes (shoulder space, x outward): by default down, back and out.
        this.aimPole[side] = getTarget ? pole : null;
        this.handTurn[side] = getTarget ? turn : null;
        // A tight reach keeps the hand on a moving thing (a block being carried) instead of trailing it.
        this.aimRate[side] = tight ? 24 : null;
    }

    /** Both arms forward and in: a hug. */
    hugPose() {
        this.setArm('left', -72, -34, 0, 62);
        this.setArm('right', -72, 34, 0, 62);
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
        this.feet = null;
        this.target.sit = 0;
        this.target.legsOut = 0;
        this.target.pitch = 0;
        this.target.kneel = 0;
        this.target.lean = 0;
        this.target.headTilt = 0;
    }

    sitPose(seatHeight = 0.45, { legsOut = 0 } = {}) {
        this.target.sit = 1;
        this.target.legsOut = legsOut;
        this.target.seatHeight = seatHeight;
        this.target.pitch = 0;
        this.target.kneel = 0;
    }

    crawlPose() {
        this.target.sit = 0;
        this.target.kneel = 1;
        this.target.pitch = 62;
        // Hands flat on the floor under the shoulders: the body pitches forward, the arms swing
        // forward by the same amount to point straight down.
        this.setArm('left', -60, 6, 0, 4);
        this.setArm('right', -60, -6, 0, 4);
        this.target.headTilt = -45;
    }

    /** Grey the hair: 0 none, 1 white. The parent ages through this, a slight stoop and a slower walk. */
    setGrey(amount) {
        const k = Math.round(amount * 20) / 20; // a few shades, so the painted heads are shared
        const c = new Color().lerp(this._hairColor, GREY, k);
        const p = this.parts;
        if (p.person?.tintHair) {
            p.person.tintHair(c);
            this.markDirty();
            return;
        }
        if (p.person) {
            for (const m of p.person.mats.hair ?? []) {
                m.diffuse.copy(c);
                m.update();
            }
            return;
        }
        p.face.render.meshInstances[0].material = woodHeadMaterial(p.device, { skin: p.opts.skin, hair: c, style: p.opts.hairStyle });
        for (const h of p.hair) h.render.meshInstances[0].material = hairPaint(c);
        if (this._batch) this._app.batcher.markGroupDirty(this._batch.id);
    }

    /** A detailed person grows old: 0 as baked, 1 at the bake's old age. Peg dolls ignore it. */
    setAge(amount) {
        this.parts.person?.setAge(amount);
    }

    /** After showing or hiding parts, so the figure's batch is rebuilt. */
    markDirty() {
        if (this._batch) this._app.batcher.markGroupDirty(this._batch.id);
    }

    snap() {
        this.update(10);
    }

    update(dt) {
        if (!this.root.parent) return; // removed from the scene: nothing left to pose
        this._t += dt;
        const p = this.pose, t = this.target, r = this.rate;
        const parts = this.parts;
        const s = parts.scale;

        for (const k of POSE_KEYS) p[k] = damp(p[k], t[k], r, dt);

        // Body: seat it, kneel it, pitch it.
        const standHip = parts.legLen;
        const sitDrop = (p.seatHeight - standHip) * p.sit;
        const kneelDrop = -(parts.thigh ?? parts.legLen * 0.5) * p.kneel;
        // The walk (Actor.animate) sets the legs, knees and hip height each frame, undamped.
        const gait = this.gait && p.sit < 0.5 && p.kneel < 0.5 ? this.gait : null;
        parts.body.setLocalPosition(0, p.bob + (gait ? gait.bob : 0) + sitDrop + kneelDrop, 0);
        parts.body.setLocalEulerAngles(0, 0, p.sway);
        parts.hips.setLocalEulerAngles(p.pitch, 0, 0);
        // Legs: forward at the hip to sit; under the body to kneel; flat along a bed when reclined.
        const recline = Math.min(1, Math.max(0, -p.pitch / 40));
        // Feet to the floor: on a seat a little above the knee the thighs tip down (up to 40
        // degrees) and the knees open as much, so the soles reach the floor instead of hanging.
        const thighLen = parts.thigh ?? parts.legLen * 0.5;
        const gap = p.seatHeight - (parts.legLen - thighLen);
        const drop = gap > 0 ? (Math.asin(Math.min(0.643, gap / thighLen)) * 180) / Math.PI * p.sit * (1 - recline) * (1 - p.legsOut) : 0;
        parts.legPivot.setLocalEulerAngles(p.sit * (-88 - Math.min(0, p.pitch)) + drop - p.kneel * p.pitch, 0, 0);
        // legsOut: a small child on a grown-up seat, legs straight out along the cushion.
        const bend = 88 * p.sit * (1 - recline) * (1 - p.legsOut) - drop + 90 * p.kneel;
        const swing = p.stride * (1 - p.sit) * (1 - p.kneel);
        for (let i = 0; i < 2; i++) {
            if (gait) {
                // Swinging through, the knee bends and the thigh comes forward a little more, so
                // the foot clears the floor; the ankle stays flat.
                const l = gait.lift[i];
                parts.legs[i].setLocalEulerAngles(gait.a[i] - l * 0.35, 0, 0);
                parts.knees[i].setLocalEulerAngles(bend + l, 0, 0);
                parts.ankles[i].setLocalEulerAngles(-l * 0.3, 0, 0);
                continue;
            }
            const a = i === 0 ? swing : -swing;
            parts.legs[i].setLocalEulerAngles(a, 0, 0);
            // The leg behind bends at the knee, so the foot lifts as it comes through.
            parts.knees[i].setLocalEulerAngles(bend + Math.max(0, a) * 0.9, 0, 0);
            // Kneeling, the toes point back along the floor.
            parts.ankles[i].setLocalEulerAngles(85 * p.kneel, 0, 0);
        }
        if (this.feet) this._placeFeet();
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
        // A carved person turns their head partly from the base of the neck, so the skin at the
        // nape is not wrung by the whole turn (tools/people/jointaudit.py).
        const neckShare = parts.person ? LOOK.people.neckTurn : 0;
        if (neckShare) parts.neck.setLocalEulerAngles(0, turn * neckShare, 0);
        parts.head.setLocalEulerAngles(p.headTilt, turn * (1 - neckShare), p.headRoll);

        // Arms.
        for (const side of ['left', 'right']) {
            const arm = parts.arms[side];
            const shoulder = arm.shoulder;
            if (this.aim[side]) {
                // Two-bone reach: the hand goes to the target, the elbow drops down, back and out.
                _inv.copy(shoulder.parent.getWorldTransform()).invert();
                _inv.transformPoint(this.aim[side](), _local);
                _dir.copy(_local).sub(shoulder.getLocalPosition());
                const a = arm.upper, b = arm.lower;
                const dist = Math.max(1e-4, _dir.length());
                const reach = Math.min(dist, a + b - 1e-4);
                const cosB = clamp((a * a + b * b - reach * reach) / (2 * a * b));
                const cosA = clamp((a * a + reach * reach - b * b) / (2 * a * reach));
                const bend = 180 - (Math.acos(cosB) * 180) / Math.PI;
                const alpha = Math.acos(cosA);
                _dir.mulScalar(1 / dist);
                const pl = this.aimPole[side];
                if (pl) _pole.set(arm.side * pl[0], pl[1], pl[2]);
                else _pole.set(arm.side * 0.45, -1, -0.5);
                _pole.sub(_tmp.copy(_dir).mulScalar(_pole.dot(_dir)));
                if (_pole.lengthSq() < 1e-6) _pole.set(0, 0, -1);
                _pole.normalize();
                // Upper arm direction, and the side its forearm bends toward (both in the arm's plane).
                _up.copy(_dir).mulScalar(Math.cos(alpha)).add(_tmp.copy(_pole).mulScalar(Math.sin(alpha)));
                _fwd.copy(_dir).mulScalar(Math.sin(alpha)).sub(_tmp.copy(_pole).mulScalar(Math.cos(alpha)));
                // The upper arm's local -y runs along _up, its +z toward _fwd.
                _yAx.copy(_up).mulScalar(-1);
                _xAx.cross(_yAx, _fwd);
                const m = _m.data;
                m[0] = _xAx.x; m[1] = _xAx.y; m[2] = _xAx.z; m[3] = 0;
                m[4] = _yAx.x; m[5] = _yAx.y; m[6] = _yAx.z; m[7] = 0;
                m[8] = _fwd.x; m[9] = _fwd.y; m[10] = _fwd.z; m[11] = 0;
                m[12] = 0; m[13] = 0; m[14] = 0; m[15] = 1;
                _q.setFromMat4(_m);
                // No more than a natural roll of the upper arm about its own length: past that the
                // elbow plane would flip and wring the shoulder (tools/people/jointaudit.py).
                // Swing-twist about the bone's own axis (y): keep the swing, clamp the twist.
                const tw = Math.atan2(_q.y, _q.w) * 2, lim = (LOOK.people.armTwist * Math.PI) / 180;
                const wrap = Math.atan2(Math.sin(tw), Math.cos(tw));
                if (Math.abs(wrap) > lim) {
                    _q2.set(0, Math.sin(wrap / 2), 0, Math.cos(wrap / 2)).invert(); // the twist, undone
                    _cur.set(0, Math.sin((Math.sign(wrap) * lim) / 2), 0, Math.cos((Math.sign(wrap) * lim) / 2)); // as far as it goes
                    _q.mul(_q2).mul(_cur);
                }
                _cur.copy(shoulder.getLocalRotation());
                const ar = this.aimRate[side] ?? r;
                _cur.slerp(_cur, _q, 1 - Math.exp(-ar * dt));
                shoulder.setLocalRotation(_cur);
                const e = _cur.getEulerAngles();
                p[side].set(e.x, e.y, e.z);
                p.bend[side] = damp(p.bend[side], bend, ar, dt);
                t.bend[side] = REST_BEND;
            } else {
                if (this.waving === side) {
                    t[side].set(LOOK.people.waveRaise, 0, (side === 'left' ? -1 : 1) * (12 + Math.sin(this._t * 9) * 22));
                    t.bend[side] = 28 + Math.sin(this._t * 9 + 0.8) * 16;
                }
                p[side].x = damp(p[side].x, t[side].x, r, dt);
                p[side].y = damp(p[side].y, t[side].y, r, dt);
                p[side].z = damp(p[side].z, t[side].z, r, dt);
                shoulder.setLocalEulerAngles(p[side].x, p[side].y, p[side].z);
                p.bend[side] = damp(p.bend[side], t.bend[side], r, dt);
            }
            arm.elbow.setLocalEulerAngles(-p.bend[side], 0, 0);
            // The wrist's turn, eased (a hand offered palm down, a finger to a newborn).
            const ht = this.handTurn[side];
            const hp = (p.hand ??= { left: [0, 0, 0], right: [0, 0, 0] })[side];
            for (let i = 0; i < 3; i++) hp[i] = damp(hp[i], ht ? ht[i] : 0, r, dt);
            arm.hand.setLocalEulerAngles(hp[0], hp[1], hp[2]);
        }

        // Blinking, and closing the eyes to sleep.
        this.blinkTimer -= dt;
        let blink = 0;
        if (this.blinkTimer < 0.12) blink = 1;
        if (this.blinkTimer < 0) this.blinkTimer = 2.5 + Math.random() * 4;
        this.eyesClosed = damp(this.eyesClosed, this.eyesClosedTarget, 2, dt);
        const open = 1 - Math.max(blink, this.eyesClosed) * 0.85;
        if (parts.person) {
            const w = Math.min(1, Math.max(blink, this.eyesClosed));
            for (const [mi, i] of parts.person.morphs.blink ?? []) mi.setWeight(i, w);
        }
        for (const e of parts.eyes) {
            const sc = e.getLocalScale();
            e.setLocalScale(sc.x, 0.034 * s * open, sc.z);
        }
    }

    /** Two-bone legs, in the leg's own swing plane: the thigh swings forward, the knee bends back. */
    _placeFeet() {
        const parts = this.parts;
        const a = parts.thigh ?? parts.legLen * 0.5, b = parts.shin ?? parts.legLen * 0.47;
        for (let i = 0; i < 2; i++) {
            // In the space the leg swings in (its socket, for a detailed person).
            _inv.copy(parts.legs[i].parent.getWorldTransform()).invert();
            _inv.transformPoint(this.feet[i](), _local);
            _local.sub(parts.legs[i].getLocalPosition());
            // The leg rolls out or in a little so its plane passes through the foot's target (a
            // pedal sits outside or inside the hip), then bends in that plane.
            const roll = Math.max(-0.45, Math.min(0.45, Math.atan2(_local.x, -_local.y)));
            const down = -Math.hypot(_local.x, _local.y);
            const dist = Math.max(1e-4, Math.hypot(down, _local.z));
            const reach = Math.min(dist, a + b - 1e-4);
            const phi = Math.atan2(_local.z, -down); // forward of straight down
            const alpha = Math.acos(clamp((a * a + reach * reach - b * b) / (2 * a * reach)));
            const beta = Math.PI - Math.acos(clamp((a * a + b * b - reach * reach) / (2 * a * b)));
            _q.setFromAxisAngle(Vec3.BACK, (roll * 180) / Math.PI); // about +z: + moves the foot to +x
            _q2.setFromAxisAngle(Vec3.RIGHT, (-(phi + alpha) * 180) / Math.PI);
            parts.legs[i].setLocalRotation(_q.mul(_q2));
            parts.knees[i].setLocalEulerAngles((beta * 180) / Math.PI, 0, 0);
        }
    }

    destroy() {
        this.root.destroy();
        if (this._batch) this._app.batcher.removeGroup(this._batch.id);
        this._batch = null;
    }
}

/**
 * The newborn: swaddled in a signature colour, a round head, one tiny hand that reaches out.
 * Built lying along its local x axis so it sits across a parent's arms.
 */
export function createNewborn(app, { skin = PALETTE.skin[0], hair = PALETTE.childHair, swaddle = PALETTE.childSignature, model = null } = {}) {
    const root = new Entity('newborn');
    app.root.addChild(root);
    const body = node(root, 'body');
    const N = LOOK.newborn;
    const fold = new Color(Math.min(1, swaddle.r + 0.05), Math.min(1, swaddle.g + 0.05), Math.min(1, swaddle.b + 0.2));
    const wrap = knit(swaddle);
    // The blanket is a soft pale tint of the signature colour; the hood keeps the full colour, so
    // the face reads against it and the baby is not one bright lump in the warm light.
    const pale = new Color().lerp(swaddle, N.blanket, N.pale);
    const blanket = knit(pale);
    // A newborn's hair is a soft wisp, most of the way to their skin: the whole little head reads
    // as a face in the hood, with bigger painted eyes for its size.
    const wisp = new Color().lerp(hair, skin, N.wisp);
    const P = hasPerson(model) ? buildPerson(app, { model, height: N.length, name: 'newborn-body', skin, hair: wisp, hairStyle: 'baby', top: swaddle, bottom: swaddle, eyeScale: N.eyeScale }) : null;
    let wrapCarved = null;
    if (P) {
        // A soft bundle, fuller at the chest and narrowing to the feet, wrapped: one corner
        // across the chest and the bottom turned up, each a little proud of the blanket under it.
        // Carved and painted like the people: pale, a little toward the signature colour.
        body.setLocalScale(N.scale, N.scale, N.scale);
        const F = LOOK.figure;
        const tone = c => new Color().lerp(paint(c), F.blanketWhite, F.blanketPale);
        const blanketW = paintMat(tone(pale));
        const flapW = paintMat(tone(new Color().lerp(pale, swaddle, N.flapTint)));
        // Dense and round, lit in small carved facets like the people's (LOOK.figure.facet).
        const ts = { texSize: 0.3, grain: 'x', facet: F.facet * N.facet };
        carved(body, carveLathe(fine(N.bundle, 4), { sides: 48, sz: N.bundleDepth, rough: 0.0005, seed: 3, adapt: false }), blanketW, { ...ts, rot: [0, 0, 90], name: 'swaddle' });
        carved(body, carveLathe(fine(N.wrap, 4), { sides: 48, sz: N.bundleDepth, rough: 0.0005, seed: 4, adapt: false, cap: false }), flapW, { ...ts, rot: [0, 0, 90 + N.wrapTilt], name: 'swaddle-wrap' });
        carved(body, carveLathe(fine(N.foot, 4), { sides: 48, sz: N.bundleDepth, rough: 0.0005, seed: 5, adapt: false, cap: false }), flapW, { ...ts, rot: [0, 0, 90], name: 'swaddle-foot' });
        wrapCarved = flapW;
    } else {
        shape(body, lathe(app.graphicsDevice, 'capsule', CAPSULE, { facet: 0.12 }), blanket, { name: 'swaddle', rot: [0, 0, 90], scale: [0.2, 0.19, 0.18] });
        ball(body, { name: 'swaddle-fold', pos: [0.06, 0.04, 0.02], scale: [0.16, 0.1, 0.15], material: knit(fold) });
    }

    // The detailed baby (tools/people), lying in the swaddle along -x, face up out of it: the
    // left arm (the upper side) is the one that reaches and holds a finger.
    if (P) {
        // In the bundle's own space: the body node carries the newborn's size (N.scale).
        const g = P.geo;
        const neckY = g.J.neck.y, headY = g.J.head.y, crown = g.crown;
        body.addChild(P.root);
        P.root.setLocalPosition(neckY + N.neckAt, N.lie[0], N.lie[1]);
        // Laid along the bundle, then rolled a little onto their side toward whoever looks on
        // (the arms' front, the camera), so the face is seen and not only the crown.
        P.root.setLocalRotation(new Quat().setFromAxisAngle(Vec3.RIGHT, N.faceRoll).mul(new Quat().setFromEulerAngles(0, 0, 90)));
        // Only the head and the reaching arm show: the legs and the other arm fold away to
        // nothing inside the blanket (a skinned limb scaled to its root shrinks into the body).
        const none = new Vec3(0.02, 0.02, 0.02);
        P.legs.forEach(l => l.setLocalScale(none));
        P.arms.right.shoulder.setLocalScale(none);
        // The hood round the back of the head, following it as it turns.
        const L = crown - headY;
        // (Built at unit size and scaled: facets in the unit piece's own measure.)
        const fu = (LOOK.figure.facet * N.facet) / L;
        const ball = carveLathe(Array.from({ length: 13 }, (_, k) => { const a = (k / 12 - 0.5) * Math.PI; return [0.5 * Math.cos(a), 0.5 * Math.sin(a)]; }), { sides: 40, rough: 0.0015, seed: 6, adapt: false });
        carved(P.head, ball, wrapCarved, { texSize: 0.3, name: 'hood', facet: fu * 0.6, pos: [0, L * N.hood[0], -L * N.hood[1]], scale: [L * N.hood[2], L * N.hood[3], L * N.hood[4]] });
        // Its rim round the face: a unit ring (radius 1, tube 0.5), sized like the knitted one.
        const rim = carved(P.head, torus(1, 0.5, { sides: 44, tube: 14, rough: 0.008, seed: 7 }), wrapCarved, { texSize: 4, name: 'hood-rim', facet: fu * 1.4 });
        rim.setLocalPosition(0, L * N.rim[0], L * N.rim[1]);
        rim.setLocalEulerAngles(90 + N.rim[2], 0, 0);
        rim.setLocalScale(L * N.rim[3], L * N.rim[3], L * N.rim[4]);
        const shoulder = P.arms.left.shoulder;
        const nb = new Newborn(root, { body, head: P.head, eyes: [], shoulder, arm: shoulder, elbow: P.arms.left.elbow, hand: P.arms.left.hand, person: P.person });
        nb.reachLength = P.arms.left.length;
        return nb;
    }

    const head = node(body, 'head', [-0.2, 0.04, 0]);
    head.setLocalScale(N.head, N.head, N.head);
    ball(head, { name: 'face', scale: [0.15, 0.15, 0.15], material: woodHeadMaterial(app.graphicsDevice, { skin, hair, style: 'baby' }) });
    // The swaddle's hood, round the back of the head so the face peeks out.
    ball(head, { name: 'hood', pos: [-0.03, 0.012, -0.045], scale: [0.185, 0.18, 0.16], material: wrap });
    const eyes = [-1, 1].map(() => prim(head, 'sphere', { name: 'eye', scale: [0.014, 0.018, 0.012], material: paintMat(LOOK.figure.eyes, { gloss: LOOK.figure.eyeGloss, key: 'figure-eyes' }), shadows: false }));
    eyes[0].setLocalPosition(0.035, 0.01, 0.065);
    eyes[1].setLocalPosition(-0.01, 0.01, 0.07);

    // The hand that grabs a finger. Its pivot sits at the shoulder under the swaddle.
    const shoulder = node(body, 'shoulder', [-0.08, 0.05, 0.06]);
    const arm = node(shoulder, 'arm');
    shape(arm, lathe(app.graphicsDevice, 'capsule', CAPSULE, { facet: 0.12 }), knit(swaddle), { pos: [0, 0.08, 0], scale: [0.05, 0.085, 0.05] });
    const hand = node(arm, 'hand', [0, 0.17, 0]);
    const handMesh = ball(hand, { scale: [0.06, 0.06, 0.06], material: skinPaint(skin) });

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
        this.reachLength = 0.17; // shoulder to hand, outstretched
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
        // Asleep, they breathe: a slow rise and fall of the swaddle, and a soft settle of the head.
        const breath = Math.sin(this.t * 1.7) * this.eyesClosed;
        this.parts.body.setLocalPosition(0, 0.006 * breath, 0);
        this.parts.head.setLocalEulerAngles(0, Math.sin(this.t * 1.3) * 12 * w, Math.sin(this.t * 0.9) * 6 * w);
        const wave = Math.sin(this.t * 6) * 14 * w * this.reach * (1 - this.grip);
        if (this.parts.person) return this._updatePerson(dt, wave);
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

    /** The detailed baby: the left arm folds on the chest or reaches out of the swaddle, the
     * hand closes round what it holds (a morph), the eyes blink and close in sleep. */
    _updatePerson(dt, wave) {
        const { shoulder, elbow } = this.parts;
        const N = LOOK.newborn;
        _q.setFromEulerAngles(N.tuck[0], 0, N.tuck[1]);
        if (this.reachTo) {
            _inv.copy(shoulder.parent.getWorldTransform()).invert();
            _inv.transformPoint(this.reachTo(), _local);
            _local.sub(shoulder.getLocalPosition()).normalize();
            _cur.copy(fromTo(DOWN, _local));
            _q.slerp(_q, _cur, this.reach);
        }
        _cur.setFromEulerAngles(wave, 0, wave * 0.5);
        _q.mul(_cur);
        shoulder.setLocalRotation(_q);
        elbow.setLocalEulerAngles(lerp(N.tuck[2], N.reachBend, this.reach), 0, 0);
        const m = this.parts.person.morphs;
        for (const [mi, i] of m.grip ?? []) mi.setWeight(i, this.grip);
        // Awake, a blink now and then; asleep, the eyes stay closed.
        this.blinkIn = (this.blinkIn ?? 2) - dt;
        if (this.blinkIn < 0) this.blinkIn = 2.5 + ((this.t * 7.13) % 3);
        const blink = this.blinkIn < 0.16 ? Math.sin((this.blinkIn / 0.16) * Math.PI) : 0;
        const shut = Math.max(this.eyesClosed, blink);
        for (const [mi, i] of m.blink ?? []) mi.setWeight(i, shut);
    }

    destroy() {
        this.root.destroy();
    }
}

export { lerp };
