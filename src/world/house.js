// The house: the persistent centre of the game. Nursery (later the child's room), living room
// with the kitchen corner, and the garden with its tree. Same layout and landmarks in every era;
// time shows through what changes inside it.
//
// Plan (top view, +x right, +z toward the camera):
//   nursery  x -2.5 .. 2.5    living room  x 2.5 .. 8.5    garden  x 8.5 .. 13
//   far walls on -x and -z only: a cutaway diorama.

import { Entity, Color, Vec3 } from 'playcanvas';
import { prim, node, mat, texMat, windowLight } from './build.js';
import { PALETTE, LOOK } from '../look.js';
import * as P from './props.js';
import { model } from './models.js';

export const ROOM = { half: 2.5, wallHeight: 2.3, wallThick: 0.14, slabThick: 0.35 };

// Fixed marks. The birth reveal puts characters on these, at the start of the game and at the end.
export const MARKS = {
    parent: { pos: [0.15, 0, 0.35], yaw: 30 }, // yaw 45 faces the camera; 30 gives a three-quarter view
    lightAnchor: [0.15, 0, 0.35],
    // Where the grandparent waits at the ending: just past the edge of chapter 1's pool of light.
    grandparent: { pos: [-1.75, 0, 2.0], yaw: 120 }
};

export const SPOTS = {
    nurseryRug: new Vec3(0.1, 0, 0.25),
    cot: new Vec3(-1.75, 0, -1.6),
    doorframe: new Vec3(-2.2, 0, 1.3),
    heightMarks: new Vec3(-2.5 + 0.15, 0, 0.62),
    livingRug: new Vec3(5.3, 0, 0.2),
    sofaSeatLeft: new Vec3(4.97, 0, -1.88), // close enough to lean on each other
    sofaSeatRight: new Vec3(5.43, 0, -1.88),
    table: new Vec3(6.9, 0, -0.55),
    tableChairChild: new Vec3(6.9, 0, -1.05),
    fridge: new Vec3(7.85, 0, -1.6),
    scribbleWall: new Vec3(0.68, 0.42, -2.36), // low on the nursery wall, between the desk's spot and the drawers
    gardenDoor: new Vec3(8.5, 0, 0.6),
    gardenGate: new Vec3(12.95, 0, 0.4),
    tree: new Vec3(11.2, 0, -1.2),
    boxes: new Vec3(1.2, 0, -1.2)
};

const WALKABLE = [
    { x0: -2.15, x1: 2.5, z0: -1.05, z1: 2.25 }, // nursery, clear of the cot and drawers
    { x0: -0.9, x1: 0.9, z0: -2.1, z1: -1.0 }, // the gap between cot and drawers
    { x0: 2.3, x1: 8.35, z0: -1.05, z1: 2.25 }, // living room, clear of the sofa and kitchen
    { x0: 8.2, x1: 12.85, z0: -2.15, z1: 2.25 } // garden
];

export const OBSTACLES = [
    { x: -1.2, z: 0.55, r: 0.4 }, // rocking chair
    { x: 6.9, z: -0.55, r: 0.6 }, // dining table
    { x: 6.16, z: -0.55, r: 0.3 } // the chair at the table's far end
];

