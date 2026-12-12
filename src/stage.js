// The stage: which diorama is showing, and the world's own light.
// At first only the warm relationship light exists. As the child grows, the wider world gets
// its own natural light; the parent's warmth remains, but the child's world no longer depends on it.

import { Entity, Color, Vec3, BoundingBox, SHADOW_PCF5_32F, SHADOWUPDATE_NONE, SHADOWUPDATE_REALTIME, SHADOWUPDATE_THISFRAME } from 'playcanvas';
import { buildHouse } from './world/house.js';
import { buildOutdoors } from './world/outdoors.js';
import { buildHospital } from './world/hospital.js';
import { buildCandle } from './world/candle.js';
import { batchStatics } from './world/build.js';
import { UNDERSIDE_MASK } from './world/diorama.js';
import { LOOK } from './look.js';
import { lerp } from './util.js';

// World light presets.
//   sun / sunColor / sunAngle: the directional key. sky / ground: hemisphere fill from above and
//   bounce from below (colour already scaled by intensity). ambient: the flat floor under it all.
//   window: the glass colour; windowLight: the daylight that falls through it (colour x intensity).
// Daylight presets pair a warm sun with a cool sky, so lit and shaded sides differ in hue,
// not only in brightness. Night and menu stay fully black outside the warm light.
export const PRESETS = {
    night: { sun: 0, ambient: [0.004, 0.003, 0.003], sky: [0, 0, 0], ground: [0, 0, 0], bg: [0, 0, 0], lamps: false, window: [0.05, 0.07, 0.13], windowLight: [0, 0, 0] },
    evening: { sun: 0, ambient: [0.036, 0.034, 0.05], sky: [0.05, 0.065, 0.13], ground: [0.06, 0.036, 0.024], bg: [0.012, 0.01, 0.012], lamps: true, window: [0.07, 0.1, 0.24], windowLight: [0.05, 0.08, 0.2], sunColor: [1, 0.7, 0.45], sunAngle: [40, 60] },
    morning: { sun: 1.7, ambient: [0.055, 0.06, 0.075], sky: [0.25, 0.28, 0.38], ground: [0.12, 0.09, 0.06], bg: [0.022, 0.02, 0.022], lamps: false, window: [0.75, 0.86, 0.95], windowLight: [1.5, 1.4, 1.2], sunColor: [1, 0.88, 0.72], sunAngle: [42, 40] },
    day: { sun: 1.75, ambient: [0.05, 0.055, 0.07], sky: [0.24, 0.27, 0.35], ground: [0.14, 0.1, 0.06], bg: [0.024, 0.022, 0.022], lamps: false, window: [0.8, 0.9, 1.0], windowLight: [1.8, 1.75, 1.6], sunColor: [1, 0.93, 0.8], sunAngle: [52, 30] },
    sunset: { sun: 1.1, ambient: [0.06, 0.05, 0.07], sky: [0.14, 0.14, 0.3], ground: [0.14, 0.07, 0.045], bg: [0.02, 0.014, 0.014], lamps: true, window: [1.0, 0.62, 0.38], windowLight: [1.5, 0.85, 0.42], sunColor: [1, 0.64, 0.4], sunAngle: [20, 65] },
    afternoon: { sun: 1.5, ambient: [0.045, 0.045, 0.055], sky: [0.21, 0.22, 0.3], ground: [0.15, 0.1, 0.05], bg: [0.024, 0.02, 0.019], lamps: false, window: [1.0, 0.85, 0.6], windowLight: [2.0, 1.6, 1.0], sunColor: [1, 0.8, 0.56], sunAngle: [32, 55] },
    // Soft and a little warm: a room someone has sat in for days, not a clinic. The window patch
    // stays gentle so the floor in front of the bed never burns out.
    hospital: { sun: 0.72, ambient: [0.085, 0.08, 0.075], sky: [0.22, 0.22, 0.24], ground: [0.09, 0.075, 0.06], bg: [0.02, 0.02, 0.022], lamps: true, window: [0.85, 0.88, 0.9], windowLight: [0.3, 0.3, 0.3], sunColor: [1.0, 0.95, 0.88], sunAngle: [40, 20] },
    menu: { sun: 0, ambient: [0.003, 0.002, 0.002], sky: [0, 0, 0], ground: [0, 0, 0], bg: [0, 0, 0], lamps: false, window: [0.05, 0.07, 0.13], windowLight: [0, 0, 0] }
};

const _col = new Color(); // scratch: the setters copy it

const MIXED = ['sun', 'ambient', 'sky', 'ground', 'bg', 'window', 'windowLight', 'sunColor', 'sunAngle'];

export class Stage {
    constructor(app, clock, camera) {
        this.app = app;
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
        this.underside.addComponent('light', { type: 'directional', color: U.color, intensity: U.intensity, castShadows: false, affectSpecularity: false, mask: UNDERSIDE_MASK });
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
        this.current = null;
        this.preset = PRESETS.night;
        this._cur = null;
        this.apply(PRESETS.night);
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

    /** Apply a world-light preset, easing over `seconds` (0 = instantly). */
    async light(name, seconds = 0) {
        const to = PRESETS[name];
        const from = this._cur;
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
        sun.intensity = c.sun;
        const sunOn = c.sun > 0.001;
        if (sun.enabled !== true) sun.enabled = true;
        const mode = sunOn ? SHADOWUPDATE_REALTIME : SHADOWUPDATE_NONE;
        if (sun.shadowUpdateMode !== mode) sun.shadowUpdateMode = mode;
        if (c.sunColor) sun.color = _col.set(...c.sunColor);
        const angle = c.sunAngle ?? [45, 40];
        this.sun.setEulerAngles(angle[0], angle[1], 0);
        const setFill = (e, col) => {
            if (!e.light.enabled) e.light.enabled = true;
            e.light.color = _col.set(col[0], col[1], col[2]);
        };
        setFill(this.sky, c.sky);
        setFill(this.bounce, c.ground);
        this.app.scene.ambientLight.set(...c.ambient); // a plain field: write in place, never alias the scratch
        this.camera.camera.clearColor = _col.set(...c.bg);
        this.house.setWindows(_col.set(...c.window), c.windowLight);
        this.hospital.setWindowLight?.(c.windowLight);
    }

    update(dt) {
        if (this.current === 'candle') this.candle.update(dt);
    }

    /** Keep the sun's shadow box centred on what the camera looks at. */
    followSun(focus) {
        this._sunBox.center.set(focus.x, this._sunBox.halfExtents.y, focus.z);
        this.sun.light.shadowBounds = this._sunBox;
    }
}

export { LOOK };
