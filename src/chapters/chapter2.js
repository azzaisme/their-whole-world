// Chapter 2 (internal label: First Steps). Delight, pride.
// The child crawls, then reaches up. Hold to help them stand; they need both hands, then one.
// Release, and they wobble a few steps on their own, sit down safely if they lose balance,
// then choose to come back for a hug. The first doorframe height mark appears.

import { Vec3 } from 'playcanvas';
import { LOOK } from '../look.js';
import { damp } from '../util.js';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import { transition, setChild, atHome, frameBoth, lightBetween, until, dist, dir, bounce, tug, emptyHand, holdHands } from '../story.js';

export async function chapter2(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage } = game;
    let child;

    await transition(game, async () => {
        atHome(game, 2, 'HomeEvening', 2);
        parent.place([-0.55, 0, -0.35], 40); // facing the camera, so the toddler stays in view
        child = setChild(game, 'toddler');
        // Off to your right on screen, so the crawl to you is seen from the side, never from behind.
        child.place([0.95, 0, -0.45], -86);
        // The red ball waits across the room: somewhere to go, once they can.
        stage.house.ball.setPosition(1.55, 0.1, 0.95);
        child.figure.crawlPose();
        child.figure.snap();
        child.speed = 0.26;
        light.snapRelationship(1, 2.0);
        light.follow = lightBetween(game);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.5);
        camera.snap(camera.follow(), 1.85);
        audio.arrange('play', 3);
    });

    narrator.say('c2_crawl', { delay: 1.5 });
    // Crawling toward the parent: seeking them out.
    child.follow(() => parent.position, 0.6, 0.26);
    child.figure.lookTarget = () => parent.headPosition();
    await until(game, () => dist(child.position, parent.position) < 0.68, 9);
    child.stop();
    child.faceTo(parent.position);

    let progress = 0;
    let stage2 = 0; // 0 both hands, 1 one hand, 2 ready
    let offset = new Vec3();
    let sat = false;
    let slipped = false;
    // What they want once they are ready: the red ball, out in the room, past you.
    const ball = stage.house.ball;
    const goal = ball.getPosition().clone();
    goal.y = 0;
    const pull = tug(game, { away: () => dir(parent.position, goal), build: 3.0, drag: 0.14 });

    const sitUp = () => {
        // Sitting up, both arms reaching: please.
        child.figure.sitPose(0.06);
        child.armsBusy = true;
        child.figure.setArm('left', -160, -12);
        child.figure.setArm('right', -160, 12);
        child.figure.target.headTilt = -20;
    };
    sitUp();

    const moment = new Moment({
        id: 'first-steps',
        range: 1.0,
        where: () => child.position,
        hint: () => child.position,
        hintSize: 0.8,
        lingerMax: 5,
        onSignal: () => {
            if (sat) clock.wait(1.2).then(sitUp);
        },
        onHoldStart: () => {
            progress = 0;
            stage2 = 0;
            sat = false;
            offset = dir(parent.position, child.position).mulScalar(0.4);
            parent.faceLocked = true;
            parent.faceTo(child.position);
            parent.armsBusy = true;
            parent.figure.target.lean = 32;
            parent.speedScale = 0.32;
            child.figure.standPose();
            child.figure.target.headTilt = -25;
            // Both hands in yours: each pair meets at one point, low between you.
            holdHands(parent, 'left', child, 'right');
            holdHands(parent, 'right', child, 'left');
            child.wobble = 1;
            child.autoFace = false;
            child.driven = true;
            light.gatherTarget = 1;
            audio.startHeartbeat(l => light.pulse(l * 0.6));
            audio.sfx.cloth();
        },
        onHold: dt => {
            // Walking together: the child steps along in front of the parent, holding on.
            child.position.copy(parent.position).add(offset);
            child.velocity.copy(parent.velocity);
            child.faceYaw(parent.yaw + 180);
            parent.faceTo(child.position);
            progress += Math.hypot(parent.velocity.x, parent.velocity.z) * dt + dt * 0.2;
            if (stage2 === 0 && progress > 1.5) {
                // Now one hand: the other goes out for balance.
                stage2 = 1;
                parent.figure.reachFor('left', null);
                parent.figure.setArm('left', 0, 6);
                child.figure.reachFor('right', null);
                child.figure.setArm('right', -40, 60);
                holdHands(parent, 'right', child, 'left'); // the other pair stays together
            }
            if (stage2 === 1 && progress > 3.0) {
                // Ready: they shift their weight and look past you, at somewhere to go.
                stage2 = 2;
                child.figure.target.lean = 10;
                child.figure.lookTarget = () => goal.clone().add(new Vec3(0, 0.3, 0));
                return true;
            }
            return false;
        },
        onComplete: () => pull.start(),
        onLinger: dt => {
            // They pull. They turn toward the rug, lean into it and tug at your hand; the arm stretches,
            // and you're drawn a step after them.
            pull.update(dt);
            const e = pull.e;
            const want = dir(parent.position, goal).mulScalar(0.4 + 0.12 * e);
            offset.lerp(offset, want, 1 - Math.exp(-3 * dt));
            child.position.copy(parent.position).add(offset);
            child.velocity.copy(parent.velocity);
            child.faceTo(goal);
            parent.faceTo(child.position);
            child.figure.target.lean = 10 + 16 * e;
            child.figure.target.bob = Math.abs(Math.sin(clock.time * 11)) * 0.012 * e; // stamping, eager
            parent.figure.target.lean = 32 - 10 * e; // drawn upright and forward
        },
        onRelease: (early, outlasted) => {
            pull.end(!early);
            slipped = outlasted;
            parent.faceLocked = false;
            parent.armsBusy = false;
            parent.figure.reachFor('left', null);
            parent.figure.reachFor('right', null);
            parent.figure.armsDown();
            // You straighten up slowly, not in a snap.
            parent.figure.rate = 2.2;
            clock.wait(1.2).then(() => (parent.figure.rate = 6));
            parent.figure.target.lean = parent.stoop ?? 0;
            parent.speedScale = 1;
            child.figure.reachFor('left', null);
            child.figure.reachFor('right', null);
            child.velocity.set(0, 0, 0);
            child.driven = false;
            light.gatherTarget = 0;
            audio.stopHeartbeat();
            // They pulled their hand out of yours: yours stays where theirs was, for a beat.
            if (outlasted) emptyHand(game, parent, 'right', 1.3, { watch: child, lean: 24 });
            else if (!early) parent.figure.lookTarget = () => child.headPosition(); // and you watch them go
            if (early) {
                // A wobble and a safe sit-down. Then they ask again.
                sat = true;
                // A wobble one way, then the other, and down on their bottom.
                child.figure.rate = 4;
                child.figure.target.sway = 14;
                clock.wait(0.3).then(() => (child.figure.target.sway = -9));
                clock.wait(0.6).then(() => {
                    child.figure.sitPose(0.06);
                    child.figure.target.sway = 0;
                    audio.sfx.step(0.6);
                });
                clock.wait(1.4).then(() => (child.figure.rate = 6));
                narrator.say('c2_sitdown', { delay: 0.8 });
            }
        },
        memory: { key: 'first-steps', value: true }
    });
    child.figure.lookTarget = () => parent.headPosition();
    await interactions.run(moment);

    // On their own: off they go, a few quick wobbly steps toward the rug.
    child.autoFace = true;
    child.armsBusy = false;
    child.wobble = 1;
    child.speed = 0.55;
    child.figure.target.bob = 0;
    child.figure.target.lean = 6;
    child.figure.setArm('left', -40, 50); // arms out for balance
    child.figure.setArm('right', -40, -50);
    child.armsBusy = true;
    // All the way to the ball. Down they plop beside it, and give it a push.
    const reach = goal.clone().sub(dir(child.position, goal).mulScalar(0.24));
    camera.heightTarget = 2.15; // the world widens a little as they go
    await Promise.race([child.walkTo(reach, 0.55), clock.wait(7)]);
    child.stop();
    child.faceTo(goal);
    child.armsBusy = false;
    child.figure.armsDown();
    child.figure.target.lean = 0;
    child.figure.sitPose(0.06);
    audio.sfx.step(0.5);
    await clock.wait(0.5);
    child.armsBusy = true;
    child.figure.reachFor('right', () => ball.getPosition().clone());
    await clock.wait(0.45);
    child.figure.reachFor('right', null);
    child.figure.setArm('right', -70, -10);
    {
        const from = ball.getPosition().clone();
        const to = from.clone().add(dir(child.position, goal).mulScalar(0.38));
        const r0 = ball.getEulerAngles().clone();
        clock.tween(0.9, k => {
            ball.setPosition(from.x + (to.x - from.x) * k, from.y, from.z + (to.z - from.z) * k);
            ball.setEulerAngles(r0.x + 220 * k, r0.y, r0.z);
        }, k => 1 - (1 - k) * (1 - k));
    }
    child.figure.lookTarget = null;
    audio.sfx.giggle(1.35, 0.8);
    bounce(game, child, 2);
    narrator.say('c2_steps', { delay: 0.6 });
    await clock.wait(1.4);
    // Up again (a wobble), and a look back to see if you saw.
    child.figure.armsDown();
    child.armsBusy = false;
    child.figure.standPose();
    child.figure.target.sway = 10;
    await clock.wait(0.3);
    child.figure.target.sway = 0;

    camera.heightTarget = 1.85;
    // They choose to come back, for a hug.
    child.figure.lookTarget = () => parent.headPosition();
    await child.walkTo(parent.position.clone().add(dir(parent.position, child.position).mulScalar(0.42)), 0.32);
    child.faceTo(parent.position);
    parent.faceTo(child.position);
    parent.faceLocked = true;
    child.armsBusy = parent.armsBusy = true;
    child.figure.setArm('left', -150, -20);
    child.figure.setArm('right', -150, 20);
    parent.figure.hugPose();
    parent.figure.target.lean = 35;
    light.gatherTarget = 1;
    audio.sfx.cloth();
    game.input.rumble(0.25, 200);
    await clock.wait(2.4);
    parent.figure.lookTarget = null;
    light.gatherTarget = 0;
    parent.figure.armsDown();
    parent.figure.target.lean = 0;
    child.figure.armsDown();
    child.armsBusy = parent.armsBusy = false;
    parent.faceLocked = false;

    // The first height mark on the doorframe, at the toddler's height. Unlabelled.
    // They toddle to the doorframe and stand against it, very straight, waiting for you.
    child.figure.lookTarget = null;
    const marks = SPOTS.heightMarks;
    await child.walkTo(marks.clone().add(new Vec3(0.1, 0, 0)), 0.5);
    child.faceYaw(90);
    child.figure.target.lean = -4;
    child.figure.lookTarget = () => parent.headPosition();
    // Your place is in the doorway at their side, never in front of them or behind the rocking
    // chair: the camera sees you both against the wall.
    const beside = marks.clone().add(new Vec3(0.35, 0, 0.72));
    game.hint.show(() => beside, 0.6);
    narrator.say('c2_mark', { delay: 1.5 });
    await until(game, () => dist(parent.position, marks) < 1.2, 9);
    game.hint.hide();
    // The line goes on the wall above their head: your hand draws it, then they step out, turn
    // to look at it and laugh.
    parent.faceTo(marks);
    parent.armsBusy = true;
    const markAt = LOOK.people.height.toddler - LOOK.interior.markBelowCrown; // the crown of their head
    parent.figure.reachFor('right', () => marks.clone().add(new Vec3(0.02, markAt, 0)));
    await clock.wait(0.5);
    const mark = stage.house.addHeightMark(markAt);
    audio.sfx.scribble?.();
    await clock.wait(0.5);
    parent.figure.reachFor('right', null);
    parent.figure.armsDown();
    parent.armsBusy = false;
    child.figure.target.lean = 0;
    await child.walkTo(marks.clone().add(new Vec3(0.4, 0, 0.12)), 0.5);
    child.faceTo(mark.getPosition());
    child.figure.lookTarget = () => mark.getPosition().clone();
    audio.sfx.giggle(1.3, 0.6);
    await clock.wait(1.4);
    await upHigh(game, child);
    child.figure.lookTarget = () => parent.headPosition();
    child.follow(() => parent.position, 0.7, 0.3);
    await clock.wait(1.6);
    return mark;
}

