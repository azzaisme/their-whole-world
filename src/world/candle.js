// The main menu: a single candle on a wooden table in a dark room, close and warm.
// Its flame shares the warm colour of the birth reveal, so the two read as one light.

import { Entity, Color, Vec3, StandardMaterial, BLEND_ADDITIVE, BLEND_NORMAL, LIGHTFALLOFF_LINEAR } from 'playcanvas';
import { prim, node, mat } from './build.js';
import { block, lathe, rod, curve, merge, transform, orient, carved, woodMat } from './carve.js';
import { plasterWall } from './diorama.js';
import { LOOK, PALETTE } from '../look.js';
import { damp, ease, lerp } from '../util.js';

export const CANDLE_ORIGIN = new Vec3(0, 0, 90);

export function buildCandle(app, clock) {
    const root = new Entity('candle-scene');
    root.setPosition(CANDLE_ORIGIN);
    app.root.addChild(root);

    // The table: the family's table, worn boards; behind it a dark plaster wall.
    const boards = [];
    for (let i = 0; i < 6; i++) boards.push(transform(block(0.495, 0.1, 1.8, { edge: 0.012, rough: 0.004, cell: 0.3, seed: 200 + i }), { pos: [-1.5 + i * 0.5 + 0.25, -0.1 + (i % 2) * 0.003, 0] }));
    carved(root, merge(...boards), woodMat(PALETTE.wood, { tex: 'grain', key: 'candle-table' }), { name: 'table', grain: 'z', texSize: 0.8 });
    const wall = plasterWall(root, [-2, -1.2], [2, -1.2], { height: 2.4, thick: 0.1, color: new Color(0.3, 0.22, 0.16), seed: 210, brokenTop: false, name: 'wall' });
    // Matt: a glossy wall threw the flame's highlight up behind the title's Start.
    for (const mi of wall.findComponents('render').flatMap(r => r.meshInstances)) mi.material = woodMat(new Color(0.39, 0.29, 0.21), { tex: 'plaster', gloss: 0.02, bump: 0.6, key: 'matt-wall' });

    const holder = node(root, 'holder');
    // A dented brass dish with a rolled rim and a finger ring.
    const brass = woodMat(new Color(0.75, 0.6, 0.38), { tex: 'fine', key: 'brass', gloss: 0.6, bump: 0.3 });
    // Convex parts only: the kit turns every facet away from the centre, so a folded profile breaks.
    const dish = [orient(lathe([[0, 0], [0.11, 0.003], [0.116, 0.016], [0.108, 0.026], [0, 0.02]], { sides: 18, seed: 211, rough: 0.001 }), [0, -1, 0]), lathe([[0.046, 0.018], [0.044, 0.05], [0.04, 0.054], [0, 0.054]], { sides: 14, seed: 213, rough: 0.001 })];
    carved(holder, merge(...dish), brass, { name: 'dish', texSize: 0.2 });
    const ringPts = [];
    for (let i = 0; i <= 12; i++) ringPts.push([0.13 + Math.cos((i / 12) * Math.PI * 2) * 0.025, 0.02 + Math.sin((i / 12) * Math.PI * 2) * 0.025, 0]);
    carved(holder, rod(ringPts, 0.006, { sides: 5, cap: false }), brass, { name: 'ring', shadows: false });
    // Its own material (not the shared cache): the wax's glow goes out with the flame.
    const waxMat = mat(new Color(0.96, 0.92, 0.84), { gloss: 0.4, emissive: new Color(1, 0.7, 0.4), emissiveIntensity: 0.08 }).clone();
    // A candle burnt down unevenly, its rim slumped and a few drips run down one side.
    const wax = [lathe([[0.038, 0.03], [0.038, 0.2], [0.036, 0.245], [0.03, 0.25], [0.012, 0.242], [0, 0.24]], { sides: 12, seed: 212, rough: 0.0015 })];
    for (const [a, len] of [[0.4, 0.09], [2.1, 0.14], [2.6, 0.05]]) wax.push(rod(curve([[Math.cos(a) * 0.038, 0.245, Math.sin(a) * 0.038], [Math.cos(a) * 0.041, 0.245 - len * 0.5, Math.sin(a) * 0.041], [Math.cos(a) * 0.04, 0.245 - len, Math.sin(a) * 0.04]], 4), s => 0.008 * (1 - s * 0.4), { sides: 5 }));
    carved(holder, merge(...wax), waxMat, { name: 'wax' });
    let waxLit = 1;
    carved(holder, rod(curve([[0, 0.24, 0], [0.002, 0.26, 0], [0.006, 0.275, 0]], 3), 0.003, { sides: 4 }), woodMat(new Color(0.1, 0.08, 0.06), { tex: 'fine', key: 'wick' }), { name: 'wick', shadows: false });

    const flameMat = new StandardMaterial();
    flameMat.diffuse = new Color(0, 0, 0);
    flameMat.emissive = LOOK.warmCore.clone();
    flameMat.emissiveIntensity = 6;
    flameMat.blendType = BLEND_ADDITIVE;
    flameMat.depthWrite = false;
    flameMat.update();
    const flame = node(holder, 'flame', [0, 0.3, 0]);
    prim(flame, 'sphere', { pos: [0, 0, 0], scale: [0.035, 0.07, 0.035], material: flameMat, shadows: false });
    prim(flame, 'sphere', { pos: [0, -0.012, 0], scale: [0.022, 0.035, 0.022], material: mat(new Color(0, 0, 0), { emissive: new Color(1, 0.95, 0.85), emissiveIntensity: 8 }), shadows: false });

    const light = new Entity('candle-light');
    light.addComponent('light', { type: 'omni', color: LOOK.warm, intensity: 1.6, range: 2.6, falloffMode: LIGHTFALLOFF_LINEAR, castShadows: true, shadowResolution: 512, shadowBias: 0.2, normalOffsetBias: 0.05 });
    light.setLocalPosition(0, 0.34, 0);
    holder.addChild(light);

    // Smoke: a few soft grey puffs that rise and fade after the blow-out.
    const smokeMats = [];
    const smoke = [];
    for (let i = 0; i < 7; i++) {
        const m = new StandardMaterial();
        m.diffuse = new Color(0.55, 0.52, 0.5);
        m.emissive = new Color(0.12, 0.1, 0.08);
        m.opacity = 0;
        m.blendType = BLEND_NORMAL;
        m.depthWrite = false;
        m.update();
        smokeMats.push(m);
        smoke.push(prim(holder, 'sphere', { pos: [0, 0.3, 0], scale: [0.03, 0.03, 0.03], material: m, shadows: false }));
    }

    const state = { lit: 1, t: 0 };
    const candle = {
        root,
        cameraPos: new Vec3(CANDLE_ORIGIN.x + 0.05, CANDLE_ORIGIN.y + 0.42, CANDLE_ORIGIN.z + 1.05),
        lookAt: new Vec3(CANDLE_ORIGIN.x, CANDLE_ORIGIN.y + 0.25, CANDLE_ORIGIN.z),
        update(dt) {
            state.t += dt;
            // Gentle, slow candle flicker, never a strobe.
            const f = 1 + 0.06 * Math.sin(state.t * 7.1) * Math.sin(state.t * 2.3) + 0.03 * Math.sin(state.t * 13.7);
            light.light.intensity = 1.6 * f * state.lit;
            if (Math.abs(state.lit - waxLit) > 0.02 || (state.lit === 0 && waxLit !== 0)) {
                waxLit = state.lit;
                waxMat.emissiveIntensity = 0.08 * waxLit;
                waxMat.update();
            }
            flame.setLocalScale(state.lit * (1 + 0.04 * Math.sin(state.t * 9)), state.lit * f, state.lit);
            flame.setLocalEulerAngles(0, 0, Math.sin(state.t * 1.7) * 4);
        },
        relight() {
            state.lit = 1;
            for (const m of smokeMats) {
                m.opacity = 0;
                m.update();
            }
        },
        /** A soft puff, a thin curl of smoke, and the screen falls into total black. */
        async blowOut() {
            await clock.tween(0.35, k => {
                state.lit = 1 - k;
            }, ease.outQuad);
            state.lit = 0;
            await clock.tween(2.2, k => {
                smoke.forEach((s, i) => {
                    const local = Math.max(0, Math.min(1, k * 1.6 - i * 0.08));
                    const y = 0.3 + local * 0.5;
                    const x = Math.sin(local * 5 + i) * 0.04 * local;
                    s.setLocalPosition(x, y, Math.cos(local * 4 + i) * 0.02 * local);
                    const sc = 0.025 + local * 0.06;
                    s.setLocalScale(sc, sc * 1.4, sc);
                    smokeMats[i].opacity = 0.35 * Math.sin(Math.PI * local);
                    smokeMats[i].update();
                });
            }, ease.linear);
        }
    };
    return candle;
}

export { damp, lerp };
