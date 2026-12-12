// The light director. The warm light is the relationship: never a resource, meter or score.
// It owns the BirthLightReveal, which plays at the start of chapter 1 and again at the end of
// chapter 8, shot for shot. Chapter 1's opening is the master copy; the ending calls this same code.

import { Entity, Vec3, LIGHTFALLOFF_LINEAR, SHADOW_PCF3_32F } from 'playcanvas';
import { LOOK } from './look.js';
import { settings } from './settings.js';
import { clamp, damp, ease, invLerp, lerp } from './util.js';

/**
 * Reveal timings, in seconds. The doc gives ranges to tune in playtests; these are the chosen values.
 * Deterministic on purpose: no randomness, so the ending matches the opening exactly.
 */
export const REVEAL = {
    black: 1.6,
    flicker1: 0.22,
    gap: 0.65,
    flicker2: 0.4,
    settle: 0.95,
    grow: 3.5,
    // Light radius (the range of the warm pool, metres) at each stage.
    radiusFlicker: 0.35,
    radiusSettle: 0.6,
    radiusFinal: 1.8,
    // Brightness as a fraction of the settled level.
    flicker1Level: 0.28,
    flicker2Level: 0.5
};

export const REVEAL_TOTAL = REVEAL.black + REVEAL.flicker1 + REVEAL.gap + REVEAL.flicker2 + REVEAL.settle + REVEAL.grow;

/** Brightness (0..1) and radius of the reveal at time t. Pure, so it can be tested and replayed. */
export function revealCurve(t, reducedFlicker = false) {
    const R = REVEAL;
    const t1 = R.black, t2 = t1 + R.flicker1, t3 = t2 + R.gap, t4 = t3 + R.flicker2, t5 = t4 + R.settle, t6 = t5 + R.grow;
    if (t < t1) return { level: 0, radius: R.radiusFlicker };

    if (reducedFlicker && t < t5) {
        // One smooth pulse in place of the flickers, same total length.
        const k = invLerp(t1, t5, t);
        return { level: ease.inOutSine(k), radius: lerp(R.radiusFlicker, R.radiusSettle, ease.inOutSine(k)) };
    }

    if (t < t2) {
        // First flicker: a tiny dim glow with soft edges (no hard strobe).
        const k = invLerp(t1, t2, t);
        return { level: R.flicker1Level * Math.sin(Math.PI * k), radius: R.radiusFlicker };
    }
    if (t < t3) return { level: 0, radius: R.radiusFlicker };
    if (t < t4) {
        // Second flicker: steadier. Rises, dips slightly, and carries straight into the settle.
        const k = invLerp(t3, t4, t);
        const rise = ease.outCubic(clamp(k * 2.2));
        const dip = 1 - 0.25 * Math.sin(Math.PI * clamp((k - 0.45) / 0.4));
        return { level: R.flicker2Level * rise * dip, radius: R.radiusFlicker };
    }
    if (t < t5) {
        const k = ease.inOutSine(invLerp(t4, t5, t));
        return { level: lerp(R.flicker2Level, 1, k), radius: lerp(R.radiusFlicker, R.radiusSettle, k) };
    }
    if (t < t6) {
        const k = ease.inOutCubic(invLerp(t5, t6, t));
        return { level: 1, radius: lerp(R.radiusSettle, R.radiusFinal, k) };
    }
    return { level: 1, radius: R.radiusFinal };
}

export class LightDirector {
    constructor(app, clock) {
        this.app = app;
        this.clock = clock;

        // The anchor follows the parent (or the pair) once play begins.
        this.anchor = new Vec3();
        this.anchorTarget = new Vec3();
        this.follow = null; // a function returning a Vec3 to follow, or null

        // Key light: high and slightly in front, casts the soft shadows.
        this.key = new Entity('warm-key');
        this.key.addComponent('light', {
            type: 'omni',
            color: LOOK.warm,
            intensity: 0,
            range: 2,
            falloffMode: LIGHTFALLOFF_LINEAR,
            castShadows: true,
            shadowType: SHADOW_PCF3_32F,
            shadowResolution: 1024,
            shadowBias: 0.2,
            normalOffsetBias: 0.05
        });
        app.root.addChild(this.key);

        // Fill light: wider and softer, no shadows. Shapes the falloff of the pool into the dark.
        this.fill = new Entity('warm-fill');
        this.fill.addComponent('light', {
            type: 'omni',
            color: LOOK.warmCore,
            intensity: 0,
            range: 3,
            falloffMode: LIGHTFALLOFF_LINEAR,
            castShadows: false
        });
        app.root.addChild(this.fill);

        // Second anchor, used only by the ending: a smaller pool of warmth around the grandparent.
        this.second = new Entity('warm-second');
        this.second.addComponent('light', { type: 'omni', color: LOOK.warm, intensity: 0, range: 1, falloffMode: LIGHTFALLOFF_LINEAR, castShadows: false });
        app.root.addChild(this.second);

        // Live values the rest of the game nudges.
        this.level = 0; // 0..1 overall brightness of the relationship light
        this.radius = REVEAL.radiusFlicker;
        this.gather = 0; // 0..1 how much the light gathers around joined hands while holding
        this.gatherTarget = 0;
        this.unsteady = 0; // 0..1 a gentle waver before the baby settles; never a strobe
        this.unsteadyTarget = 0;
        this.intensityScale = 1.0; // master brightness, tuned against the reference shot
        this.revealing = false;
        this.beat = 0; // a soft swell on each heartbeat while holding
        this._t = 0;
    }

