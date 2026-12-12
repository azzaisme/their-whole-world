// Chapter 7 (internal label: A World of Their Own). Loss, pride, acceptance.
// They are an adult. Help pack a few belongings; bring them the tower photo, the drawing or the
// worn toy, and they keep the one you bring. At the door they start the hug, then leave.
// Walk the quiet house for a while. A warm light at the gate leads on.

import { Vec3, Color } from 'playcanvas';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import * as P from '../world/props.js';
import { transition, setChild, atHome, frameBoth, lightBetween, until, dist, arc, fade } from '../story.js';
import { PALETTE } from '../look.js';

export async function chapter7(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage, memory, app } = game;
    const house = stage.house;
    let child;
    let objects = [];

    await transition(game, async () => {
        atHome(game, 7, 'day', 7);
        parent.place([3.2, 0, 0.6], 250);
        child = setChild(game, 'adult');
        child.place([0.9, 0, -0.6], 200);
        child.figure.snap();
        // The three memories, where they have lived all these years.
        const colors = memory.choices.crayonColours ?? ['yellow', 'blue'];
        house.setFridgeDrawing(null);
        objects = [
            { name: 'photo', ent: P.photo(app.root, [1.6, 0.92, -2.08], [0, 0, 0], P.COLORS.blue) },
            { name: 'drawing', ent: P.drawing(app.root, [7.85, 0.85, -1.73], [90, 0, 0], colors.map(c => P.COLORS[c])) },
            { name: 'toy', ent: P.softToy(app.root, [-1.55, 0.45, -1.0], [0, 60, 0]) }
        ];
        light.snapRelationship(0.55, 1.6);
        light.follow = lightBetween(game);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.45);
        camera.snap(camera.follow(), 2.4);
        audio.arrange('independence', 3);
    });
    narrator.say('c7_boxes', { delay: 1.5 });

    // Packing: back and forth between the shelf and the boxes, getting on with it.
    let packing = true;
    (async () => {
        while (packing) {
            await child.walkTo(new Vec3(0.9, 0, -1.6), 0.7);
            if (!packing) break;
            child.faceYaw(180);
            await clock.wait(0.8);
            if (!packing) break;
            await child.walkTo(new Vec3(1.3, 0, -0.55), 0.7);
            child.faceTo(SPOTS.boxes);
            await clock.wait(0.8);
        }
    })();

    // Pick up one of the memories...
    let carried = null;
    const nearest = () => {
        let best = null, bd = 9;
        for (const o of objects) {
            const p = o.ent.getPosition();
            const d = dist(parent.position, p);
            if (d < bd) {
                bd = d;
                best = o;
            }
        }
        return best;
    };
    const floorOf = o => {
        const p = o.ent.getPosition();
        return new Vec3(p.x, 0, p.z + 0.35);
    };
    const pickUp = new Moment({
        id: 'pick-memory',
        range: 1.0,
        where: () => floorOf(nearest()),
        hint: () => floorOf(nearest()),
        hintSize: 0.55,
        lingerMax: 0.5,
        onHoldStart: () => {
            carried = nearest();
            parent.armsBusy = true;
            parent.faceTo(carried.ent.getPosition());
            parent.figure.reachFor('right', () => carried.ent.getPosition());
        },
        onHold: (dt, { heldFor }) => heldFor > 0.5,
        onComplete: () => {
            const hand = parent.figure.parts.arms.right.hand;
            carried.ent.reparent(hand);
            carried.ent.setLocalPosition(0, -0.06, 0.06);
            parent.figure.reachFor('right', null);
            parent.figure.setArm('right', -60, -10);
            audio.sfx.cloth(0.6);
        },
        onRelease: early => {
            if (early) {
                parent.figure.reachFor('right', null);
                parent.figure.armsDown();
                parent.armsBusy = false;
                carried = null;
            }
        }
    });
    await interactions.run(pickUp);

    // ...and bring it to them.
    packing = false;
    child.stop();
    child.faceTo(parent.position);
    child.figure.lookTarget = () => parent.headPosition();
    const give = new Moment({
        id: 'give-memory',
        range: 0.95,
        where: () => child.position,
        hint: () => child.position,
        hintSize: 0.7,
        lingerMax: 1.5,
        onSignal: () => {
            child.faceTo(parent.position);
        },
        onHoldStart: () => {
            child.armsBusy = true;
            child.figure.reachFor('right', () => carried.ent.getPosition());
        },
        onHold: (dt, { heldFor }) => heldFor > 0.9,
        onComplete: () => {
            carried.ent.reparent(child.figure.parts.arms.right.hand);
            carried.ent.setLocalPosition(0, -0.06, 0.06);
            child.figure.reachFor('right', null);
            child.figure.setArm('right', -75, 25);
            child.figure.lookTarget = () => carried.ent.getPosition();
            parent.figure.armsDown();
            parent.armsBusy = false;
        },
        memory: null
    });
    await interactions.run(give);
    memory.record('keptObject', carried.name);
    narrator.say('c7_choose', { delay: 1.2 });
    await clock.wait(1.8);

    // Into the box, and the box into their arms.
    await child.walkTo(new Vec3(1.2, 0, -0.75), 0.8);
    child.faceTo(SPOTS.boxes);
    child.figure.setArm('right', -40, 10);
    await arc(game, carried.ent, SPOTS.boxes.clone().add(new Vec3(0, 0.3, 0)), 0.4, 0.15);
    carried.ent.destroy();
    for (const o of objects) if (o !== carried) o.ent.destroy();
    const boxes = house.root.findByName('boxes');
    // A copy of the top box leaves with them: the house's own boxes stay for the next generation.
    const top = boxes.children[boxes.children.length - 1];
    top.enabled = false;
    const carryBox = top.clone();
    carryBox.enabled = true;
    child.figure.parts.chest.addChild(carryBox);
    carryBox.setLocalPosition(0, 0.05, 0.3);
    carryBox.setLocalEulerAngles(0, 0, 0);
    child.figure.setArm('left', -70, -30);
    child.figure.setArm('right', -70, 30);
    child.figure.lookTarget = null;
    await clock.wait(0.6);

    // At the door they put the box down and turn round.
    const door = SPOTS.gardenDoor.clone().add(new Vec3(-0.4, 0, 0));
    await child.walkTo(door, 0.8);
    child.faceTo(parent.position);
    const boxWorld = carryBox.getPosition().clone();
    carryBox.reparent(game.app.root);
    carryBox.setPosition(boxWorld.x + 0.35, 0, boxWorld.z + 0.2);
    child.figure.setArm('left', -95, -40);
    child.figure.setArm('right', -95, 40);
    child.figure.lookTarget = () => parent.headPosition();

    const hug = new Moment({
        id: 'goodbye-hug',
        range: 1.0,
        where: () => child.position,
        hint: () => child.position,
        hintSize: 0.8,
        lingerMax: 5,
        onSignal: () => {
            child.figure.setArm('left', -95, -40);
            child.figure.setArm('right', -95, 40);
        },
        onHoldStart: () => {
            parent.canWalk = false;
            parent.faceTo(child.position);
            parent.faceLocked = true;
            parent.armsBusy = true;
            parent.figure.hugPose();
            child.figure.hugPose();
            child.walkTo(parent.position.clone().add(new Vec3(child.position.x - parent.position.x, 0, child.position.z - parent.position.z).normalize().mulScalar(0.34)), 0.4);
            light.gatherTarget = 1;
            audio.startHeartbeat(l => light.pulse(l));
            audio.sfx.cloth();
        },
        onHold: (dt, { heldFor }) => heldFor > 2.2,
        onRelease: () => {
            parent.canWalk = true;
            parent.faceLocked = false;
            parent.armsBusy = false;
            parent.figure.armsDown();
            parent.figure.target.lean = parent.stoop ?? 0;
            child.figure.armsDown();
            light.gatherTarget = 0;
            audio.stopHeartbeat();
        },
        memory: { key: 'goodbye-hug', value: true }
    });
    await interactions.run(hug);

    // They pick up the box and go. One wave at the gate.
    await clock.wait(0.8);
    carryBox.reparent(child.figure.parts.chest);
    carryBox.setLocalPosition(0, 0.05, 0.3);
    carryBox.setLocalEulerAngles(0, 0, 0);
    child.figure.setArm('left', -70, -30);
    child.figure.setArm('right', -70, 30);
    child.figure.lookTarget = null;
    await child.walkTo(new Vec3(9.2, 0, 0.5), 0.85);
    await child.walkTo(new Vec3(12.6, 0, 0.45), 0.85);
    child.faceTo(parent.position);
    child.figure.setArm('right', -165, 20);
    await clock.wait(1.6);
    child.figure.setArm('right', -70, 30);
    await child.walkTo(new Vec3(14.5, 0, 0.45), 0.85);
    setChild(game, null);

    // The quiet house. Familiar layers drop away; the ambience comes forward.
    audio.arrange('quiet', 6);
    house.setEra(8, memory);
    stage.light('afternoon', 6);
    light.follow = lightBetween(game);
    camera.follow = frameBoth(game, 0);
    narrator.say('c7_quiet', { delay: 7 });

    const spots = [SPOTS.doorframe, SPOTS.fridge, SPOTS.nurseryRug, SPOTS.tree, SPOTS.sofaSeatLeft.clone().add(new Vec3(0, 0, 0.67))];
    const visited = new Set();
    let walked = 0;
    await clock.every(dt => {
        walked += dt;
        spots.forEach((s, i) => {
            if (dist(parent.position, s) < 1.0) visited.add(i);
        });
        return (visited.size >= 3 && walked > 8) || walked > 20;
    });

    // A warm light at the gate. No phone, no message: just somewhere to go.
    const gate = SPOTS.gardenGate.clone().add(new Vec3(-0.3, 0, 0));
    const glow = P.lampLight(game.app.root, [gate.x, 0.8, gate.z], new Color(1, 0.8, 0.55), 0, 3);
    await clock.tween(2, k => (glow.light.intensity = 1.6 * k));
    game.hint.show(() => gate, 0.8);
    await until(game, () => dist(parent.position, gate) < 0.8);
    game.hint.hide();
    game.input.enabled = false;
    await fade(game, 1, 1.4);
    glow.destroy();
}

export { PALETTE };
