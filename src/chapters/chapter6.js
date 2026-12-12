// Chapter 6 (internal label: Still Here). Nostalgia, lasting connection.
// The child's room has changed. The teenager no longer follows you around. One day they come
// home visibly upset, for no stated reason, and sit on the sofa. Sit beside them. After a quiet
// pause, they lean on your shoulder, echoing a childhood gesture. There is nothing to solve.

import { Vec3 } from 'playcanvas';
import { damp } from '../util.js';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import { LOOK } from '../look.js';
import { transition, setChild, atHome, frameBoth, lightBetween, until, dist } from '../story.js';

export async function chapter6(game) {
    const { parent, light, camera, clock, narrator, audio, interactions } = game;
    let teen;

    await transition(game, async () => {
        atHome(game, 6, 'sunset', 6);
        parent.place([0.5, 0, 0.9], 200);
        setChild(game, null);
        light.snapRelationship(0.7, 1.6);
        light.follow = lightBetween(game);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.5);
        camera.snap(camera.follow(), 2.2);
        audio.arrange('teen', 3);
    });
    narrator.say('c6_room', { delay: 2.0 });

    // They no longer follow you around. At the desk, back to the room, absorbed. You come over;
    // they glance up, a half wave without turning round, and back to it. Then they're off out.
    {
        const desk = setChild(game, 'teen');
        desk.place([LOOK.teenDesk.seat[0], 0, LOOK.teenDesk.seat[1]], 180);
        desk.driven = true;
        desk.armsBusy = true;
        desk.figure.sitPose(LOOK.teenDesk.seatHeight);
        desk.figure.target.lean = 12;
        desk.figure.target.headTilt = 18;
        const onDesk = sx => () => desk.root.getWorldTransform().transformPoint(new Vec3(sx * 0.14, 0.7, 0.36));
        desk.figure.reachFor('left', onDesk(1));
        desk.figure.reachFor('right', onDesk(-1));
        desk.figure.snap();
        const by = new Vec3(LOOK.teenDesk.visit[0], 0, LOOK.teenDesk.visit[1]);
        game.hint.show(() => by, 0.6);
        await until(game, () => dist(parent.position, by) < 0.6, LOOK.teenDesk.wait);
        game.hint.hide();
        await clock.wait(0.6);
        desk.figure.lookTarget = () => parent.headPosition();
        await clock.wait(0.9);
        desk.figure.reachFor('right', null);
        desk.figure.setArm('right', -100, -10, 0, 40); // a hand up: hi
        await clock.wait(1.1);
        desk.figure.reachFor('right', onDesk(-1));
        desk.figure.lookTarget = null;
        await clock.wait(LOOK.teenDesk.absorbed);
        // Up, and out: past you without stopping, the door, gone.
        desk.driven = false;
        desk.figure.reachFor('left', null);
        desk.figure.reachFor('right', null);
        desk.figure.armsDown();
        desk.figure.standPose();
        desk.armsBusy = false;
        desk.speed = 0.85;
        await clock.wait(0.5);
        parent.figure.lookTarget = () => desk.headPosition();
        for (const [x, z] of LOOK.teenDesk.out) await Promise.race([desk.walkTo(new Vec3(x, 0, z), 0.85), clock.wait(9)]);
        audio.sfx.door();
        desk.root.enabled = false;
        parent.figure.lookTarget = null;
    }

    // The house is yours for a while. Then night falls, and they are still out. You wait up by the
    // garden door, the way you once waited at a school gate; the clock ticks. Then the door.
    await until(game, () => parent.position.x > 2.7, LOOK.teenDesk.alone);
    await clock.wait(0.6);
    await transition(game, async () => {
        game.stage.light('evening', 0);
        const by = SPOTS.gardenDoor.clone().add(new Vec3(LOOK.teenDesk.waitBy[0], 0, LOOK.teenDesk.waitBy[1]));
        parent.place([by.x - 1.6, 0, by.z - 0.6], 60);
        camera.snap(camera.follow(), camera.height);
    }, { out: 1.2, inn: 1.4 });
    narrator.say('c6_late', { delay: 1.2 });
    {
        const by = SPOTS.gardenDoor.clone().add(new Vec3(LOOK.teenDesk.waitBy[0], 0, LOOK.teenDesk.waitBy[1]));
        const door = SPOTS.gardenDoor.clone();
        let waited = 0, idle = 0, nextTick = 0, holding = false;
        const tick = dt => {
            // A clock somewhere in the dark house, and the minutes going slowly.
            if (clock.time > nextTick) {
                nextTick = clock.time + 1;
                audio.sfx.clack(holding ? 0.09 : 0.05, 2.6);
            }
        };
        game.tickers.add(tick);
        const wait = new Moment({
            id: 'wait-up',
            range: 0.8,
            where: () => by,
            hint: () => by,
            hintSize: 0.6,
            lingerMax: 2.5,
            onHoldStart: () => {
                holding = true;
                parent.canWalk = false;
                parent.walkTo(by, 0.6).then(() => {
                    if (!holding) return;
                    parent.faceTo(door);
                    parent.faceLocked = true;
                    parent.figure.target.headTilt = 6;
                    parent.figure.lookTarget = () => door.clone().add(new Vec3(0, 0.8, 0));
                    // Arms folded against the cold of the glass.
                    parent.armsBusy = true;
                    parent.figure.setArm('left', -40, -40, 0, 110);
                    parent.figure.setArm('right', -40, 40, 0, 110);
                });
                light.gatherTarget = 0.5;
            },
            onHold: dt => {
                if (!parent.faceLocked) return false;
                waited += dt;
                return waited > LOOK.teenDesk.waitHold;
            },
            onRelease: early => {
                holding = false;
                light.gatherTarget = 0;
                parent.figure.armsDown();
                parent.armsBusy = false;
                parent.figure.lookTarget = null;
                parent.figure.target.headTilt = 0;
                parent.faceLocked = false;
                parent.canWalk = true;
            },
            memory: null
        });
        // If you never wait at the door, they come home anyway: never forever.
        const late = dt => {
            if (wait.state === 'signal' && !holding) idle += dt;
            if (idle > LOOK.teenDesk.late && interactions.active === wait && wait.state === 'signal') interactions.cancel();
        };
        game.tickers.add(late);
        await interactions.run(wait);
        game.tickers.delete(late);
        game.tickers.delete(tick);
        // Step back from the door, so they can come in past you.
        if (dist(parent.position, door) < 1.0) await Promise.race([parent.walkTo(by.clone().add(new Vec3(-0.5, 0, 0.3)), 0.6), clock.wait(1.5)]);
    }
    await clock.wait(0.4);

    teen = setChild(game, 'teen');
    const door = SPOTS.gardenDoor.clone();
    teen.place([door.x + 0.3, 0, door.z], 270);
    teen.speed = 0.62;
    // Slumped: shoulders in, head down, a slow walk.
    teen.figure.target.lean = 14;
    teen.figure.target.headTilt = 26;
    audio.sfx.door();
    // You hear the door and look round; the room opens out so you see them come in.
    parent.figure.lookTarget = () => teen.headPosition();
    const roomHeight = camera.heightTarget;
    camera.heightTarget = LOOK.camera.orthoHeightArrive;
    await teen.walkTo(new Vec3(door.x - 0.5, 0, door.z), 0.62);
    await teen.walkTo(SPOTS.sofaSeatRight.clone().add(new Vec3(0, 0, 0.6)), 0.62);
    teen.faceYaw(0);
    await clock.wait(0.5);
    camera.heightTarget = roomHeight;
    parent.figure.lookTarget = null;
    teen.driven = true;
    teen.velocity.set(0, 0, 0);
    teen.position.copy(SPOTS.sofaSeatRight);
    // Facing the room. (Set outright: the last of the walk's velocity would otherwise turn them
    // back toward the way they came, sitting sideways with their legs in the cushions.)
    teen.yaw = teen.yawTarget = 0;
    teen.figure.sitPose(0.52); // on the cushion, not in it
    teen.figure.target.lean = 10;
    teen.figure.target.headTilt = 30;
    audio.sfx.cloth(0.8);
    narrator.say('c6_sofa', { delay: 1.5 });
    audio.arrange('quiet', 5);

    const seat = SPOTS.sofaSeatLeft.clone();
    const wide = camera.heightTarget;
    // Their hand and yours meet on the cushion between you, a little forward, where you can see it.
    const meet = () => {
        const m = new Vec3().lerp(parent.position, teen.position, 0.5);
        return m.add(new Vec3(0, 0.61, 0.3)); // on your knees, in sight
    };
    let seated = false, quiet = 0, reached = false, dozing = false, token = 0;
    const settle = () => {
        teen.figure.lookTarget = null;
        teen.figure.target.sway = 0;
        teen.figure.target.headRoll = 0;
        teen.figure.target.lean = 10;
        teen.figure.target.headTilt = 30;
    };
    // Once they reach for you they shuffle along the cushion to you, then lean in.
    const closer = dt => {
        if (reached) teen.position.x = damp(teen.position.x, seat.x + LOOK.sofa.close, 2.2, dt);
    };
    const moment = new Moment({
        id: 'sofa',
        range: 1.25,
        where: () => seat,
        hint: () => seat.clone().add(new Vec3(0, 0, 0.5)),
        hintSize: 0.7,
        lingerMax: 9,
        onHoldStart: () => {
            token++;
            quiet = 0;
            reached = false;
            parent.canWalk = false;
            parent.walkTo(seat.clone().add(new Vec3(0, 0, 0.7)), 0.7).then(() => {
                if (moment.state !== 'holding') return;
                parent.driven = true;
                parent.velocity.set(0, 0, 0); // a driven actor keeps its last velocity, which would turn it
                parent.faceLocked = true;
                parent.position.copy(seat);
                parent.yaw = parent.yawTarget = 0;
                parent.figure.sitPose(0.52);
                audio.sfx.cloth(0.7);
                seated = true;
                camera.heightTarget = LOOK.camera.orthoHeightTight; // in close, beside them
            });
        },
        onHold: dt => {
            if (!seated) return false;
            closer(dt);
            const was = quiet;
            quiet += dt;
            const at = s => quiet >= s && was < s;
            // You say nothing. They glance at you, and away again.
            if (at(1.1)) teen.figure.lookTarget = () => parent.headPosition();
            if (at(1.9)) teen.figure.lookTarget = null;
            if (at(2.8)) {
                // Then their shoulder comes to rest on yours, and their hand finds yours: they reach first,
                // the way a small fist once found your finger.
                reached = true;
                teen.figure.target.sway = LOOK.sofa.sway; // toward you
                teen.figure.target.headRoll = LOOK.sofa.headRoll; // head on your shoulder
                teen.figure.target.headTilt = LOOK.sofa.headTilt;
                teen.figure.target.lean = 4;
                teen.armsBusy = true;
                teen.figure.reachFor('right', meet);
                audio.sfx.cloth(0.5);
            }
            if (at(3.4)) {
                // Your hand comes to rest on theirs, and you lean in a little too.
                parent.armsBusy = true;
                parent.figure.reachFor('left', () => teen.handPosition('right').add(new Vec3(0, 0.03, 0)));
                parent.figure.target.sway = LOOK.sofa.parentSway;
                parent.figure.target.headRoll = LOOK.sofa.parentRoll; // your cheek to their hair
                light.gatherTarget = 1;
                audio.startHeartbeat(level => {
                    light.pulse(level * 0.7);
                    game.input.rumble(0.18 * level, 90);
                });
                game.input.rumble(0.35, 140);
            }
            return quiet > 4.8;
        },
        onComplete: () => {
            // The old lullaby, from the night they were born.
            audio.arrange('birth', 6);
        },
        onLinger: (dt, lingered) => {
            closer(dt);
            // Held long enough, they rest their eyes on your shoulder, as they once did in your arms.
            if (lingered > 3.5 && !dozing) {
                dozing = true;
                teen.figure.eyesClosedTarget = 1;
                teen.figure.target.sway = LOOK.sofa.dozeSway;
                teen.figure.target.headRoll = LOOK.sofa.dozeRoll;
                teen.figure.target.headTilt = LOOK.sofa.dozeTilt;
            }
        },
        onRelease: (early, outlasted) => {
            const mine = ++token;
            const later = (s, fn) => clock.wait(s).then(() => mine === token && fn());
            light.gatherTarget = 0;
            audio.stopHeartbeat();
            if (early) {
                parent.figure.reachFor('left', null);
                parent.armsBusy = false;
                parent.driven = false;
                parent.canWalk = true;
                parent.figure.standPose();
                parent.figure.target.sway = 0;
                parent.figure.target.headRoll = 0;
                if (seated) parent.position.add(new Vec3(0, 0, 0.7));
                parent.faceLocked = false;
                parent.stop();
                seated = false;
                camera.heightTarget = wide;
                if (reached) teen.figure.reachFor('right', null);
                teen.armsBusy = false;
                settle();
                return;
            }
            if (outlasted) {
                // They are asleep on you. Your hand stays where it is.
                const at = parent.handPosition('left');
                parent.figure.reachFor('left', () => at);
                return;
            }
            // Your hand draws back to your knee; theirs keeps hold a moment, then lets go.
            const knee = () => parent.position.clone().add(new Vec3(0.12, 0.5, 0.3));
            parent.figure.reachFor('left', knee);
            teen.figure.reachFor('right', () => parent.handPosition('left'));
            later(1.0, () => teen.figure.reachFor('right', meet));
            later(1.5, () => {
                parent.figure.reachFor('left', null);
                parent.armsBusy = false;
            });
        },
        memory: { key: 'sofa', value: true }
    });
    await interactions.run(moment);
    audio.arrange('quiet', 8);

    // A while longer, side by side. If they dozed off, they wake first, slowly, still leaning on you.
    await clock.wait(dozing ? 3.5 : 2.5);
    if (dozing) {
        teen.figure.eyesClosedTarget = 0;
        await clock.wait(1.4);
        teen.figure.target.sway = -7;
        teen.figure.lookTarget = () => parent.headPosition();
        await clock.wait(1.2);
        parent.figure.reachFor('left', null);
        parent.armsBusy = false;
    }
    teen.figure.lookTarget = null;
    teen.figure.reachFor('right', null);
    teen.figure.armsDown();
    teen.armsBusy = false;
    teen.figure.target.sway = 0;
    teen.figure.target.headRoll = 0;
    teen.figure.target.headTilt = 0;
    teen.figure.target.lean = 0;
    teen.figure.standPose();
    teen.position.add(new Vec3(0, 0, 0.7));
    teen.driven = false;
    camera.heightTarget = wide;
    audio.sfx.cloth(0.6);
    await clock.wait(0.6);
    teen.faceTo(parent.position);
    teen.figure.lookTarget = () => parent.headPosition();
    teen.figure.target.headTilt = 18;
    await clock.wait(0.5);
    teen.figure.target.headTilt = 0;
    await clock.wait(0.8);
    teen.figure.lookTarget = null;
    parent.figure.standPose();
    parent.figure.target.sway = 0;
    parent.figure.target.headRoll = 0;
    parent.position.add(new Vec3(0, 0, 0.7));
    parent.driven = false;
    parent.faceLocked = false;
    parent.canWalk = true;
    parent.figure.lookTarget = () => teen.headPosition();
    teen.speed = 0.8;
    await teen.walkTo(new Vec3(2.6, 0, 0.4), 0.8);
    await teen.walkTo(new Vec3(0.3, 0, -0.5), 0.8);
    // At the hallway they stop, and look back at you. A small lift of the hand.
    teen.faceTo(parent.position);
    teen.figure.lookTarget = () => parent.headPosition();
    await clock.wait(0.7);
    teen.figure.wave('right');
    await clock.wait(1.1);
    teen.figure.stopWave();
    await clock.wait(0.5);
    teen.figure.lookTarget = null;
    parent.figure.lookTarget = null;
    await clock.wait(2.5);
}

export { dist };
