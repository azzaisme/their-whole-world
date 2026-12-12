// Model grid for picking scenery. Run in the page (dev server) after boot:
//   eval:import('/tools/kitgrid.js').then(m=>m.grid(['ph/Rockingchair_01/Rockingchair_01_1k', ...]))
// Hides the sets and lines the models up in rows facing the camera on a plain floor in day
// light, with an adult beside them for scale. Paths are under public/models/ without .gltf.
import { Vec3, Entity, Color, BoundingBox } from 'playcanvas';
import { prim } from '/src/world/build.js';
import { createFigure } from '/src/characters/pegdoll.js';
import { person } from '/src/cast.js';

function load(app, path) {
    return new Promise(res => app.assets.loadFromUrl(`/models/${path}.gltf`, 'container', (err, a) => res(err ? null : a)));
}

export async function grid(paths, { per = 6, gap = 1.3, view = 4, light = 'day', heights = {} } = {}) {
    const game = window.game, app = game.app;
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.child?.root && (game.child.root.enabled = false);
    game.stage.light(light, 0);
    const root = new Entity('grid');
    app.root.addChild(root);
    const o = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [o.x, -0.05, o.z], scale: [20, 0.1, 20], color: new Color(0.62, 0.52, 0.42) });
    const rows = Math.ceil(paths.length / per);
    const out = [];
    for (let i = 0; i < paths.length; i++) {
        const a = await load(app, paths[i]);
        const ai = i % per, gi = Math.floor(i / per);
        const x = (ai - (Math.min(per, paths.length) - 1) / 2) * gap, z = (gi - (rows - 1) / 2) * gap;
        const wrap = new Entity(paths[i]);
        wrap.setPosition(o.x + x * 0.707 + z * 0.707, 0, o.z - x * 0.707 + z * 0.707);
        root.addChild(wrap);
        if (!a) { out.push([paths[i], 'FAIL']); continue; }
        const e = a.resource.instantiateRenderEntity({ castShadows: true, receiveShadows: true });
        wrap.addChild(e);
        const box = new BoundingBox(); let first = true;
        for (const r of e.findComponents('render')) for (const mi of r.meshInstances) { if (first) box.copy(mi.aabb); else box.add(mi.aabb); first = false; }
        const s = box.halfExtents.clone().mulScalar(2);
        const want = heights[paths[i]];
        if (want) e.setLocalScale(want / s.y, want / s.y, want / s.y);
        out.push([paths[i], s.x.toFixed(2), s.y.toFixed(2), s.z.toFixed(2)]);
    }
    const f = createFigure(app, { ...person(0), name: 'scale' });
    root.addChild(f.root);
    f.root.setPosition(o.x - (per / 2 + 0.3) * gap * 0.707, 0, o.z + (per / 2 + 0.3) * gap * 0.707);
    f.root.setEulerAngles(0, 45, 0);
    f.snap();
    game.tickers.add(dt => f.update(dt));
    game.camera.follow = null;
    game.camera.snap(o.clone().add(new Vec3(0, 0.4, 0)), view);
    return JSON.stringify(out);
}
