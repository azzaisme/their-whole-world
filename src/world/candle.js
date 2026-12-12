// The main menu: a single candle on a wooden table in a dark room, close and warm.
// Its flame shares the warm colour of the birth reveal, so the two read as one light.

import { Entity, Color, Vec3, StandardMaterial, BLEND_ADDITIVE, BLEND_NORMAL, LIGHTFALLOFF_LINEAR } from 'playcanvas';
import { prim, node, mat } from './build.js';
import { LOOK, PALETTE } from '../look.js';
import { damp, ease, lerp } from '../util.js';

export const CANDLE_ORIGIN = new Vec3(0, 0, 90);

export function buildCandle(app, clock) {
    const root = new Entity('candle-scene');
    root.setPosition(CANDLE_ORIGIN);
    app.root.addChild(root);

    // The table: the family's table, worn wood.
    prim(root, 'box', { name: 'table', pos: [0, -0.05, 0], scale: [3, 0.1, 1.8], color: PALETTE.wood });
    for (let i = 0; i < 6; i++) prim(root, 'box', { pos: [-1.5 + i * 0.5 + 0.25, 0.001, 0], scale: [0.006, 0.001, 1.8], color: PALETTE.woodDark, shadows: false });
    prim(root, 'box', { name: 'wall', pos: [0, 1, -1.2], scale: [4, 2.4, 0.1], color: new Color(0.3, 0.22, 0.16) });

    const holder = node(root, 'holder');
    prim(holder, 'cylinder', { pos: [0, 0.015, 0], scale: [0.22, 0.03, 0.22], color: new Color(0.6, 0.48, 0.3), material: mat(new Color(0.6, 0.48, 0.3), { gloss: 0.6 }) });
    // Its own material (not the shared cache): the wax's glow goes out with the flame.
    const waxMat = mat(new Color(0.96, 0.92, 0.84), { gloss: 0.4, emissive: new Color(1, 0.7, 0.4), emissiveIntensity: 0.08 }).clone();
    prim(holder, 'cylinder', { pos: [0, 0.14, 0], scale: [0.075, 0.22, 0.075], material: waxMat });
    let waxLit = 1;
    prim(holder, 'cylinder', { pos: [0, 0.26, 0], scale: [0.006, 0.03, 0.006], color: new Color(0.1, 0.08, 0.06) });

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
