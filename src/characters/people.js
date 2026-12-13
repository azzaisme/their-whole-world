// People: every person, newborn to grandparent, is one of the author's two carved wooden figures
// (public/models/people/wood-male.glb, wood-female.glb, rigged by tools/people/wood.py), skinned to
// the pivots the peg doll poses (hips, chest, neck, head; shoulder, elbow, hand, leg, knee, ankle
// per side), so every chapter poses them exactly as before.
//
// Ages are proportions, never a uniformly shrunk adult (LOOK.people.ages): each bone of the skin
// carries its part of the carving scaled in its own frame (a child's head larger, the limbs and
// body shorter and a touch chubbier), and the skeleton is laid out to match. Then the whole figure
// is scaled to the age's height (LOOK.people.height). If a figure's file fails to load, the peg
// doll stands in.

import { Entity, Vec3, Quat, Mat4, Skin, SkinInstance } from 'playcanvas';
import { node } from '../world/build.js';
import { LOOK } from '../look.js';
import { dressWood } from './woodperson.js';

const BASE = './models/people/';
const JOINTS = ['hips', 'chest', 'neck', 'head', 'shoulder-left', 'elbow-left', 'hand-left', 'shoulder-right', 'elbow-right', 'hand-right',
    'leg-left', 'knee-left', 'ankle-left', 'leg-right', 'knee-right', 'ankle-right'];

let index = null;
const assets = new Map();
const pending = new Map();

async function loadIndex() {
    if (index) return index;
    try {
        const res = await fetch(`${BASE}people.json`);
        index = res.ok ? await res.json() : {};
    } catch (e) {
        console.warn('[people] no index', e);
        index = {};
    }
    return index;
}

/**
 * Who a model id is: which of the two figures, and at what age.
 * `p<n>-<age>` (n 0..3; ages baby, toddler, small, school, bike, teen, adult, midlife, elder), `partner`, `friend-<n>`.
 */
export function whoIs(id) {
    if (!id) return null;
    const C = LOOK.people.cast;
    let m = /^p(\d)-(\w+)$/.exec(id);
    if (m) return { body: C.bodies[+m[1] % C.bodies.length], age: m[2] };
    m = /^friend-(\d)$/.exec(id);
    if (m) return { body: C.friends[+m[1] % C.friends.length], age: 'school' };
    if (id === 'partner') return { body: C.partner, age: 'adult' };
    return null;
}
const fileOf = who => index?.[who.body]?.file ?? `${who.body}.glb`;

/** Load figures by id (once per file). Never throws: a figure that fails is skipped. */
export async function loadPeople(app, ids) {
    await loadIndex();
    const files = new Set(ids.map(whoIs).filter(w => w && index[w.body]).map(fileOf));
    await Promise.all([...files].map(file => {
        if (!pending.has(file)) {
            pending.set(file, new Promise(resolve => {
                const stall = setTimeout(resolve, 45000);
                app.assets.loadFromUrl(`${BASE}${file}`, 'container', (err, asset) => {
                    clearTimeout(stall);
                    if (err || !asset) console.warn('[people] could not load', file, err);
                    else assets.set(file, asset);
                    resolve();
                });
            }));
        }
        return pending.get(file);
    }));
}

/** Every figure of one person (all ages), by person number. */
export const personIds = n => ['baby', 'toddler', 'small', 'school', 'bike', 'teen', 'adult', 'midlife', 'elder'].map(a => `p${n}-${a}`);

/** 'male' or 'female' for a figure. */
export const bodyOf = id => {
    const w = whoIs(id);
    return w ? index?.[w.body]?.body : undefined;
};

export const hasPerson = id => {
    const w = whoIs(id);
    return !!w && !!index?.[w.body] && assets.has(fileOf(w));
};

