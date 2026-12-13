// Character lineup for look checks. Run in the page (dev server) after boot:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1&chapter=3" out "t5|t5|eval:import('/tools/lineup.js').then(m=>m.lineup())|t2|s:lineup"
// Hides the room, stands every generation at every age in a row on a plain floor, day light.
import { Vec3, Entity, Color } from 'playcanvas';
import { createFigure, createNewborn } from '/src/characters/pegdoll.js';
import { person, AGES } from '/src/cast.js';
import { prim } from '/src/world/build.js';
import { LOOK } from '/src/look.js';

export function lineup({ ages = ['toddler', 'school', 'teen', 'adult'], gens = [0, 1, 2, 3], height = 1.5, pose = null } = {}) {
    const game = window.game;
    const app = game.app;
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.child?.root && (game.child.root.enabled = false);
    game.stage.light('HomeSoftDay', 0);
    const root = new Entity('lineup');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [8, 0.1, 8], color: new Color(0.62, 0.52, 0.42) });
    const figs = [];
    gens.forEach((g, gi) => ages.forEach((a, ai) => {
        const model = `p${g}-${a}`;
        const f = createFigure(app, { ...person(g), ...AGES[a], model, height: window.game.people?.height?.[a] ?? LOOK.people.height[a] ?? AGES[a].height, name: `lineup-${g}-${a}` });
        root.addChild(f.root);
        // Rows along the camera's right vector so everyone faces the camera.
        const x = (ai - (ages.length - 1) / 2) * 0.62, z = (gi - (gens.length - 1) / 2) * 1.1;
        f.root.setPosition(origin.x + x * 0.707 + z * 0.707, 0, origin.z - x * 0.707 + z * 0.707);
        f.root.setEulerAngles(0, 45, 0);
        if (pose) pose(f, a);
        f.snap();
        figs.push(f);
    }));
    const nb = createNewborn(app, { ...person(1), swaddle: person(1).scarf, model: 'p1-baby' });
    root.addChild(nb.root);
    nb.root.setPosition(origin.x + 1.6, 0.25, origin.z + 1.6);
    game.tickers.add(dt => { for (const f of figs) f.update(dt); nb.update(dt); });
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, 0.45, 0)), height);
    return figs.length;
}

/** Detailed people by model id, in rows of `per`, facing the camera (tools/people). */
export async function people(ids, { height = 1.56, per = 6, view = 2.2, gap = 0.62, pose = null, back = false, focus = 0.7, yaw = null } = {}) {
    const game = window.game;
    const app = game.app;
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.child?.root && (game.child.root.enabled = false);
    game.stage.light('HomeSoftDay', 0);
    await (await import('/src/characters/people.js')).loadPeople(app, ids);
    const root = new Entity('people');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [10, 0.1, 10], color: new Color(0.62, 0.52, 0.42) });
    const figs = [];
    const rows = Math.ceil(ids.length / per);
    ids.forEach((id, i) => {
        const h = typeof height === 'function' ? height(id) : height;
        const f = createFigure(app, { ...person(0), top: undefined, bottom: undefined, hair: undefined, model: id, height: h, name: id });
        const ai = i % per, gi = Math.floor(i / per);
        const x = (ai - (Math.min(per, ids.length) - 1) / 2) * gap, z = (gi - (rows - 1) / 2) * 1.0;
        f.root.setPosition(origin.x + x * 0.707 + z * 0.707, 0, origin.z - x * 0.707 + z * 0.707);
        f.root.setEulerAngles(0, yaw ?? (back ? 225 : 45), 0);
        if (pose) pose(f, id);
        f.snap();
        figs.push(f);
    });
    game.tickers.add(dt => { for (const f of figs) f.update(dt); });
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, focus, 0)), view);
    return figs.length;
}
