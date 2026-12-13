// Body measurements for sizing the world to the people (furniture, seats, worktops, doors).
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1" out "t9|eval:import('/tools/body.js').then(m=>m.body())"
// For every age (person 1 and person 0): height, hip pivot, knee, ankle, shoulder and hand
// heights standing, shoulder width, hip width, the thigh and shin, and the seat a figure of that
// age sits on with its feet on the floor (hip pivot height when seated so the soles touch).
import { createFigure } from '/src/characters/pegdoll.js';
import { person, AGES } from '/src/cast.js';
import { LOOK } from '/src/look.js';

export async function body({ gens = [0, 1], ages = ['toddler', 'small', 'school', 'bike', 'teen', 'adult'] } = {}) {
    const game = window.game, app = game.app;
    const ids = [];
    for (const g of gens) for (const a of ages) ids.push(`p${g}-${a}`);
    await (await import('/src/characters/people.js')).loadPeople(app, ids);
    const out = [];
    for (const g of gens) for (const age of ages) {
        const f = createFigure(app, { ...person(g), ...AGES[age], model: `p${g}-${age}`, age, height: LOOK.people.height[age], name: `body-${g}-${age}` });
        f.root.setPosition(200, 0, 200);
        f.snap();
        const P = f.parts, y = e => +(e.getPosition().y).toFixed(3);
        const J = P.geo?.J;
        const w = (a, b) => +a.getPosition().distance(b.getPosition()).toFixed(3);
        out.push({
            id: `p${g}-${age}`, height: P.stature, hips: +P.legLen.toFixed(3), knee: y(P.knees[0]), ankle: y(P.ankles[0]),
            thigh: +(P.thigh ?? 0).toFixed(3), shin: +(P.shin ?? 0).toFixed(3),
            shoulder: y(P.arms.left.shoulder), hand: y(P.arms.left.hand), chest: y(P.chest), waist: J ? +J.chest.y.toFixed(3) : null,
            shoulderW: w(P.arms.left.shoulder, P.arms.right.shoulder), hipW: w(P.legs[0], P.legs[1]), arm: +P.arms.left.length.toFixed(3),
            // Seated with thighs level, the knee bent 88 degrees: soles at hip - (shin + ankle to sole).
            seatFeetDown: +(P.shin + y(P.ankles[0]) + 0.0).toFixed(3)
        });
        f.root.destroy();
    }
    return JSON.stringify(out, null, 0);
}