export function buildHouse(app) {
    const root = new Entity('house');
    app.root.addChild(root);
    const H = ROOM.wallHeight, T = ROOM.wallThick;

    // Floor slabs: nursery and living room boards, garden grass.
    prim(root, 'box', { name: 'slab', pos: [3, -ROOM.slabThick / 2, 0], scale: [11, ROOM.slabThick, 5], color: PALETTE.woodDark });
    const boards = node(root, 'boards');
    for (let i = 0; i < 22; i++) {
        const w = 0.5;
        const tone = 0.92 + ((i * 37) % 9) / 100;
        // Each board shows a different stretch of the grain.
        const c = new Color(PALETTE.floor.r * tone, PALETTE.floor.g * tone, PALETTE.floor.b * tone);
        prim(boards, 'box', { pos: [-2.5 + w * (i + 0.5), 0.005, 0], scale: [w - 0.012, 0.01, 5], material: texMat(c, 'wood', [0.5, 3.3], { offset: [(i * 0.37) % 1, (i * 0.61) % 1] }), shadows: false });
    }
    const gardenGround = prim(root, 'box', { name: 'garden', pos: [10.75, -ROOM.slabThick / 2 + 0.01, 0], scale: [4.5, ROOM.slabThick, 5], material: texMat(P.COLORS.grass, 'grass', [3, 3.3]) });
    prim(root, 'box', { name: 'path', pos: [10.75, 0.012, 0.5], scale: [4.4, 0.01, 0.6], material: texMat(P.COLORS.stone, 'stone', [4.9, 0.7]), shadows: false });

    // Walls: nursery on -x, the long far wall on -z.
    const wallX = node(root, 'wall-x', [-2.5 + T / 2, 0, 0]);
    prim(wallX, 'box', { pos: [0, H / 2, 0], scale: [T, H, 5], material: texMat(PALETTE.wall, 'wallpaper', [6, H / 0.85]) });
    prim(wallX, 'box', { pos: [T * 0.6, 0.06, 0], scale: [0.04, 0.12, 5], color: PALETTE.wallTrim });
    prim(wallX, 'box', { pos: [0, H + 0.03, 0], scale: [T + 0.04, 0.06, 5.04], color: PALETTE.wallTrim });

    const wallZ = node(root, 'wall-z', [3, 0, -2.5 + T / 2]);
    prim(wallZ, 'box', { pos: [0, H / 2, 0], scale: [11, H, T], material: texMat(PALETTE.wall, 'wallpaper', [13, H / 0.85]) });
    prim(wallZ, 'box', { pos: [0, 0.06, T * 0.6], scale: [11, 0.12, 0.04], color: PALETTE.wallTrim });
    prim(wallZ, 'box', { pos: [0, H + 0.03, 0], scale: [11.04, 0.06, T + 0.04], color: PALETTE.wallTrim });
    // The living room is a softer colour than the nursery.
    prim(root, 'box', { pos: [5.5, H / 2, -2.5 + T + 0.006], scale: [6, H - 0.01, 0.01], color: new Color(0.8, 0.82, 0.74), shadows: false });

    // Partial wall between nursery and living room.
    const div = node(root, 'divider', [2.5, 0, 0]);
    prim(div, 'box', { pos: [0, H / 2, -1.9], scale: [T, H, 1.2], material: texMat(PALETTE.wall, 'wallpaper', [1.4, H / 0.85]) });
    // The wall ends in a trimmed edge. (A lintel and lone post here read as a goalpost in the cutaway.)
    prim(div, 'box', { pos: [0, H / 2, -1.3], scale: [T + 0.02, H, 0.06], color: PALETTE.wallTrim });

    // Garden side at x 8.5: the wall ends in a trimmed edge and the room opens onto the garden.
    // (A front post and lintel here stood between the camera and the dining table, the crayon
    // drawing and the goodbye hug.)
    // It faces the camera, so like the diorama's other near edges it is cut low: the kitchen and
    // the fridge stay in view behind it.
    const gd = node(root, 'garden-door', [8.5, 0, 0]);
    const low = LOOK.house.cutWall;
    prim(gd, 'box', { pos: [0, low / 2, -1.7], scale: [T, low, 1.6], color: PALETTE.wall });
    prim(gd, 'box', { pos: [0, low + 0.015, -1.7], scale: [T + 0.03, 0.03, 1.62], color: PALETTE.wallTrim });
    prim(gd, 'box', { pos: [0, low / 2, -0.88], scale: [T + 0.02, low, 0.06], color: PALETTE.wallTrim });

    // The door itself: a glazed leaf on a hinge at the doorway's near edge. Only the teen's night
    // brings it out (stood closed while you wait up, then swung open into the garden); the rest of
    // the time the room is open to the garden and nothing stands between the camera and the room.
    const GD = LOOK.house.gardenDoor;
    // The doorway it hangs in: the wall either side, cut low like the rest of this wall, and a
    // full-height frame round the leaf, so it reads as a door in the house and not a slab on its own.
    const doorway = node(root, 'garden-doorway');
    const d0 = GD.hinge - 0.04, d1 = GD.hinge + GD.width + 0.04;
    for (const [z0, z1] of [[-0.85, d0], [d1, GD.wallEnd]]) {
        prim(doorway, 'box', { pos: [8.5, low / 2, (z0 + z1) / 2], scale: [T, low, z1 - z0], color: PALETTE.wall, shadows: false });
        prim(doorway, 'box', { pos: [8.5, low + 0.015, (z0 + z1) / 2], scale: [T + 0.03, 0.03, z1 - z0 + 0.02], color: PALETTE.wallTrim, shadows: false });
    }
    for (const z of [d0, d1]) prim(doorway, 'box', { pos: [8.5, (GD.height + 0.08) / 2, z], scale: [T + 0.04, GD.height + 0.08, 0.08], color: PALETTE.wallTrim, shadows: false });
    prim(doorway, 'box', { pos: [8.5, GD.height + 0.04, (d0 + d1) / 2], scale: [T + 0.04, 0.08, d1 - d0 + 0.08], color: PALETTE.wallTrim, shadows: false });
    const doorLeaf = node(doorway, 'garden-door-leaf', [8.5, 0, GD.hinge]);
    const leafW = GD.width, leafH = GD.height, rail = 0.06;
    for (const z of [rail / 2, leafW - rail / 2]) prim(doorLeaf, 'box', { pos: [0, leafH / 2, z], scale: [0.05, leafH, rail], color: PALETTE.wallTrim, shadows: false });
    for (const y of [rail / 2, leafH * 0.42, leafH - rail / 2]) prim(doorLeaf, 'box', { pos: [0, y, leafW / 2], scale: [0.05, rail, leafW], color: PALETTE.wallTrim, shadows: false });
    prim(doorLeaf, 'box', { pos: [0, leafH * 0.21, leafW / 2], scale: [0.03, leafH * 0.42 - rail, leafW - rail], color: PALETTE.wallTrim, shadows: false });
    const doorPane = prim(doorLeaf, 'box', { name: 'pane', pos: [0, leafH * 0.71, leafW / 2], scale: [0.02, leafH * 0.58 - rail, leafW - rail], color: new Color(0.05, 0.07, 0.13), shadows: false });
    prim(doorLeaf, 'sphere', { pos: [0.04, leafH * 0.48, leafW - 0.1], scale: [0.04, 0.04, 0.04], color: PALETTE.woodDark, shadows: false });
    // The threshold, and a mat inside it to wipe your feet on (always there).
    prim(root, 'box', { name: 'threshold', pos: [8.5, 0.006, GD.hinge + leafW / 2], scale: [0.12, 0.012, leafW], color: PALETTE.wallTrim, shadows: false });
    prim(root, 'box', { name: 'doormat', pos: [8.12, 0.005, GD.hinge + leafW / 2], scale: [0.4, 0.01, 0.7], color: GD.mat, shadows: false });
    doorway.enabled = false;

    // ---- Nursery / the child's room ----
    const nursery = node(root, 'nursery');
    // Doorframe on the x wall: the height marks go beside it.
    const door = node(nursery, 'doorframe', [-2.5 + T + 0.01, 0, 1.3]);
    prim(door, 'box', { pos: [0, 0.95, -0.45], scale: [0.05, 1.9, 0.08], color: PALETTE.wallTrim });
    prim(door, 'box', { pos: [0, 0.95, 0.45], scale: [0.05, 1.9, 0.08], color: PALETTE.wallTrim });
    prim(door, 'box', { pos: [0, 1.92, 0], scale: [0.05, 0.08, 0.98], color: PALETTE.wallTrim });
    // The wall runs solid behind it: the panel's back face sits on the wall, its front 2 cm proud.
    prim(door, 'box', { pos: [0, 0.95, 0], scale: [0.02, 1.86, 0.82], color: new Color(0.2, 0.15, 0.12) });
    const marks = node(nursery, 'height-marks', [-2.5 + T + 0.015, 0, 0.62]);

    const win = node(nursery, 'window', [-0.6, 1.35, -2.5 + T + 0.01]);
    const pane = prim(win, 'box', { name: 'pane', scale: [1.0, 0.8, 0.03], color: new Color(0.05, 0.07, 0.13) });
    prim(win, 'box', { pos: [0, 0, 0.02], scale: [1.06, 0.05, 0.05], color: PALETTE.wallTrim });
    prim(win, 'box', { pos: [0, 0, 0.02], scale: [0.05, 0.86, 0.05], color: PALETTE.wallTrim });
    prim(win, 'box', { pos: [0, 0.42, 0.02], scale: [1.1, 0.06, 0.06], color: PALETTE.wallTrim });
    prim(win, 'box', { pos: [0, -0.43, 0.04], scale: [1.16, 0.05, 0.12], color: PALETTE.wallTrim });
    const windowLights = [windowLight(app, win, { cols: 2, rows: 2, aspect: 1.25 })];

    prim(nursery, 'cylinder', { name: 'rug', pos: [0.1, 0.012, 0.25], scale: [2.4, 0.012, 1.8], material: texMat(PALETTE.rug, 'weave', [5, 4]), shadows: false });
    prim(nursery, 'cylinder', { name: 'rug-inner', pos: [0.1, 0.02, 0.25], scale: [1.9, 0.01, 1.35], material: texMat(PALETTE.rugInner, 'weave', [4, 3]), shadows: false });

    const cot = buildCot(node(nursery, 'cot', [-1.75, 0, -1.6]));
    const childBed = P.bed(nursery, [-1.85, 0, -1.45], 90, { length: 1.5, width: 0.8, cover: PALETTE.childSignature });
    const teenBed = P.bed(nursery, [-1.85, 0, -1.4], 90, { length: 1.9, width: 0.95, cover: new Color(0.3, 0.36, 0.5) });
    const rocking = buildRockingChair(node(nursery, 'rocking-chair', [-1.2, 0, 0.55], [0, 70, 0]));
    const shelf = node(nursery, 'shelf', [0.95, 1.15, -2.5 + T + 0.12]);
    prim(shelf, 'box', { scale: [0.9, 0.04, 0.22], color: PALETTE.wood });
    const shelfToys = node(shelf, 'toys');
    [P.COLORS.red, P.COLORS.blue, PALETTE.childSignature].forEach((c, i) => P.block(shelfToys, [-0.3 + i * 0.13, 0.07, 0], c, 0.1));
    prim(shelfToys, 'cylinder', { pos: [0.25, 0.1, 0], scale: [0.12, 0.16, 0.12], color: new Color(0.5, 0.6, 0.5) });
    const shelfTeen = node(shelf, 'teen');
    for (let i = 0; i < 6; i++) prim(shelfTeen, 'box', { pos: [-0.35 + i * 0.07, 0.11, 0], scale: [0.05, 0.18 + (i % 3) * 0.02, 0.16], color: [P.COLORS.blue, P.COLORS.red, P.COLORS.green][i % 3] });
    prim(shelf, 'box', { pos: [0, 0.48, -0.08], scale: [0.42, 0.32, 0.03], color: PALETTE.wood });
    prim(shelf, 'box', { pos: [0, 0.48, -0.06], scale: [0.34, 0.24, 0.02], color: new Color(0.78, 0.82, 0.74) });

    const drawers = node(nursery, 'drawers', [1.6, 0, -2.5 + T + 0.32]);
    prim(drawers, 'box', { pos: [0, 0.38, 0], scale: [0.9, 0.76, 0.48], color: PALETTE.wallTrim });
    for (let i = 0; i < 3; i++) {
        prim(drawers, 'box', { pos: [0, 0.14 + i * 0.24, 0.245], scale: [0.82, 0.2, 0.02], color: new Color(0.9, 0.84, 0.74) });
        prim(drawers, 'sphere', { pos: [0, 0.14 + i * 0.24, 0.27], scale: [0.04, 0.04, 0.04], color: PALETTE.wood });
    }
    const lamp = node(nursery, 'lamp', [1.95, 0.78, -2.5 + T + 0.32]);
    prim(lamp, 'cylinder', { pos: [0, 0.02, 0], scale: [0.14, 0.04, 0.14], color: PALETTE.woodDark });
    prim(lamp, 'cylinder', { pos: [0, 0.16, 0], scale: [0.025, 0.28, 0.025], color: PALETTE.woodDark });
    const shadeOff = mat(new Color(0.95, 0.88, 0.72), { gloss: 0.1 });
    const shadeOn = mat(new Color(0.95, 0.88, 0.72), { gloss: 0.1, emissive: new Color(1, 0.8, 0.5), emissiveIntensity: 1.5 });
    const shade = prim(lamp, 'cone', { pos: [0, 0.34, 0], scale: [0.26, 0.18, 0.26], material: shadeOff });
    shade.render.castShadows = false;
    const lampLight = P.lampLight(lamp, [0, 0.3, 0.3], LOOK.light.lamp.color, 0, LOOK.light.lamp.rangeTable, { shadows: true });

    // Toddler and childhood toys on the rug.
    const toys = node(nursery, 'toys');
    const softToy = P.softToy(toys, [0.95, 0.02, 0.9], [0, -40, 0]);
    const ball = prim(toys, 'sphere', { name: 'ball', pos: [-0.6, 0.1, 1.4], scale: [0.2, 0.2, 0.2], color: P.COLORS.red });
    const blockPile = node(toys, 'block-pile', [0.55, 0.02, 0.45]);

    // Teen things: posters, a guitar, a desk.
    const teen = node(nursery, 'teen');
    P.poster(teen, [-0.1, 1.35, -2.5 + T + 0.02], [0, 0, 0], new Color(0.25, 0.3, 0.45), P.COLORS.red);
    P.poster(teen, [-2.5 + T + 0.02, 1.4, -0.3], [0, 90, 0], new Color(0.2, 0.4, 0.35), PALETTE.childSignature);
    P.guitar(teen, [1.05, 0.0, -1.9], [-10, -20, 0]);
    P.table(teen, [0.0, 0, -1.95], { w: 0.9, d: 0.5, h: 0.65 });
    if (!model('gamerChair', teen, { pos: [0.0, 0, -1.4], rot: 180, height: 0.95 })) P.chair(teen, [0.0, 0, -1.45], 180);
    model('comics', teen, { pos: [-0.25, 0.65, -2.0], rot: 15, height: 0.1 });
    model('console', teen, { pos: [-1.7, 0.5, -0.95], rot: -30, height: 0.05 });
    model('skates', teen, { pos: [-0.9, 0, -2.1], rot: 70, height: 0.16 });

    // Moving out.
    const boxes = node(nursery, 'boxes');
    P.box(boxes, [1.2, 0, -1.2], 10);
    P.box(boxes, [1.55, 0, -0.75], -15, [0.4, 0.3, 0.36]);
    P.box(boxes, [1.25, 0.35, -1.2], 25, [0.36, 0.28, 0.32]);

    // ---- Living room and kitchen ----
    const living = node(root, 'living');
    prim(living, 'cylinder', { name: 'living-rug', pos: [5.3, 0.012, 0.2], scale: [2.6, 0.012, 1.8], material: texMat(new Color(0.5, 0.38, 0.27), 'weave', [5, 4]), shadows: false });
    P.sofa(living, [5.2, 0, -1.95], 0);
    const fridge = P.fridge(living, [7.85, 0, -2.05]);
    P.counter(living, [6.75, 0, -2.08], 1.4);
    P.table(living, [6.9, 0, -0.55], { w: 1.0, d: 0.7, h: 0.62 });
    P.chair(living, [6.9, 0, -1.08], 0);
    P.chair(living, [6.2, 0, -0.55], 90); // at the far end, never behind the goodbye hug by the garden door
    // The living room window.
    const win2 = node(living, 'window', [4.1, 1.4, -2.5 + T + 0.01]);
    const pane2 = prim(win2, 'box', { name: 'pane', scale: [1.2, 0.9, 0.03], color: new Color(0.05, 0.07, 0.13) });
    prim(win2, 'box', { pos: [0, 0, 0.02], scale: [0.05, 0.96, 0.05], color: PALETTE.wallTrim });
    prim(win2, 'box', { pos: [0, -0.48, 0.04], scale: [1.3, 0.05, 0.12], color: PALETTE.wallTrim });
    windowLights.push(windowLight(app, win2, { cols: 2, rows: 1, aspect: 1.33 }));
    const livingLamp = node(living, 'floor-lamp', [3.4, 0, -1.9]);
    prim(livingLamp, 'cylinder', { pos: [0, 0.02, 0], scale: [0.24, 0.04, 0.24], color: PALETTE.woodDark });
    prim(livingLamp, 'cylinder', { pos: [0, 0.7, 0], scale: [0.03, 1.4, 0.03], color: PALETTE.woodDark });
    const shade2 = prim(livingLamp, 'cone', { pos: [0, 1.45, 0], scale: [0.34, 0.24, 0.34], material: shadeOff });
    shade2.render.castShadows = false;
    const livingLight = P.lampLight(livingLamp, [0, 1.3, 0.2], LOOK.light.lamp.color, 0, LOOK.light.lamp.rangeFloor, { shadows: true });

    // Photos on the wall above the sofa appear as the years go by.
    const photos = node(living, 'photos');
    const photoList = [
        P.photo(photos, [4.7, 1.55, -2.5 + T + 0.02], [0, 0, 0], P.COLORS.blue),
        P.photo(photos, [5.2, 1.6, -2.5 + T + 0.02], [0, 0, 3], P.COLORS.red),
        P.photo(photos, [5.7, 1.52, -2.5 + T + 0.02], [0, 0, -2], P.COLORS.green),
        P.photo(photos, [6.2, 1.62, -2.5 + T + 0.02], [0, 0, 2], PALETTE.childSignature)
    ];

    // The fridge drawing: created when the crayon drawing is made in chapter 3.
    const fridgeSpot = fridge.findByName('drawing-spot');
    let fridgeDrawing = null;

    // The scribble on the wall: chapter 3's messy beat. It stays, under every later poster.
    const scribble = node(living, 'scribble', [SPOTS.scribbleWall.x, SPOTS.scribbleWall.y, -2.5 + T + 0.012]);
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
    P.fence(garden, [8.6, -2.45], [12.95, -2.45]);
    P.fence(garden, [12.95, -2.45], [12.95, 0.0]);
    P.fence(garden, [12.95, 0.9], [12.95, 2.45]);
    P.fence(garden, [8.6, 2.45], [12.95, 2.45]);
    const gardenBike = P.bicycle(garden, [12.5, 0, -1.9], P.COLORS.red);
    gardenBike.setLocalEulerAngles(0, 80, 0);
    model('helmet', gardenBike, { pos: [0, 0, 0.45], rot: 30, height: 0.16 });
    P.scatter(garden, [['bush2', 8.95, -2.1, 0.45], ['bush1', 9.5, -2.15, 0.35, 40], ['bush4', 12.55, 2.05, 0.4], ['bush2', 12.6, 1.55, 0.35, 80], ['rock1', 10.2, 2.1, 0.22], ['grass1', 9.7, 1.25, 0.2], ['grass2', 11.8, -0.4, 0.2, 60]]);
    const flowers = node(garden, 'flowers');
    for (let i = 0; i < 9; i++) prim(flowers, 'sphere', { pos: [9 + (i % 3) * 0.25, 0.08, 1.6 + Math.floor(i / 3) * 0.22], scale: [0.1, 0.1, 0.1], color: [P.COLORS.red, PALETTE.childSignature, P.COLORS.white][i % 3] });

    // ---- Eras ----
    const house = {
        root,
        // Pieces that move, grow, swap material or are rebuilt: never merged into a static batch.
        dynamic: [pane, pane2, shade, shade2, marks, blockPile, softToy, ball, treeEnt, gardenBike, rocking, cot, boxes, scribble, doorway],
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
        setWindows(color, light = [0, 0, 0]) {
            // One glass material, written in place: called every frame while the light changes.
            if (!house._glass) {
                house._glass = mat(color, { emissive: color, emissiveIntensity: 0.6 }).clone();
                for (const p of [pane, pane2, doorPane]) p.render.meshInstances[0].material = house._glass;
            }
            const g = house._glass;
            if (!g.diffuse.equals(color)) {
                g.diffuse.copy(color);
                g.emissive.copy(color);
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
            const leaf = { winter: new Color(0.55, 0.6, 0.5), spring: new Color(0.5, 0.72, 0.38), summer: COLORS_LEAF, autumn: new Color(0.85, 0.5, 0.22) }[seasons[era] ?? 'summer'];
            treeEnt.setGrowth(Math.min(1, 0.1 + era * 0.12), leaf);
            const grass = { winter: new Color(0.55, 0.6, 0.52), spring: new Color(0.45, 0.65, 0.34), summer: P.COLORS.grass, autumn: new Color(0.52, 0.55, 0.32) }[seasons[era] ?? 'summer'];
            gardenGround.render.meshInstances[0].material = texMat(grass, 'grass', [3, 3.3]);
            const colors = memory?.choices?.crayonColours;
            house.setFridgeDrawing(era >= 4 && colors ? colors.map(c => P.COLORS[c]) : null);
            // Height marks: one per year that has passed since the first steps.
            const heights = [0.5, 0.62, 0.72, 0.8, 1.08, 1.16].slice(0, Math.max(0, era - 1));
            house.setHeightMarks(heights);
        },
        walkable: WALKABLE,
        obstacles: OBSTACLES
    };
    return house;
}

const COLORS_LEAF = P.COLORS.leaf;

function buildCot(root) {
    const w = 1.1, d = 0.62, h = 0.85;
    const wood = PALETTE.wallTrim;
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
        prim(root, 'box', { pos: [x, h / 2, z], scale: [0.06, h, 0.06], color: wood });
    }
    prim(root, 'box', { name: 'mattress', pos: [0, 0.34, 0], scale: [w - 0.06, 0.12, d - 0.06], color: PALETTE.blanket });
    prim(root, 'box', { pos: [0, 0.27, 0], scale: [w, 0.04, d], color: wood });
    // The side against the wall is the drop side, let down: you lean over it to lay them in,
    // and no bars stand across you as you do.
    for (const z of [-d / 2, d / 2]) {
        const top = z < 0 ? LOOK.house.cotDropSide : h - 0.03;
        prim(root, 'box', { pos: [0, top, z], scale: [w, 0.05, 0.05], color: wood });
        const barH = top - 0.32;
        for (let i = 1; i < 8; i++) prim(root, 'box', { pos: [-w / 2 + (w / 8) * i, 0.32 + barH / 2, z], scale: [0.025, barH, 0.025], color: wood });
    }
    for (const x of [-w / 2, w / 2]) {
        prim(root, 'box', { pos: [x, h - 0.03, 0], scale: [0.05, 0.05, d], color: wood });
        for (let i = 1; i < 5; i++) prim(root, 'box', { pos: [x, 0.6, -d / 2 + (d / 5) * i], scale: [0.025, 0.5, 0.025], color: wood });
    }
    prim(root, 'box', { pos: [0.25, 0.42, 0.05], scale: [0.4, 0.05, 0.35], color: PALETTE.childSignature });
    return root;
}

function buildRockingChair(root) {
    const wood = PALETTE.wood;
    prim(root, 'box', { name: 'seat', pos: [0, 0.42, 0], scale: [0.55, 0.06, 0.5], color: wood });
    prim(root, 'box', { name: 'cushion', pos: [0, 0.47, 0.02], scale: [0.48, 0.05, 0.44], color: PALETTE.fabric });
    prim(root, 'box', { name: 'back', pos: [0, 0.82, -0.24], rot: [-8, 0, 0], scale: [0.55, 0.75, 0.05], color: wood });
    for (const x of [-0.24, 0.24]) {
        for (const z of [-0.2, 0.2]) prim(root, 'box', { pos: [x, 0.24, z], scale: [0.05, 0.36, 0.05], color: wood });
        prim(root, 'box', { name: 'rocker', pos: [x, 0.04, 0], scale: [0.05, 0.05, 0.75], color: wood });
        prim(root, 'box', { name: 'arm', pos: [x, 0.66, 0], scale: [0.06, 0.04, 0.46], color: wood });
    }
    return root;
}
