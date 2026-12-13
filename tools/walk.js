// A walk, frame by frame, for a motion sheet (Phase G1). Run in the page after boot:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1&chapter=3" out \
//     "t9|eval:import('/tools/walk.js').then(m=>m.start())|t1.5|eval:import('/tools/walk.js').then(m=>m.frame())|s:w0|..."
// start(): stands the grown-up parent (person 0) and the school-age child (person 1) side by side on
// a plain floor under the home light and walks them both across the camera's view. frame(): moves
// the camera to keep them centred (no other movement), so each capture is one step of the walk.
import { Vec3, Entity, Color } from 'playcanvas';
import { Actor } from '/src/characters/actor.js';
import { person, AGES } from '/src/cast.js';
import { prim } from '/src/world/build.js';
import { LOOK } from '/src/look.js';

let walkers = [];
export async function start({ ages = ['adult', 'school'], view = 0.75, speed = null } = {}) {
    const game = window.game;
    const app = game.app;
    const sub = document.getElementById('subtitle');
    if (sub) sub.style.visibility = 'hidden';
    for (const n of ['lineup', 'canon', 'people', 'facets', 'walk']) app.root.findByName(n)?.destroy();
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.child?.root && (game.child.root.enabled = false);
    game.stage.light('HomeSoftDay', 0);
    const ids = ages.map((a, i) => `p${i}-${a}`);
    await (await import('/src/characters/people.js')).loadPeople(app, ids);
    const root = new Entity('walk');
    app.root.addChild(root);
    prim(root, 'box', { pos: [100, -0.05, 100], scale: [30, 0.1, 30], color: new Color(0.62, 0.6, 0.56) });
    // Across the screen: along the camera's right vector (yaw 45).
    const right = new Vec3(0.707, 0, -0.707);
    walkers = ages.map((a, i) => {
        const act = new Actor(app, { ...person(i), ...(AGES[a] ?? AGES.adult), model: ids[i], height: LOOK.people.height[a], name: `walk-${a}` });
        const p0 = new Vec3(100, 0, 100).add(right.clone().mulScalar(-3)).add(right.clone().mulScalar(i * 0.9));
        act.place(p0, 90);
        act.walkTo(p0.clone().add(right.clone().mulScalar(8)), speed ?? act.speed);
        return act;
    });
    game.tickers.add(dt => walkers.forEach(w => w.update(dt)));
    game.camera.follow = null;
    frame(view);
    return walkers.length;
}

export function frame(view = 0.75) {
    const game = window.game;
    const c = new Vec3();
    for (const w of walkers) c.add(w.root.getPosition());
    c.mulScalar(1 / walkers.length);
    c.y = 0.45;
    game.camera.snap(c, view);
    return c.toString();
}
