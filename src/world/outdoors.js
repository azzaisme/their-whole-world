// The neighbourhood: the street from the front gate to the school, and the park with its
// fixed bicycle path. A compact diorama, placed away from the house; chapters move between
// them with transitions, never one large map.

import { Entity, Color, Vec3 } from 'playcanvas';
import { prim, node, texMat } from './build.js';
import { PALETTE, LOOK } from '../look.js';
import * as P from './props.js';
import { model } from './models.js';
import { createFigure } from '../characters/pegdoll.js';
import { hasPerson } from '../characters/people.js';

export const OUTDOOR_ORIGIN = new Vec3(40, 0, 0);

const L = (x, z) => new Vec3(OUTDOOR_ORIGIN.x + x, 0, OUTDOOR_ORIGIN.z + z);

export const OUT = {
    homeGate: L(1.6, 0.7),
    gate: L(12.6, 0.55), // the school gate, on the pavement side
    gateInside: L(12.6, -1.0),
    yard: L(13.65, -1.6), // in front of the school door
    // The park loop the bicycle follows: an ellipse.
    park: { c: L(23.5, 0), rx: 4.2, rz: 1.7 },
    bench: L(22.7, -0.25), // inside the loop beside the pond, facing the near side of the path
    // Walkable areas by chapter.
    streetWalk: [{ x0: L(0.6, 0).x, x1: L(13.4, 0).x, z0: 0.3, z1: 1.1 }],
    parkWalk: [{ x0: L(18.2, 0).x, x1: L(29.2, 0).x, z0: -2.6, z1: 2.6 }]
};

/** Point on the park loop at parameter t (radians), and the direction of travel. */
export function parkPath(t) {
    const p = OUT.park;
    const pos = new Vec3(p.c.x + Math.cos(t) * p.rx, 0, p.c.z + Math.sin(t) * p.rz);
    const tan = new Vec3(-Math.sin(t) * p.rx, 0, Math.cos(t) * p.rz).normalize();
    return { pos, tan };
}