    /** Called on each heartbeat while holding: the warm light swells very slightly in time. */
    pulse(strength = 1) {
        if (!settings.reducedFlicker) this.beat = Math.max(this.beat, strength);
    }

    /** Ease the relationship light to a level and radius: used between chapters as the world grows. */
    setRelationship(level, radius, seconds = 2) {
        const l0 = this.level, r0 = this.radius;
        return this.clock.tween(seconds, k => {
            this.level = lerp(l0, level, k);
            this.radius = lerp(r0, radius, k);
        });
    }

    /** Snap the relationship light (e.g. in the dark between scenes). */
    snapRelationship(level, radius) {
        this.level = level;
        this.radius = radius;
    }

    setAnchor(v, snap = false) {
        this.anchorTarget.copy(v);
        if (snap) this.anchor.copy(v);
    }

    update(dt) {
        this._t += dt;
        if (this.follow) this.anchorTarget.copy(this.follow());
        this.anchor.x = damp(this.anchor.x, this.anchorTarget.x, 3, dt);
        this.anchor.y = damp(this.anchor.y, this.anchorTarget.y, 3, dt);
        this.anchor.z = damp(this.anchor.z, this.anchorTarget.z, 3, dt);

        this.gather = damp(this.gather, this.gatherTarget, 5, dt);
        this.unsteady = damp(this.unsteady, this.unsteadyTarget, 1.0, dt);

        // A slow breathing waver (two incommensurate sines), never fast enough to read as a flicker.
        const waver = 1 - this.unsteady * 0.12 * (0.5 + 0.5 * Math.sin(this._t * 1.7) * Math.sin(this._t * 0.63 + 1));

        this.beat = damp(this.beat, 0, 3.5, dt);
        const g = this.gather;
        const level = this.level * waver * (1 + 0.07 * this.beat) * this.intensityScale;
        const radius = this.radius * (1 - 0.1 * g);

        const a = this.anchor;
        // While the pool is small the light sits low, just in front of the pair's chest, so the
        // first flickers glow on parent and baby and their shadow falls behind them, never across
        // the pool at their feet. As it grows it rises and moves further toward the camera side.
        const k = clamp(radius / REVEAL.radiusFinal);
        this.key.setPosition(a.x + 0.35 + 0.4 * k, a.y + 0.85 + 0.7 * k, a.z + 0.4 + 0.45 * k);
        this.key.light.intensity = level * (2.0 + 0.5 * g);
        this.key.light.range = radius * 1.5;

        this.fill.setPosition(a.x + 0.2 * k + 0.35, a.y + 1.45, a.z + 0.3 * k + 0.5); // high and camera-side, so the pair isn't burnt out
        this.fill.light.intensity = level * (0.9 + 0.4 * g);
        this.fill.light.range = radius * 1.1;
    }

    /**
     * BirthLightReveal. Plays the opening from total black to the grown pool of light.
     * marks.anchor: where the light gathers (the parent's mark).
     * opts.second: { pos, radius } for the ending's extra pool around the grandparent, revealed after the grow.
     * opts.onPhase(name): called at each phase so music and narration stay in step.
     */
    async birthLightReveal(marks, opts = {}) {
        this.revealing = true;
        this.follow = null;
        this.setAnchor(marks.anchor, true);
        this.gather = this.gatherTarget = 0;
        this.unsteady = this.unsteadyTarget = 0;
        const reduced = settings.reducedFlicker;
        const R = REVEAL;
        const phases = [
            ['black', 0],
            ['flicker1', R.black],
            ['gap', R.black + R.flicker1],
            ['flicker2', R.black + R.flicker1 + R.gap],
            ['settle', R.black + R.flicker1 + R.gap + R.flicker2],
            ['grow', R.black + R.flicker1 + R.gap + R.flicker2 + R.settle]
        ];
        let next = 0;
        let t = 0;
        await this.clock.every(dt => {
            t += dt;
            while (next < phases.length && t >= phases[next][1]) opts.onPhase?.(phases[next++][0]);
            const c = revealCurve(t, reduced);
            this.level = c.level;
            this.radius = c.radius;
            return t >= REVEAL_TOTAL;
        });
        opts.onPhase?.('done');

        if (opts.second) {
            // The one difference at the ending: the glow keeps spreading, a little past chapter 1's edge.
            const s = opts.second;
            this.second.setPosition(s.pos.x + 0.35, s.pos.y + 1.0, s.pos.z + 0.35);
            await this.clock.tween(3.5, k => {
                this.radius = lerp(R.radiusFinal, R.radiusFinal * 1.15, k);
                this.second.light.intensity = k * 2.4 * this.intensityScale;
                this.second.light.range = s.radius * 1.4 * k;
            }, ease.inOutCubic);
        }
        this.revealing = false;
    }
}
