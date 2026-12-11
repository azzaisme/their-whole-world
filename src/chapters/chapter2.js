// Chapter 2 (internal label: First Steps). Delight, pride.
// The child crawls, then reaches up. Hold to help them stand; they need both hands, then one.
// Release, and they wobble a few steps on their own, sit down safely if they lose balance,
// then choose to come back for a hug. The first doorframe height mark appears.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import { transition, setChild, atHome, frameBoth, lightBetween, until, dist, dir, bounce } from '../story.js';

export async function chapter2(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage } = game;
    let child;

    await transition(game, async () => {
        atHome(game, 2, 'evening', 2);
        parent.place([-0.55, 0, -0.35], 40); // facing the camera, so the toddler stays in view
        child = setChild(game, 'toddler');
        child.place([1.05, 0, 0.95], 225);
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
        lingerMax: 4,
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
            parent.figure.reachFor('left', () => child.handPosition('right'));
            parent.figure.reachFor('right', () => child.handPosition('left'));
            parent.speedScale = 0.32;
            child.figure.standPose();
            child.figure.target.headTilt = -25;
            child.figure.reachFor('left', () => parent.handPosition('right'));
            child.figure.reachFor('right', () => parent.handPosition('left'));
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
            }
            if (stage2 === 1 && progress > 1.8) {
                // Ready: they shift their weight and look past you, at somewhere to go.
                stage2 = 2;
                child.figure.target.lean = 10;
                child.figure.lookTarget = () => SPOTS.nurseryRug.clone().add(new Vec3(-0.8, 0.3, 0.6));
                return true;
            }
            return false;
        },
        onRelease: early => {
            parent.faceLocked = false;
            parent.armsBusy = false;
            parent.figure.reachFor('left', null);
            parent.figure.reachFor('right', null);
            parent.figure.armsDown();
            parent.figure.target.lean = parent.stoop ?? 0;
            parent.speedScale = 1;
            child.figure.reachFor('left', null);
            child.figure.reachFor('right', null);
            child.velocity.set(0, 0, 0);
            child.driven = false;
            light.gatherTarget = 0;
            audio.stopHeartbeat();
            if (early) {
                // A wobble and a safe sit-down. Then they ask again.
                sat = true;
                child.figure.target.sway = 14;
                clock.wait(0.25).then(() => {
                    child.figure.sitPose(0.06);
                    child.figure.target.sway = 0;
                    audio.sfx.step(0.6);
                });
                narrator.say('c2_sitdown', { delay: 0.8 });
            }
        },
        memory: { key: 'first-steps', value: true }
    });
    child.figure.lookTarget = () => parent.headPosition();
    await interactions.run(moment);

    // On their own: a few wobbly steps away.
    child.autoFace = true;
    child.armsBusy = false;
    child.wobble = 1;
    child.speed = 0.32;
    const away = child.position.clone().add(dir(parent.position, child.position).mulScalar(0.8));
    await child.walkTo(away, 0.3);
    child.figure.lookTarget = null;
    audio.sfx.giggle(1.35, 0.8);
    bounce(game, child, 2);
    narrator.say('c2_steps', { delay: 0.6 });
    await clock.wait(1.4);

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
    light.gatherTarget = 0;
    parent.figure.armsDown();
    parent.figure.target.lean = 0;
    child.figure.armsDown();
    child.armsBusy = parent.armsBusy = false;
    parent.faceLocked = false;

    // The first height mark on the doorframe, at the toddler's height. Unlabelled.
    const mark = stage.house.addHeightMark(0.5);
    game.hint.show(() => SPOTS.doorframe, 0.6);
    child.figure.lookTarget = null;
    child.follow(() => parent.position, 0.7, 0.3);
    narrator.say('c2_mark', { delay: 1.5 });
    await until(game, () => dist(parent.position, SPOTS.doorframe) < 1.2, 9);
    game.hint.hide();
    await clock.wait(3);
    return mark;
}