export function buildOutdoors(app) {
    const root = new Entity('outdoors');
    root.setPosition(OUTDOOR_ORIGIN);
    app.root.addChild(root);

    const slab = 0.35;
    prim(root, 'box', { name: 'ground', pos: [15, -slab / 2, -0.3], scale: [30.4, slab, 6.6], material: texMat(P.COLORS.grass, 'grass', [20, 4.4]) });
    prim(root, 'box', { name: 'pavement', pos: [7, 0.01, 0.7], scale: [14.2, 0.02, 0.9], material: texMat(P.COLORS.stone, 'stone', [15.8, 1]), shadows: false });
    for (let i = 0; i < 28; i++) prim(root, 'box', { pos: [0.25 + i * 0.5, 0.022, 0.7], scale: [0.01, 0.005, 0.9], color: new Color(0.6, 0.58, 0.55), shadows: false });
    prim(root, 'box', { name: 'kerb', pos: [7, 0.04, 1.18], scale: [14.2, 0.08, 0.08], color: new Color(0.78, 0.76, 0.72) });
    prim(root, 'box', { name: 'road', pos: [15, 0.005, 2.25], scale: [30.4, 0.01, 2.0], color: P.COLORS.road, shadows: false });
    for (let i = 0; i < 15; i++) prim(root, 'box', { pos: [1 + i * 2, 0.012, 2.25], scale: [0.9, 0.005, 0.06], color: P.COLORS.white, shadows: false });

    // Home: the front of the house, the same colours as inside, with the garden gate.
    const home = node(root, 'home');
    // Facades are painted render (the stone texture), with a dark eave line under each roof so
    // the roof reads as sitting on the wall instead of a block stacked on a block.
    prim(home, 'box', { pos: [1.8, 1.1, -1.6], scale: [3.4, 2.2, 1.6], material: texMat(PALETTE.wall, 'stone', [3, 2]) });
    prim(home, 'box', { pos: [1.8, 2.22, -1.6], scale: [3.5, 0.06, 1.7], color: PALETTE.woodDark });
    prim(home, 'box', { pos: [1.8, 2.4, -1.6], rot: [0, 0, 0], scale: [3.6, 0.4, 1.8], material: texMat(P.COLORS.brick, 'wood', [4, 1]) });
    prim(home, 'box', { pos: [1.2, 0.8, -0.79], scale: [0.6, 1.6, 0.04], color: PALETTE.woodDark });
    prim(home, 'box', { pos: [2.5, 1.3, -0.79], scale: [0.8, 0.6, 0.04], color: new Color(0.6, 0.75, 0.85) });
    P.fence(home, [0.05, 0.15], [1.25, 0.15]);
    P.fence(home, [2.0, 0.15], [3.6, 0.15]);
    const homeTree = P.tree(home, [3.3, 0, -0.4]);
    homeTree.setGrowth(0.5);
    P.scatter(home, [['bush2', 0.4, -0.5, 0.45], ['bush1', 2.3, -0.45, 0.35]]);

    // Neighbours: simple facades along the street.
    const colors = [new Color(0.85, 0.78, 0.66), new Color(0.72, 0.8, 0.82), new Color(0.88, 0.72, 0.68)];
    for (let i = 0; i < 2; i++) {
        const n = node(root, 'neighbour', [5.2 + i * 2.6, 0, -1.7]);
        prim(n, 'box', { pos: [0, 0.9, 0], scale: [2.2, 1.8, 1.4], material: texMat(colors[i], 'stone', [2, 1.6]) });
        prim(n, 'box', { pos: [0, 1.83, 0], scale: [2.3, 0.06, 1.5], color: PALETTE.woodDark });
        prim(n, 'box', { pos: [0, 1.95, 0], scale: [2.4, 0.3, 1.6], material: texMat(P.COLORS.brick, 'wood', [3, 1]) });
        prim(n, 'box', { pos: [-0.5, 0.7, 0.71], scale: [0.5, 1.4, 0.03], color: PALETTE.woodDark });
        prim(n, 'box', { pos: [0.5, 1.1, 0.71], scale: [0.6, 0.5, 0.03], color: new Color(0.6, 0.75, 0.85) });
        P.fence(n, [-1.1, 1.85], [1.1, 1.85], { h: 0.4 });
    }

    P.scatter(root, [['bush4', 4.6, 0.05, 0.4], ['bush2', 7.2, 0.0, 0.42], ['bush1', 9.8, 0.0, 0.35], ['grass1', 6.1, -0.2, 0.2]]);
    model('hydrant', root, { pos: [9.2, 0.02, 1.0], rot: 20, height: 0.42 });

    // School: a low building behind a fence, a gate on the pavement, a yard with friends.
    const school = node(root, 'school');
    prim(school, 'box', { pos: [14.2, 1.0, -2.6], scale: [4.4, 2.0, 1.4], material: texMat(new Color(0.9, 0.84, 0.7), 'stone', [4, 2]) });
    prim(school, 'box', { pos: [14.2, 1.985, -2.6], scale: [4.5, 0.05, 1.5], color: PALETTE.woodDark });
    prim(school, 'box', { pos: [14.2, 2.1, -2.6], scale: [4.6, 0.25, 1.6], color: new Color(0.5, 0.58, 0.68) });
    for (const i of [0, 2, 3]) prim(school, 'box', { pos: [12.6 + i * 1.05, 1.2, -1.89], scale: [0.6, 0.5, 0.03], color: new Color(0.6, 0.75, 0.85) });
    // The front door, where the second window would be: the way in, so no one walks into a wall.
    const doorX = 13.65;
    prim(school, 'box', { name: 'door-frame', pos: [doorX, 0.55, -1.885], scale: [0.72, 1.1, 0.04], color: PALETTE.woodDark });
    prim(school, 'box', { name: 'door', pos: [doorX, 0.52, -1.86], scale: [0.6, 1.02, 0.03], color: new Color(0.32, 0.5, 0.62) });
    prim(school, 'box', { name: 'door-light', pos: [doorX, 0.82, -1.84], scale: [0.4, 0.22, 0.01], color: new Color(0.6, 0.75, 0.85) });
    prim(school, 'sphere', { name: 'door-knob', pos: [doorX + 0.21, 0.5, -1.835], scale: [0.05, 0.05, 0.04], color: new Color(0.8, 0.66, 0.3) });
    prim(school, 'box', { name: 'door-step', pos: [doorX, 0.03, -1.78], scale: [0.86, 0.06, 0.26], color: new Color(0.7, 0.66, 0.6) });
    prim(school, 'box', { pos: [14.2, 0.01, -1.0], scale: [4.4, 0.02, 1.8], color: new Color(0.78, 0.74, 0.66), shadows: false });
    P.fence(school, [10.6, 0.1], [12.15, 0.1], { h: 0.75, color: new Color(0.3, 0.42, 0.36) });
    P.fence(school, [13.05, 0.1], [16.2, 0.1], { h: 0.75, color: new Color(0.3, 0.42, 0.36) });
    // Gate posts and an open gate leaf.
    for (const x of [12.15, 13.05]) prim(school, 'box', { pos: [x, 0.5, 0.1], scale: [0.1, 1.0, 0.1], color: new Color(0.3, 0.42, 0.36) });
    prim(school, 'box', { pos: [12.25, 0.4, -0.3], rot: [0, 75, 0], scale: [0.8, 0.6, 0.03], color: new Color(0.3, 0.42, 0.36) });
    prim(school, 'box', { pos: [12.6, 1.05, 0.1], scale: [1.0, 0.08, 0.08], color: new Color(0.3, 0.42, 0.36) });

    const friends = [];
    const fColors = [P.COLORS.red, P.COLORS.green, new Color(0.6, 0.45, 0.75)];
    for (let i = 0; i < 3; i++) {
        const f = createFigure(app, { name: 'friend', model: `friend-${i}`, height: hasPerson(`friend-${i}`) ? LOOK.people.height.friend : 0.72, headScale: 1.35, top: fColors[i], hair: [PALETTE.parentHair, new Color(0.15, 0.1, 0.08), new Color(0.75, 0.55, 0.3)][i], hairStyle: ['bob', 'crop', 'tuft'][i], skin: PALETTE.skin[i] });
        f.root.reparent(root);
        // Off to the side of the gate and the door, so none of them stands in front of your child.
        f.root.setLocalPosition(14.95 + i * 0.55, 0, -1.2 - (i % 2) * 0.45);
        f.root.setLocalEulerAngles(0, 200 - i * 40, 0);
        f.snap();
        friends.push(f);
    }

    // Park: lawn, trees, the oval path, a bench.
    const park = node(root, 'park');
    const segments = 48;
    for (let i = 0; i < segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        const { pos, tan } = parkPath(t);
        const rot = (Math.atan2(tan.x, tan.z) * 180) / Math.PI;
        const seg = prim(park, 'box', { scale: [0.7, 0.012, 0.62], color: new Color(0.82, 0.74, 0.6), shadows: false });
        seg.setPosition(pos.x, 0.012, pos.z);
        seg.setEulerAngles(0, rot, 0);
    }
    // Only the round, puffy kit trees: the blocky ones read as cubes on sticks.
    for (const [x, z, g, kind] of [[19, -2.5, 0.8, 'tree3'], [28.6, -2.3, 0.9, 'tree1'], [23.5, -2.8, 0.6, 'tree3'], [28.9, -1.4, 0.5, 'tree3'], [18.3, -1.5, 0.55, 'tree1']]) {
        P.kitTree(park, [x, 0, z], kind, 1.8 + 0.9 * g, x * 37); // the park's trees stay below the people's frame
    }
    P.scatter(park, [['bush2', 20.2, -2.2, 0.5], ['bush4', 26.6, -2.5, 0.45], ['bush1', 21.6, -2.6, 0.4], ['rock3', 25.7, -2.2, 0.3], ['rock1', 18.8, 0.4, 0.25], ['grass1', 22.3, -2.0, 0.22], ['grass2', 27.4, 1.0, 0.22], ['grass1', 29.0, -0.6, 0.22], ['bush4', 29.4, -2.2, 0.4]]);
    const bench = node(park, 'bench', [OUT.bench.x - OUTDOOR_ORIGIN.x, 0, OUT.bench.z - OUTDOOR_ORIGIN.z]);
    prim(bench, 'box', { pos: [0, 0.4, 0], scale: [1.2, 0.06, 0.35], color: PALETTE.wood });
    prim(bench, 'box', { pos: [0, 0.65, -0.16], scale: [1.2, 0.35, 0.05], color: PALETTE.wood });
    for (const x of [-0.5, 0.5]) prim(bench, 'box', { pos: [x, 0.2, 0], scale: [0.06, 0.4, 0.3], color: PALETTE.woodDark });
    const pond = prim(park, 'cylinder', { pos: [25.1, 0.008, -0.45], scale: [1.5, 0.01, 0.7], color: new Color(0.45, 0.62, 0.72), shadows: false });

    const bike = P.bicycle(root, [0, 0, 0], P.COLORS.red);

    return { root, friends, bike, homeTree, pond, dynamic: [...friends, bike, homeTree] };
}
