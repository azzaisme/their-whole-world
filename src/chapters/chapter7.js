// Chapter 7 (internal label: A World of Their Own). Loss, pride, acceptance.
// They are an adult. Help pack a few belongings; bring them the tower photo, the drawing or the
// worn toy, and they keep the one you bring. At the door they start the hug, then leave.
// Walk the quiet house for a while. A warm light at the gate leads on.

import { Vec3, Color } from 'playcanvas';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import * as P from '../world/props.js';
import { transition, setChild, hugAround, atHome, frameBoth, lightBetween, until, dist, arc, fade } from '../story.js';
import { PALETTE, LOOK } from '../look.js';

// The keepsake sits on the top box of the pile, then on the box they carry out.
const KEEP_ON_PILE = new Vec3(1.22, 0.445, -1.2);
const BOX_TOP = 0.2;
const SIT_UP = { photo: 0.105, drawing: 0.004 }; // the frame stands on its edge; the toy sits on its base
// The goodbye hug: where the child waits (from the garden doorway), and the line between you,
// turned across the camera so neither of you hides the other.
const HUG = { child: new Vec3(-0.35, 0, -0.35), dir: new Vec3(0.95, 0, -0.31).normalize(), apart: 0.27 }; // apart: chest to chest for the 67% grown-ups

