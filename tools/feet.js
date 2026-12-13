// Foot sliding in the walk cycle, for every age. Run in the page (dev server) after boot:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1" out "t3|eval:import('/tools/feet.js').then(m=>m.feet())"
// Each figure walks a straight line at its own speed (and at the hand-in-hand pace) on an empty
// floor; the planted foot is the one the walk has down (Actor.animate). slip is how fast the planted foot moves
// over the floor as a share of the walking speed (0: planted, 1: skating along with the body;
// negative: dragged backwards). Reported per figure: slip while planted (mean of |speed| over
// the stance, signed mean), and the step length.
import { Vec3 } from 'playcanvas';
import { Actor } from '/src/characters/actor.js';
import { person, AGES } from '/src/cast.js';
import { LOOK } from '/src/look.js';

const AGE_SPEED = { toddler: 0.35, small: 0.8, school: 0.95, bike: 1, teen: 0.9, adult: 1.0, midlife: 1.0, elder: 0.62 };

export async function feet({ ages = ['toddler', 'small', 'school', 'bike', 'teen', 'adult', 'midlife', 'elder'], gens = [0, 1], speeds = [1, 0.5], seconds = 4 } = {}) {
    const game = window.game, app = game.app;
    const ids = [];
    for (const g of gens) for (const a of ages) ids.push(`p${g}-${a}`);
    await (await import('/src/characters/people.js')).loadPeople(app, ids);
    const out = [];
    for (const g of gens) for (const age of ages) for (const k of speeds) {
        const base = AGES[age] ?? AGES.adult;
        const a = new Actor(app, { ...person(g), ...base, model: `p${g}-${age}`, age, height: LOOK.people.height[age], name: `feet-${g}-${age}` });
        a.speed = AGE_SPEED[age] ?? 1;
        const v = a.speed * k;
        a.place([300, 0, 300], 90);
        const dt = 1 / 60;
        // Settle into the walk first.
        a.walkTo(new Vec3(400, 0, 300), v);
        for (let t = 0; t < 1.5; t += dt) a.update(dt);
        const ank = a.figure.parts.ankles;
        let prev = null, slipAbs = 0, slipSigned = 0, n = 0, steps = 0, lastLow = -1;
        const x0 = a.position.x;
        for (let t = 0; t < seconds; t += dt) {
            a.update(dt);
            const p = ank.map(e => e.getPosition().clone());
            // The planted foot: the one the walk has down (Actor.animate: leg i is down for the
            // first half of its turn), skipping the first and last tenth of each stance.
            const psi = (((a._walkPhase) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
            const low = psi < Math.PI ? 0 : 1;
            const inStance = (psi % Math.PI) / Math.PI;
            if (low !== lastLow) steps++;
            if (prev && low === lastLow && inStance > 0.1 && inStance < 0.9) {
                const d = p[low].x - prev[low].x;
                slipAbs += Math.abs(d) / dt;
                slipSigned += d / dt;
                n++;
            }
            prev = p;
            lastLow = low;
        }
        const dist = a.position.x - x0;
        const speed = dist / seconds;
        out.push({ id: `p${g}-${age}`, pace: k, speed: +speed.toFixed(3), slip: +(slipAbs / Math.max(1, n) / speed).toFixed(3), signed: +(slipSigned / Math.max(1, n) / speed).toFixed(3), step: +(dist / Math.max(1, steps - 1)).toFixed(3) });
        a.figure.root.destroy();
    }
    return JSON.stringify(out);
}
