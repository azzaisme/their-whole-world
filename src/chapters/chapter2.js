// Chapter 2 (internal label: First Steps). Delight, pride.
// The child crawls, then reaches up. Hold to help them stand; they need both hands, then one.
// Release, and they wobble a few steps on their own, sit down safely if they lose balance,
// then choose to come back for a hug. The first doorframe height mark appears.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import { transition, setChild, atHome, frameBoth, lightBetween, until, dist, dir, bounce, tug, emptyHand, holdHands } from '../story.js';

export async function chapter2(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage } = game;
    let child;

    await transition(game, async () => {
        atHome(game, 2, 'evening', 2);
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
            progress += Math.hypot(parent.velocity.x, parent.velocity.z) * dt + dt * 0.15;
            if (stage2 === 0 && progress > 0.9) {
                // Now one hand: the other goes out for balance.
                stage2 = 1;
                parent.figure.reachFor('left', null);
                parent.figure.setArm('left', 0, 6);
                child.figure.reachFor('right', null);
                child.figure.setArm('right', -40, 60);
                holdHands(parent, 'right', child, 'left'); // the other pair stays together
            }
            if (stage2 === 1 && progress > 1.8) {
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
    parent.figure.reachFor('right', () => marks.clone().add(new Vec3(0.02, 0.5, 0)));
    await clock.wait(0.5);
    const mark = stage.house.addHeightMark(0.5);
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
    child.figure.lookTarget = () => parent.headPosition();
    child.follow(() => parent.position, 0.7, 0.3);
    await clock.wait(1.6);
    return mark;
}
