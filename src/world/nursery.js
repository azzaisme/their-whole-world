// The nursery: the first room of the house, and the whole world in chapter 1.
// A floating cutaway diorama. The camera looks from +x,+z, so the two walls stand on the far sides.
// Layout and landmarks must stay the same across every era of the house.

import { Entity, Color } from 'playcanvas';
import { prim, node, mat } from './build.js';
import { PALETTE } from '../look.js';

export const ROOM = { half: 2.5, wallHeight: 2.3, wallThick: 0.14, slabThick: 0.35 };

// Fixed marks. The birth reveal puts characters on these, at the start of the game and again at the end.
export const MARKS = {
    parent: { pos: [0.15, 0, 0.35], yaw: 30 }, // yaw 45 faces the camera straight on; 30 gives a three-quarter view
    lightAnchor: [0.15, 0, 0.35]
};

export function buildNursery(app) {
    const room = new Entity('nursery');
    app.root.addChild(room);
    const { half, wallHeight: H, wallThick: T, slabThick } = ROOM;

    // Floor slab: a thick base so the room reads as a floating miniature.
    prim(room, 'box', { name: 'slab', pos: [0, -slabThick / 2, 0], scale: [half * 2, slabThick, half * 2], color: PALETTE.woodDark });
    // Floorboards: thin strips with slightly varied tones.
    const boards = node(room, 'boards');
    const n = 10;
    for (let i = 0; i < n; i++) {
        const w = (half * 2) / n;
        const tone = 0.92 + ((i * 37) % 9) / 100;
        const c = new Color(PALETTE.floor.r * tone, PALETTE.floor.g * tone, PALETTE.floor.b * tone);
        prim(boards, 'box', { pos: [-half + w * (i + 0.5), 0.005, 0], scale: [w - 0.012, 0.01, half * 2], color: c, shadows: false });
    }

    // Walls on the far sides (-x and -z), with a skirting board and a top trim.
    const wallX = node(room, 'wall-x', [-half + T / 2, 0, 0]);
    prim(wallX, 'box', { pos: [0, H / 2, 0], scale: [T, H, half * 2], color: PALETTE.wall });
    prim(wallX, 'box', { pos: [T * 0.6, 0.06, 0], scale: [0.04, 0.12, half * 2], color: PALETTE.wallTrim });
    prim(wallX, 'box', { pos: [0, H + 0.03, 0], scale: [T + 0.04, 0.06, half * 2 + 0.04], color: PALETTE.wallTrim });

    const wallZ = node(room, 'wall-z', [0, 0, -half + T / 2]);
    prim(wallZ, 'box', { pos: [0, H / 2, 0], scale: [half * 2, H, T], color: PALETTE.wall });
    prim(wallZ, 'box', { pos: [0, 0.06, T * 0.6], scale: [half * 2, 0.12, 0.04], color: PALETTE.wallTrim });
    prim(wallZ, 'box', { pos: [0, H + 0.03, 0], scale: [half * 2 + 0.04, 0.06, T + 0.04], color: PALETTE.wallTrim });

    // Doorframe on the x wall: the height marks go here from chapter 2.
    const door = node(room, 'doorframe', [-half + T + 0.01, 0, 1.3]);
    prim(door, 'box', { pos: [0, 0.95, -0.45], scale: [0.05, 1.9, 0.08], color: PALETTE.wallTrim });
    prim(door, 'box', { pos: [0, 0.95, 0.45], scale: [0.05, 1.9, 0.08], color: PALETTE.wallTrim });
    prim(door, 'box', { pos: [0, 1.92, 0], scale: [0.05, 0.08, 0.98], color: PALETTE.wallTrim });
    prim(door, 'box', { pos: [-0.02, 0.95, 0], scale: [0.02, 1.86, 0.82], color: new Color(0.2, 0.15, 0.12) });

    // Window on the z wall: night outside, so just a deep blue pane in a frame.
    const win = node(room, 'window', [-0.6, 1.35, -half + T + 0.01]);
    prim(win, 'box', { pos: [0, 0, 0], scale: [1.0, 0.8, 0.03], color: new Color(0.05, 0.07, 0.13) });
    prim(win, 'box', { pos: [0, 0, 0.02], scale: [1.06, 0.05, 0.05], color: PALETTE.wallTrim });
    prim(win, 'box', { pos: [0, 0, 0.02], scale: [0.05, 0.86, 0.05], color: PALETTE.wallTrim });
    prim(win, 'box', { pos: [0, 0.42, 0.02], scale: [1.1, 0.06, 0.06], color: PALETTE.wallTrim });
    prim(win, 'box', { pos: [0, -0.43, 0.04], scale: [1.16, 0.05, 0.12], color: PALETTE.wallTrim });

    // Rug at the centre of the room.
    prim(room, 'cylinder', { name: 'rug', pos: [0.1, 0.012, 0.25], scale: [2.4, 0.012, 1.8], color: PALETTE.rug, shadows: false });
    prim(room, 'cylinder', { name: 'rug-inner', pos: [0.1, 0.02, 0.25], scale: [1.9, 0.01, 1.35], color: PALETTE.rugInner, shadows: false });

    buildCot(node(room, 'cot', [-1.75, 0, -1.6], [0, 0, 0]));
    buildRockingChair(node(room, 'rocking-chair', [-1.2, 0, 0.55], [0, 70, 0]));
    buildShelf(node(room, 'shelf', [0.95, 1.15, -half + T + 0.12]));
    buildDrawers(node(room, 'drawers', [1.6, 0, -half + T + 0.32]));
    buildLamp(node(room, 'lamp', [1.95, 0.78, -half + T + 0.32]));

    return room;
}

