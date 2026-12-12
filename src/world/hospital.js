// The hospital room: plain, soft and quiet. No signs, no readable equipment, nothing that beeps.

import { Entity, Color, Vec3 } from 'playcanvas';
import { node, mat, windowLight } from './build.js';
import { LOOK } from '../look.js';
import * as P from './props.js';
import * as FUR from './furniture.js';
import * as Yard from './yard.js';
import { earth, plasterWall, skirting, underside } from './diorama.js';
import { fireflies, sunbeamDust } from './air.js';
import { block, boxGeo, lathe, rod, carved, woodMat, transform, rng } from './carve.js';

export const HOSPITAL_ORIGIN = new Vec3(-40, 0, 0);
const L = (x, z) => new Vec3(HOSPITAL_ORIGIN.x + x, 0, HOSPITAL_ORIGIN.z + z);

export const HOSP = {
    enter: L(2.0, 1.7),
    bed: L(0.2, -0.7), // bed centre; head toward -z
    bedSide: L(-0.75, -0.55), // where the hand-hold happens (parent's spot)
    chair: L(1.0, -1.2), // the father variant sits here, by the partner's head
    // Where the parent stands to take the hand: the bedside facing the camera (mother), or by the
    // window behind the chair (father), so nobody stands between the camera and the two hands.
    holdMother: L(-0.62, -0.88),
    holdFather: L(1.15, -1.85),
    walk: [
        { x0: L(-1.9, 0).x, x1: L(2.2, 0).x, z0: -0.2, z1: 1.9 },
        { x0: L(-1.9, 0).x, x1: L(-0.55, 0).x, z0: -1.6, z1: 0.2 },
        { x0: L(0.75, 0).x, x1: L(2.2, 0).x, z0: -2.0, z1: 0.2 }
    ]
};

export function buildHospital(app) {
    const root = new Entity('hospital');
    root.setPosition(HOSPITAL_ORIGIN);
    app.root.addChild(root);
    const H = 2.3, T = 0.14;
    const C = LOOK.furniture.hospital;
    // A floating room like the house: worn linoleum on a concrete slab, earth and roots below.
    Yard.ground(root, { x0: -2.5, x1: 2.5, z0: -2.3, z1: 2.3, top: 0.01, thick: 0.03, tex: 'lino', color: C.floor, seed: 81, name: 'floor', texSize: 1.8, ragged: 0.01 });
    concreteSlab(root, { w: 5.04, d: 4.64, top: -0.02, thick: 0.2, seed: 82 });
    earth(root, { x0: -2.5, x1: 2.5, z0: -2.3, z1: 2.3, seed: 83, top: -0.2, depth: 1.2 });
    fireflies(app, root, { x0: -2.5, x1: 2.5, z0: -2.3, z1: 2.3 });
    plasterWall(root, [-2.5 + T / 2, 2.3], [-2.5 + T / 2, -2.3], { height: H, thick: T, color: C.wall, seed: 84, brokenEnd: [true, false], name: 'wall-x' });
    plasterWall(root, [-2.5, -2.3 + T / 2], [2.5, -2.3 + T / 2], { height: H, thick: T, color: C.wall, seed: 85, brokenEnd: [false, true], name: 'wall-z' });
    skirting(root, [-2.5 + T, -2.3 + T + 0.012], [2.5, -2.3 + T + 0.012], { color: C.skirting, seed: 86 });
    skirting(root, [-2.5 + T + 0.012, -2.3 + T], [-2.5 + T + 0.012, 2.3], { color: C.skirting, seed: 87 });

    // Window with soft daylight; a curtain pulled to one side.
    const win = node(root, 'window', [1.2, 1.35, -2.3 + T + 0.01]);
    const pane = FUR.windowFrame(win, { w: 1.3, h: 0.95, cols: 2, rows: 1, paneMaterial: mat(new Color(0.75, 0.85, 0.92)) });
    const setBeam = windowLight(app, win, { cols: 2, rows: 1, aspect: 1.37 });
    const setDust = sunbeamDust(app, win, { width: 1.3, floorY: 1.35 });
    const setWindowLight = light => {
        setBeam(light);
        setDust(light);
    };
    // The curtain: a hanging cloth in soft folds, gathered at the rail.
    const cg = boxGeo(0.4, 2.0, 0.03, { cell: 0.04 });
    for (const p of cg.v) p[2] += Math.sin((p[0] / 0.4) * Math.PI * 5) * 0.035 * (0.6 + (p[1] + 1) * 0.25);
    carved(root, cg, woodMat(C.curtain, { tex: 'weave', key: 'curtain', bump: 0.7 }), { name: 'curtain', pos: [2.05, 1.25, -2.12], texSize: 0.3 });
    carved(root, rod([[0.4, 2.27, -2.1], [2.35, 2.27, -2.1]], 0.012, { sides: 6 }), woodMat(C.frame, { tex: 'fine', key: 'rail', gloss: 0.5 }), { name: 'rail', shadows: false });

    const bed = P.hospitalBed(root, [0.2, 0, -0.7], 0);
    // A backless visitor's stool, so it never stands between the camera and the hands.
    const chair = P.chair(root, [1.0, 0, -1.2], -90, { color: new Color(0.55, 0.6, 0.65), back: false });
    const side = node(root, 'bedside', [-0.85, 0, -1.86]); // tucked into the corner, clear of where you stand
    FUR.drawers(node(side, 'cabinet', [0, 0, 0]), { w: 0.45, h: 0.64, d: 0.4, rows: 2, seed: 88 });
    const plant = node(side, 'plant', [-0.11, 0.64, -0.02]); // the keepsake goes beside it (chapter 8)
    carved(plant, lathe([[0.05, 0], [0.065, 0.02], [0.072, 0.12], [0.078, 0.14], [0.07, 0.145]], { sides: 10, seed: 89, rough: 0.002 }), woodMat(C.pot, { tex: 'plaster', key: 'pot' }), { name: 'pot', texSize: 0.2 });
    Yard.bush(plant, [0, 0.1, 0], 0.22, 90);
    // No shadow from the bedside lamp: from beside the headboard it threw one big grey oval up the wall.
    const lamp = P.lampLight(side, [0, 0.9, 0.2], new Color(1, 0.8, 0.6), 1.2, 2.8, { shadows: false });

    // A second, plain chair by the wall and a folded blanket: lived-in, not clinical.
    P.chair(root, [-1.9, 0, 1.2], 90, { color: new Color(0.55, 0.6, 0.65) });
    const folded = block(0.34, 0.06, 0.3, { edge: 0.025, rough: 0.004, cell: 0.06, seed: 91 });
    carved(root, folded, woodMat(new Color(1, 1, 1), { tex: 'quilt', key: 'folded' }), { name: 'folded-blanket', pos: [-1.9, 0.43, 1.2], texSize: 0.4 });

    return { root, bed, chair, lamp, pane, setWindowLight, dynamic: [pane] };
}

