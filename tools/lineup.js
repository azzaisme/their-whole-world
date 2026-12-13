// Character lineup for look checks. Run in the page (dev server) after boot:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1&chapter=3" out "t9|eval:import('/tools/lineup.js').then(m=>m.lineup())|t2|s:lineup"
// Hides the room, stands every generation at every age in a row on a plain floor under neutral
// day light, and returns a measurement report (height crown to sole, head length crown to the
// neck pivot, heads tall). turn: degrees each figure is turned from facing the camera (45 is a
// three-quarter view). The last row holds the partner, the school friends and the newborn.
import { Vec3, Entity, Color } from 'playcanvas';
import { createFigure, createNewborn } from '/src/characters/pegdoll.js';
import { person, AGES, friend } from '/src/cast.js';
import { prim } from '/src/world/build.js';
import { LOOK, PALETTE } from '/src/look.js';

const height = (age, id) => LOOK.people.height?.[age] ?? AGES[age]?.height ?? 1.15;

function clearStage(game) {
    const sub = document.getElementById('subtitle');
    if (sub) sub.style.visibility = 'hidden';
    // A lineup made earlier in the same page goes first.
    for (const n of ['lineup', 'canon', 'people']) game.app.root.findByName(n)?.destroy();
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.child?.root && (game.child.root.enabled = false);
    game.stage.light('HomeSoftDay', 0);
}

function measure(f, label) {
    f.snap();
    const y0 = f.root.getPosition().y;
    const h = f.parts.stature ?? f.parts.opts.height;
    const neck = f.parts.neck.getPosition().y - y0;
    const head = h - neck;
    return { label, height: +h.toFixed(3), head: +head.toFixed(3), headsTall: +(h / head).toFixed(2), hips: +(f.parts.legLen ?? 0).toFixed(3) };
}

export async function lineup({ ages = ['toddler', 'small', 'school', 'bike', 'teen', 'adult', 'midlife', 'elder'], gens = [0, 1, 2, 3], view = 2.6, turn = 0, gap = 0.55, row = 1.25, extras = true } = {}) {
    const game = window.game;
    const app = game.app;
    clearStage(game);
    const ids = [];
    for (const g of gens) for (const a of ages) ids.push(`p${g}-${a}`);
    if (extras) ids.push('partner', 'friend-0', 'friend-1', 'friend-2', ...gens.map(g => `p${g}-baby`));
    await (await import('/src/characters/people.js')).loadPeople(app, ids);
    const root = new Entity('lineup');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [14, 0.1, 14], color: new Color(0.62, 0.6, 0.56) });
    const figs = [], report = [];
    const place = (f, xi, zi, n) => {
        root.addChild(f.root);
        const x = (xi - (n - 1) / 2) * gap, z = zi * row;
        // Rows along the camera's right vector, so the row reads across the screen.
        f.root.setPosition(origin.x + x * 0.707 + z * 0.707, 0, origin.z - x * 0.707 + z * 0.707);
        f.root.setEulerAngles(0, 45 + turn, 0);
    };
    const rows = gens.length + (extras ? 1 : 0);
    gens.forEach((g, gi) => ages.forEach((a, ai) => {
        const f = createFigure(app, { ...person(g), ...(AGES[a] ?? AGES.adult), model: `p${g}-${a}`, age: a, height: height(a), name: `lineup-${g}-${a}` });
        place(f, ai, gi - (rows - 1) / 2, ages.length);
        older(f, a);
        report.push(measure(f, `p${g}-${a}`));
        figs.push(f);
    }));
    const nbs = [];
    if (extras) {
        const zi = rows - 1 - (rows - 1) / 2;
        const ex = [
            ['partner', { model: 'partner', height: LOOK.people.height.partner, top: LOOK.hospital.gown, bottom: new Color(0.62, 0.74, 0.8), hair: new Color(0.2, 0.13, 0.1), hairStyle: 'bun', skin: PALETTE.skin[4], garment: 'shirt' }],
            ...[0, 1, 2].map(i => [`friend-${i}`, { ...friend(i), height: LOOK.people.height.friend }])
        ];
        ex.forEach(([id, o], i) => {
            const f = createFigure(app, { ...o, name: `lineup-${id}` });
            place(f, i, zi, ages.length);
            report.push(measure(f, id));
            figs.push(f);
        });
        gens.forEach((g, i) => {
            const nb = createNewborn(app, { ...person(g + 3), swaddle: person(g + 3).scarf ?? PALETTE.childSignature, model: `p${g}-baby` });
            root.addChild(nb.root);
            const x = (ex.length + i - (ages.length - 1) / 2) * gap, z = zi * row;
            nb.root.setPosition(origin.x + x * 0.707 + z * 0.707, 0.12, origin.z - x * 0.707 + z * 0.707);
            nb.root.setEulerAngles(0, 45 + turn, 0);
            nbs.push(nb);
        });
    }
    game.tickers.add(dt => { for (const f of figs) f.update(dt); for (const nb of nbs) nb.update(dt); });
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, 0.45, 0)), view);
    window.__lineup = report;
    return JSON.stringify(report);
}

/** As the parent ages (cast.js ageParent): grey and a stoop in the middle years and in old age. */
function older(f, a) {
    if (a === 'midlife') {
        f.setGrey(0.35);
        f.target.lean = 2;
    }
    if (a === 'elder') {
        f.setGrey(0.95);
        f.target.lean = 12;
    }
}