export async function chapter7(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage, memory, app } = game;
    const house = stage.house;
    let child;
    let objects = [];

    await transition(game, async () => {
        atHome(game, 7, 'QuietHome', 7);
        parent.place([3.2, 0, 0.6], 250);
        child = setChild(game, 'adult');
        child.place([0.9, 0, -0.6], 200);
        child.figure.snap();
        // The three memories, where they have lived all these years.
        const colors = memory.choices.crayonColours ?? ['yellow', 'blue'];
        house.setFridgeDrawing(null);
        objects = [
            // On the chest of drawers, on the fridge door (at the fridge's scale), on the bed.
            { name: 'photo', ent: P.photo(app.root, [1.42, LOOK.interior.top.drawers + 0.105, LOOK.interior.back + 0.3], [0, 0, 0], P.COLORS.blue) },
            { name: 'drawing', ent: P.drawing(app.root, [SPOTS.fridge.x - 0.03, 0.51, SPOTS.fridge.z + 0.01], [90, 0, 0], colors.map(c => P.COLORS[c])) },
            { name: 'toy', ent: P.softToy(app.root, [-1.3, 0.22, -1.45], [0, 60, 0]) }
        ];
        // The packing boxes are solid: you walk round them, not through them.
        objects[1].ent.setLocalScale(LOOK.interior.scale.fridge[0], 1, LOOK.interior.scale.fridge[0]);
        parent.obstacles = [...stage.house.obstacles, { x: 1.33, z: -1.02, r: 0.38 }];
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
            await child.walkTo(new Vec3(0.9, 0, -1.42), 0.7);
            if (!packing) break;
            child.faceYaw(180);
            await clock.wait(0.8);
            if (!packing) break;
            await child.walkTo(new Vec3(1.05, 0, -0.45), 0.7); // beside the boxes, never in them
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
    await child.walkTo(new Vec3(1.0, 0, -0.7), 0.8);
    child.faceTo(SPOTS.boxes);
    child.figure.setArm('right', -40, 10);
    // On top of the box, where you can see it go with them.
    await arc(game, carried.ent, KEEP_ON_PILE, 0.4, 0.15);
    for (const o of objects) if (o !== carried) o.ent.destroy();
    const boxes = house.root.findByName('boxes');
    // A copy of the top box leaves with them: the house's own boxes stay for the next generation.
    const top = boxes.children[boxes.children.length - 1];
    top.enabled = false;
    const carryBox = top.clone();
    carryBox.enabled = true;
    child.figure.parts.chest.addChild(carryBox);
    carryBox.setLocalPosition(0, -0.1, 0.19);
    carryBox.setLocalEulerAngles(0, 0, 0);
    const keepsake = carried.ent;
    const onBox = () => {
        keepsake.reparent(carryBox.parent);
        const b = carryBox.getLocalPosition();
        keepsake.setLocalPosition(b.x, b.y + BOX_TOP + (SIT_UP[carried.name] ?? 0), b.z - 0.02);
        keepsake.setLocalEulerAngles(0, 0, 0);
    };
    onBox();
    child.figure.setArm('left', -70, -30);
    child.figure.setArm('right', -70, 30);
    child.figure.lookTarget = null;
    await clock.wait(0.6);

    // At the door they put the box down and turn round.
    // On the threshold of the open garden doorway, side on to you, so the hug reads as two people.
    const door = SPOTS.gardenDoor.clone().add(HUG.child);
    const hugAt = door.clone().sub(HUG.dir.clone().mulScalar(HUG.apart));
    await child.walkTo(door, 0.8);
    child.faceTo(hugAt);
    carryBox.reparent(game.app.root);
    // Set down past them, out of the hug.
    carryBox.setPosition(door.x + HUG.dir.x * 0.62, 0, door.z + HUG.dir.z * 0.62);
    carryBox.setEulerAngles(0, 20, 0);
    onBox();
    child.figure.setArm('left', -95, -40);
    child.figure.setArm('right', -95, 40);
    child.figure.lookTarget = () => parent.headPosition();

    // The goodbye hug. They hold you as long as you hold them; then they let go first.
    // Two pats on your back, and they ease out of your arms while yours are still round them.
    let phase = 0, token = 0, pat = 0, inHug = false;
    const wide = camera.heightTarget;
    const later = (sec, fn) => {
        const mine = token;
        return clock.wait(sec).then(() => mine === token && fn());
    };
    const away = () => {
        const d = child.position.clone().sub(parent.position);
        d.y = 0;
        return d.length() > 1e-3 ? d.normalize() : new Vec3(1, 0, 0);
    };
    const hug = new Moment({
        id: 'goodbye-hug',
        range: 1.0,
        where: () => hugAt,
        hint: () => hugAt,
        hintSize: 0.7,
        lingerMax: 10,
        onSignal: () => {
            child.figure.setArm('left', -95, -40);
            child.figure.setArm('right', -95, 40);
            child.figure.lookTarget = () => parent.headPosition();
        },
        onHoldStart: () => {
            token++;
            phase = 0;
            camera.heightTarget = LOOK.camera.orthoHeightHug; // in close, slowly
            parent.canWalk = false;
            parent.armsBusy = true;
            // A step in to where they stand, and both of you put your arms round each other:
            // yours over their shoulders, theirs round your back.
            inHug = true;
            parent.walkTo(hugAt, 0.45, 0.03).then(() => {
                if (!inHug || phase > 1) return;
                parent.velocity.set(0, 0, 0);
                parent.faceLocked = true;
                parent.faceTo(child.position);
            });
            parent.faceTo(child.position);
            child.faceTo(hugAt);
            hugAround(parent, child, { height: 0.95 });
            hugAround(child, parent, { height: 0.45, lift: side => (side === 'right' ? pat : 0) });
            parent.figure.target.lean = 6;
            child.figure.target.lean = 6;
            light.gatherTarget = 1;
            audio.startHeartbeat(l => light.pulse(l));
            audio.sfx.cloth();
            game.input.rumble(0.3, 140);
        },
        onHold: (dt, { heldFor }) => heldFor > 2.2,
        onLinger: (dt, lingered) => {
            if (lingered > 1.3 && phase === 0) {
                // Pat, pat.
                phase = 1;
                const patOnce = () => {
                    pat = 0.09;
                    audio.sfx.cloth(0.35);
                    game.input.rumble(0.12, 60);
                    later(0.2, () => (pat = 0));
                };
                patOnce();
                later(0.45, patOnce);
            }
            if (lingered > 2.6 && phase === 1) {
                // They let go first. You are still holding on.
                phase = 2;
                child.figure.rate = 2.5;
                child.figure.armsDown();
                // Your arms stay where they were, round where they were.
                parent.figure.hugPose();
                child.figure.target.lean = 0;
                child.autoFace = false;
                child.walkTo(parent.position.clone().add(away().mulScalar(0.75)), 0.28).then(() => (child.autoFace = true));
                child.figure.lookTarget = () => parent.headPosition();
                parent.figure.target.lean = 14; // into the space where they were
                parent.figure.lookTarget = () => child.headPosition();
                light.gatherTarget = 0.55;
                audio.heartbeat(0.55);
            }
            if (lingered > 4.4 && phase === 2) {
                // A small smile: a nod, from just out of reach.
                phase = 3;
                child.figure.rate = 6;
                child.figure.target.headTilt = 14;
                later(0.6, () => (child.figure.target.headTilt = 0));
            }
        },
        onRelease: early => {
            token++;
            inHug = false;
            const empty = phase >= 2;
            camera.heightTarget = wide;
            parent.canWalk = true;
            parent.faceLocked = false;
            light.gatherTarget = 0;
            audio.stopHeartbeat();
            child.figure.rate = 6;
            if (empty) {
                // Your arms come down slowly from round no one.
                parent.figure.rate = 2.5;
                parent.figure.armsDown();
                parent.figure.target.lean = parent.stoop ?? 0;
                later(1.4, () => {
                    parent.figure.rate = 6;
                    parent.armsBusy = false;
                });
            } else {
                parent.armsBusy = false;
                parent.figure.armsDown();
                parent.figure.target.lean = parent.stoop ?? 0;
                child.figure.armsDown();
                child.figure.target.lean = 0;
                if (!early) child.walkTo(parent.position.clone().add(away().mulScalar(0.6)), 0.4);
            }
        },
        memory: { key: 'goodbye-hug', value: true }
    });
    await interactions.run(hug);

    // They pick up the box and go. One wave at the gate.
    parent.figure.lookTarget = () => child.headPosition(); // you watch them all the way to the gate
    await clock.wait(phase >= 2 ? 1.6 : 0.8);
    child.autoFace = true;
    carryBox.reparent(child.figure.parts.chest);
    carryBox.setLocalPosition(0, -0.1, 0.19);
    carryBox.setLocalEulerAngles(0, 0, 0);
    onBox();
    child.figure.setArm('left', -70, -30);
    child.figure.setArm('right', -70, 30);
    child.figure.lookTarget = null;
    await child.walkTo(new Vec3(9.2, 0, 0.5), 0.85);
    await child.walkTo(new Vec3(12.6, 0, 0.45), 0.85);
    child.faceTo(parent.position);
    child.figure.setArm('right', LOOK.people.waveRaise, 20);
    await clock.wait(1.6);
    child.figure.setArm('right', -70, 30);
    await child.walkTo(new Vec3(14.5, 0, 0.45), 0.85);
    parent.figure.lookTarget = null;
    setChild(game, null);

    // The quiet house. Familiar layers drop away; the ambience comes forward.
    audio.arrange('quiet', 6);
    house.setEra(8, memory);
    stage.light('QuietHomeLate', 6);
    light.follow = lightBetween(game);
    camera.follow = frameBoth(game, 0);
    narrator.say('c7_quiet', { delay: 7 });

    // Old places. Hold at one and the light gathers there, around no one; something of them
    // comes back, faintly. Walk on whenever you like.
    const echoes = [
        { at: new Vec3(0.1, 0, 0.7), touch: new Vec3(0.1, 0.05, 0.2), lean: 40, giggle: 1.55 }, // the nursery rug
        { at: new Vec3(SPOTS.heightMarks.x + 0.4, 0, 0.62), touch: new Vec3(SPOTS.heightMarks.x - 0.13, 0.72, 0.62), lean: 6, giggle: 1.3 }, // the height marks
        { at: new Vec3(SPOTS.fridge.x, 0, SPOTS.fridge.z + 0.5), touch: new Vec3(SPOTS.fridge.x, 0.5, SPOTS.fridge.z), lean: 6, giggle: 1.2 }, // the fridge
        { at: new Vec3(SPOTS.sofaSeatRight.x - 0.15, 0, -1.0), touch: new Vec3(SPOTS.sofaSeatRight.x, 0.22, SPOTS.sofaSeatRight.z), lean: 26, giggle: 0 }, // their side of the sofa
        { at: new Vec3(11.2, 0, -0.65), touch: new Vec3(11.2, 1.0, -1.1), lean: 4, giggle: 1.1 } // the tree
    ];
    const held = new Set();
    let here = null, holding = false, walked = 0, echoToken = 0;
    const nearestEcho = () => {
        let best = null, bd = Infinity;
        for (const e of echoes) {
            if (held.has(e)) continue;
            const d = dist(parent.position, e.at);
            if (d < bd) {
                bd = d;
                best = e;
            }
        }
        return best;
    };
    const glowBase = light.level;
    // The pool brightens where you stand, and fades back when you let go.
    const glowTo = (to, sec) => {
        const mine = echoToken, from = light.level;
        clock.tween(sec, k => mine === echoToken && (light.level = from + (to - from) * k));
    };
    const restore = () => {
        light.follow = lightBetween(game);
        light.gatherTarget = 0;
        glowTo(glowBase, 1.5);
        parent.figure.rate = 2.5;
        parent.figure.reachFor('right', null);
        parent.figure.armsDown();
        parent.figure.target.lean = parent.stoop ?? 0;
        parent.faceLocked = false;
        parent.canWalk = true;
        const mine = echoToken;
        clock.wait(1.2).then(() => {
            if (mine !== echoToken) return;
            parent.figure.rate = 6;
            parent.armsBusy = false;
        });
    };
    let wandering = true;
    const wander = (async () => {
        while (wandering && held.size < echoes.length) {
            const m = new Moment({
                id: 'echo',
                range: 0.75,
                where: () => (here = nearestEcho())?.at ?? null,
                hint: () => nearestEcho()?.at ?? parent.position,
                hintSize: 0.5,
                lingerMax: 6,
                onHoldStart: () => {
                    const e = (here = nearestEcho());
                    const mine = ++echoToken;
                    holding = true;
                    parent.canWalk = false;
                    parent.armsBusy = true;
                    parent.faceTo(e.touch);
                    parent.faceLocked = true;
                    parent.figure.rate = 2.5;
                    parent.figure.target.lean = e.lean;
                    parent.figure.reachFor('right', () => e.touch);
                    const pool = e.touch.clone();
                    pool.y = 0;
                    light.follow = () => pool;
                    light.gatherTarget = 1;
                    glowTo(glowBase * 1.9, 1.6);
                    clock.wait(0.8).then(() => {
                        if (mine !== echoToken) return;
                        audio.flourish(0.35);
                        if (e.giggle) audio.sfx.giggle(e.giggle, 0.22);
                    });
                },
                onHold: (dt, { heldFor }) => heldFor > 2.4,
                onComplete: () => held.add(here),
                onRelease: () => {
                    echoToken++;
                    holding = false;
                    restore();
                },
                memory: null
            });
            await interactions.run(m);
        }
    })();
    await clock.every(dt => {
        walked += dt;
        // Three old places, or a while walking; never in the middle of a hold.
        return !holding && (held.size >= 3 || walked > 40);
    });
    wandering = false;
    interactions.cancel();
    await wander;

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
