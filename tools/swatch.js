// Look-check probe (dev only): a swatch card under the current light, and switches that bypass one
// part of the picture at a time, so a colour cast can be traced to its cause.
//   eval:import('/tools/swatch.js').then(m=>m.swatch())        lays the card at the camera's focus
//   eval:import('/tools/swatch.js').then(m=>m.bypass('grade'))  grade | vignette | warm | ssao | dof | bloom | fill | sun | tonemap
// swatch() returns where each patch lands on screen (CSS pixels), for sampling the saved frame.

import { Entity, StandardMaterial, Color, Vec3, TONEMAP_LINEAR, SSAOTYPE_NONE } from 'playcanvas';

// Linear albedos: white 0.8 (sRGB 0.906), middle grey 0.18 (sRGB 0.46), and a few palette swatches
// from docs/visual-overhaul.md section 4, given in sRGB.
const PATCHES = [
    ['white', [0.906, 0.906, 0.906]],
    ['grey', [0.46, 0.46, 0.46]],
    ['dark', [0.2, 0.2, 0.2]],
    ['grass', [0x83 / 255, 0xa9 / 255, 0x6c / 255]],
    ['asphalt', [0x81 / 255, 0x89 / 255, 0x8e / 255]],
    ['paving', [0xd5 / 255, 0xd0 / 255, 0xc5 / 255]],
    ['cream', [0xf4 / 255, 0xe9 / 255, 0xd5 / 255]],
    ['powder', [0xa7 / 255, 0xc1 / 255, 0xcf / 255]]
];

export function swatch({ size = 0.16, at = null } = {}) {
    const game = window.game;
    const app = game.app;
    const focus = at ? new Vec3(...at) : game.camera.focus.clone();
    const root = new Entity('swatch-card');
    app.root.addChild(root);
    const out = {};
    const cam = game.camera.camera.camera;
    const right = new Vec3(1, 0, -1).normalize(); // across the screen at yaw 45
    PATCHES.forEach(([name, c], i) => {
        const m = new StandardMaterial();
        m.diffuse = new Color(...c);
        m.gloss = 0.2;
        m.metalness = 0;
        m.useMetalness = true;
        m.update();
        // a cube on the floor: its top faces the sky, its two front faces show the lit and shaded side
        const e = new Entity(name);
        e.addComponent('render', { type: 'box', material: m });
        e.setLocalScale(size, size, size);
        const p = focus.clone().add(right.clone().mulScalar((i - (PATCHES.length - 1) / 2) * size * 1.4));
        p.y = size / 2 + 0.002;
        e.setPosition(p);
        root.addChild(e);
        const s = cam.worldToScreen(new Vec3(p.x, p.y + size / 2, p.z)); // the top face
        const l = cam.worldToScreen(new Vec3(p.x - size * 0.35, p.y, p.z + size / 2)); // the face toward +z
        const r = cam.worldToScreen(new Vec3(p.x + size / 2, p.y, p.z - size * 0.35)); // the face toward +x
        out[name] = { top: [s.x, s.y].map(Math.round), z: [l.x, l.y].map(Math.round), x: [r.x, r.y].map(Math.round) };
    });
    game.step?.(0);
    return JSON.stringify(out);
}

/** Switch one part of the picture off, for a before/after pair. */
export function bypass(what) {
    const game = window.game;
    const f = game.camera.frame;
    const st = game.stage;
    switch (what) {
        case 'grade': f.grading.enabled = false; break;
        case 'vignette':
            game.camera.vignetteTarget = { intensity: 0, inner: 1, outer: 2 };
            Object.assign(game.camera.vignette, game.camera.vignetteTarget);
            f.vignette.intensity = 0;
            break;
        case 'warm': game.light.intensityScale = 0; break;
        case 'ssao': f.ssao.type = SSAOTYPE_NONE; break;
        case 'dof': f.dof.enabled = false; break;
        case 'bloom': f.bloom.intensity = 0; break;
        case 'fill': st.apply({ sky: [0, 0, 0], ground: [0, 0, 0], ambient: [0, 0, 0] }); break;
        case 'sun': st.apply({ sunColor: [1, 1, 1] }); break;
        case 'tonemap': f.rendering.toneMapping = TONEMAP_LINEAR; break;
        case 'msaa': f.rendering.samples = 1; break;
        default: return `unknown ${what}`;
    }
    f.update();
    game.step?.(0);
    return `bypassed ${what}`;
}