/** One person at every age side by side (a canon sheet), facing the camera or turned. */
export async function canon(g, { turn = 0, view = 1.3, gap = 0.45 } = {}) {
    const game = window.game;
    const app = game.app;
    clearStage(game);
    const ages = ['baby', 'toddler', 'small', 'school', 'bike', 'teen', 'adult', 'midlife', 'elder'];
    await (await import('/src/characters/people.js')).loadPeople(app, ages.map(a => `p${g}-${a}`));
    const root = new Entity('canon');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [10, 0.1, 10], color: new Color(0.62, 0.6, 0.56) });
    const figs = [], nbs = [];
    ages.forEach((a, i) => {
        const x = (i - (ages.length - 1) / 2) * gap;
        const pos = [origin.x + x * 0.707, 0, origin.z - x * 0.707];
        if (a === 'baby') {
            const p = person(g);
            const nb = createNewborn(app, { skin: p.skin, hair: p.hair, swaddle: p.scarf ?? PALETTE.childSignature, model: `p${g}-baby` });
            root.addChild(nb.root);
            nb.root.setPosition(pos[0], 0.12, pos[2]);
            nb.root.setEulerAngles(0, 45 + turn, 0);
            nbs.push(nb);
            return;
        }
        const f = createFigure(app, { ...person(g), ...(AGES[a] ?? AGES.adult), model: `p${g}-${a}`, age: a, height: height(a), name: `canon-${g}-${a}` });
        root.addChild(f.root);
        f.root.setPosition(...pos);
        f.root.setEulerAngles(0, 45 + turn, 0);
        older(f, a);
        f.snap();
        figs.push(f);
    });
    game.tickers.add(dt => { for (const f of figs) f.update(dt); for (const nb of nbs) nb.update(dt); });
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, 0.45, 0)), view);
    return figs.length;
}

/** Detailed people by model id, in rows of `per`, facing the camera (tools/people). */
export async function people(ids, { height = 1.56, per = 6, view = 2.2, gap = 0.62, pose = null, back = false, focus = 0.7, yaw = null } = {}) {
    const game = window.game;
    const app = game.app;
    clearStage(game);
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

/**
 * The peg-doll fallback (what stands in if a carved figure fails to load): every person at
 * toddler, school, teen and grown-up size, and a newborn, as peg dolls.
 */
export async function pegs({ view = 1.6, gap = 0.42, turn = 20 } = {}) {
    const game = window.game;
    const app = game.app;
    clearStage(game);
    const root = new Entity('canon');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [10, 0.1, 10], color: new Color(0.62, 0.6, 0.56) });
    const figs = [], nbs = [];
    const ages = ['toddler', 'school', 'teen', 'adult'];
    [0, 1, 2, 3].forEach((g, gi) => ages.forEach((a, ai) => {
        const x = (gi * ages.length + ai - (4 * ages.length - 1) / 2) * gap * 0.5;
        const z = (gi - 1.5) * 0.25;
        const f = createFigure(app, { ...person(g), ...AGES[a], model: null, name: `peg-${g}-${a}` });
        root.addChild(f.root);
        f.root.setPosition(origin.x + x * 0.707 + z * 0.707, 0, origin.z - x * 0.707 + z * 0.707);
        f.root.setEulerAngles(0, 45 + turn, 0);
        f.snap();
        figs.push(f);
    }));
    const p = person(1);
    const nb = createNewborn(app, { skin: p.skin, hair: p.hair, swaddle: p.scarf, model: null });
    root.addChild(nb.root);
    nb.root.setPosition(origin.x - 1.2 * 0.707 + 0.4, 0.12, origin.z + 1.2 * 0.707 + 0.4);
    nb.root.setEulerAngles(0, 45 + turn, 0);
    nbs.push(nb);
    game.tickers.add(dt => { for (const f of figs) f.update(dt); for (const n of nbs) n.update(dt); });
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, 0.45, 0)), view);
    return figs.length;
}

/** Trees for look checks: the sculpted tree at several growths and seeds, under day light. */
export async function trees({ view = 2.0, growths = [0.3, 0.55, 0.8, 1], seeds = [3, 11], leaf = null } = {}) {
    const game = window.game;
    const app = game.app;
    clearStage(game);
    game.stage.light('DaylightHopeful', 0);
    const Yd = await import('/src/world/yard.js');
    const root = new Entity('canon');
    app.root.addChild(root);
    const origin = new Vec3(100, 0, 100);
    prim(root, 'box', { pos: [origin.x, -0.05, origin.z], scale: [14, 0.1, 14], color: new Color(0.56, 0.64, 0.46) });
    let i = 0;
    const n = growths.length * seeds.length;
    for (const sd of seeds) for (const g of growths) {
        const x = (i - (n - 1) / 2) * 0.75;
        const t = Yd.tree(root, [origin.x + x * 0.707, 0, origin.z - x * 0.707], { seed: sd });
        t.setGrowth(g, leaf ?? undefined);
        i++;
    }
    game.camera.follow = null;
    game.camera.snap(origin.clone().add(new Vec3(0, 1.1, 0)), view);
    return n;
}