/**
 * The poured slab under the lino: cast concrete with its rim knocked and spalled in places,
 * the aggregate showing, the sides stained by the soil it was poured on.
 */
function concreteSlab(parent, { w, d, top, thick, seed }) {
    const S = LOOK.furniture.hospital.slab;
    const g = block(w, thick, d, { edge: S.edge, rough: S.rough, cell: 0.12, seed, centred: true });
    const r = rng(seed);
    const chips = Array.from({ length: S.chips }, () => {
        const side = Math.floor(r() * 4), u = r() - 0.5;
        const at = side < 2 ? [u * w, (side ? 1 : -1) * d / 2] : [(side === 2 ? 1 : -1) * w / 2, u * d];
        return { at, size: S.chipSize[0] + r() * (S.chipSize[1] - S.chipSize[0]), depth: 0.4 + r() * 0.6 };
    });
    for (const p of g.v) {
        for (const c of chips) {
            const dist = Math.hypot(p[0] - c.at[0], p[2] - c.at[1]);
            if (dist > c.size) continue;
            const f = (1 - dist / c.size) ** 1.5 * c.depth;
            const up = (p[1] + thick / 2) / thick; // the top edge spalls most
            p[1] -= f * c.size * 0.5 * up;
            p[0] -= Math.sign(p[0]) * f * c.size * 0.35 * (Math.abs(p[0]) > w / 2 - 0.05 ? 1 : 0);
            p[2] -= Math.sign(p[2]) * f * c.size * 0.35 * (Math.abs(p[2]) > d / 2 - 0.05 ? 1 : 0);
        }
    }
    transform(g, { pos: [0, top - thick / 2, 0] });
    return underside(carved(parent, g, woodMat(S.color, { tex: 'rock', key: 'slab' }), { name: 'slab', grain: 'x', texSize: S.texSize, shadows: false }));
}
