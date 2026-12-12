// Chapter 5 (internal label: Finding Balance). Trust, bittersweet pride.
// A safe, fixed path. Hold the seat and walk behind as they pedal; they glance back.
// When they look forward and steady themselves, release with the same button used for
// the newborn's hand. They ride ahead, circle back and wave. Authored balance, not physics.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { OUT, parkPath } from '../world/outdoors.js';
import { transition, setChild, frameBoth, lightBetween, until, dist, tug, emptyHand } from '../story.js';
import { outside } from './chapter4.js';
import { SCREEN_RIGHT, SCREEN_UP } from '../parent.js';
import { clamp, damp } from '../util.js';
import { LOOK } from '../look.js';

export async function chapter5(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage, input } = game;
    const bike = stage.outdoors.bike;
    let child;
    // Path parameter (radians on the loop) and roll.
    let t = Math.PI * 0.95;
    let roll = 0, rollTarget = 0, speed = 0, wheelAngle = 0;
    let riding = true; // while true, the bike carries the child
    const perimeterScale = (OUT.park.rx + OUT.park.rz) / 2;

    const placeBike = () => {
        const { pos, tan } = parkPath(t);
        bike.setPosition(pos.x, 0, pos.z);
        const yaw = (Math.atan2(tan.x, tan.z) * 180) / Math.PI;
        bike.setEulerAngles(0, yaw, roll);
        wheelAngle += (speed / 0.2) * (180 / Math.PI) * game.dt;
        for (const w of bike.wheels) w.setLocalEulerAngles(wheelAngle, 0, 0);
        bike.crank.setLocalEulerAngles(wheelAngle * 0.5, 0, 0);
        // A pedal stays level as it goes round.
        for (const p of bike.pedals) p.setLocalEulerAngles(-wheelAngle * 0.5, 0, 0);
        if (!riding) return { pos, tan };
        // The child rides it.
        const seat = bike.findByName('seat-spot').getPosition();
        child.position.set(seat.x, 0, seat.z);
        child.root.setPosition(seat.x, 0, seat.z);
        child.yaw = child.yawTarget = yaw;
        return { pos, tan };
    };

    await transition(game, async () => {
        outside(game, 5, 'day');
        parent.walkable = OUT.parkWalk;
        child = setChild(game, 'bike');
        child.figure.sitPose(0.42);
        child.figure.feet = bike.pedals.map(p => () => p.getPosition().clone().add(new Vec3(0, 0.03, 0)));
        child.armsBusy = true;
        child.figure.reachFor('left', () => bike.findByName('grip-left').getPosition());
        child.figure.reachFor('right', () => bike.findByName('grip-right').getPosition());
        child.update = dt => {
            // The bike drives the child: no walking, just pedalling and balance.
            child.figure.target.bob = speed > 0.05 ? Math.abs(Math.sin(clock.time * 6)) * 0.015 : 0;
            child.figure.target.sway = -roll * 0.8;
            child.figure.update(dt);
            child.root.setEulerAngles(0, child.yaw, roll * 0.5);
        };
        game.dt = 0;
        const { pos, tan } = placeBike();
        parent.place([pos.x - tan.x * 0.9, 0, pos.z - tan.z * 0.9 + 0.2], (Math.atan2(tan.x, tan.z) * 180) / Math.PI);
        child.figure.snap();
        light.snapRelationship(0.5, 1.6);
        light.follow = lightBetween(game);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.45);
        camera.snap(camera.follow(), 2.4);
        audio.arrange('grow', 3);
        game.tickers.add(dt => {
            roll = damp(roll, rollTarget, 6, dt);
            placeBike();
            audio.sfx.wheels(clamp(speed));
        });
    });

    // A glance back: are you coming?
    let glancing = true;
    const glance = async () => {
        while (glancing) {
            child.figure.lookTarget = () => parent.headPosition();
            await clock.wait(1.4);
            if (!glancing) break;
            child.figure.lookTarget = null;
            await clock.wait(1.8);
        }
    };
    glance();

    let travelled = 0;
    let ready = false;
    let wobbles = 0;
    let lingered = 0;
    let slipped = false;
    const seatPos = () => bike.findByName('seat-spot').getPosition().clone();
    // Once they're steady the bike wants to go: you run to keep up. The parent rides the path, so the
    // pull is speed, not drag.
    const pull = tug(game, { build: 2.8, drag: 0 });
    /** Pedal along the path with the parent running behind, holding the seat. boost 0..1 is the pull. */
    const ride = (dt, boost = 0) => {
        const { tan } = parkPath(t);
        // Forward along the path is any push in the direction of travel. Holding still still rolls
        // the bike on slowly: the game never waits forever on a hold.
        const mv = input.move;
        const world = SCREEN_RIGHT.clone().mulScalar(mv.x).add(SCREEN_UP.clone().mulScalar(mv.y));
        const push = Math.max(0.3, world.dot(tan));
        speed = damp(speed, Math.max(push * 0.75, 0.75 + 0.7 * boost), 4, dt);
        t += (speed * dt) / perimeterScale;
        travelled += speed * dt;
        const { pos } = parkPath(t);
        // Clear of the back wheel, and a step to the far side so your arm reaches forward to the
        // seat in plain view instead of your legs running through the wheel.
        const away = new Vec3(tan.z, 0, -tan.x);
        if (away.x + away.z > 0) away.mulScalar(-1);
        const behind = pos.clone().sub(tan.clone().mulScalar(0.74 + 0.12 * boost)).add(away.mulScalar(0.16)); // arm stretched out
        parent.velocity.set((behind.x - parent.position.x) / Math.max(dt, 1e-3), 0, (behind.z - parent.position.z) / Math.max(dt, 1e-3));
        parent.position.set(behind.x, 0, behind.z);
        parent.faceYaw((Math.atan2(tan.x, tan.z) * 180) / Math.PI);
    };
    const moment = new Moment({
        id: 'bicycle',
        range: 1.1,
        where: () => seatPos(),
        hint: () => {
            const p = seatPos();
            p.y = 0;
            return p;
        },
        hintSize: 0.7,
        lingerMax: 6,
        onHoldStart: () => {
            parent.armsBusy = true;
            parent.figure.reachFor('right', () => seatPos().add(new Vec3(0, 0.02, 0)));
            parent.figure.target.lean = 18;
            parent.canWalk = false;
            parent.faceLocked = true;
            parent.driven = true;
            rollTarget = 0;
            light.gatherTarget = 0.7;
            audio.startHeartbeat(l => light.pulse(l * 0.5));
            lingered = 0;
        },
        onHold: dt => {
            ride(dt);
            if (!ready && travelled > 6.5) { // most of a long side of the loop: steady, but slow
                // They look forward and steady themselves.
                ready = true;
                glancing = false;
                child.figure.lookTarget = () => parkPath(t + 0.8).pos.add(new Vec3(0, 0.5, 0));
                child.figure.target.lean = 8;
                return true;
            }
            return false;
        },
        onComplete: () => {
            narrator.say('c5_seat', { delay: 2.2, duringHold: true });
            pull.start();
        },
        onLinger: dt => {
            pull.update(dt);
            ride(dt, pull.e);
            child.figure.target.lean = 8 + 8 * pull.e; // down over the bars, pedalling hard
            parent.figure.target.lean = 18 + 12 * pull.e; // running, reaching
        },
        onRelease: (early, outlasted) => {
            pull.end(!early);
            slipped = outlasted;
            parent.figure.reachFor('right', null);
            parent.figure.armsDown();
            parent.armsBusy = false;
            parent.canWalk = true;
            parent.faceLocked = false;
            parent.driven = false;
            parent.figure.target.lean = parent.stoop ?? 0;
            parent.velocity.mulScalar(early ? 0 : 0.6); // running, you carry on a step
            light.gatherTarget = 0;
            audio.stopHeartbeat();
            // The seat pulled out of your hand: you run on a step, hand still out, watching them go.
            if (outlasted) emptyHand(game, parent, 'right', 1.3, { watch: child, lean: 20 });
            else if (!early) parent.figure.lookTarget = () => child.headPosition();
            if (early) {
                // A wobble, a foot down, a safe stop. Then a glance back.
                wobbles++;
                rollTarget = 9;
                speed = 0;
                clock.wait(0.5).then(() => (rollTarget = 0));
                if (wobbles === 1) narrator.say('c5_wobble', { delay: 0.8 });
                if (!glancing) {
                    glancing = true;
                    glance();
                }
            }
        },
        memory: { key: 'bicycle', value: true }
    });
    await interactions.run(moment);
    glancing = false;

    // They ride ahead, all the way round, and come back proud.
    // The view eases out as they go, so you never lose sight of them: the world widens as they ride into it.
    const near = camera.heightTarget;
    camera.follow = frameBoth(game, 0.5);
    const start = t;
    narrator.say('c5_ride', { delay: 2.0 });
    await clock.every(dt => {
        speed = damp(speed, 1.5, 1.5, dt);
        t += (speed * dt) / perimeterScale;
        rollTarget = Math.sin(clock.time * 1.3) * 2;
        camera.heightTarget = Math.min(4.8, Math.max(near, 1.1 + 0.62 * dist(child.position, parent.position)));
        // Back to you; or, if you've wandered off the path, they stop after a second lap anyway.
        return (t - start > Math.PI * 1.7 && dist(parkPath(t).pos, parent.position) < 2.5) || t - start > Math.PI * 3.9;
    });
    camera.heightTarget = near;
    await clock.every(dt => {
        speed = damp(speed, 0, 5, dt); // brakes on, a couple of bike lengths short of you
        t += (speed * dt) / perimeterScale;
        return speed < 0.03;
    });
    speed = 0;
    rollTarget = 0;
    camera.follow = frameBoth(game, 0.5);
    child.figure.lookTarget = () => parent.headPosition();
    child.figure.reachFor('right', null);
    child.figure.wave('right');
    audio.sfx.giggle(1.05, 0.7);
    // You go to them: to their side on screen, so neither of you hides the other. Then wave back.
    {
        const d = parent.position.clone().sub(child.position);
        const side = d.dot(SCREEN_RIGHT) >= 0 ? 1 : -1;
        const spot = child.position.clone().add(SCREEN_RIGHT.clone().mulScalar(0.62 * side)).add(SCREEN_UP.clone().mulScalar(-0.12));
        spot.y = 0;
        await Promise.race([parent.walkTo(spot, 0.9), clock.wait(2.5)]);
    }
    parent.faceTo(child.position);
    parent.figure.lookTarget = () => child.headPosition();
    await clock.wait(0.4);
    parent.armsBusy = true;
    parent.figure.wave('right');
    await clock.wait(2.2);
    parent.figure.stopWave();
    parent.armsBusy = false;
    child.figure.stopWave();
    child.figure.reachFor('right', () => bike.findByName('grip-right').getPosition());
    audio.arrange('independence', 6);
    parent.figure.lookTarget = null;
    await bench();
    game.tickers.clear();
    audio.sfx.wheels(0);
    delete child.update; // back to a normal actor
    child.figure.feet = null;
    parent.figure.lookTarget = null;

    // Laps on their own. You sit on the bench in the middle of the loop and watch them go round;
    // every time they pass in front of you they take a hand off to wave, and you wave back.
    // Then they ride over, leave the bike, and sit down next to you.
    async function bench() {
        const B = LOOK.bench;
        const where = OUT.bench.clone();
        const front = where.clone().add(new Vec3(0, 0, 0.55));
        const wide = camera.heightTarget;
        let laps = true, homing = false, seated = false, held = 0, waving = false;
        await clock.wait(0.8);
        // Off again, round the loop.
        const lapper = dt => {
            if (!laps) return;
            speed = damp(speed, B.lapSpeed, 1.2, dt);
            t += (speed * dt) / perimeterScale;
            rollTarget = Math.sin(clock.time * 1.1) * 2;
            // Passing in front of the bench (the near side of the loop): a hand off the bars to wave.
            const near = !homing && Math.sin(t) > 0.8;
            if (near && !waving && seated) {
                waving = true;
                child.figure.lookTarget = () => parent.headPosition();
                child.figure.reachFor('right', null);
                child.figure.wave('right');
                audio.sfx.giggle(1.1, 0.5);
                parent.figure.lookTarget = () => child.headPosition();
                parent.armsBusy = true;
                parent.figure.wave('right');
            } else if (!near && waving) {
                waving = false;
                child.figure.stopWave();
                child.figure.lookTarget = null;
                child.figure.reachFor('right', () => bike.findByName('grip-right').getPosition());
                parent.figure.stopWave();
                parent.figure.armsDown();
                parent.armsBusy = false;
                parent.figure.lookTarget = () => child.headPosition();
            }
        };
        game.tickers.add(lapper);
        const sitDown = () => {
            parent.driven = true;
            parent.velocity.set(0, 0, 0);
            parent.faceLocked = true;
            parent.position.copy(where).add(new Vec3(0, 0, 0.03));
            parent.yaw = parent.yawTarget = 0;
            parent.figure.sitPose(B.seatHeight);
            parent.figure.lookTarget = () => child.headPosition();
            audio.sfx.cloth(0.6);
            seated = true;
            // The whole loop in view, with you in the middle of it.
            camera.follow = () => {
                camera.fit = 0;
                return new Vec3(where.x, 0.6, where.z + 0.4);
            };
            camera.heightTarget = B.view;
        };
        const standUp = () => {
            parent.figure.stopWave();
            parent.figure.armsDown();
            parent.armsBusy = false;
            parent.driven = false;
            parent.canWalk = true;
            parent.faceLocked = false;
            parent.figure.standPose();
            parent.figure.lookTarget = null;
            if (seated) parent.position.copy(front);
            parent.stop();
            seated = false;
            camera.follow = frameBoth(game, 0.5);
            camera.heightTarget = wide;
        };
        const moment = new Moment({
            id: 'bench',
            range: 1.2,
            where: () => front,
            hint: () => front,
            hintSize: 0.7,
            lingerMax: B.linger,
            onHoldStart: () => {
                parent.canWalk = false;
                parent.walkTo(front, 0.8).then(() => {
                    if (moment.state === 'holding') sitDown();
                });
            },
            // Sitting still and watching: the hold is the time you give it.
            onHold: dt => {
                if (!seated) return false;
                held += dt;
                return held > B.watch;
            },
            onComplete: () => narrator.say('c5_laps', { delay: 0.5, duringHold: true }),
            onRelease: early => {
                if (early) standUp();
            },
            memory: { key: 'bench', value: true }
        });
        await interactions.run(moment);
        // If you got up, sit back down: they are coming over to you.
        if (!seated) {
            await Promise.race([parent.walkTo(front, 0.9), clock.wait(3)]);
            sitDown();
        }
        // Round to the front of the bench, and brake. (No more waves: they are coming to you.)
        homing = true;
        await clock.every(() => Math.sin(t) > 0.9 && Math.cos(t) < 0.25); // just short of straight in front of you
        laps = false;
        await clock.every(dt => {
            speed = damp(speed, 0, 4, dt);
            t += (speed * dt) / perimeterScale;
            return speed < 0.03;
        });
        speed = 0;
        rollTarget = 0;
        parent.figure.stopWave();
        parent.figure.armsDown();
        parent.armsBusy = false;
        // Off the bike, and over to the bench beside you.
        await clock.wait(0.5);
        riding = false;
        delete child.update;
        child.figure.feet = null;
        child.figure.reachFor('left', null);
        child.figure.reachFor('right', null);
        child.figure.armsDown();
        child.armsBusy = false;
        child.figure.standPose();
        child.figure.target.lean = 0;
        child.figure.target.sway = 0;
        await clock.wait(0.6);
        const beside = where.clone().add(new Vec3(B.side, 0, 0.03));
        await Promise.race([child.walkTo(beside.clone().add(new Vec3(0, 0, 0.5)), 0.6), clock.wait(6)]);
        child.faceYaw(0);
        await clock.wait(0.4);
        child.driven = true;
        child.velocity.set(0, 0, 0);
        child.position.copy(beside);
        child.yaw = child.yawTarget = 0;
        child.figure.sitPose(B.seatHeight);
        audio.sfx.cloth(0.5);
        // In close again, on the two of you.
        camera.follow = frameBoth(game, 0.5);
        camera.heightTarget = wide;
        // A look up at you, still out of breath; you look back. A while like this.
        child.figure.lookTarget = () => parent.headPosition();
        parent.figure.lookTarget = () => child.headPosition();
        child.figure.target.sway = -6;
        audio.sfx.giggle(1.0, 0.4);
        await clock.wait(2.5);
        child.figure.lookTarget = null;
        child.figure.target.headTilt = 8;
        await clock.wait(3.5);
    }
}
