// The stage: which diorama is showing, and the world's own light.
// At first only the warm relationship light exists. As the child grows, the wider world gets
// its own natural light; the parent's warmth remains, but the child's world no longer depends on it.

import { Entity, Color, Vec3, BoundingBox, SHADOW_PCF5_32F, SHADOWUPDATE_NONE, SHADOWUPDATE_REALTIME, SHADOWUPDATE_THISFRAME } from 'playcanvas';
import { buildHouse } from './world/house.js';
import { buildOutdoors } from './world/outdoors.js';
import { buildHospital } from './world/hospital.js';
import { buildCandle } from './world/candle.js';
import { batchStatics } from './world/build.js';
import { setMetalLight } from './world/carve.js';
import { UNDERSIDE_MASK } from './world/diorama.js';
import { LOOK } from './look.js';
import { lerp } from './util.js';

// World light presets live in LOOK.lighting.presets (src/look.js). resolve() flattens one, with
// its base, into linear light energies the stage can ease between.
const P = LOOK.lighting.presets;
const lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const energy = l => l.color.map(c => lin(c) * l.intensity); // linear rgb

function merged(name) {
    const p = P[name];
    if (!p) throw new Error(`no light preset ${name}`);
    return p.base ? { ...merged(p.base), ...p } : p;
}

export function resolve(name) {
    const p = merged(name);
    return {
        sun: energy(p.key), sunAngle: p.key.angle, sky: energy(p.sky), ground: energy(p.bounce), ambient: energy(p.ambient),
        bgTop: p.backdrop[0], bgBottom: p.backdrop[1], window: p.window, windowLight: p.windowLight, windowGlow: p.windowGlow ?? 1,
        fireflies: p.fireflies ?? 0, underside: p.underside ?? 0, lamps: !!p.lamps, followWarm: !!p.followWarm
    };
}
export const PRESETS = Object.fromEntries(Object.keys(P).map(k => [k, resolve(k)]));

const _col = new Color(); // scratch: the setters copy it
const MIXED = ['sun', 'sunAngle', 'sky', 'ground', 'ambient', 'bgTop', 'bgBottom', 'window', 'windowLight', 'fireflies', 'underside'];

/**
 * Give a light a linear energy. The engine linearises a light's colour and raises an intensity
 * below 1 to the power 2.2, so split the energy into a normalised colour and a strength that
 * comes back out as exactly this.
 */
function setEnergy(light, rgb) {
    const m = Math.max(rgb[0], rgb[1], rgb[2]);
    if (m <= 1e-6) {
        light.intensity = 0;
        return;
    }
    light.color = _col.set(rgb[0] / m, rgb[1] / m, rgb[2] / m).gamma();
    light.intensity = m >= 1 ? m : Math.pow(m, 1 / 2.2);
}

export class Stage {
    constructor(app, clock, camera, backdrop = null) {
        this.app = app;
        this.backdrop = backdrop;
        this.clock = clock;
        this.camera = camera;
        this.house = buildHouse(app);
        this.outdoors = buildOutdoors(app);
        this.hospital = buildHospital(app);
        this.candle = buildCandle(app, clock);
        this.sets = { house: this.house.root, outdoors: this.outdoors.root, hospital: this.hospital.root, candle: this.candle.root };
        // The candle flickers and smokes, so it isn't batched; the three sets are.
        for (const k of ['house', 'outdoors', 'hospital']) batchStatics(app, k, this[k].root, this[k].dynamic);

        const L = LOOK.light;
        this.sun = new Entity('sun');
        this.sun.addComponent('light', {
            type: 'directional',
            color: new Color(1, 0.95, 0.86),
            intensity: 0,
            castShadows: true,
            shadowType: SHADOW_PCF5_32F,
            shadowResolution: L.sun.shadowResolution,
            shadowDistance: L.sun.shadowDistance,
            shadowBias: L.sun.shadowBias,
            normalOffsetBias: L.sun.normalOffsetBias
        });
        app.root.addChild(this.sun);
        // The sun's shadow covers a fixed box round the camera's focus. (Fitting it to the view
        // frustum, the default, only shades the first shadowDistance metres in front of the lens,
        // and the orthographic camera stands far back, so the scene itself got no sun shadow.)
        const B = L.sun.bounds;
        this._sunBox = new BoundingBox(new Vec3(0, B.height / 2, 0), new Vec3(B.across, B.height / 2, B.across));
        this.sun.light.shadowBounds = this._sunBox; // set once here: the first set recompiles shaders

        // The night under the chunk: a soft light from the camera's side and a little below that
        // reaches only the earth, roots and joists, so the floating island reads in the dark.
        const U = LOOK.diorama.earth.light;
        this.underside = new Entity('underside-light');
        this.underside.addComponent('light', { type: 'directional', color: U.color, intensity: 0, castShadows: false, affectSpecularity: false, mask: UNDERSIDE_MASK });
        this.underside.setEulerAngles(U.angle[0], U.angle[1], 0);
        app.root.addChild(this.underside);

        // Hemisphere fill: no shadows, no specular, just the colour of the sky and the ground.
        const fill = (name, angle) => {
            const e = new Entity(name);
            e.addComponent('light', { type: 'directional', color: new Color(0, 0, 0), intensity: 1, castShadows: false, affectSpecularity: false });
            e.setEulerAngles(angle[0], angle[1], 0);
            app.root.addChild(e);
            return e;
        };
        this.sky = fill('sky-fill', L.skyAngle);
        this.bounce = fill('ground-bounce', L.bounceAngle);
        this.fireflies = app.root.findByTag('fireflies');
        this.warm = 0; // the relationship light's level, for presets that follow it
        this.current = null;
        this.preset = PRESETS.BirthReveal;
        this._cur = null;
        this.apply(PRESETS.BirthReveal);
    }

