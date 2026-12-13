// The neighbourhood: the street from the front gate to the school, and the park with its
// fixed bicycle path. A compact diorama, placed away from the house; chapters move between
// them with transitions, never one large map.

import { Entity, Color, Vec3 } from 'playcanvas';
import { node } from './build.js';
import * as Y from './yard.js';
import { earth } from './diorama.js';
import { fireflies } from './air.js';
import { PALETTE, LOOK } from '../look.js';
import * as P from './props.js';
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

    const Yd = LOOK.yard;
    // The ground: a lawn over a chunk of earth with roots, the street along its front edge.
    earth(root, { x0: -0.2, x1: 30.2, z0: -3.6, z1: 3.25, seed: 41, top: -0.08 }); // flush with the lawn and road above it: their rounded edges are the lip
    fireflies(app, root, { x0: -0.4, x1: 30.4, z0: -3.7, z1: 3.3 });
    Y.ground(root, { x0: -0.2, x1: 30.2, z0: -3.6, z1: 1.19, color: Yd.lawn, seed: 42, name: 'ground' }); // stops under the kerb: no strip of lawn between kerb and road
    Y.slabs(root, { x0: -0.1, x1: 14.1, z0: 0.25, z1: 1.13, size: 0.5, seed: 43 });
    // The pavement ends on purpose past the school: the kerb turns back along its end.
    Y.kerb(root, { x0: -0.1, x1: 14.1, z: 1.19, returns: [[14.16, 0.2, 1.13]] });
    // The front path from the home's step to its garden gate, and through the school gate into the yard.
    Y.slabs(root, { x0: 1.3, x1: 1.95, z0: -0.55, z1: 0.25, size: 0.4, seed: 47, color: Yd.paving, name: 'home-path' });
    Y.road(root, { x0: -0.2, x1: 30.2, z0: 1.19, z1: 3.25, seed: 44 }); // its near edge tucked under the kerb

    // Home: the front of the house, warm brick under clay tiles, with the garden gate.
    const home = node(root, 'home');
    Y.house(home, [1.8, 0, -1.6], { w: 3.4, h: 2.2, d: 1.6, wall: 'brick', color: Yd.home, seed: 45, name: 'home-house', door: { x: -0.6, w: 0.62, h: 1.45, color: Yd.doors.home }, windows: [[0.7, 1.3, 0.8, 0.6, 2, 2]] });
    P.fence(home, [0.05, 0.15], [1.25, 0.15]);
    P.fence(home, [2.0, 0.15], [3.6, 0.15]);
    const homeTree = P.tree(home, [3.3, 0, -0.4]);
    homeTree.setGrowth(0.5);
    P.scatter(home, [['bush2', 0.4, -0.5, 0.45], ['bush1', 2.3, -0.45, 0.35]]);
    Y.flowers(home, [0.75, 0, -0.45], { n: 10, spread: 0.22, colors: [P.COLORS.red, PALETTE.childSignature, P.COLORS.white], seed: 46 });

    // Neighbours along the street: one in painted render, one in brick.
    for (let i = 0; i < 2; i++) {
        const n = node(root, 'neighbour', [5.2 + i * 2.6, 0, -1.7]);
        Y.house(n, [0, 0, 0], { w: 2.2, h: 1.8, d: 1.4, wall: Yd.neighbourWalls[i], color: Yd.neighbours[i], seed: 50 + i * 5, name: `neighbour-${i}`, door: { x: -0.5, w: 0.52, h: 1.25, color: Yd.doors.neighbours[i] }, windows: [[0.5, 1.1, 0.6, 0.5, 2, 1]], chimney: i === 1 });
        P.fence(n, [-1.1, 1.85], [1.1, 1.85], { h: 0.4 });
    }

    P.scatter(root, [['bush4', 4.6, 0.05, 0.4], ['bush2', 7.2, 0.0, 0.42], ['bush1', 9.8, 0.0, 0.35], ['grass1', 6.1, -0.2, 0.2]]);
    Y.hydrant(root, [9.2, 0.015, 1.0], 20);
    // Sparse tufts where the lawn meets the fences, the paths and the gate posts; a few flowers by the school gate.
    P.scatter(root, [['grass1', 0.3, 0.05, 0.18], ['grass2', 2.15, 0.02, 0.16], ['grass1', 3.45, 0.04, 0.18], ['grass2', 1.2, -0.3, 0.15], ['grass1', 4.2, -1.0, 0.16], ['grass2', 6.4, 0.06, 0.16], ['grass1', 8.3, 0.04, 0.18], ['grass2', 10.4, 0.02, 0.17], ['grass1', 11.9, -0.05, 0.18], ['grass2', 13.25, -0.02, 0.16], ['grass1', 14.4, 0.3, 0.18], ['grass2', 16.0, -0.02, 0.17]]);
    Y.flowers(root, [11.75, 0, -0.2], { n: 8, spread: 0.18, colors: [P.COLORS.white, PALETTE.childSignature], seed: 48 });

    // School: a low building behind a painted railing, a gate on the pavement, a paved yard.
    const school = node(root, 'school');
    const doorX = 13.65;
    Y.house(school, [14.2, 0, -2.6], { w: 4.4, h: 2.0, d: 1.4, wall: 'brick', color: Yd.school, roofColor: Yd.schoolRoof, flatRoof: true, seed: 60, name: 'school-house', door: { x: doorX - 14.2, w: 0.66, h: 1.4, color: Yd.doors.school }, windows: [-1.6, 0.5, 1.55].map(x => [x, 1.3, 0.6, 0.5, 2, 2]) });
    Y.slabs(school, { x0: 12.0, x1: 16.4, z0: -1.9, z1: -0.1, size: 0.6, seed: 61, color: Yd.yardPaving, name: 'yard' });
    P.fence(school, [10.6, 0.1], [12.15, 0.1], { h: 0.75, color: Yd.schoolFence });
    P.fence(school, [13.05, 0.1], [16.2, 0.1], { h: 0.75, color: Yd.schoolFence });
    // The gate: stout capped posts and a cream arch over a paved opening, the leaf hung on the left
    // post and standing open into the yard, so the way in reads at a glance.
    Y.slabs(school, { x0: 12.2, x1: 13.0, z0: -0.15, z1: 0.3, size: 0.4, seed: 63, color: Yd.yardPaving, name: 'gate-path' });
    Y.gateway(school, { x0: 12.15, x1: 13.05, z: 0.1, h: 1.02, color: Yd.trim, seed: 62 });
    Y.gateLeaf(school, { hinge: [12.21, 0.1], w: 0.78, h: 0.62, open: Yd.gate.open, color: Yd.schoolFence, seed: 64 });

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
    Y.pathRing(park, { c: [OUT.park.c.x - OUTDOOR_ORIGIN.x, OUT.park.c.z - OUTDOOR_ORIGIN.z], rx: OUT.park.rx, rz: OUT.park.rz });
    for (const [x, z, g, kind] of [[19, -2.5, 0.8, 'tree3'], [28.6, -2.3, 0.9, 'tree1'], [23.5, -2.8, 0.6, 'tree3'], [28.9, -1.4, 0.5, 'tree3'], [18.3, -1.5, 0.55, 'tree1']]) {
        P.kitTree(park, [x, 0, z], kind, 1.8 + 0.9 * g, x * 37); // the park's trees stay below the people's frame
    }
    P.scatter(park, [['bush2', 20.2, -2.2, 0.5], ['bush4', 26.6, -2.5, 0.45], ['bush1', 21.6, -2.6, 0.4], ['rock3', 25.7, -2.2, 0.3], ['rock1', 18.8, 0.4, 0.25], ['grass1', 22.3, -2.0, 0.22], ['grass2', 27.4, 1.0, 0.22], ['grass1', 29.0, -0.6, 0.22], ['bush4', 29.4, -2.2, 0.4]]);
    Y.flowers(park, [21.0, 0, -2.0], { n: 12, spread: 0.3, colors: [PALETTE.childSignature, P.COLORS.white], seed: 70 });
    Y.flowers(park, [27.0, 0, -1.9], { n: 10, spread: 0.25, colors: [P.COLORS.red, P.COLORS.white], seed: 71 });
    Y.bench(park, [OUT.bench.x - OUTDOOR_ORIGIN.x, 0, OUT.bench.z - OUTDOOR_ORIGIN.z]);
    const pond = Y.pond(park, [25.1, 0, -0.45], 0.75, 0.35);

    const bike = P.bicycle(root, [0, 0, 0], P.COLORS.red);

    return { root, friends, bike, homeTree, pond, dynamic: [...friends, bike, homeTree] };
}
