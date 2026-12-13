// Chapter 5 (internal label: Finding Balance). Trust, bittersweet pride.
// A safe, fixed path. Hold the seat and walk behind as they pedal; they glance back.
// When they look forward and steady themselves, release with the same button used for
// the newborn's hand. They ride ahead, circle back and wave. Authored balance, not physics.

import { Quat, Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { OUT, parkPath } from '../world/outdoors.js';
import { transition, setChild, frameBoth, lightBetween, until, dist, dir, tug, emptyHand, hugAround, holdHands } from '../story.js';
import { outside } from './chapter4.js';
import { SCREEN_RIGHT, SCREEN_UP } from '../parent.js';
import { clamp, damp } from '../util.js';
import { LOOK } from '../look.js';

const _qy = new Quat(), _qr = new Quat();
/** Which hand ('left' or 'right') is on the side of an actor nearer to a point. */
const sideToward = (actor, p) => {
    const y = (actor.yaw * Math.PI) / 180;
    return (p.x - actor.position.x) * -Math.cos(y) + (p.z - actor.position.z) * Math.sin(y) > 0 ? 'right' : 'left';
};

export async function chapter5(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage, input } = game;
    const bike = stage.outdoors.bike;
    let child;
    // Path parameter (radians on the loop) and roll.
    let t = Math.PI * 0.95;
    let roll = 0, rollTarget = 0, speed = 0, wheelAngle = 0;
    let riding = true; // while true, the bike carries the child
    const skid = new Vec3(); // how far a fallen bike slid on past where it went down
    const perimeterScale = (OUT.park.rx + OUT.park.rz) / 2;

    const placeBike = () => {
        const { pos, tan } = parkPath(t);
        const yaw = (Math.atan2(tan.x, tan.z) * 180) / Math.PI;
        // Roll about the bike's own length (yaw first, then roll), so a fallen bike lies flat on its side.
        _qy.setFromEulerAngles(0, yaw, 0);
        _qr.setFromEulerAngles(0, 0, roll);
        bike.setRotation(_qy.mul(_qr));
        // Lying down, it rests on its pedal and bar end, not through the ground.
        bike.setPosition(pos.x + skid.x, LOOK.bench.lieLift * Math.abs(Math.sin((roll * Math.PI) / 180)), pos.z + skid.z);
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
        outside(game, 5, 'DaylightHopeful');
        parent.walkable = OUT.parkWalk;
        child = setChild(game, 'bike');
        child.figure.sitPose(LOOK.bike.sit);
        // The soles on the pedals: the ankle sits its own height above each pedal's tread.
        const ankleUp = (child.figure.parts.ankleY ?? 0.03) + 0.005;
        child.figure.feet = bike.pedals.map(p => () => p.getPosition().clone().add(new Vec3(0, ankleUp, 0)));
        child.armsBusy = true;
        child.figure.reachFor('left', () => bike.findByName('grip-left').getPosition());
        child.figure.reachFor('right', () => bike.findByName('grip-right').getPosition());
        child.update = dt => {
            // The bike drives the child: no walking, just pedalling and balance.
            child.figure.target.bob = speed > 0.05 ? Math.abs(Math.sin(clock.time * 6)) * 0.015 : 0;
            child.figure.target.sway = -roll * 0.8;
            child.figure.update(dt);
            _qy.setFromEulerAngles(0, child.yaw, 0);
            _qr.setFromEulerAngles(0, 0, roll * 0.5);
            child.root.setRotation(_qy.mul(_qr));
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
        const behind = pos.clone().sub(tan.clone().mulScalar(LOOK.bike.behind + 0.12 * boost)).add(away.mulScalar(0.16)); // arm stretched out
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
                // Each waves the hand on the other's side, so the waves meet across the grass.
                waving = sideToward(child, parent.position);
                child.figure.lookTarget = () => parent.headPosition();
                child.figure.reachFor(waving, null);
                child.figure.wave(waving);
                audio.sfx.giggle(1.1, 0.5);
                parent.figure.lookTarget = () => child.headPosition();
                parent.armsBusy = true;
                parent.figure.wave(sideToward(parent, child.position));
            } else if (!near && waving) {
                child.figure.stopWave();
                child.figure.lookTarget = null;
                const grip = bike.findByName('grip-' + waving);
                child.figure.reachFor(waving, () => grip.getPosition());
                waving = false;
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
            onRelease: early => {
                if (early) standUp();
            },
            memory: { key: 'bench', value: true }
        });
        await interactions.run(moment);
        // Then, coming round the near side, a wobble, and over they go. Not your doing, and not
        // theirs: it just happens, the way it does. They sit on the path and cry.
        homing = true;
        await clock.every(() => Math.sin(t) > 0.5 && Math.cos(t) > 0.25 && !waving);
        laps = false;
        rollTarget = 10;
        await clock.wait(0.3);
        rollTarget = -14;
        await clock.wait(0.3);
        const { pos: fallAt, tan: fallTan } = parkPath(t);
        speed = 0;
        rollTarget = 78; // the bike goes down on its side
        riding = false;
        // It skids on a little past them, so it lies clear of where they sit.
        const skidTo = fallTan.clone().normalize().mulScalar(B.skid);
        const sliding = dt => skid.lerp(skid, skidTo, 1 - Math.exp(-5 * dt));
        game.tickers.add(sliding);
        delete child.update;
        child.figure.feet = null;
        child.figure.reachFor('left', null);
        child.figure.reachFor('right', null);
        child.armsBusy = true;
        // Sitting on the grass at the inside edge of the path (away from the road), one hand on a
        // scraped knee.
        const inward = new Vec3(fallTan.z, 0, -fallTan.x);
        if (inward.dot(new Vec3(where.x - fallAt.x, 0, where.z - fallAt.z)) < 0) inward.mulScalar(-1);
        const sitAt = fallAt.clone().add(inward.mulScalar(B.sitIn)); // clear of the fallen bike's wheels
        // Facing out (toward the camera), so the hunch, the knee and the tears are all in view.
        child.place([sitAt.x, 0, sitAt.z], B.cryYaw);
        child.figure.sitPose(0.08);
        child.figure.lookTarget = null;
        // Hunched over the knee: one hand on the scrape, the other knuckle in an eye.
        const hunch = () => {
            child.figure.target.lean = 26;
            child.figure.target.headTilt = 24;
            child.figure.reachFor('right', () => child.figure.parts.knees[1].getPosition().clone().add(new Vec3(0, 0.03, 0)));
            child.figure.reachFor('left', () => {
                const h = child.headPosition();
                const y = (child.yaw * Math.PI) / 180;
                return new Vec3(h.x + Math.sin(y) * 0.07 + Math.cos(y) * 0.03, h.y - 0.01, h.z + Math.cos(y) * 0.07 - Math.sin(y) * 0.03);
            });
        };
        hunch();
        audio.sfx.thud();
        game.input.rumble(0.4, 180);
        audio.arrange('quiet', 2);
        // Crying: quiet hitched sobs, easing as you hold them.
        let hurt = 1, nextSob = clock.time + 0.5, comforted = false;
        let sobbed = 9, holding = false, leanIn = 0;
        const crying = dt => {
            child.figure.target.sway = leanIn + Math.sin(clock.time * 7) * 3 * hurt;
            // Each sob hitches the shoulders up and the head down.
            sobbed += dt;
            const hitch = Math.exp(-sobbed * 7) * hurt;
            child.figure.target.bob = 0.025 * hitch;
            child.figure.target.headTilt = (holding ? 12 : 24) + 10 * hitch;
            if (!comforted && clock.time > nextSob) {
                nextSob = clock.time + 1.5 + Math.random() * 0.7 + (1 - hurt) * 1.5;
                audio.sfx.sob(1.05, 0.8, hurt);
                sobbed = 0;
            }
        };
        game.tickers.add(crying);
        if (seated) {
            await clock.wait(0.5);
            standUp();
        }
        parent.figure.lookTarget = () => child.headPosition();
        const fallen = child.position.clone();
        // You go to them. Hold: you kneel and hold them until the crying stops.
        let soothed = 0, waited = 0;
        const comfortWide = camera.heightTarget;
        const comfort = new Moment({
            id: 'scrape',
            range: 1.1,
            where: () => fallen,
            hint: () => fallen,
            hintSize: 0.6,
            lingerMax: B.linger,
            onHoldStart: () => {
                holding = true;
                parent.canWalk = false;
                // Beside them on screen, so the hug reads side on and neither hides the other.
                // Whichever side on screen is away from the bike.
                const away = bike.getPosition().clone().sub(fallen).dot(SCREEN_RIGHT) > 0 ? -1 : 1;
                const side = fallen.clone().add(SCREEN_RIGHT.clone().mulScalar(0.4 * away));
                parent.walkTo(side, 0.9).then(() => {
                    if (!holding) return;
                    parent.velocity.set(0, 0, 0);
                    const yawTo = (a, b) => (Math.atan2(b.x - a.x, b.z - a.z) * 180) / Math.PI;
                    parent.yawTarget = yawTo(parent.position, child.position);
                    parent.faceLocked = true;
                    // They stay facing the room and lean into you from the side, so their face, the
                    // tears and your arms round them all read from the camera.
                    const toward = sideToward(child, parent.position);
                    const k = toward === 'right' ? -1 : 1; // negative sway and roll go to their right
                    leanIn = B.leanIn * k;
                    child.figure.target.headRoll = B.cheekRoll * k;
                    parent.figure.target.kneel = 0.85;
                    // In close, so both faces read.
                    camera.follow = frameBoth(game, 0.5);
                    camera.heightTarget = LOOK.camera.orthoHeightTight;
                    parent.armsBusy = true;
                    hugAround(parent, child, { height: B.hugLow }); // round their back, under the head
                    child.figure.lookTarget = null;
                    child.figure.target.lean = 10;
                    child.figure.target.headTilt = 12;
                    // A hand holding on to you; the other still on the sore knee.
                    child.figure.reachFor(toward, () => parent.figure.parts.chest.getPosition().clone().add(new Vec3(0, -0.04, 0)));
                    child.figure.reachFor(toward === 'right' ? 'left' : 'right', () => child.figure.parts.knees[toward === 'right' ? 0 : 1].getPosition().clone().add(new Vec3(0, 0.03, 0)));
                    light.gatherTarget = 1;
                    audio.startHeartbeat(l => light.pulse(l * 0.6));
                    audio.sfx.cloth();
                    game.input.rumble(0.3, 160);
                });
            },
            onHold: dt => {
                if (!parent.faceLocked) return false;
                soothed += dt;
                hurt = Math.max(0.1, 1 - soothed / B.comfort);
                child.figure.eyesClosedTarget = hurt > 0.5 ? 0.6 : 0.2;
                return soothed >= B.comfort;
            },
            onComplete: () => {
                comforted = true;
                hurt = 0;
                child.figure.eyesClosedTarget = 0;
                audio.sfx.giggle(1.0, 0.25); // a wet little laugh, nearly
                audio.arrange('independence', 6);
                narrator.say('c5_scrape', { delay: 0.8, patience: 11 }); // after you let go
            },
            onRelease: early => {
                holding = false;
                camera.heightTarget = comfortWide;
                audio.stopHeartbeat();
                light.gatherTarget = 0;
                if (early) {
                    parent.figure.target.kneel = 0;
                    parent.figure.reachFor('left', null);
                    parent.figure.reachFor('right', null);
                    parent.figure.armsDown();
                    parent.armsBusy = false;
                    parent.faceLocked = false;
                    parent.canWalk = true;
                    child.figure.reachFor('left', null);
                    child.figure.armsDown();
                    leanIn = 0;
                    child.figure.target.headRoll = 0;
                    hunch();
                }
            },
            memory: { key: 'scrape', value: true }
        });
        // If you never come, they get up and come to you: they need you, and they find you.
        const patience = dt => {
            if (comfort.state === 'signal' && !holding) waited += dt;
            if (waited > B.comfortWait && interactions.active === comfort && comfort.state === 'signal') interactions.cancel();
        };
        game.tickers.add(patience);
        await interactions.run(comfort);
        game.tickers.delete(patience);
        if (!comforted) {
            comforted = true;
            hurt = 0.3;
            child.figure.standPose();
            child.figure.reachFor('right', null);
            child.figure.target.lean = 8;
            await clock.wait(0.6);
            await Promise.race([child.walkTo(parent.position.clone().add(dir(parent.position, child.position).mulScalar(0.29)), 0.5), clock.wait(6)]);
            parent.stop();
            parent.faceTo(child.position);
            hugAround(child, parent, { height: 0.1 });
            parent.armsBusy = true;
            hugAround(parent, child, { height: 0.55 });
            await clock.wait(2.4);
        }
        game.tickers.delete(crying);
        child.figure.target.sway = 0;
        child.figure.target.headRoll = 0;
        child.figure.target.bob = 0;
        await clock.wait(1.0);
        // Up again, and to the bench together, hand in hand. The bike can wait.
        parent.figure.target.kneel = 0;
        parent.figure.reachFor('left', null);
        parent.figure.reachFor('right', null);
        parent.figure.armsDown();
        child.figure.reachFor('left', null);
        child.figure.reachFor('right', null);
        child.figure.armsDown();
        child.figure.standPose();
        child.figure.target.lean = 0;
        child.figure.target.headTilt = 6;
        parent.faceLocked = false;
        await clock.wait(0.8);
        parent.armsBusy = child.armsBusy = true;
        // They walk on your left, the side away from the bench, so they never pass through its front.
        holdHands(child, 'right', parent, 'left');
        child.driven = true;
        parent.canWalk = false;
        const walk = parent.walkTo(front, 0.55);
        await clock.every(dt => {
            const y = (parent.yaw * Math.PI) / 180;
            const side = parent.position.clone().add(new Vec3(Math.cos(y), 0, -Math.sin(y)).mulScalar(0.38));
            child.position.lerp(child.position, side, 1 - Math.exp(-8 * dt));
            child.velocity.copy(parent.velocity);
            child.faceYaw(parent.yaw);
            return dist(parent.position, front) < 0.12;
        });
        await walk;
        child.figure.reachFor('right', null);
        parent.figure.reachFor('left', null);
        parent.figure.armsDown();
        child.figure.armsDown();
        parent.armsBusy = child.armsBusy = false;
        sitDown();
        const beside = where.clone().add(new Vec3(B.side, 0, 0.03));
        child.driven = false;
        await Promise.race([child.walkTo(beside.clone().add(new Vec3(0, 0, 0.45)), 0.5), clock.wait(4)]);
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
        // A look up at you, a sniff; you look back. They lean on you a while.
        child.figure.lookTarget = () => parent.headPosition();
        parent.figure.lookTarget = () => child.headPosition();
        child.figure.target.sway = -8;
        await clock.wait(2.5);
        child.figure.lookTarget = null;
        child.figure.target.headTilt = 8;
        await clock.wait(3.5);
    }
}
