// The house: the persistent centre of the game. Nursery (later the child's room), living room
// with the kitchen corner, and the garden with its tree. Same layout and landmarks in every era;
// time shows through what changes inside it.
//
// Plan (top view, +x right, +z toward the camera):
//   nursery  x -2.15 .. 2.5    living room  x 2.5 .. 8.5    garden  x 8.5 .. 13;  z -2.0 .. 2.5
//   far walls on -x and -z only: a cutaway diorama (LOOK.interior.side and .back).

import { Entity, Color, Vec3 } from 'playcanvas';
import { prim, node, mat, windowLight } from './build.js';
import { PALETTE, LOOK } from '../look.js';
import * as P from './props.js';
import * as FUR from './furniture.js';
import * as Yard from './yard.js';
import { woodMat, carved, block, boxGeo, lathe, merge, transform } from './carve.js';

/** A carved board or block with knocked edges, base at y = 0. */
const FUR_block = (w, h, d, seed, edge = 0.008) => block(w, h, d, { edge, rough: 0.002, cell: 0.3, seed });
import { plankFloor, joists, earth, plasterWall, skirting, rug } from './diorama.js';
import { fireflies, sunbeamDust } from './air.js';

export const ROOM = { half: 2.5, wallHeight: LOOK.interior.wall, wallThick: 0.14, slabThick: 0.35 };
// The inside faces of the far walls (x and z): furniture stands with its back to them.
const BACK = LOOK.interior.back, SIDE = LOOK.interior.side;
const WALL_IN = BACK + 0.14, SIDE_IN = SIDE + 0.14;
const IS = LOOK.interior.scale;

// Fixed marks. The birth reveal puts characters on these, at the start of the game and at the end.
export const MARKS = {
    parent: { pos: [0.15, 0, 0.35], yaw: 30 }, // yaw 45 faces the camera; 30 gives a three-quarter view
    lightAnchor: [0.15, 0, 0.35],
    // Where the grandparent waits at the ending: just past the edge of chapter 1's pool of light.
    grandparent: { pos: [-1.75, 0, 2.0], yaw: 120 }
};

export const SPOTS = {
    nurseryRug: new Vec3(0.1, 0, 0.25),
    cot: new Vec3(-1.58, 0, -1.26),
    doorframe: new Vec3(SIDE + 0.3, 0, 1.3),
    heightMarks: new Vec3(SIDE + 0.15, 0, 0.62),
    livingRug: new Vec3(5.3, 0, 0.2),
    sofaSeatLeft: new Vec3(5.0, 0, -1.6), // close enough to lean on each other
    sofaSeatRight: new Vec3(5.4, 0, -1.6),
    table: new Vec3(6.9, 0, -0.55),
    tableChairChild: new Vec3(6.9, 0, -0.9),
    fridge: new Vec3(7.62, 0, -1.5), // in front of its door
    scribbleWall: new Vec3(0.68, 0.3, BACK + 0.14), // low on the nursery wall at the small child's reach, between the desk's spot and the drawers
    gardenDoor: new Vec3(8.5, 0, 0.6),
    gardenGate: new Vec3(12.95, 0, 0.4),
    tree: new Vec3(11.2, 0, -1.2),
    boxes: new Vec3(1.2, 0, -1.2)
};

const WALKABLE = [
    { x0: SIDE + 0.35, x1: 2.5, z0: -0.85, z1: 2.25 }, // nursery, clear of the cot and drawers
    { x0: -1.0, x1: 0.95, z0: BACK + 0.42, z1: -0.8 }, // the gap between cot and drawers
    { x0: 2.3, x1: 8.35, z0: -1.05, z1: 2.25 }, // living room, clear of the sofa and kitchen
    { x0: 8.2, x1: 12.85, z0: BACK + 0.35, z1: 2.25 } // garden
];

export const OBSTACLES = [
    { x: -1.2, z: 0.55, r: 0.28 }, // rocking chair
    { x: 6.9, z: -0.55, r: 0.4 }, // dining table
    { x: 6.44, z: -0.55, r: 0.18 } // the chair at the table's far end
];

