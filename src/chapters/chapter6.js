// Chapter 6 (internal label: Still Here). Nostalgia, lasting connection.
// The child's room has changed. The teenager no longer follows you around. One day they come
// home visibly upset, for no stated reason, and sit on the sofa. Sit beside them. After a quiet
// pause, they lean on your shoulder, echoing a childhood gesture. There is nothing to solve.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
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

    // The house is yours for a while. They come home when you have looked around, or soon after.
    await until(game, () => parent.position.x > 2.7, 12);
    await clock.wait(1.5);

    teen = setChild(game, 'teen');
    const door = SPOTS.gardenDoor.clone();
    teen.place([door.x + 0.6, 0, door.z], 270);
    teen.speed = 0.55;
    // Slumped: shoulders in, head down, a slow walk.
    teen.figure.target.lean = 14;
    teen.figure.target.headTilt = 26;
    audio.sfx.door();
    await teen.walkTo(new Vec3(door.x - 0.5, 0, door.z), 0.55);
    await teen.walkTo(SPOTS.sofaSeatRight.clone().add(new Vec3(0, 0, 0.6)), 0.55);
    teen.faceYaw(0);
    await clock.wait(0.5);
    teen.driven = true;
    teen.position.copy(SPOTS.sofaSeatRight);
    teen.figure.sitPose(0.46);
    teen.figure.target.lean = 10;
    teen.figure.target.headTilt = 30;
    audio.sfx.cloth(0.8);
    narrator.say('c6_sofa', { delay: 1.5 });
    audio.arrange('quiet', 5);

    const seat = SPOTS.sofaSeatLeft.clone();
    let seated = false, quiet = 0;
    const moment = new Moment({
        id: 'sofa',
        range: 1.25,
        where: () => seat,
        hint: () => seat.clone().add(new Vec3(0, 0, 0.5)),
        hintSize: 0.7,
        lingerMax: 8,
        onHoldStart: () => {
            quiet = 0;
            parent.canWalk = false;
            parent.walkTo(seat.clone().add(new Vec3(0, 0, 0.55)), 0.7).then(() => {
                if (moment.state !== 'holding') return;
                parent.driven = true;
                parent.position.copy(seat);
                parent.faceYaw(0);
                parent.figure.sitPose(0.46);
                audio.sfx.cloth(0.7);
                seated = true;
            });
        },
        onHold: dt => {
            if (!seated) return false;
            quiet += dt;
            if (quiet > 2.6 && quiet - dt <= 2.6) {
                // They lean on your shoulder, and reach for your hand.
                teen.figure.target.sway = 16;
                teen.figure.target.headTilt = 12;
                teen.figure.target.lean = 4;
                teen.figure.lookTarget = null;
                teen.armsBusy = true;
                teen.figure.reachFor('right', () => parent.handPosition('left'));
                parent.armsBusy = true;
                parent.figure.reachFor('left', () => teen.handPosition('right'));
                light.gatherTarget = 1;
                audio.startHeartbeat(l => light.pulse(l * 0.6));
                game.input.rumble(0.2, 200);
            }
            return quiet > 4.6;
        },
        onRelease: early => {
            parent.figure.reachFor('left', null);
            parent.armsBusy = false;
            light.gatherTarget = 0;
            audio.stopHeartbeat();
            if (early) {
                parent.driven = false;
                parent.canWalk = true;
                parent.figure.standPose();
                parent.stop();
                seated = false;
                teen.figure.reachFor('right', null);
                teen.figure.target.sway = 0;
                teen.figure.target.headTilt = 30;
            }
        },
        memory: { key: 'sofa', value: true }
    });
    await interactions.run(moment);

    // A while longer, side by side. Then they get up, a small nod, and go to their room.
    await clock.wait(3);
    teen.figure.reachFor('right', null);
    teen.figure.armsDown();
    teen.armsBusy = false;
    teen.figure.target.sway = 0;
    teen.figure.target.headTilt = 0;
    teen.figure.target.lean = 0;
    teen.figure.standPose();
    teen.position.add(new Vec3(0, 0, 0.55));
    teen.driven = false;
    await clock.wait(0.6);
    teen.faceTo(parent.position);
    teen.figure.lookTarget = () => parent.headPosition();
    teen.figure.target.headTilt = 18;
    await clock.wait(0.5);
    teen.figure.target.headTilt = 0;
    await clock.wait(0.8);
    teen.figure.lookTarget = null;
    parent.figure.standPose();
    parent.position.add(new Vec3(0, 0, 0.5));
    parent.driven = false;
    parent.canWalk = true;
    teen.speed = 0.8;
    await teen.walkTo(new Vec3(2.6, 0, 0.4), 0.8);
    await teen.walkTo(new Vec3(0.3, 0, -0.5), 0.8);
    await clock.wait(3);
}

export { dist };
