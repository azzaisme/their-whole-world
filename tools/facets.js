// Close looks at the carved people's facets (Phase G1). Run in the page (dev server) after boot:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1&chapter=3" out \
//     "t9|eval:import('/tools/facets.js').then(m=>m.row(0,{ages:['baby','toddler','small','school','bike']}))|t1|s:p0-young-front"
// Stands one person at the ages given in a row on a plain floor under the warm home light,
// turned `turn` degrees from facing the camera (0 front, 45 three-quarter, 180 back), framed tight
// (`view`: the camera's ortho height). row('extras') stands the partner and the school friends.
import { Vec3, Entity, Color } from 'playcanvas';
import { createFigure, createNewborn } from '/src/characters/pegdoll.js';
import { person, AGES, friend } from '/src/cast.js';
import { prim } from '/src/world/build.js';
import { LOOK, PALETTE } from '/src/look.js';

function clearStage(game) {
    const sub = document.getElementById('subtitle');
    if (sub) sub.style.visibility = 'hidden';
    for (const n of ['lineup', 'canon', 'people', 'facets']) game.app.root.findByName(n)?.destroy();
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.child?.root && (game.child.root.enabled = false);
    game.stage.light('HomeSoftDay', 0);
}

function older(f, a) {
    if (a === 'midlife') { f.setGrey(0.35); f.target.lean = 2; }
    if (a === 'elder') { f.setGrey(0.95); f.target.lean = 12; }
}

export async function row(g, { ages = ['baby', 'toddler', 'small', 'school', 'bike'], turn = 0, view = 0.62, gap = 0.5, focus = null, raise = 0 } = {}) {
    const game = window.game;
    const app = game.app;
    clearStage(game);
    const extras = g === 'extras';
    const items = extras
        ? [['partner', { model: 'partner', height: LOOK.people.height.partner, top: LOOK.hospital.gown, bottom: new Color(0.62, 0.74, 0.8), hair: new Color(0.2, 0.13, 0.1), hairStyle: 'bun', skin: PALETTE.skin[4], garment: 'shirt' }],
            ...[0, 1, 2].map(i => [`friend-${i}`, { ...friend(i), height: LOOK.people.height.friend }])]
        : ages.map(a => [a, a === 'baby' ? null : { ...person(g), ...(AGES[a] ?? AGES.adult), model: `p${g}-${a}`, age: a, height: LOOK.people.height[a] }]);
    await (await import('/src/characters/people.js')).loadPeople(app, extras ? items.map(i => i[0]) : ages.map(a => `p${g}-${a}`));
    const root = new Entity('facets');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [10, 0.1, 10], color: new Color(0.62, 0.6, 0.56) });
    const figs = [], nbs = [];
    let top = 0;
    items.forEach(([a, o], i) => {
        const x = (i - (items.length - 1) / 2) * gap;
        const pos = [origin.x + x * 0.707, 0, origin.z - x * 0.707];
        if (!o) {
            const p = person(g);
            const nb = createNewborn(app, { skin: p.skin, hair: p.hair, swaddle: p.scarf ?? PALETTE.childSignature, model: `p${g}-baby` });
            root.addChild(nb.root);
            nb.root.setPosition(pos[0], 0.12, pos[2]);
            nb.root.setEulerAngles(0, 45 + turn, 0);
            nbs.push(nb);
            return;
        }
        const f = createFigure(app, { ...o, name: `facets-${a}` });
        root.addChild(f.root);
        f.root.setPosition(...pos);
        f.root.setEulerAngles(0, 45 + turn, 0);
        if (!extras) older(f, a);
        // raise: both arms lifted this many degrees (the joint audit's worst case is 150-180).
        if (raise) for (const sd of ['left', 'right']) { f.target[sd].set(-raise, 0, sd === 'left' ? -8 : 8); f.target.bend[sd] = 10; }
        f.snap();
        top = Math.max(top, o.height);
        figs.push(f);
    });
    game.tickers.add(dt => { for (const f of figs) f.update(dt); for (const nb of nbs) nb.update(dt); });
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, focus ?? top * 0.5, 0)), view);
    return items.length;
}

/** The number of triangles and draw calls of the people in the scene (for the report). */
export function cost() {
    const app = window.game.app;
    const out = {};
    for (const r of app.root.findComponents('render')) {
        if (!r.entity.enabled) continue;
        for (const mi of r.meshInstances) {
            if (!mi.skinInstance) continue;
            const k = mi.node?.name ?? '?';
            out[k] = (out[k] ?? 0) + 1;
        }
    }
    return JSON.stringify(out);
}
