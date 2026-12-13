// The hospital room: plain, soft and quiet. No signs, no readable equipment, nothing that beeps.

import { Entity, Color, Vec3, CULLFACE_NONE } from 'playcanvas';
import { node, mat, windowLight } from './build.js';
import { LOOK } from '../look.js';
import * as P from './props.js';
import * as FUR from './furniture.js';
import * as Yard from './yard.js';
import { earth, plasterWall, skirting, underside } from './diorama.js';
import { fireflies, sunbeamDust } from './air.js';
import { block, boxGeo, lathe, rod, carved, woodMat, transform, rng, cloth } from './carve.js';

export const HOSPITAL_ORIGIN = new Vec3(-40, 0, 0);
const L = (x, z) => new Vec3(HOSPITAL_ORIGIN.x + x, 0, HOSPITAL_ORIGIN.z + z);

export const HOSP = {
    enter: L(1.9, 1.05),
    // The bed (sized to the 67% people, LOOK.interior.scale.hospitalBed) spans x -0.09..0.49 and
    // z -1.76..-0.56, its head toward the far wall.
    bed: L(0.2, -1.15), // bed centre; head toward -z
    bedSide: L(-0.3, -1.1), // where the hand-hold happens (parent's spot)
    chair: L(0.7, -1.42), // the father variant sits here, by the partner's head
    // Where the parent stands to take the hand: the bedside facing the camera (mother), or by the
    // window behind the chair (father), so nobody stands between the camera and the two hands.
    holdMother: L(-0.3, -1.38),
    holdFather: L(0.86, -1.88),
    walk: [
        { x0: L(-1.55, 0).x, x1: L(2.2, 0).x, z0: -0.45, z1: 1.15 },
        { x0: L(-1.55, 0).x, x1: L(-0.24, 0).x, z0: -1.85, z1: 0.2 },
        { x0: L(0.62, 0).x, x1: L(2.2, 0).x, z0: -2.0, z1: 0.2 }
    ]
};