export function buildHouse(app) {
    const root = new Entity('house');
    app.root.addChild(root);
    const H = ROOM.wallHeight, T = ROOM.wallThick;

    // The floating chunk: worn planks over joists, the garden's turf, and the earth beneath it all
    // with its roots hanging into the dark (docs/reference/floating-nursery.jpg).
    const F = LOOK.diorama.floor;
    plankFloor(root, { x0: SIDE - T, x1: 8.5, z0: BACK, z1: 2.5, seed: 11, ragged: { front: true } });
    joists(root, { x0: SIDE - T, x1: 13, zs: [BACK + 0.3, -0.9, 0.4, 1.7, 2.35], seed: 12 });
    earth(root, { x0: SIDE - T, x1: 13, z0: BACK, z1: 2.5, seed: 13 });
    fireflies(app, root, { x0: SIDE - T, x1: 13, z0: BACK, z1: 2.5 });
    const turf = F.thick + 0.02;
    const gardenGround = Yard.ground(root, { x0: 8.5, x1: 13.0, z0: BACK, z1: 2.5, top: 0.01, thick: turf, color: LOOK.yard.lawn, seed: 14, name: 'garden' });
    // Stepping stones from the garden door to the gate, sunk into the lawn.
    Yard.slabs(root, { x0: 8.6, x1: 12.9, z0: 0.3, z1: 0.7, size: 0.55, top: 0.02, seed: 15, color: LOOK.yard.paving, name: 'path' });

    // Walls: rough plaster, broken off at the top like the edge of a cut-away; nursery on -x, the
    // long far wall on -z (the living room part a softer colour).
    const wallX = node(root, 'wall-x');
    plasterWall(wallX, [SIDE + T / 2, 2.5], [SIDE + T / 2, BACK - T / 2], { height: H, thick: T, color: LOOK.diorama.wall.nursery, seed: 21, brokenEnd: [true, false] });
    skirting(wallX, [SIDE_IN + 0.012, 2.45], [SIDE_IN + 0.012, WALL_IN], { color: PALETTE.wallTrim, seed: 22 });
    const wallZ = node(root, 'wall-z');
    plasterWall(wallZ, [SIDE, BACK + T / 2], [2.5, BACK + T / 2], { height: H, thick: T, color: LOOK.diorama.wall.nursery, seed: 23 });
    plasterWall(wallZ, [2.5, BACK + T / 2], [8.5, BACK + T / 2], { height: H, thick: T, color: LOOK.diorama.wall.living, seed: 24, brokenEnd: [false, true] });
    skirting(wallZ, [SIDE_IN, WALL_IN + 0.012], [8.45, WALL_IN + 0.012], { color: PALETTE.wallTrim, seed: 25 });

    // Partial wall between nursery and living room.
    const div = node(root, 'divider', [2.5, 0, 0]);
    // It ends in a broken plaster edge. (A lintel and lone post here read as a goalpost in the cutaway.)
    plasterWall(div, [0, WALL_IN], [0, -1.15], { height: H, thick: T, color: LOOK.diorama.wall.nursery, seed: 26, brokenEnd: [false, true] });

    // Garden side at x 8.5: the wall ends in a trimmed edge and the room opens onto the garden.
    // (A front post and lintel here stood between the camera and the dining table, the crayon
    // drawing and the goodbye hug.)
    // It faces the camera, so like the diorama's other near edges it is cut low: the kitchen and
    // the fridge stay in view behind it.
    const gd = node(root, 'garden-door', [8.5, 0, 0]);
    const low = LOOK.house.cutWall;
    const trimMat = woodMat(PALETTE.wallTrim, { tex: 'worn', key: 'trim' });
    const lowWall = (parent, z0, z1, seed, shadows = true) => {
        plasterWall(parent, [0, z0], [0, z1], { height: low, thick: T, color: LOOK.diorama.wall.living, seed, brokenTop: false, name: 'low-wall' });
        carved(parent, FUR_block(T + 0.03, 0.03, z1 - z0 + 0.02, seed), trimMat, { name: 'cap', pos: [0, low, (z0 + z1) / 2], grain: 'z', texSize: 0.6, shadows });
    };
    lowWall(gd, BACK, -0.9, 27);
    carved(gd, FUR_block(T + 0.02, low, 0.06, 28), trimMat, { name: 'edge', pos: [0, 0, -0.88], grain: 'y', texSize: 0.6 });

    // The door itself: a glazed leaf on a hinge at the doorway's near edge. Only the teen's night
    // brings it out (stood closed while you wait up, then swung open into the garden); the rest of
    // the time the room is open to the garden and nothing stands between the camera and the room.
    const GD = LOOK.house.gardenDoor;
    // The doorway it hangs in: the wall either side, cut low like the rest of this wall, and a
    // full-height frame round the leaf, so it reads as a door in the house and not a slab on its own.
    const doorway = node(root, 'garden-doorway');
    const d0 = GD.hinge - 0.04, d1 = GD.hinge + GD.width + 0.04;
    const dw = node(doorway, 'walls', [8.5, 0, 0]);
    [[-0.85, d0], [d1, GD.wallEnd]].forEach(([z0, z1], i) => lowWall(dw, z0, z1, 29 + i, false));
    const frameParts = [d0, d1].map((z, i) => transform(FUR_block(T + 0.04, GD.height + 0.08, 0.08, 31 + i), { pos: [8.5, 0, z] }));
    frameParts.push(transform(FUR_block(T + 0.04, 0.08, d1 - d0 + 0.08, 33), { pos: [8.5, GD.height, (d0 + d1) / 2] }));
    carved(doorway, merge(...frameParts), trimMat, { name: 'frame', grain: 'y', texSize: 0.6, shadows: false });
    const doorLeaf = node(doorway, 'garden-door-leaf', [8.5, 0, GD.hinge]);
    const leafW = GD.width, leafH = GD.height, rail = 0.06;
    const leafParts = [rail / 2, leafW - rail / 2].map((z, i) => transform(FUR_block(0.05, leafH, rail, 34 + i), { pos: [0, 0, z] }));
    for (const [i, y] of [rail / 2, leafH * 0.42, leafH - rail / 2].entries()) leafParts.push(transform(FUR_block(0.05, rail, leafW, 36 + i), { pos: [0, y - rail / 2, leafW / 2] }));
    leafParts.push(transform(FUR_block(0.03, leafH * 0.42 - rail, leafW - rail, 39), { pos: [0, rail, leafW / 2] }));
    carved(doorLeaf, merge(...leafParts), trimMat, { name: 'leaf', grain: 'y', texSize: 0.6, shadows: false });
    const doorPane = carved(doorLeaf, transform(boxGeo(0.02, leafH * 0.58 - rail, leafW - rail, { cell: 1 }), { pos: [0, leafH * 0.71, leafW / 2] }), mat(new Color(0.05, 0.07, 0.13)), { name: 'pane', shadows: false });
    carved(doorLeaf, transform(lathe([[0.018, 0], [0.026, 0.02], [0.02, 0.04], [0, 0.045]], { sides: 8 }), { pos: [0.02, leafH * 0.48, leafW - 0.1], rotZ: -90 }), woodMat(PALETTE.woodDark, { tex: 'satin', gloss: 0.5 }), { name: 'knob', shadows: false });
    // The threshold, and a coir mat inside it to wipe your feet on (always there).
    carved(root, FUR_block(0.12, 0.014, leafW, 40), trimMat, { name: 'threshold', pos: [8.5, 0, GD.hinge + leafW / 2], grain: 'z', shadows: false });
    carved(root, FUR_block(0.4, 0.012, 0.7, 41, 0.01), woodMat(GD.mat, { tex: 'weave', key: 'doormat', bump: 1.4 }), { name: 'doormat', pos: [8.12, 0, GD.hinge + leafW / 2], texSize: 0.15, shadows: false });
    doorway.enabled = false;

    // ---- Nursery / the child's room ----
    const nursery = node(root, 'nursery');
    // Doorframe on the x wall: the height marks go beside it.
    const door = node(nursery, 'doorframe', [SIDE_IN + 0.01, 0, 1.3]);
    FUR.door(door, LOOK.interior.door);
    const marks = node(nursery, 'height-marks', [SIDE_IN + 0.015, 0, 0.62]);

    const [wy, ww, wh] = LOOK.interior.windows.nursery;
    const win = node(nursery, 'window', [-0.6, wy, WALL_IN + 0.01]);
    const pane = FUR.windowFrame(win, { w: ww, h: wh, cols: 2, rows: 2, paneMaterial: mat(new Color(0.05, 0.07, 0.13)) });
    const windowLights = [windowLight(app, win, { cols: 2, rows: 2, aspect: ww / wh }), sunbeamDust(app, win, { width: ww, floorY: wy })];

    rug(nursery, [0.1, 0, 0.25], { w: 2.3, d: 1.45, seed: 31 });

    const cot = buildCot(node(nursery, 'cot', [SPOTS.cot.x, 0, SPOTS.cot.z]));
    // Beds head to the x wall (their length along x), tucked toward the far corner.
    const childBed = P.bed(nursery, [SIDE_IN + (1.5 * IS.bed[2]) / 2 + 0.02, 0, WALL_IN + (0.8 * IS.bed[0]) / 2 + 0.06], 90, { length: 1.5, width: 0.8, cover: PALETTE.childSignature });
    const teenBed = P.bed(nursery, [SIDE_IN + (1.9 * IS.bed[2]) / 2 + 0.02, 0, WALL_IN + (0.95 * IS.bed[0]) / 2 + 0.06], 90, { length: 1.9, width: 0.95, cover: new Color(0.3, 0.36, 0.5) });
    const rocking = buildRockingChair(node(nursery, 'rocking-chair', [-1.2, 0, 0.55], [0, 70, 0]));
    const shelf = node(nursery, 'shelf', [0.95, 0.76, WALL_IN + (0.22 * IS.shelf[2]) / 2 + 0.01]);
    FUR.shelf(shelf);
    const shelfToys = node(shelf, 'toys');
    [P.COLORS.red, P.COLORS.blue, PALETTE.childSignature].forEach((c, i) => P.block(shelfToys, [-0.3 + i * 0.13, 0.07, 0], c, 0.1));
    FUR.jar(shelfToys, [0.25, 0, 0]);
    const shelfTeen = node(shelf, 'teen');
    FUR.books(shelfTeen, [-0.2, 0.02, 0], { n: 7, seed: 5 });
    FUR.frame(shelf, [0, 0.48, -0.07], [0, 0, 0], { w: 0.42, h: 0.32, paper: new Color(0.74, 0.78, 0.7), seed: 7 });

    const drawersZ = WALL_IN + (0.5 * IS.drawers[2]) / 2 + 0.01;
    const drawers = node(nursery, 'drawers', [1.6, 0, drawersZ]);
    FUR.drawers(drawers);
    const lamp = node(nursery, 'lamp', [1.82, LOOK.interior.top.drawers, drawersZ]);
    // The shade is cloth: lit, it glows warm through its own weave (the emissive follows the
    // fabric's painted texture), so it keeps its colour and pleats instead of a flat white blob.
    const SL = LOOK.light.lamp;
    const shadeOff = woodMat(SL.shade, { tex: 'weave', key: 'lampshade', bump: 0.5 });
    const shadeOn = woodMat(SL.shade, { tex: 'weave', key: 'lampshade-on', bump: 0.5, glow: SL.shadeGlow });
    const shade = FUR.lampStand(lamp, { height: 0.34, shadeOff });
    const lampLight = P.lampLight(lamp, [0, 0.3, 0.3], LOOK.light.lamp.color, 0, LOOK.light.lamp.rangeTable, { shadows: true });

    // Toddler and childhood toys on the rug.
    const toys = node(nursery, 'toys');
    const softToy = P.softToy(toys, [0.95, 0.02, 0.9], [0, -40, 0]);
    const ball = FUR.ball(toys, [-0.6, 0.1, 1.4], 0.1);
    const blockPile = node(toys, 'block-pile', [0.55, 0.02, 0.45]);

    // Teen things: posters, a guitar, a desk.
    const teen = node(nursery, 'teen');
    P.poster(teen, [0.3, 1.02, WALL_IN + 0.02], [0, 0, 0], new Color(0.25, 0.3, 0.45), P.COLORS.red);
    P.poster(teen, [SIDE_IN + 0.02, 0.98, -0.3], [0, 90, 0], new Color(0.2, 0.4, 0.35), PALETTE.childSignature);
    P.guitar(teen, [1.08, 0.0, WALL_IN + 0.24], [-10, -20, 0]);
    const deskZ = WALL_IN + (0.5 * IS.desk[2]) / 2 + 0.02;
    P.table(teen, [0.0, 0, deskZ], { w: 0.9, d: 0.5, h: 0.65, size: 'desk' });
    P.chair(teen, [LOOK.teenDesk.seat[0], 0, LOOK.teenDesk.seat[1] + 0.02], 180);
    FUR.stack(teen, [-0.17, LOOK.interior.top.desk, deskZ - 0.02], 15, { n: 6, seed: 4 });
    FUR.stack(teen, [-1.3, 0.215, WALL_IN + 0.42], -30, { n: 3, w: 0.2, d: 0.26, seed: 9 }); // on the bed
    FUR.box(teen, [-0.75, 0, WALL_IN + 0.18], 70, [0.3, 0.22, 0.42].map(v => v * IS.box[0]));

    // Moving out.
    const boxes = node(nursery, 'boxes');
    const bx = v => v.map(k => k * IS.box[0]);
    P.box(boxes, [1.2, 0, -1.2], 10, bx([0.45, 0.35, 0.4]));
    P.box(boxes, [1.5, 0, -0.85], -15, bx([0.4, 0.3, 0.36]));
    P.box(boxes, [1.22, 0.35 * IS.box[1], -1.2], 25, bx([0.36, 0.28, 0.32]));

    // ---- Living room and kitchen ----
    const living = node(root, 'living');
    rug(living, [5.3, 0, 0.2], { w: 2.5, d: 1.6, seed: 32, tex: 'rug2', name: 'living-rug' });
    // Backs to the far wall (the sofa's back reaches 0.37 behind its origin, before its scale).
    P.sofa(living, [5.2, 0, WALL_IN + 0.37 * IS.sofa[2] + 0.02], 0);
    const fridge = P.fridge(living, [SPOTS.fridge.x, 0, WALL_IN + (0.56 * IS.fridge[2]) / 2 + 0.02]);
    P.counter(living, [6.62, 0, WALL_IN + (0.62 * IS.counter[2]) / 2 + 0.01], 2.0);
    P.table(living, [6.9, 0, -0.55], { w: 1.0, d: 0.7, h: 0.62 });
    P.chair(living, [SPOTS.tableChairChild.x, 0, SPOTS.tableChairChild.z], 0);
    P.chair(living, [6.44, 0, -0.55], 90); // at the far end, never behind the goodbye hug by the garden door
    // The living room window.
    const [wy2, ww2, wh2] = LOOK.interior.windows.living;
    const win2 = node(living, 'window', [4.1, wy2, WALL_IN + 0.01]);
    const pane2 = FUR.windowFrame(win2, { w: ww2, h: wh2, cols: 2, rows: 1, paneMaterial: mat(new Color(0.05, 0.07, 0.13)) });
    windowLights.push(windowLight(app, win2, { cols: 2, rows: 1, aspect: ww2 / wh2 }), sunbeamDust(app, win2, { width: ww2, floorY: wy2 }));
    const livingLamp = node(living, 'floor-lamp', [3.95, 0, WALL_IN + 0.24]);
    const shade2 = FUR.lampStand(livingLamp, { height: 1.5, floor: true, shadeOff });
    const livingLight = P.lampLight(livingLamp, [0, 1.3, 0.3], LOOK.light.lamp.color, 0, LOOK.light.lamp.rangeFloor, { shadows: true });

    // Photos on the wall above the sofa appear as the years go by.
    const photos = node(living, 'photos');
    const photoList = [
        P.photo(photos, [4.78, 0.72, WALL_IN + 0.02], [0, 0, 0], P.COLORS.blue),
        P.photo(photos, [5.08, 0.77, WALL_IN + 0.02], [0, 0, 3], P.COLORS.red),
        P.photo(photos, [5.38, 0.7, WALL_IN + 0.02], [0, 0, -2], P.COLORS.green),
        P.photo(photos, [5.66, 0.78, WALL_IN + 0.02], [0, 0, 2], PALETTE.childSignature)
    ];

    // The fridge drawing: created when the crayon drawing is made in chapter 3.
    const fridgeSpot = fridge.findByName('drawing-spot');
    let fridgeDrawing = null;

    // The scribble on the wall: chapter 3's messy beat. It stays, under every later poster.
    const scribble = node(living, 'scribble', [SPOTS.scribbleWall.x, SPOTS.scribbleWall.y, WALL_IN + 0.012]);
    // A toddler's mural at toddler height: a lopsided sun, a zigzag, a big loop, in fat crayon.
    // Strokes are [x, y, angle, length, colour]; chapter 3 draws them in one at a time.
    const R = P.COLORS.red, B = P.COLORS.blue, Y = new Color(0.95, 0.75, 0.2), G = P.COLORS.green;
    const strokes = [
        [-0.2, 0.08, 20, 0.26, R], [-0.08, 0.02, -35, 0.24, R], [0.04, 0.09, 30, 0.22, R], [0.14, 0.0, -40, 0.24, B],
        [0.26, 0.06, 15, 0.2, B], [-0.14, -0.1, 0, 0.34, G], [0.1, -0.12, 8, 0.3, G],
        [0.28, 0.22, 0, 0.09, Y], [0.28, 0.22, 60, 0.09, Y], [0.28, 0.22, 120, 0.09, Y], [0.28, 0.22, 90, 0.16, Y], [0.28, 0.22, 30, 0.16, Y], [0.28, 0.22, 150, 0.16, Y]
    ];
    for (const [x, y, r, l, c] of strokes) prim(scribble, 'box', { name: 'stroke', pos: [x, y, 0], rot: [0, 0, r], scale: [l, 0.022, 0.004], color: c, shadows: false });

    // ---- Garden ----
    const garden = node(root, 'garden');
    const treeEnt = P.tree(garden, [11.2, 0, -1.2]);
    P.fence(garden, [8.6, BACK + 0.05], [12.95, BACK + 0.05]);
    P.fence(garden, [12.95, BACK + 0.05], [12.95, 0.0]);
    P.fence(garden, [12.95, 0.9], [12.95, 2.45]);
    P.fence(garden, [8.6, 2.45], [12.95, 2.45]);
    const gardenBike = P.bicycle(garden, [12.5, 0, BACK + 0.55], P.COLORS.red);
    gardenBike.setLocalEulerAngles(0, 80, 0);
    Yard.helmet(gardenBike, [0, 0, 0.45], 30, P.COLORS.blue);
    P.scatter(garden, [['bush2', 8.95, BACK + 0.4, 0.45], ['bush1', 9.5, BACK + 0.35, 0.35, 40], ['bush4', 12.55, 2.05, 0.4], ['bush2', 12.6, 1.55, 0.35, 80], ['rock1', 10.2, 2.1, 0.22], ['grass1', 9.7, 1.25, 0.2], ['grass2', 11.8, -0.4, 0.2, 60], ['grass1', 10.6, 0.85, 0.16], ['grass2', 12.4, 0.2, 0.16], ['grass1', 11.3, BACK + 0.3, 0.18], ['grass2', 12.7, -0.9, 0.16]]);
    Yard.flowers(garden, [9.25, 0, 1.82], { n: 14, spread: 0.32, colors: [P.COLORS.red, PALETTE.childSignature, P.COLORS.white], seed: 16 });

    // ---- Eras ----
    const house = {
        root,
        // Pieces that move, grow, swap material or are rebuilt: never merged into a static batch.
        dynamic: [gardenGround, pane, pane2, shade, shade2, marks, blockPile, softToy, ball, treeEnt, gardenBike, rocking, cot, boxes, scribble, doorway],
        nursery,
        markEntities: [],
        windows: [pane, pane2],
        doorLeaf,
        setLamps(on) {
            lampLight.light.intensity = on ? LOOK.light.lamp.table : 0;
            livingLight.light.intensity = on ? LOOK.light.lamp.floor : 0;
            // Kept enabled: switching a light on or off recompiles every lit shader mid-play.
            shade.render.meshInstances[0].material = on ? shadeOn : shadeOff;
            shade2.render.meshInstances[0].material = on ? shadeOn : shadeOff;
        },
        setWindows(color, light = [0, 0, 0], glow = 1) {
            // One glass material, written in place: called every frame while the light changes.
            if (!house._glass) {
                house._glass = mat(color, { emissive: color, emissiveIntensity: 0.6 }).clone();
                for (const p of [pane, pane2, doorPane]) p.render.meshInstances[0].material = house._glass;
            }
            const g = house._glass;
            if (!g.diffuse.equals(color) || house._glow !== glow) {
                house._glow = glow;
                g.diffuse.copy(color);
                g.emissive.set(color.r * glow, color.g * glow, color.b * glow);
                g.update();
            }
            for (const set of windowLights) set(light);
        },
        /** Add an unlabelled height mark on the doorframe wall. */
        addHeightMark(height) {
            const m = prim(marks, 'box', { pos: [0, height, (house.markEntities.length % 2) * 0.03], scale: [0.006, 0.012, 0.16], color: new Color(0.25, 0.2, 0.2), shadows: false });
            house.markEntities.push(m);
            return m;
        },
        setHeightMarks(heights) {
            for (const m of house.markEntities) m.destroy();
            house.markEntities = [];
            heights.forEach(h => house.addHeightMark(h));
        },
        setFridgeDrawing(colors) {
            fridgeDrawing?.destroy();
            fridgeDrawing = null;
            if (!colors) return null;
            fridgeDrawing = P.drawing(fridgeSpot, [0, 0, 0], [90, 0, 0], colors);
            return fridgeDrawing;
        },
        get fridgeDrawing() {
            return fridgeDrawing;
        },
        blockPile,
        softToy,
        ball,
        fridgeSpot,
        tree: treeEnt,
        gardenGround,
        gardenBike,
        rocking,
        cot,
        /**
         * era: 1 newborn, 2 toddler, 3 small child, 4 school, 5 bicycle, 6 teen, 7 adult (packing), 8 adult gone
         * memory: the game's memory state, for things that persist (the drawing, the scribble).
         */
        setEra(era, memory) {
            doorway.enabled = false; // only the teen's night brings the door out (chapter 6)
            cot.enabled = era <= 2 || era === 0;
            childBed.enabled = era >= 3 && era <= 5;
            teenBed.enabled = era >= 6;
            toys.enabled = era >= 2 && era <= 4;
            ball.setLocalPosition(-0.6, 0.1, 1.4); // a chapter may have rolled it
            ball.setLocalEulerAngles(0, 0, 0);
            softToy.enabled = era >= 2 && era <= 7;
            shelfToys.enabled = era <= 5;
            shelfTeen.enabled = era >= 6;
            teen.enabled = era >= 6 && era <= 7;
            boxes.enabled = era === 7;
            for (const b of boxes.children) b.enabled = true; // chapter 7 hides the one that is carried out
            scribble.enabled = era >= 4 || memory?.has('scribble');
            gardenBike.enabled = era >= 5 && era <= 6;
            photoList.forEach((p, i) => (p.enabled = era >= 3 + i));
            const seasons = { 1: 'winter', 2: 'spring', 3: 'summer', 4: 'autumn', 5: 'spring', 6: 'autumn', 7: 'summer', 8: 'autumn' };
            const S = LOOK.yard.seasons;
            const leaf = { ...S.leaf, summer: COLORS_LEAF }[seasons[era] ?? 'summer'];
            treeEnt.setGrowth(Math.min(1, 0.1 + era * 0.12), leaf);
            const grass = S.grass[seasons[era] ?? 'summer'] ?? LOOK.yard.lawn;
            gardenGround.render.meshInstances[0].material = woodMat(grass, { tex: 'lawn', key: 'garden' });
            const colors = memory?.choices?.crayonColours;
            house.setFridgeDrawing(era >= 4 && colors ? colors.map(c => P.COLORS[c]) : null);
            // Height marks: one per year that has passed since the first steps.
            const PH = LOOK.people.height;
            const heights = [PH.toddler, PH.small, PH.school, PH.bike, PH.teen, PH.adult].map(h => h - LOOK.interior.markBelowCrown).slice(0, Math.max(0, era - 1));
            house.setHeightMarks(heights);
        },
        walkable: WALKABLE,
        obstacles: OBSTACLES
    };
    return house;
}

const COLORS_LEAF = LOOK.yard.leaf;

function buildCot(root) {
    return FUR.cot(root);
}

function buildRockingChair(root) {
    return FUR.rockingChair(root);
}