// Up! They come to you with both arms in the air. Hold, and you lift them high and turn round
// with them, giggling; let go, and they are set down on their feet, wobbling, and ask again.
// If you don't, after a while they toddle off happy anyway.
async function upHigh(game, child) {
    const { parent, light, camera, clock, narrator, audio, interactions, input } = game;
    const L = LOOK.lift;
    // Out onto the open rug, clear of the wall and the chair, where there is room to turn round.
    // Round the rocking chair, not through it.
    const goal = SPOTS.nurseryRug.clone().add(new Vec3(0.25, 0, 0.3));
    const chair = new Vec3(L.chair[0], 0, L.chair[1]);
    const from = new Vec3(child.position.x, 0, child.position.z);
    const along = goal.clone().sub(from);
    const k = Math.max(0, Math.min(1, chair.clone().sub(from).dot(along) / Math.max(1e-4, along.lengthSq())));
    const nearest = from.clone().add(along.clone().mulScalar(k));
    if (dist(nearest, chair) < L.chairClear) {
        const out = nearest.clone().sub(chair);
        if (out.lengthSq() < 1e-4) out.set(0, 0, 1);
        await Promise.race([child.walkTo(chair.clone().add(out.normalize().mulScalar(L.chairClear + 0.05)), 0.42), clock.wait(5)]);
    }
    await child.walkTo(goal, 0.42);
    const ask = () => {
        // Square on to the room so both arms show, their head turned to look up at you.
        // (Stopped first: the last of the walk's momentum would turn them back the way they came.)
        child.stop();
        child.velocity.set(0, 0, 0);
        child.faceYaw(L.askYaw);
        child.armsBusy = true;
        // Both arms straight up in a V: up, up.
        // Raised out to the sides and up, clear of their big head (straight up, a toddler's
        // hands only reach their ears).
        child.figure.setArm('left', L.askPitch, L.askSplay, 0, 4);
        child.figure.setArm('right', L.askPitch, -L.askSplay, 0, 4);
        child.figure.lookTarget = () => parent.headPosition();
        bounce(game, child, 2);
        audio.sfx.giggle(1.2, 0.4);
    };
    ask();

    const start = new Vec3();
    let u = 0, uTarget = 0, spin = 0, top = 0, asked = 0, lifted = false, said = false, nextGiggle = 0;
    const right = yaw => new Vec3(-Math.cos((yaw * Math.PI) / 180), 0, Math.sin((yaw * Math.PI) / 180));
    const fwd = yaw => new Vec3(Math.sin((yaw * Math.PI) / 180), 0, Math.cos((yaw * Math.PI) / 180));
    const ease = x => x * x * (3 - 2 * x);
    const tick = dt => {
        if (!lifted) return;
        u = damp(u, uTarget, uTarget > 0 ? 2.2 : 3, dt);
        const e = ease(u);
        spin = damp(spin, uTarget > 0 && u > 0.92 ? L.spin : 0, 2.5, dt);
        parent.yaw = parent.yawTarget = parent.yaw + spin * dt;
        const p = parent.position.clone().add(fwd(parent.yaw).mulScalar(L.reach - 0.06 * e));
        if (uTarget > 0 && u < 0.5) p.lerp(start, p, Math.min(1, u * 2)); // in to you first
        p.y = L.height * e;
        child.position.copy(p);
        child.yaw = child.yawTarget = parent.yaw + 180;
        parent.figure.target.lean = -8 * e;
        parent.figure.target.headTilt = -22 * e;
        // Arms out like wings once they're up, and giggling as you turn.
        child.figure.target.headTilt = -10 * e;
        if (spin > 20 && clock.time > nextGiggle) {
            nextGiggle = clock.time + 1.1 + Math.random() * 0.6;
            audio.sfx.giggle(1.25 + Math.random() * 0.15, 0.6);
        }
        if (uTarget === 0 && u < 0.03) {
            // Back on their feet.
            lifted = false;
            u = 0;
            child.position.y = 0;
            child.driven = false;
            child.velocity.set(0, 0, 0);
            child.figure.target.headTilt = 0;
            parent.figure.reachFor('left', null);
            parent.figure.reachFor('right', null);
            parent.figure.armsDown();
            parent.armsBusy = false;
            parent.faceLocked = false;
            parent.canWalk = true;
            parent.figure.target.lean = 0;
            parent.figure.target.headTilt = 0;
            parent.figure.lookTarget = null;
            child.wobble = 0.6;
            clock.wait(0.8).then(() => (child.wobble = 0));
        }
    };
    game.tickers.add(tick);
    // Your hands under their arms, either side of their chest.
    const hold = side => () => child.figure.parts.chest.getPosition().clone().add(right(parent.yaw).mulScalar(side * 0.12)).add(new Vec3(0, 0.03, 0));
    const liftNow = () => {
        parent.stop();
        parent.faceLocked = true;
        // Scooped up from where they stand, toward you, then up they go.
        start.set(child.position.x, 0, child.position.z);
        parent.yaw = parent.yawTarget = (Math.atan2(child.position.x - parent.position.x, child.position.z - parent.position.z) * 180) / Math.PI;
        parent.armsBusy = true;
        parent.figure.reachFor('left', hold(-1));
        parent.figure.reachFor('right', hold(1));
        parent.figure.lookTarget = () => child.headPosition();
        // Wings up and out, above your head, never across your face.
        child.figure.setArm('left', L.wingPitch, 75);
        child.figure.setArm('right', L.wingPitch, -75);
        child.stop();
        child.driven = true;
        lifted = true;
        uTarget = 1;
        light.gatherTarget = 0.8;
        audio.sfx.cloth(0.6);
        input.rumble(0.3, 140);
    };
    const moment = new Moment({
        id: 'up',
        range: 1.0,
        where: () => child.position,
        hint: () => new Vec3(child.position.x, 0, child.position.z),
        hintSize: 0.6,
        lingerMax: L.linger,
        onHoldStart: () => {
            asked = 0;
            top = 0;
            parent.canWalk = false;
            // Step in close first: the lift starts from arm's length, never across the room.
            const gap = dist(parent.position, child.position);
            const stand = new Vec3(child.position.x, 0, child.position.z).add(dir(child.position, parent.position).mulScalar(L.reach + 0.12));
            const go = gap > L.reach + 0.25 ? Promise.race([parent.walkTo(stand, 0.7), clock.wait(2.5)]) : Promise.resolve();
            go.then(() => {
                if (moment.state === 'holding') liftNow();
            });
        },
        onHold: dt => {
            if (u > 0.92) top += dt;
            return top > L.top;
        },
        onComplete: () => {
            if (!said) {
                said = true;
                narrator.say('c2_up', { delay: 0.4, patience: 9 }); // once they are set down: never over the hold
            }
        },
        onRelease: early => {
            uTarget = 0;
            light.gatherTarget = 0;
            if (!lifted) {
                // Let go before your hands were on them: you stay where you got to.
                parent.stop();
                parent.canWalk = true;
            }
            // Set down after only a moment: they ask again, once they're steady.
            if (early) clock.wait(1.4).then(() => moment.state === 'signal' && ask());
        },
        memory: { key: 'up', value: true }
    });
    // While they ask and you don't lift them, they give up after a while: never forever.
    const wait = dt => {
        if (moment.state === 'signal' && !lifted) asked += dt;
        if (asked > L.wait && interactions.active === moment && moment.state === 'signal') interactions.cancel();
    };
    game.tickers.add(wait);
    await interactions.run(moment);
    game.tickers.delete(wait);
    await until(game, () => !lifted, 4);
    game.tickers.delete(tick);
    child.driven = false;
    child.position.y = 0;
    child.armsBusy = false;
    child.figure.armsDown();
    audio.sfx.giggle(1.15, 0.5);
    await clock.wait(1.2);
}