function buildCot(root) {
    const w = 1.1, d = 0.62, h = 0.85;
    const wood = PALETTE.wallTrim;
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
        prim(root, 'box', { pos: [x, h / 2, z], scale: [0.06, h, 0.06], color: wood });
    }
    prim(root, 'box', { name: 'mattress', pos: [0, 0.34, 0], scale: [w - 0.06, 0.12, d - 0.06], color: PALETTE.blanket });
    prim(root, 'box', { pos: [0, 0.27, 0], scale: [w, 0.04, d], color: wood });
    for (const z of [-d / 2, d / 2]) {
        prim(root, 'box', { pos: [0, h - 0.03, z], scale: [w, 0.05, 0.05], color: wood });
        for (let i = 1; i < 8; i++) prim(root, 'box', { pos: [-w / 2 + (w / 8) * i, 0.6, z], scale: [0.025, 0.5, 0.025], color: wood });
    }
    for (const x of [-w / 2, w / 2]) {
        prim(root, 'box', { pos: [x, h - 0.03, 0], scale: [0.05, 0.05, d], color: wood });
        for (let i = 1; i < 5; i++) prim(root, 'box', { pos: [x, 0.6, -d / 2 + (d / 5) * i], scale: [0.025, 0.5, 0.025], color: wood });
    }
    // A folded blanket and a soft toy: the worn toy that returns in chapter 7.
    prim(root, 'box', { pos: [0.25, 0.42, 0.05], scale: [0.4, 0.05, 0.35], color: PALETTE.childSignature });
    const toy = node(root, 'soft-toy', [-0.3, 0.45, 0]);
    prim(toy, 'sphere', { pos: [0, 0.05, 0], scale: [0.16, 0.15, 0.13], color: new Color(0.72, 0.55, 0.42) });
    prim(toy, 'sphere', { pos: [0, 0.16, 0], scale: [0.12, 0.11, 0.11], color: new Color(0.72, 0.55, 0.42) });
    prim(toy, 'sphere', { pos: [-0.05, 0.22, 0], scale: [0.045, 0.045, 0.03], color: new Color(0.6, 0.44, 0.33) });
    prim(toy, 'sphere', { pos: [0.05, 0.22, 0], scale: [0.045, 0.045, 0.03], color: new Color(0.6, 0.44, 0.33) });
}

function buildRockingChair(root) {
    const wood = PALETTE.wood;
    prim(root, 'box', { name: 'seat', pos: [0, 0.42, 0], scale: [0.55, 0.06, 0.5], color: wood });
    prim(root, 'box', { name: 'cushion', pos: [0, 0.47, 0.02], scale: [0.48, 0.05, 0.44], color: PALETTE.fabric });
    prim(root, 'box', { name: 'back', pos: [0, 0.82, -0.24], rot: [-8, 0, 0], scale: [0.55, 0.75, 0.05], color: wood });
    for (const x of [-0.24, 0.24]) {
        for (const z of [-0.2, 0.2]) prim(root, 'box', { pos: [x, 0.24, z], scale: [0.05, 0.36, 0.05], color: wood });
        prim(root, 'box', { name: 'rocker', pos: [x, 0.04, 0], rot: [0, 0, 0], scale: [0.05, 0.05, 0.75], color: wood });
        prim(root, 'box', { name: 'arm', pos: [x, 0.66, 0], scale: [0.06, 0.04, 0.46], color: wood });
    }
}

function buildShelf(root) {
    prim(root, 'box', { pos: [0, 0, 0], scale: [0.9, 0.04, 0.22], color: PALETTE.wood });
    // Small blocks: the block tower of chapter 3 starts life here.
    const colors = [new Color(0.85, 0.35, 0.3), new Color(0.35, 0.55, 0.8), PALETTE.childSignature];
    colors.forEach((c, i) => prim(root, 'box', { pos: [-0.3 + i * 0.13, 0.07, 0], rot: [0, i * 15, 0], scale: [0.1, 0.1, 0.1], color: c }));
    prim(root, 'cylinder', { pos: [0.25, 0.1, 0], scale: [0.12, 0.16, 0.12], color: new Color(0.5, 0.6, 0.5) });
    // A blank picture frame above: never any legible image or text.
    prim(root, 'box', { pos: [0, 0.48, -0.08], scale: [0.42, 0.32, 0.03], color: PALETTE.wood });
    prim(root, 'box', { pos: [0, 0.48, -0.06], scale: [0.34, 0.24, 0.02], color: new Color(0.78, 0.82, 0.74) });
}

function buildDrawers(root) {
    prim(root, 'box', { pos: [0, 0.38, 0], scale: [0.9, 0.76, 0.48], color: PALETTE.wallTrim });
    for (let i = 0; i < 3; i++) {
        prim(root, 'box', { pos: [0, 0.14 + i * 0.24, 0.245], scale: [0.82, 0.2, 0.02], color: new Color(0.9, 0.84, 0.74) });
        prim(root, 'sphere', { pos: [0, 0.14 + i * 0.24, 0.27], scale: [0.04, 0.04, 0.04], color: PALETTE.wood });
    }
}

function buildLamp(root) {
    prim(root, 'cylinder', { pos: [0, 0.02, 0], scale: [0.14, 0.04, 0.14], color: PALETTE.woodDark });
    prim(root, 'cylinder', { pos: [0, 0.16, 0], scale: [0.025, 0.28, 0.025], color: PALETTE.woodDark });
    prim(root, 'cone', { pos: [0, 0.34, 0], scale: [0.26, 0.18, 0.26], color: new Color(0.95, 0.88, 0.72), material: mat(new Color(0.95, 0.88, 0.72), { gloss: 0.1 }) });
}
