// Detailed people: skinned figures baked from MakeHuman (CC0) by tools/people/bake.py. Each
// figure is skinned to the same pivots the peg doll poses (hips, chest, neck, head; shoulder,
// elbow, hand, leg, knee, ankle per side), so every chapter poses it exactly as before. If a
// figure's file is missing or fails to load, the peg doll stands in.

import { Entity, Vec3, Quat, Mat4, Skin, SkinInstance } from 'playcanvas';
import { node } from '../world/build.js';
import { LOOK } from '../look.js';
import { carvePerson } from './carvedperson.js';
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

// A figure's file: the wood grown-ups share one body per figure; everyone else has their own.
const fileOf = id => index?.[id]?.file ?? `${id}.glb`;
const isWood = id => index?.[id]?.kind === 'wood';

/** Load figures by id (once per file). Never throws: a figure that fails is skipped. */
export async function loadPeople(app, ids) {
    await loadIndex();
    // Carved people need only the skeletons in the index; the wood grown-ups need their bodies.
    const need = ids.filter(id => index[id] && (isWood(id) || !LOOK.people.carved));
    await Promise.all(need.map(id => {
        const file = fileOf(id);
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
export const personIds = n => ['baby', 'toddler', 'small', 'school', 'bike', 'teen', 'adult'].map(a => `p${n}-${a}`);

/** 'male' or 'female' for a figure whose body says so (the wood grown-ups), else undefined. */
export const bodyOf = id => index?.[id]?.body;

export const hasPerson = id => !!id && !!index?.[id] && (LOOK.people.carved || assets.has(fileOf(id)));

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

/**
 * Build a person's pivots and skinned body under a new root. Returns the parts the Figure
 * class drives, or null if the figure is not loaded.
 * o: model (id), height (game metres, crown to sole), top, bottom, hair (colours), name.
 */
export function buildPerson(app, o) {
    const info = index[o.model];
    const asset = assets.get(fileOf(o.model));
    if (!info || (!asset && !LOOK.people.carved)) return null;
    // A wood grown-up whose body failed to load is carved on its skeleton instead.
    const wood = isWood(o.model) && !!asset;
    const k = o.height / info.stature;
    const J = {};
    for (const n of JOINTS) J[n] = v3(info.joints[n]).mulScalar(k);
    // The hand pivot sits in the palm: that is the point that reaches, holds and grips.
    J['hand-left'] = v3(info.extra['palm-left']).mulScalar(k);
    J['hand-right'] = v3(info.extra['palm-right']).mulScalar(k);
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
    // matrices (with the model's scale folded in), then return the pivots to rest.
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
    const scale = new Mat4().setScale(k, k, k);
    // The wood bodies' half-joints (tools/people/wood.py MIDS): hidden bones at each bend, turned
    // halfway between the two bones they join, so the skin both share keeps its thickness.
    // The hands' skin turns about the wrist, on the end of the forearm. The hand pivot (that
    // reaches and holds) is in the palm, and a hand skinned to it would swing about the palm and
    // slide off the forearm when the wrist bends.
    const wristOf = { 6: 'hand-left', 9: 'hand-right' };
    const local = (e, p) => e.getWorldTransform().clone().invert().transformPoint(p);
    const skinHands = wood ? Object.entries(wristOf).map(([i, jn]) => {
        const w = v3(info.joints[jn]).mulScalar(k);
        const hand = pivots[i];
        return { i: +i, hand, elbow: hand.parent, inHand: local(hand, w), inElbow: local(hand.parent, w), e: node(root, 'hand-skin') };
    }) : [];
    // The wood bodies' half-joints (tools/people/wood.py MIDS): hidden bones at each bend, turned
    // halfway between the two bones they join, so the skin both share keeps its thickness. Each
    // turns about its joint (for a hand, the wrist).
    const skinBones = pivots.slice();
    for (const h of skinHands) skinBones[h.i] = h.e;
    const mids = wood ? MIDS.map(([a, b]) => ({ a: skinBones[a], b: skinBones[b], at: skinHands.find(h => h.i === b)?.inHand ?? new Vec3(), e: node(root, 'mid') })) : [];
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
            m.e.setRotation(_q.slerp(m.a.getRotation(), m.b.getRotation(), 0.5));
        }
    };
    turnMids();
    const bones = [...skinBones, ...mids.map(m => m.e)];
    const ibms = bones.map(p => new Mat4().copy(p.getWorldTransform()).invert().mul(scale));
    for (const e of bind.keys()) e.setLocalRotation(Quat.IDENTITY);
    for (const [, ankle] of feet) ankle.setLocalRotation(Quat.IDENTITY);
    flat(true);
    // Faces lifted a touch toward the camera above.
    headSocket.setLocalEulerAngles(-LOOK.people.headLift, 0, 0);

    const parts = { root, body, hips, legPivot, legs, knees, ankles, knee: knees[0], chest, neck, head, eyes: [], arms, legLen: J.hips.y, thigh, shin };
    if (LOOK.people.carved && !wood) return { ...parts, ...carvePerson(app, o, parts, J, info, k) };

    const model = asset.resource.instantiateRenderEntity({ castShadows: true, receiveShadows: true });
    model.name = 'person';
    root.addChild(model);
    const skin = new Skin(app.graphicsDevice, ibms, bones.map((b, i) => JOINTS[i] ?? `mid-${i}`));
    // Half-joints follow the pose every frame, after the story and the figures have moved.
    if (mids.length) {
        const onRender = () => root.enabled && turnMids();
        app.on('prerender', onRender);
        root.once('destroy', () => app.off('prerender', onRender));
        root.woodBody = info.body;
        root.turnMids = turnMids; // for tools that read the skin between frames (tools/posesample.js)
    }
    const mats = {};
    const meshes = {}; // mesh instances by part (body, top, bottom, shoes, hair...)
    const morphs = {};
    for (const r of model.findComponents('render')) {
        for (const mi of r.meshInstances) {
            const si = new SkinInstance(skin);
            si.bones = bones;
            si.rootBone = root;
            mi.skinInstance = si;
            if (wood) {
                (meshes[mi.material.name] ??= []).push(mi);
                continue;
            }
            // Each person owns their materials, so greying one head of hair greys no one else.
            const m = mi.material.clone();
            mi.material = m;
            (mats[m.name] ??= []).push(m);
            (meshes[m.name] ??= []).push(mi);
            // Morphs by name: the blink round the eyes, the years on an adult.
            const targets = mi.morphInstance?.morph.targets ?? [];
            for (const [i, t] of targets.entries()) (morphs[t.name] ??= []).push([mi.morphInstance, i]);
        }
    }
    if (wood) {
        return { root, body, hips, legPivot, legs, knees, ankles, knee: knees[0], chest, neck, head,
            face: null, eyes: [], hair: [], arms, legLen: J.hips.y, thigh, shin,
            person: { model, ...dressWood(app, o, parts, J, info, k, meshes) } };
    }
    const tint = (name, color) => {
        if (!color) return;
        for (const m of mats[name] ?? []) {
            m.diffuse.copy(color);
            m.update();
        }
    };
    tint('top', o.top);
    tint('bottom', o.bottom);
    tint('hair', o.hair);

    // Growing old: the age morph, and past a point the older skin (loaded the first time).
    let oldMap = null;
    const youngMaps = (mats.body ?? []).map(m => m.diffuseMap);
    const setAge = amount => {
        for (const [mi, i] of morphs.age ?? []) mi.setWeight(i, amount);
        const old = amount >= LOOK.people.oldSkinAt && info.oldSkin;
        const apply = () => (mats.body ?? []).forEach((m, i) => {
            m.diffuseMap = old ? oldMap : youngMaps[i];
            m.update();
        });
        if (!old || oldMap) return apply();
        app.assets.loadFromUrl(`${BASE}${info.oldSkin}`, 'texture', (err, a) => {
            if (err || !a) return;
            oldMap = a.resource;
            apply();
        });
    };

    return {
        root, body, hips, legPivot, legs, knees, ankles, knee: knees[0], chest, neck, head,
        face: null, eyes: [], hair: [], arms, legLen: J.hips.y, thigh, shin,
        person: { model, mats, meshes, morphs, setAge, info, k, eyeY: info.extra['eye-left'][1] * k - J.head.y }
    };
}

export { LOOK };