const DOWN = new Vec3(0, -1, 0);
const _q = new Quat();
const _v = new Vec3();
// The wood bodies' half-joints by the pivots they join (the order of MIDS in tools/people/wood.py):
// waist, neck; shoulder, elbow, wrist per arm; hip, knee, ankle per leg; the head on the neck.
const MIDS = [[0, 1], [1, 2], [1, 4], [4, 5], [5, 6], [1, 7], [7, 8], [8, 9], [0, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [2, 3]];
const _a = new Vec3(), _b = new Vec3();
function fromTo(a, b) {
    _a.copy(a).normalize();
    _b.copy(b).normalize();
    const d = Math.max(-1, Math.min(1, _a.dot(_b)));
    const axis = new Vec3().cross(_a, _b);
    if (axis.lengthSq() < 1e-10) axis.set(1, 0, 0);
    return new Quat().setFromAxisAngle(axis.normalize(), (Math.acos(d) * 180) / Math.PI);
}
const v3 = a => new Vec3(a[0], a[1], a[2]);

/** A scale along a bone's own axes (s: [across, along, depth]) as a world matrix, for a bone whose bind turn is q. */
function frameScale(q, s) {
    const r = new Mat4().setTRS(Vec3.ZERO, q, Vec3.ONE);
    const ri = r.clone().invert();
    return r.mul(new Mat4().setScale(s[0], s[1], s[2])).mul(ri);
}
const avgMat = (a, b) => {
    const m = new Mat4();
    for (let i = 0; i < 16; i++) m.data[i] = (a.data[i] + b.data[i]) / 2;
    return m;
};

/**
 * The skeleton of an age, from the adult figure's (unit) joints: each joint is carried by its
 * parent bone's scale, so it stays where that bone's carving puts it. Returns joints and the
 * extra points (wrists, palms, toes, eyes, crown, belly front) in figure units with the soles on
 * y = 0, each bone's world scale (Mat4) and scaling centre, and the adult points those centres
 * came from.
 */
function ageSkeleton(info, P) {
    const A = {};
    for (const n of JOINTS) A[n] = v3(info.joints[n]);
    for (const s of ['left', 'right']) {
        A[`wrist-${s}`] = A[`hand-${s}`];
        A[`palm-${s}`] = v3(info.extra[`palm-${s}`]);
        A[`toe-${s}`] = v3(info.extra[`toe-${s}`]);
        A[`eye-${s}`] = v3(info.extra[`eye-${s}`]);
        A[`sole-${s}`] = new Vec3(A[`ankle-${s}`].x, 0, A[`ankle-${s}`].z);
    }
    A.crown = new Vec3(0, info.crown, A.head.z);
    // Bone frames (bind turns) and scales.
    const len = (a, b) => A[b].clone().sub(A[a]);
    const Q = { hips: Quat.IDENTITY, chest: Quat.IDENTITY, neck: Quat.IDENTITY, head: Quat.IDENTITY };
    const S = {
        hips: [P.waist ?? P.girth, P.body, P.waist ?? P.girth], chest: [P.shoulders ?? P.girth, P.body, P.girth],
        neck: [P.neckGirth ?? P.girth, P.neck, P.neckGirth ?? P.girth], head: [P.head, P.head, P.head]
    };
    for (const s of ['left', 'right']) {
        Q[`shoulder-${s}`] = fromTo(DOWN, len(`shoulder-${s}`, `elbow-${s}`));
        Q[`elbow-${s}`] = fromTo(DOWN, len(`elbow-${s}`, `palm-${s}`));
        Q[`hand-${s}`] = Quat.IDENTITY;
        Q[`leg-${s}`] = fromTo(DOWN, len(`leg-${s}`, `knee-${s}`));
        Q[`knee-${s}`] = fromTo(DOWN, len(`knee-${s}`, `ankle-${s}`));
        Q[`ankle-${s}`] = Quat.IDENTITY;
        S[`shoulder-${s}`] = S[`elbow-${s}`] = [P.limb, P.arms, P.limb];
        S[`hand-${s}`] = [P.hands, P.hands, P.hands];
        S[`leg-${s}`] = S[`knee-${s}`] = [P.limb, P.legs, P.limb];
        S[`ankle-${s}`] = [P.feet, P.feet, P.feet];
    }
    const W = {};
    for (const n of JOINTS) W[n] = frameScale(Q[n], S[n]);
    // Where each joint lands: its parent's joint, plus the adult offset through the parent's scale.
    const C = {};
    const from = (bone, origin, point) => {
        const d = A[point].clone().sub(A[origin]);
        W[bone].transformVector(d, d);
        return C[origin].clone().add(d);
    };
    C.hips = A.hips.clone();
    C.chest = from('hips', 'hips', 'chest');
    C.neck = from('chest', 'chest', 'neck');
    C.head = from('neck', 'neck', 'head');
    C.crown = from('head', 'head', 'crown');
    for (const s of ['left', 'right']) {
        C[`eye-${s}`] = from('head', 'head', `eye-${s}`);
        C[`shoulder-${s}`] = from('chest', 'chest', `shoulder-${s}`);
        C[`elbow-${s}`] = from(`shoulder-${s}`, `shoulder-${s}`, `elbow-${s}`);
        C[`wrist-${s}`] = from(`elbow-${s}`, `elbow-${s}`, `wrist-${s}`);
        // The hand scales about the wrist, so it stays on the forearm at every size.
        C[`palm-${s}`] = from(`hand-${s}`, `wrist-${s}`, `palm-${s}`);
        C[`leg-${s}`] = from('hips', 'hips', `leg-${s}`);
        C[`knee-${s}`] = from(`leg-${s}`, `leg-${s}`, `knee-${s}`);
        C[`ankle-${s}`] = from(`knee-${s}`, `knee-${s}`, `ankle-${s}`);
        C[`toe-${s}`] = from(`ankle-${s}`, `ankle-${s}`, `toe-${s}`);
        C[`sole-${s}`] = from(`ankle-${s}`, `ankle-${s}`, `sole-${s}`);
    }
    // Soles on the floor.
    const lift = (C['sole-left'].y + C['sole-right'].y) / 2;
    for (const p of Object.values(C)) p.y -= lift;
    // The belly's front (for the bump), carried by the body's bones.
    const front = (info.extra.front ?? []).map(([y, z]) => {
        const bone = y < A.chest.y ? 'hips' : 'chest';
        const d = new Vec3(0, y, z).sub(A[bone]);
        W[bone].transformVector(d, d);
        const p = C[bone].clone().add(d);
        return [p.y, p.z];
    });
    return { A, C, W, front, stature: C.crown.y };
}

/**
 * Build a person's pivots and skinned body under a new root. Returns the parts the Figure
 * class drives, or null if the figure is not loaded.
 * o: model (id), height (game metres, crown to sole), top, bottom, hair (colours), name.
 */
export function buildPerson(app, o) {
    const who = whoIs(o.model);
    const info = who && index[who.body];
    const asset = info && assets.get(fileOf(who));
    if (!asset) return null;
    const P = LOOK.people.ages[who.age] ?? LOOK.people.ages.adult;
    const sk = ageSkeleton(info, P);
    const k = o.height / sk.stature;
    const J = {};
    for (const n of JOINTS) if (sk.C[n]) J[n] = sk.C[n].clone().mulScalar(k);
    // The hand pivot sits in the palm: that is the point that reaches, holds and grips.
    J['hand-left'] = sk.C['palm-left'].clone().mulScalar(k);
    J['hand-right'] = sk.C['palm-right'].clone().mulScalar(k);
    const wrist = { left: sk.C['wrist-left'].clone().mulScalar(k), right: sk.C['wrist-right'].clone().mulScalar(k) };
    const rel = (a, b) => J[a].clone().sub(J[b]);

    const root = new Entity(o.name);
    app.root.addChild(root);
    const body = node(root, 'body');
    const hips = node(body, 'hips', [J.hips.x, J.hips.y, J.hips.z]);
    const legPivot = node(hips, 'legs');
    const legs = [], knees = [], ankles = [], feet = [];
    const bind = new Map(); // pose pivot -> its rotation in the modelled pose
    const thigh = rel('knee-left', 'leg-left').length();
    const shin = rel('ankle-left', 'knee-left').length();
    // Legs rest as they were modelled (a natural stance): each pose pivot sits in a socket
    // holding the modelled rotation, so the chapters' angles bend the leg from there.
    for (const side of ['left', 'right']) {
        const p = rel(`leg-${side}`, 'hips');
        const rl = fromTo(DOWN, rel(`knee-${side}`, `leg-${side}`));
        const rk = fromTo(DOWN, rl.clone().invert().transformVector(rel(`ankle-${side}`, `knee-${side}`)));
        // Legs rest nearer together than modelled (that stance is wide): the socket keeps part
        // of the modelled angle, the rest is in the bind. The knee keeps its modelled bend.
        const sock = new Quat().slerp(Quat.IDENTITY, rl, LOOK.people.legOut);
        const legSocket = node(legPivot, `hip-${side}`, [p.x, p.y, p.z]);
        legSocket.setLocalRotation(sock);
        const leg = node(legSocket, side === 'left' ? 'leg-left' : 'leg-right');
        const kneeSocket = node(leg, 'knee-socket', [0, -thigh, 0]);
        kneeSocket.setLocalRotation(rk);
        const knee = node(kneeSocket, 'knee');
        const ankleSocket = node(knee, 'ankle-socket', [0, -shin, 0]);
        const ankle = node(ankleSocket, 'ankle');
        bind.set(leg, sock.clone().invert().mul(rl));
        feet.push([ankleSocket, ankle]);
        legs.push(leg);
        knees.push(knee);
        ankles.push(ankle);
    }
    const c = rel('chest', 'hips');
    const chest = node(hips, 'chest', [c.x, c.y, c.z]);
    const nk = rel('neck', 'chest');
    const neck = node(chest, 'neck', [nk.x, nk.y, nk.z]);
    const hd = rel('head', 'neck');
    const headSocket = node(neck, 'head-socket', [hd.x, hd.y, hd.z]);
    const head = node(headSocket, 'head');
    const arms = {};
    for (const side of ['left', 'right']) {
        const sp = rel(`shoulder-${side}`, 'chest');
        const upper = rel(`elbow-${side}`, `shoulder-${side}`).length();
        const lower = rel(`hand-${side}`, `elbow-${side}`).length();
        const rs = fromTo(DOWN, rel(`elbow-${side}`, `shoulder-${side}`));
        const re = fromTo(DOWN, rs.clone().invert().transformVector(rel(`hand-${side}`, `elbow-${side}`)));
        const rh = rs.clone().mul(re).invert();
        // Arms rest hanging down, a little out from the body (the modelled arms are held well
        // out): the socket keeps that small part of the modelled angle.
        const sock = new Quat().slerp(Quat.IDENTITY, rs, LOOK.people.armOut);
        const socket = node(chest, `shoulder-socket-${side}`, [sp.x, sp.y, sp.z]);
        socket.setLocalRotation(sock);
        const shoulder = node(socket, `shoulder-${side}`);
        const elbow = node(shoulder, 'elbow', [0, -upper, 0]);
        const hand = node(elbow, 'hand', [0, -lower, 0]);
        bind.set(shoulder, sock.clone().invert().mul(rs)).set(elbow, re).set(hand, rh);
        arms[side] = { shoulder, elbow, hand, upper, lower, length: upper + lower, side: side === 'left' ? 1 : -1 };
    }
    const pivots = [hips, chest, neck, head, arms.left.shoulder, arms.left.elbow, arms.left.hand, arms.right.shoulder, arms.right.elbow, arms.right.hand,
        legs[0], knees[0], ankles[0], legs[1], knees[1], ankles[1]];

    // Bind: put every pivot in the pose the body was modelled in, read the inverse bind
    // matrices (with the model's scale and the age's proportions folded in), then return the
    // pivots to rest.
    for (const [e, q] of bind) e.setLocalRotation(q);
    // Feet flat as modelled in the bind; flat on the floor at rest.
    const flat = sockets => {
        for (const [socket, ankle] of feet) {
            socket.setLocalRotation(Quat.IDENTITY);
            if (sockets) socket.setLocalRotation(socket.getRotation().clone().invert());
            else ankle.setLocalRotation(ankle.parent.getRotation().clone().invert());
        }
    };
    flat(false);
    // The hands' skin turns about the wrist, on the end of the forearm. The hand pivot (that
    // reaches and holds) is in the palm, and a hand skinned to it would swing about the palm and
    // slide off the forearm when the wrist bends.
    const wristOf = { 6: 'left', 9: 'right' };
    const local = (e, p) => e.getWorldTransform().clone().invert().transformPoint(p);
    const skinHands = Object.entries(wristOf).map(([i, side]) => {
        const w = wrist[side];
        const hand = pivots[i];
        return { i: +i, side, hand, elbow: hand.parent, inHand: local(hand, w), inElbow: local(hand.parent, w), e: node(root, 'hand-skin') };
    });
    // The wood bodies' half-joints (tools/people/wood.py MIDS): hidden bones at each bend, turned
    // halfway between the two bones they join, so the skin both share keeps its thickness. Each
    // turns about its joint (for a hand, the wrist).
    const skinBones = pivots.slice();
    for (const h of skinHands) skinBones[h.i] = h.e;
    // The shoulders' half-joints lean toward the arm (LOOK.people.shoulderMid): a raised arm then
    // carries the armpit with it instead of stretching it from the ribs.
    const mids = MIDS.map(([a, b]) => ({ a: skinBones[a], b: skinBones[b], ia: a, ib: b, share: a === 1 && (b === 4 || b === 7) ? LOOK.people.shoulderMid : 0.5, at: skinHands.find(h => h.i === b)?.inHand ?? new Vec3(), e: node(root, 'mid') }));
    const _p = new Vec3();
    const turnMids = () => {
        for (const h of skinHands) {
            const r = h.hand.getRotation();
            h.e.setRotation(r);
            // Placed so the wrist (as the hand holds it) lands where the forearm holds it.
            h.elbow.getWorldTransform().transformPoint(h.inElbow, _p);
            h.e.setPosition(_p.sub(h.hand.getWorldTransform().transformVector(h.inHand, _v)));
        }
        for (const m of mids) {
            m.e.setPosition(m.b.getWorldTransform().transformPoint(m.at, _p));
            m.e.setRotation(_q.slerp(m.a.getRotation(), m.b.getRotation(), m.share));
        }
    };
    turnMids();
    const bones = [...skinBones, ...mids.map(m => m.e)];
    // Each bone carries its part of the carving from the adult figure to this age: about its
    // centre (the joint; a hand's wrist), scaled in the bone's own frame, then into the bind.
    const K = new Mat4().setScale(k, k, k);
    const centre = i => {
        const n = JOINTS[i];
        if (i === 6 || i === 9) return `wrist-${n.split('-')[1]}`;
        return n;
    };
    const ageMat = (i, Wi) => {
        const n = centre(i);
        const oa = sk.A[n].clone().mulScalar(k), oc = sk.C[n].clone().mulScalar(k);
        return new Mat4().setTranslate(oc.x, oc.y, oc.z).mul(Wi).mul(new Mat4().setTranslate(-oa.x, -oa.y, -oa.z));
    };
    const ibms = bones.map((p, i) => {
        let A;
        if (i < JOINTS.length) A = ageMat(i, sk.W[JOINTS[i]]);
        else {
            const m = mids[i - JOINTS.length];
            A = ageMat(m.ib, avgMat(sk.W[JOINTS[m.ia]], sk.W[JOINTS[m.ib]]));
        }
        return new Mat4().copy(p.getWorldTransform()).invert().mul(A).mul(K);
    });
    for (const e of bind.keys()) e.setLocalRotation(Quat.IDENTITY);
    for (const [, ankle] of feet) ankle.setLocalRotation(Quat.IDENTITY);
    flat(true);
    // Faces lifted a touch toward the camera above.
    headSocket.setLocalEulerAngles(-LOOK.people.headLift, 0, 0);
    // The skin at rest, for the joint audit (tools/posesample.js, tools/people/jointaudit.py):
    // every age is measured against its own rest pose, not the adult carving's.
    turnMids();
    root.restPalette = bones.map((b, i) => new Mat4().copy(b.getWorldTransform()).mul(ibms[i]));

    const parts = { root, body, hips, legPivot, legs, knees, ankles, knee: knees[0], chest, neck, head, eyes: [], arms, legLen: J.hips.y, thigh, shin, ankleY: J['ankle-left'].y };
    const model = asset.resource.instantiateRenderEntity({ castShadows: true, receiveShadows: true });
    model.name = 'person';
    root.addChild(model);
    const skin = new Skin(app.graphicsDevice, ibms, bones.map((b, i) => JOINTS[i] ?? `mid-${i}`));
    // Half-joints follow the pose every frame, after the story and the figures have moved.
    const onRender = () => root.enabled && turnMids();
    app.on('prerender', onRender);
    root.once('destroy', () => app.off('prerender', onRender));
    root.woodBody = info.body;
    root.woodAge = who.age;
    root.turnMids = turnMids; // for tools that read the skin between frames (tools/posesample.js)
    const meshes = {}; // mesh instances by part (skin, hair, top, bottom, shoes, eyes)
    for (const r of model.findComponents('render')) {
        for (const mi of r.meshInstances) {
            const si = new SkinInstance(skin);
            si.bones = bones;
            si.rootBone = root;
            mi.skinInstance = si;
            (meshes[mi.material.name] ??= []).push(mi);
        }
    }
    // Game metres: joints, wrists, the crown, the eyes and the belly's front.
    const geo = {
        J, wrist, k, age: who.age, crown: sk.C.crown.y * k,
        eyeY: sk.C['eye-left'].y * k - J.head.y,
        // The eyes' places on the face, in the head pivot's space, and the head's size at this age.
        eyes: ['left', 'right'].map(sd => sk.C[`eye-${sd}`].clone().sub(sk.C.head).mulScalar(k)),
        headSize: P.head * k,
        front: sk.front.map(([y, z]) => [y * k, z * k])
    };
    return {
        ...parts, face: null, hair: [], stature: o.height, geo,
        person: { model, ...dressWood(app, o, parts, geo, meshes) }
    };
}

export { LOOK };