    show(name) {
        for (const [k, e] of Object.entries(this.sets)) e.enabled = k === name;
        this.current = name;
        this.refreshShadows();
    }

    /**
     * Lamps and windows never move, so their shadow maps are drawn once and kept. Redraw them when
     * the scene changes under them: a set shown, an era's furniture changed, the lamps switched.
     */
    refreshShadows() {
        for (const e of this.app.root.findByTag('static-shadow')) {
            if (e.light) e.light.shadowUpdateMode = SHADOWUPDATE_THISFRAME;
        }
    }

    /** Apply a world-light preset (LOOK.lighting.presets), easing over `seconds` (0 = instantly). */
    async light(name, seconds = 0) {
        const to = PRESETS[name];
        if (!to) throw new Error(`no light preset ${name}`);
        const from = this._cur;
        this.presetName = name;
        this.preset = to;
        this.house.setLamps(to.lamps);
        this.refreshShadows();
        if (seconds <= 0) return this.apply(to);
        await this.clock.tween(seconds, k => this.apply(this._mix(from, to, k)));
    }

    _mix(a, b, k) {
        const out = {};
        for (const key of MIXED) {
            const x = a[key] ?? b[key], y = b[key] ?? a[key];
            if (x === undefined) continue;
            out[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : lerp(x, y, k);
        }
        return out;
    }

    apply(p) {
        const prev = this._cur ?? {};
        this._cur = { ...prev, ...p };
        const c = this._cur;
        // Lights stay enabled and fade to zero instead of switching off: enabling a light changes
        // every lit shader, which would compile mid-play. A dark sun just stops rendering its shadow.
        const sun = this.sun.light;
        setEnergy(sun, c.sun);
        const sunOn = Math.max(...c.sun) > 0.001;
        const mode = sunOn ? SHADOWUPDATE_REALTIME : SHADOWUPDATE_NONE;
        if (sun.shadowUpdateMode !== mode) sun.shadowUpdateMode = mode;
        const angle = c.sunAngle ?? [45, 40];
        this.sun.setEulerAngles(angle[0], angle[1], 0);
        setEnergy(this.sky.light, c.sky);
        setEnergy(this.bounce.light, c.ground);
        // The ambient is a plain colour the engine linearises: write in place, never alias the scratch.
        this.app.scene.ambientLight.copy(_col.set(...c.ambient).gamma());
        // Bare metal reflects the room's fill: as bright as the sky and ambient, none in the black.
        const lum = v => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
        setMetalLight(Math.min(1, (lum(c.sky) + lum(c.ambient)) * LOOK.materials.metalFill));
        this.backdrop?.set(c.bgTop, c.bgBottom);
        this.camera.camera.clearColor = _col.set(...c.bgBottom);
        this.house.setWindows(_col.set(...c.window), c.windowLight, this.preset?.windowGlow ?? 1);
        this.hospital.setWindowLight?.(c.windowLight);
        this._night();
    }

    /** The fireflies and the earth's night light; in the reveal they rise only with the warm light. */
    _night() {
        const c = this._cur;
        const k = this.preset.followWarm ? Math.min(1, this.warm) : 1;
        const U = LOOK.diorama.earth.light;
        const under = c.underside * U.intensity * k;
        if (this.underside.light.intensity !== under) this.underside.light.intensity = under;
        const ff = LOOK.air.fireflies.intensity * c.fireflies * k;
        for (const e of this.fireflies) for (const ps of e.findComponents('particlesystem')) if (ps.intensity !== ff) ps.intensity = ff;
    }

    update(dt, warm = 0) {
        this.warm = warm;
        if (this._cur) this._night();
        if (this.current === 'candle') this.candle.update(dt);
    }

    /** Keep the sun's shadow box centred on what the camera looks at. */
    followSun(focus) {
        this._sunBox.center.set(focus.x, this._sunBox.halfExtents.y, focus.z);
        this.sun.light.shadowBounds = this._sunBox;
    }
}

export { LOOK };
