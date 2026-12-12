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
import * as FUR from './furniture.js';
import { plankFloor, joists, earth, plasterWall, skirting, rug } from './diorama.js';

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

    // The floating chunk: worn planks over joists, the garden's turf, and the earth beneath it all
    // with its roots hanging into the dark (docs/reference/floating-nursery.jpg).
    const F = LOOK.diorama.floor;
    plankFloor(root, { x0: -2.5 - T, x1: 8.5, z0: -2.5, z1: 2.5, seed: 11, ragged: { front: true } });
    joists(root, { x0: -2.5 - T, x1: 13, zs: [-2.2, -0.9, 0.4, 1.7, 2.35], seed: 12 });
    earth(root, { x0: -2.5 - T, x1: 13, z0: -2.5, z1: 2.5, seed: 13 });
    const turf = F.thick + 0.02;
    const gardenGround = prim(root, 'box', { name: 'garden', pos: [10.75, -turf / 2 + 0.01, 0], scale: [4.5, turf, 5], material: texMat(P.COLORS.grass, 'grass', [3, 3.3]) });
    prim(root, 'box', { name: 'path', pos: [10.75, 0.012, 0.5], scale: [4.4, 0.01, 0.6], material: texMat(P.COLORS.stone, 'stone', [4.9, 0.7]), shadows: false });

    // Walls: rough plaster, broken off at the top like the edge of a cut-away; nursery on -x, the
    // long far wall on -z (the living room part a softer colour).
    const wallX = node(root, 'wall-x');
    plasterWall(wallX, [-2.5 + T / 2, 2.5], [-2.5 + T / 2, -2.5 - T / 2], { height: H, thick: T, color: LOOK.diorama.wall.nursery, seed: 21, brokenEnd: [true, false] });
    skirting(wallX, [-2.5 + T + 0.012, 2.45], [-2.5 + T + 0.012, -2.5 + T], { color: PALETTE.wallTrim, seed: 22 });
    const wallZ = node(root, 'wall-z');
    plasterWall(wallZ, [-2.5, -2.5 + T / 2], [2.5, -2.5 + T / 2], { height: H, thick: T, color: LOOK.diorama.wall.nursery, seed: 23 });
    plasterWall(wallZ, [2.5, -2.5 + T / 2], [8.5, -2.5 + T / 2], { height: H, thick: T, color: LOOK.diorama.wall.living, seed: 24, brokenEnd: [false, true] });
    skirting(wallZ, [-2.5 + T, -2.5 + T + 0.012], [8.45, -2.5 + T + 0.012], { color: PALETTE.wallTrim, seed: 25 });

    // Partial wall between nursery and living room.
    const div = node(root, 'divider', [2.5, 0, 0]);
    // It ends in a broken plaster edge. (A lintel and lone post here read as a goalpost in the cutaway.)
    plasterWall(div, [0, -2.5 + T], [0, -1.3], { height: H, thick: T, color: LOOK.diorama.wall.nursery, seed: 26, brokenEnd: [false, true] });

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
    FUR.door(door);
    const marks = node(nursery, 'height-marks', [-2.5 + T + 0.015, 0, 0.62]);

    const win = node(nursery, 'window', [-0.6, 1.35, -2.5 + T + 0.01]);
    const pane = FUR.windowFrame(win, { w: 1.0, h: 0.8, cols: 2, rows: 2, paneMaterial: mat(new Color(0.05, 0.07, 0.13)) });
    const windowLights = [windowLight(app, win, { cols: 2, rows: 2, aspect: 1.25 })];

    rug(nursery, [0.1, 0, 0.25], { w: 2.3, d: 1.45, seed: 31 });

    const cot = buildCot(node(nursery, 'cot', [-1.75, 0, -1.6]));
    const childBed = P.bed(nursery, [-1.85, 0, -1.45], 90, { length: 1.5, width: 0.8, cover: PALETTE.childSignature });
    const teenBed = P.bed(nursery, [-1.85, 0, -1.4], 90, { length: 1.9, width: 0.95, cover: new Color(0.3, 0.36, 0.5) });
    const rocking = buildRockingChair(node(nursery, 'rocking-chair', [-1.2, 0, 0.55], [0, 70, 0]));
    const shelf = node(nursery, 'shelf', [0.95, 1.15, -2.5 + T + 0.12]);
    FUR.shelf(shelf);
    const shelfToys = node(shelf, 'toys');
    [P.COLORS.red, P.COLORS.blue, PALETTE.childSignature].forEach((c, i) => P.block(shelfToys, [-0.3 + i * 0.13, 0.07, 0], c, 0.1));
    prim(shelfToys, 'cylinder', { pos: [0.25, 0.1, 0], scale: [0.12, 0.16, 0.12], color: new Color(0.5, 0.6, 0.5) });
    const shelfTeen = node(shelf, 'teen');
    for (let i = 0; i < 6; i++) prim(shelfTeen, 'box', { pos: [-0.35 + i * 0.07, 0.11, 0], scale: [0.05, 0.18 + (i % 3) * 0.02, 0.16], color: [P.COLORS.blue, P.COLORS.red, P.COLORS.green][i % 3] });
    prim(shelf, 'box', { pos: [0, 0.48, -0.08], scale: [0.42, 0.32, 0.03], color: PALETTE.wood });
    prim(shelf, 'box', { pos: [0, 0.48, -0.06], scale: [0.34, 0.24, 0.02], color: new Color(0.78, 0.82, 0.74) });

    const drawers = node(nursery, 'drawers', [1.6, 0, -2.5 + T + 0.32]);
    FUR.drawers(drawers);
    const lamp = node(nursery, 'lamp', [1.95, 0.78, -2.5 + T + 0.32]);
    const shadeOff = mat(new Color(0.95, 0.88, 0.72), { gloss: 0.1 });
    const shadeOn = mat(new Color(0.95, 0.88, 0.72), { gloss: 0.1, emissive: new Color(1, 0.8, 0.5), emissiveIntensity: 1.5 });
    const shade = FUR.lampStand(lamp, { height: 0.34, shadeOff });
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
    rug(living, [5.3, 0, 0.2], { w: 2.5, d: 1.6, seed: 32, tex: 'rug2', name: 'living-rug' });
    P.sofa(living, [5.2, 0, -1.95], 0);
    const fridge = P.fridge(living, [7.85, 0, -2.05]);
    P.counter(living, [6.75, 0, -2.08], 1.4);
    P.table(living, [6.9, 0, -0.55], { w: 1.0, d: 0.7, h: 0.62 });
    P.chair(living, [6.9, 0, -1.08], 0);
    P.chair(living, [6.2, 0, -0.55], 90); // at the far end, never behind the goodbye hug by the garden door
    // The living room window.
    const win2 = node(living, 'window', [4.1, 1.4, -2.5 + T + 0.01]);
    const pane2 = FUR.windowFrame(win2, { w: 1.2, h: 0.9, cols: 2, rows: 1, paneMaterial: mat(new Color(0.05, 0.07, 0.13)) });
    windowLights.push(windowLight(app, win2, { cols: 2, rows: 1, aspect: 1.33 }));
    const livingLamp = node(living, 'floor-lamp', [3.4, 0, -1.9]);
    const shade2 = FUR.lampStand(livingLamp, { height: 1.5, floor: true, shadeOff });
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
    return FUR.cot(root);
}

function buildRockingChair(root) {
    return FUR.rockingChair(root);
}