export function buildHospital(app) {
    const root = new Entity('hospital');
    root.setPosition(HOSPITAL_ORIGIN);
    app.root.addChild(root);
    const H = LOOK.interior.wall, T = 0.14;
    const C = LOOK.furniture.hospital;
    // The room's floor (room coordinates): the far walls stand on x0 and z0; the open edges were
    // brought in round the smaller bed (Phase G2), the window and curtain wall kept.
    const { x0, x1, z0, z1 } = LOOK.hospital.room;
    // A floating room like the house: worn linoleum on a concrete slab, earth and roots below.
    Yard.ground(root, { x0, x1, z0, z1, top: 0.01, thick: 0.03, tex: 'lino', color: C.floor, seed: 81, name: 'floor', texSize: 1.8, ragged: 0.01 });
    concreteSlab(root, { w: x1 - x0 + 0.04, d: z1 - z0 + 0.04, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, top: -0.02, thick: 0.2, seed: 82 });
    earth(root, { x0, x1, z0, z1, seed: 83, top: -0.2, depth: 1.2 });
    fireflies(app, root, { x0, x1, z0, z1 });
    plasterWall(root, [x0 + T / 2, z1], [x0 + T / 2, z0], { height: H, thick: T, color: C.wall, seed: 84, brokenEnd: [true, false], name: 'wall-x' });
    plasterWall(root, [x0, z0 + T / 2], [x1, z0 + T / 2], { height: H, thick: T, color: C.wall, seed: 85, brokenEnd: [false, true], name: 'wall-z' });
    skirting(root, [x0 + T, z0 + T + 0.012], [x1, z0 + T + 0.012], { color: C.skirting, seed: 86 });
    skirting(root, [x0 + T + 0.012, z0 + T], [x0 + T + 0.012, z1], { color: C.skirting, seed: 87 });

    // Window with soft daylight; a curtain pulled to one side.
    const [wy, ww, wh] = LOOK.interior.windows.hospital;
    const win = node(root, 'window', [1.15, wy, z0 + T + 0.01]);
    const pane = FUR.windowFrame(win, { w: ww, h: wh, cols: 2, rows: 1, paneMaterial: mat(new Color(0.75, 0.85, 0.92)) });
    const setBeam = windowLight(app, win, { cols: 2, rows: 1, aspect: ww / wh });
    const setDust = sunbeamDust(app, win, { width: ww, floorY: wy });
    const setWindowLight = light => {
        setBeam(light);
        setDust(light);
    };
    // The curtain: a hanging cloth in soft folds, gathered at the rail.
    // Gathered tight under the rail, its folds opening and deepening toward a hem that kinks
    // and settles unevenly just off the floor.
    const cm = woodMat(C.curtain, { tex: 'weave', key: 'curtain', bump: 0.7, gloss: 0.04 });
    cm.cull = CULLFACE_NONE;
    cm.twoSidedLighting = true;
    cm.update();
    {
        const rows = 40, cols = 26, top = H - 0.05, bottom = 0.2, cr = rng(93);
        const kinks = Array.from({ length: 5 }, () => cr() * Math.PI * 2);
        const pts = [], uv = [];
        for (let i = 0; i < rows; i++) {
            const t = i / (rows - 1); // 0 at the rail, 1 at the hem
            const hem = 0.03 * Math.sin(kinks[0] + t * 3) * t;
            for (let j = 0; j < cols; j++) {
                const u = j / (cols - 1);
                const width = 0.24 + 0.12 * t ** 0.8;
                const x = (u - 0.5) * width + 0.02 * t * Math.sin(kinks[1] + u * 4);
                const amp = 0.022 + 0.04 * t ** 0.7;
                const z = amp * Math.sin(u * Math.PI * 7 + kinks[2] * t) + 0.005 * Math.sin(u * 19 + kinks[3]) * t;
                const y = top - t * (top - bottom) + (t > 0.97 ? 0.012 * Math.sin(u * 17 + kinks[4]) : 0) + hem * (u - 0.5);
                pts.push([1.98 + x, y, -2.1 + z + 0.05]);
                uv.push([u * width * 1.6, (top - y)]);
            }
        }
        cloth(root, { pts, uv, rows, cols }, cm, { name: 'curtain', texSize: 0.3, facing: [0, 0, 1] });
    }
    carved(root, rod([[0.5, H - 0.03, -2.1], [2.25, H - 0.03, -2.1]], 0.012, { sides: 6 }), woodMat(C.frame, { tex: 'satin', key: 'rail', gloss: 0.5 }), { name: 'rail', shadows: false });

    const bed = P.hospitalBed(root, [HOSP.bed.x - HOSPITAL_ORIGIN.x, 0, HOSP.bed.z - HOSPITAL_ORIGIN.z], 0);
    // A backless visitor's stool, so it never stands between the camera and the hands.
    const chair = P.chair(root, [HOSP.chair.x - HOSPITAL_ORIGIN.x + 0.02, 0, HOSP.chair.z - HOSPITAL_ORIGIN.z], -90, { color: new Color(0.55, 0.6, 0.65), back: false });
    const side = node(root, 'bedside', LOOK.hospital.cabinet); // beside the bed's head, clear of where you stand
    FUR.drawers(node(side, 'cabinet', [0, 0, 0]), { w: 0.45, h: 0.64, d: 0.4, rows: 2, seed: 88, size: 'cabinet' });
    const plant = node(side, 'plant', [-0.07, LOOK.interior.top.cabinet, -0.02]); // the keepsake goes beside it (chapter 8)
    plant.setLocalScale(0.72, 0.72, 0.72);
    carved(plant, lathe([[0.05, 0], [0.065, 0.02], [0.072, 0.12], [0.078, 0.14], [0.07, 0.145]], { sides: 10, seed: 89, rough: 0.002 }), woodMat(C.pot, { tex: 'plaster', key: 'pot' }), { name: 'pot', texSize: 0.2 });
    Yard.bush(plant, [0, 0.1, 0], 0.22, 90);
    // No shadow from the bedside lamp: from beside the headboard it threw one big grey oval up the wall.
    const lamp = P.lampLight(side, [0, 0.62, 0.2], new Color(1, 0.8, 0.6), 1.2, 2.8, { shadows: false });

    // A second, plain chair by the wall and a folded blanket: lived-in, not clinical.
    P.chair(root, [x0 + 0.42, 0, 0.75], 90, { color: new Color(0.55, 0.6, 0.65) });
    // Folded on the seat, its end slipped over the front edge.
    const fm = woodMat(new Color(1, 1, 1), { tex: 'quilt', key: 'folded', gloss: 0.04 });
    fm.cull = CULLFACE_NONE;
    fm.twoSidedLighting = true;
    fm.update();
    const fold = node(root, 'folded-blanket', [x0 + 0.42, 0, 0.75], [0, 90, 0]);
    fold.setLocalScale(...LOOK.interior.scale.chair);
    cloth(fold, FUR.drape({ hw: 0.15, z0: -0.15, z1: 0.17, top: 0.42, loft: 0.045, r: 0.028, drop: 0.012, footDrop: 0.2, headDrop: 0.008, seed: 91, step: 0.025 }), fm, { name: 'folds', texSize: 0.4 });

    return { root, bed, chair, lamp, pane, setWindowLight, dynamic: [pane] };
}

/**
 * The poured slab under the lino: cast concrete with its rim knocked and spalled in places,
 * the aggregate showing, the sides stained by the soil it was poured on.
 */
function concreteSlab(parent, { w, d, cx = 0, cz = 0, top, thick, seed }) {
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
    transform(g, { pos: [cx, top - thick / 2, cz] });
    return underside(carved(parent, g, woodMat(S.color, { tex: S.tex, key: 'slab' }), { name: 'slab', grain: 'x', texSize: S.texSize, shadows: false }));
}
