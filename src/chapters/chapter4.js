// Chapter 4 (internal label: Beyond the Door). Reassurance, first real separation.
// Walk hand in hand to the school gate. The child sees friends, hesitates and looks back.
// Hold briefly to reassure, then release. They go in, turn and wave; the parent waves back.
// Linger as long as you like. In a later shot, the child runs ahead on the same route.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { OUT } from '../world/outdoors.js';
import * as P from '../world/props.js';
import { transition, setChild, frameBoth, lightBetween, until, dist, dir, clearExtras, tug, emptyHand, holdHands } from '../story.js';
import { ageParent } from '../cast.js';
import { SCREEN_RIGHT } from '../parent.js';

function outside(game, chapter, preset) {
    const { stage, parent } = game;
    stage.show('outdoors');
    stage.light(preset, 0);
    parent.releaseBaby();
    parent.figure.standPose();
    parent.faceLocked = false;
    parent.canWalk = true;
    parent.speedScale = 1;
    parent.pull = null;
    parent.figure.lookTarget = null;
    parent.obstacles = [];
    ageParent(parent, chapter);
    game.audio.sfx?.setAmbience('outdoor');
}

export { outside };

export async function chapter4(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage } = game;
    let child;
    const friends = stage.outdoors.friends;

    const setup = () => {
        outside(game, 4, 'morning');
        parent.walkable = OUT.streetWalk;
        parent.place([OUT.homeGate.x, 0, OUT.homeGate.z], 90);
        child = setChild(game, 'school');
        P.backpack(child.figure.parts.chest);
        child.place([OUT.homeGate.x + 0.1, 0, OUT.homeGate.z + 0.45], 90);
        child.figure.snap();
        light.snapRelationship(0.5, 1.6);
        light.follow = lightBetween(game);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.4);
        camera.snap(camera.follow(), 2.2);
        // Friends playing in the yard: a little life, giggles in the background.
        game.tickers.add(dt => {
            friends.forEach((f, i) => {
                f._t = (f._t ?? i) + dt;
                f.target.bob = Math.abs(Math.sin(f._t * (5 + i))) * 0.04;
                f.target.sway = Math.sin(f._t * 2 + i) * 8;
                f.update(dt);
            });
        });
    };
    await transition(game, async () => {
        setup();
        audio.arrange('grow', 3);
    });

    // The child offers their hand.
    child.figure.lookTarget = () => parent.headPosition();
    child.armsBusy = true;
    const offerHand = () => child.figure.setArm('left', -50, 45);
    offerHand();
    let atGate = false, reassured = 0;
    let slipped = false;
    // Once reassured, a friend waves from the yard and they want to go: the pull is toward the yard.
    const pull = tug(game, { away: () => dir(parent.position, OUT.yard), build: 2.6, drag: 0.16 });
    const waver = friends[0];

    const sideOffset = () => SCREEN_RIGHT.clone().mulScalar(-0.0).add(new Vec3(0, 0, 0.42));
    const moment = new Moment({
        id: 'school-hand',
        range: 1.0,
        where: () => child.position,
        hint: () => child.position,
        hintSize: 0.7,
        lingerMax: 5,
        onSignal: offerHand,
        onHoldStart: () => {
            parent.armsBusy = true;
            holdHands(child, 'left', parent, 'right'); // the two hands meet, low between you
            parent.speedScale = 0.62;
            child.autoFace = false;
            child.driven = true;
            light.gatherTarget = 0.7;
            audio.sfx.cloth();
        },
        onHold: dt => {
            // Walking together, the child at your side.
            const target = parent.position.clone().add(sideOffset());
            child.position.lerp(child.position, target, 1 - Math.exp(-10 * dt));
            child.velocity.copy(parent.velocity);
            if (!atGate) child.faceYaw(parent.yaw);
            if (!atGate && parent.position.x > OUT.gate.x - 0.7) {
                // At the gate: they see their friends, hesitate, and look back.
                atGate = true;
                parent.canWalk = false;
                child.faceTo(OUT.yard);
                child.figure.lookTarget = () => OUT.yard.clone().add(new Vec3(0, 0.4, 0));
                audio.sfx.giggle(1.15, 0.6);
                clock.wait(1.2).then(() => {
                    child.faceTo(parent.position);
                    child.figure.lookTarget = () => parent.headPosition();
                });
            }
            if (atGate) {
                reassured += dt;
                if (reassured > 1.2 && reassured - dt <= 1.2) {
                    light.pulse(1);
                    game.input.rumble(0.3, 160);
                }
                return reassured > 2.2;
            }
            return false;
        },
        onComplete: () => {
            // A friend spots them and waves. They turn to the yard, up on their toes.
            waver.lookTarget = () => child.headPosition();
            waver.wave('right');
            audio.sfx.giggle(1.25, 0.7);
            child.faceTo(OUT.yard);
            child.figure.lookTarget = () => OUT.yard.clone().add(new Vec3(0, 0.4, 0));
            pull.start();
        },
        onLinger: dt => {
            pull.update(dt);
            const e = pull.e;
            // They lean toward the yard, arm stretched back to your hand; you're drawn a step after them.
            const target = parent.position.clone().add(sideOffset()).add(dir(parent.position, OUT.yard).mulScalar(0.2 * e));
            child.position.lerp(child.position, target, 1 - Math.exp(-6 * dt));
            child.velocity.copy(parent.velocity);
            child.faceTo(OUT.yard);
            child.figure.target.lean = 14 * e;
            child.figure.target.bob = Math.abs(Math.sin(clock.time * 9)) * 0.012 * e;
            parent.figure.lookTarget = () => child.headPosition();
        },
        onRelease: (early, outlasted) => {
            pull.end(!early);
            slipped = outlasted;
            child.figure.target.lean = 0;
            child.figure.target.bob = 0;
            parent.figure.reachFor('right', null);
            parent.figure.armsDown();
            parent.armsBusy = false;
            if (outlasted) emptyHand(game, parent, 'right', 1.2, { watch: child, lean: 12 });
            parent.speedScale = 1;
            parent.canWalk = true;
            child.figure.reachFor('left', null);
            child.driven = false;
            child.velocity.set(0, 0, 0);
            light.gatherTarget = 0;
            if (early) {
                reassured = 0;
                // They stay at your side and hold out their hand again.
                child.autoFace = true;
                child.follow(() => parent.position.clone().add(sideOffset()), 0.05, 0.8);
            }
        },
        memory: { key: 'school-gate', value: true }
    });
    await interactions.run(moment);

    // A step back from the gate, so your hand never reaches into the post as you watch them go.
    parent.walkTo(OUT.gate.clone().add(new Vec3(-1.05, 0, 0.3)), 0.6);
    // In through the gate, running.
    child.stop();
    child.autoFace = true;
    child.armsBusy = false;
    child.figure.armsDown();
    child.figure.lookTarget = null;
    waver.stopWave();
    child.speed = 1.2;
    await child.walkTo(OUT.gateInside, 1.2);
    // To their friend's side (side by side on screen, so neither hides the other).
    const beside = waver.root.getPosition().clone().sub(SCREEN_RIGHT.clone().mulScalar(0.45));
    beside.y = 0;
    await child.walkTo(beside, 1.0);
    waver.lookTarget = null;
    child.faceTo(parent.position);
    child.figure.wave('right');
    await clock.wait(0.5);
    parent.armsBusy = true;
    parent.faceTo(child.position);
    parent.figure.wave('right');
    await clock.wait(2.4);
    child.figure.stopWave();
    parent.figure.stopWave();
    parent.armsBusy = false;
    child.faceTo(OUT.yard.clone().add(new Vec3(1, 0, 0)));
    child.walkTo(OUT.yard.clone().add(new Vec3(0.3, 0, -0.1)), 0.7);
    narrator.say('c4_gate', { delay: 1.5 });
    audio.arrange('independence', 6);

    // Linger at the gate as long as you like; walk away when you're ready.
    const gate = OUT.gate.clone();
    await until(game, () => dist(parent.position, gate) > 3.2, 14);

    // A later morning: they run ahead on the same route.
    clearExtras(game);
    await transition(game, async () => {
        setup();
        child.place([OUT.homeGate.x + 0.3, 0, OUT.homeGate.z + 0.3], 90);
    });
    child.speed = 1.7;
    // You follow at your own pace, and the frame leans after them: you see the wave back from the
    // gate, a long way ahead of you now.
    camera.follow = frameBoth(game, 0.6);
    const street = OUT.gate.clone().sub(OUT.homeGate);
    street.y = 0;
    street.normalize();
    parent.walkTo(OUT.gate.clone().sub(street.mulScalar(2.6)), 0.95);
    audio.sfx.giggle(1.1, 0.5);
    narrator.say('c4_runahead', { delay: 2.0 });
    await child.walkTo(new Vec3(OUT.gate.x, 0, OUT.homeGate.z + 0.3), 1.6);
    child.faceTo(parent.position);
    child.figure.wave('right');
    await clock.wait(1.4);
    child.figure.stopWave();
    await child.walkTo(OUT.gateInside, 1.4);
    await child.walkTo(OUT.yard, 1.2);
    await clock.wait(3);
    clearExtras(game);
}
