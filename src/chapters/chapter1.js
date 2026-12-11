// Chapter 1 (internal label: A World Begins). Wonder, tenderness.
// Total black, then the birth reveal. The parent holds the newborn; only their immediate
// surroundings exist. The baby reaches for a finger and the player holds back, learning the
// only input with no text. Swaying while holding rocks the baby. They relax, the light steadies,
// and the music fades in softly.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { MARKS } from '../world/nursery.js';
import { LOOK } from '../look.js';
import { lerp } from '../util.js';

const CHEST_HEIGHT = 0.62;

/** Put the characters on their marks and frame the opening. Shared with the ending (chapter 8). */
export function stageOpening(game, { parent = game.parent, baby = game.baby } = {}) {
    const m = MARKS.parent;
    parent.place(m.pos, m.yaw);
    parent.cradleBaby(baby);
    parent.figure.update(10); // settle the pose instantly, so nothing moves in the dark
    baby.update(0);
    const focus = new Vec3(m.pos[0], CHEST_HEIGHT, m.pos[2]);
    game.camera.snap(focus, LOOK.camera.orthoHeightTight);
    return focus;
}

export async function chapter1(game) {
    const { light, camera, parent, baby, input, audio, clock, interactions } = game;

    input.enabled = false;
    stageOpening(game);
    baby.restlessTarget = baby.restless = 0.6;

    const anchor = new Vec3(...MARKS.lightAnchor);
    await light.birthLightReveal({ anchor }, { onPhase: phase => game.events.fire('reveal', phase) });

    // Play begins. The light and camera stay with the parent; the world is only as big as the pool.
    parent.bounds.center.set(...MARKS.parent.pos);
    parent.bounds.radius = 1.3;
    light.follow = () => {
        const hands = parent.handsPosition();
        hands.y = 0;
        return new Vec3().lerp(parent.position, hands, light.gather * 0.6);
    };
    camera.follow = () => parent.position.clone().add(new Vec3(0, CHEST_HEIGHT, 0));
    light.unsteadyTarget = 1;
    input.enabled = true;

    await clock.wait(2.5);

    let comfort = 0;
    const moment = new Moment({
        id: 'finger-hold',
        lingerMax: 8,
        onSignal: () => {
            // The tiny hand comes up and waves toward the parent's face: an invitation, not an instruction.
            baby.reachTo = () => parent.figure.parts.head.getPosition().clone().add(new Vec3(0, -0.12, 0));
            baby.reachTarget = 1;
        },
        onHoldStart: () => {
            parent.fingerPose();
            baby.reachTo = () => parent.figure.parts.arms.right.hand.getPosition().clone();
            clock.wait(0.35).then(() => {
                if (moment.state === 'holding') baby.gripTarget = 1;
            });
            light.gatherTarget = 1;
            camera.heightTarget = LOOK.camera.orthoHeightHold;
            audio.startHeartbeat(level => {
                light.pulse(level);
                input.rumble(0.18 * level, 90);
            });
            input.rumble(0.35, 140);
        },
        onHold: (dt, { move }) => {
            // Rocking soothes fastest; just holding soothes too, so the game never waits forever.
            const rocking = Math.min(1, move.length());
            comfort += dt * (0.06 + 0.24 * rocking);
            baby.restlessTarget = lerp(0.6, 0.05, Math.min(1, comfort));
            light.unsteadyTarget = 1 - Math.min(1, comfort);
            return comfort >= 1;
        },
        onComplete: () => {
            baby.restlessTarget = 0;
            baby.eyesClosedTarget = 1;
            light.unsteadyTarget = 0;
            audio.startPad();
            audio.music(1, 6);
            game.events.fire('milestone', 'finger-hold');
        },
        onRelease: early => {
            // Letting go never drops the baby: the parent shifts their hold.
            parent.cradlePose();
            baby.gripTarget = 0;
            light.gatherTarget = 0;
            camera.heightTarget = LOOK.camera.orthoHeightTight;
            audio.stopHeartbeat();
            if (!early) baby.reachTarget = 0;
        },
        memory: { key: 'finger-hold', value: true }
    });

    await interactions.run(moment);

    game.memory.checkpoint(2);
    game.events.fire('chapter-end', 1);
}
