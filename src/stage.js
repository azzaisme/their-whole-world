// The stage: which diorama is showing, and the world's own light.
// At first only the warm relationship light exists. As the child grows, the wider world gets
// its own natural light; the parent's warmth remains, but the child's world no longer depends on it.

import { Entity, Color, SHADOW_PCF3_32F } from 'playcanvas';
import { buildHouse } from './world/house.js';
import { buildOutdoors } from './world/outdoors.js';
import { buildHospital } from './world/hospital.js';
import { buildCandle } from './world/candle.js';
import { LOOK } from './look.js';
import { lerp } from './util.js';

// World light presets: sun (directional), ambient, background, lamps, window glow.
export const PRESETS = {
    night: { sun: 0, ambient: [0.004, 0.003, 0.003], bg: [0, 0, 0], lamps: false, window: [0.05, 0.07, 0.13] },
    evening: { sun: 0.0, ambient: [0.03, 0.025, 0.03], bg: [0.01, 0.01, 0.02], lamps: true, window: [0.08, 0.1, 0.22], sunColor: [1, 0.7, 0.45], sunAngle: [40, 60] },
    morning: { sun: 1.3, ambient: [0.2, 0.2, 0.24], bg: [0.04, 0.05, 0.08], lamps: false, window: [0.75, 0.86, 0.95], sunColor: [1, 0.9, 0.78], sunAngle: [48, 40] },
    day: { sun: 1.55, ambient: [0.24, 0.24, 0.28], bg: [0.05, 0.06, 0.09], lamps: false, window: [0.8, 0.9, 1.0], sunColor: [1, 0.95, 0.86], sunAngle: [55, 30] },
    sunset: { sun: 0.9, ambient: [0.1, 0.07, 0.07], bg: [0.04, 0.025, 0.03], lamps: true, window: [0.95, 0.6, 0.35], sunColor: [1, 0.6, 0.35], sunAngle: [22, 65] },
    afternoon: { sun: 1.1, ambient: [0.16, 0.14, 0.13], bg: [0.04, 0.035, 0.04], lamps: false, window: [1.0, 0.85, 0.6], sunColor: [1, 0.82, 0.6], sunAngle: [32, 55] },
    hospital: { sun: 0.8, ambient: [0.2, 0.21, 0.23], bg: [0.03, 0.035, 0.045], lamps: true, window: [0.8, 0.88, 0.95], sunColor: [0.9, 0.95, 1.0], sunAngle: [40, 20] },
    menu: { sun: 0, ambient: [0.003, 0.002, 0.002], bg: [0, 0, 0], lamps: false, window: [0.05, 0.07, 0.13] }
};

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

        this.sun = new Entity('sun');
        this.sun.addComponent('light', {
            type: 'directional',
            color: new Color(1, 0.95, 0.86),
            intensity: 0,
            castShadows: true,
            shadowType: SHADOW_PCF3_32F,
            shadowResolution: 2048,
            shadowDistance: 30,
            shadowBias: 0.3,
            normalOffsetBias: 0.05
        });
        app.root.addChild(this.sun);
        this.current = null;
        this.preset = PRESETS.night;
        this.apply(PRESETS.night);
    }

    show(name) {
        for (const [k, e] of Object.entries(this.sets)) e.enabled = k === name;
        this.current = name;
    }

    /** Apply a world-light preset, easing over `seconds` (0 = instantly). */
    async light(name, seconds = 0) {
        const to = PRESETS[name];
        const from = this._snapshot();
        this.house.setLamps(to.lamps);
        this.house.setWindows(new Color(...to.window));
        if (seconds <= 0) return this.apply(to);
        await this.clock.tween(seconds, k => this.apply(this._mix(from, to, k)));
    }

    _snapshot() {
        const a = this.app.scene.ambientLight, bg = this.camera.camera.clearColor;
        const l = this.sun.light;
        return { sun: l.intensity, ambient: [a.r, a.g, a.b], bg: [bg.r, bg.g, bg.b], sunColor: [l.color.r, l.color.g, l.color.b], sunAngle: this._angle ?? [45, 40] };
    }

    _mix(a, b, k) {
        const m = (x, y) => x.map((v, i) => lerp(v, y[i], k));
        return { sun: lerp(a.sun, b.sun, k), ambient: m(a.ambient, b.ambient), bg: m(a.bg, b.bg), sunColor: m(a.sunColor, b.sunColor ?? a.sunColor), sunAngle: m(a.sunAngle, b.sunAngle ?? a.sunAngle) };
    }

    apply(p) {
        this.sun.light.intensity = p.sun;
        this.sun.light.enabled = p.sun > 0.001;
        if (p.sunColor) this.sun.light.color = new Color(...p.sunColor);
        this._angle = p.sunAngle ?? this._angle ?? [45, 40];
        this.sun.setEulerAngles(this._angle[0], this._angle[1], 0);
        this.app.scene.ambientLight = new Color(...p.ambient);
        this.camera.camera.clearColor = new Color(...p.bg);
    }

    update(dt) {
        if (this.current === 'candle') this.candle.update(dt);
    }
}

export { LOOK };
