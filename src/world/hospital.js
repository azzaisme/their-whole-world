// The hospital room: plain, soft and quiet. No signs, no readable equipment, nothing that beeps.

import { Entity, Color, Vec3 } from 'playcanvas';
import { prim, node, windowLight } from './build.js';
import { PALETTE } from '../look.js';
import * as P from './props.js';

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
    const wall = new Color(0.88, 0.85, 0.78);
    prim(root, 'box', { name: 'slab', pos: [0, -0.175, 0], scale: [5, 0.35, 4.6], color: new Color(0.6, 0.62, 0.6) });
    prim(root, 'box', { name: 'floor', pos: [0, 0.005, 0], scale: [5, 0.01, 4.6], color: new Color(0.72, 0.68, 0.62), shadows: false });
    prim(root, 'box', { pos: [-2.5 + T / 2, H / 2, 0], scale: [T, H, 4.6], color: wall });
    prim(root, 'box', { pos: [0, H / 2, -2.3 + T / 2], scale: [5, H, T], color: wall });
    prim(root, 'box', { pos: [0, 0.06, -2.3 + T + 0.02], scale: [5, 0.12, 0.04], color: new Color(0.7, 0.74, 0.7) });

    // Window with soft daylight; a curtain pulled to one side.
    const win = node(root, 'window', [1.2, 1.35, -2.3 + T + 0.01]);
    const pane = prim(win, 'box', { scale: [1.3, 0.95, 0.03], color: new Color(0.75, 0.85, 0.92) });
    prim(win, 'box', { pos: [0, 0, 0.02], scale: [0.05, 1.0, 0.05], color: PALETTE.wallTrim });
    const setWindowLight = windowLight(app, win, { cols: 2, rows: 1, aspect: 1.37 });
    prim(root, 'box', { name: 'curtain', pos: [2.05, 1.25, -2.12], scale: [0.4, 2.0, 0.08], color: new Color(0.7, 0.78, 0.72) });

    const bed = P.hospitalBed(root, [0.2, 0, -0.7], 0);
    // A backless visitor's stool, so it never stands between the camera and the hands.
    const chair = P.chair(root, [1.0, 0, -1.2], -90, { color: new Color(0.55, 0.6, 0.65), back: false });
    const side = node(root, 'bedside', [-0.85, 0, -1.86]); // tucked into the corner, clear of where you stand
    prim(side, 'box', { pos: [0, 0.32, 0], scale: [0.45, 0.64, 0.4], color: new Color(0.82, 0.8, 0.74) });
    const plant = node(side, 'plant', [-0.11, 0.64, -0.02]); // the keepsake goes beside it (chapter 8)
    prim(plant, 'cylinder', { pos: [0, 0.07, 0], scale: [0.14, 0.14, 0.14], color: P.COLORS.brick });
    prim(plant, 'sphere', { pos: [0, 0.22, 0], scale: [0.22, 0.2, 0.22], color: P.COLORS.leaf });
    // No shadow from the bedside lamp: from beside the headboard it threw one big grey oval up the wall.
    const lamp = P.lampLight(side, [0, 0.9, 0.2], new Color(1, 0.8, 0.6), 1.2, 2.8, { shadows: false });

    // A second, plain chair by the wall and a folded blanket: lived-in, not clinical.
    P.chair(root, [-1.9, 0, 1.2], 90, { color: new Color(0.55, 0.6, 0.65) });
    prim(root, 'box', { pos: [-1.9, 0.46, 1.2], scale: [0.34, 0.06, 0.3], color: PALETTE.childSignature });

    return { root, bed, chair, lamp, pane, setWindowLight, dynamic: [pane] };
}
