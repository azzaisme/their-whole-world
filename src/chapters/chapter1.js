// Chapter 1 (internal label: A World Begins). Wonder, tenderness.
// Total black, then the birth reveal. The parent holds the newborn; only their immediate
// surroundings exist. The baby reaches for a finger and the player holds back, learning the
// only input with no text. Swaying while holding rocks the baby. They relax, the light steadies,
// and the music fades in softly.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { MARKS } from '../world/house.js';
import { LOOK } from '../look.js';
import { lerp } from '../util.js';
import { atHome } from '../story.js';
import { ageParent } from '../cast.js';
import { TO_CAMERA_FLAT } from '../parent.js';

export const CHEST_HEIGHT = 0.62;

/**
 * Put the parent and newborn on their marks and frame the opening. Shared with the ending,
 * which calls it with the next generation on the same marks.
 */
export function stageOpening(game, { parent = game.parent, baby = game.baby } = {}) {
    const m = MARKS.parent;
    parent.place(m.pos, m.yaw);
    parent.cradleBaby(baby);
    parent.figure.snap(); // settle the pose instantly, so nothing moves in the dark
    baby.restless = baby.restlessTarget = 0.6;
    baby.reach = baby.reachTarget = 0;
    baby.eyesClosed = baby.eyesClosedTarget = 0;
    baby.update(0);
    const focus = new Vec3(m.pos[0], CHEST_HEIGHT, m.pos[2]);
    game.camera.follow = null;
    game.camera.snap(focus, LOOK.camera.orthoHeightTight);
    return focus;
}

/** Music cue shared by the opening and the ending: the first notes start as the light grows. */
export function revealMusic(game, arrangement = 'birth') {
    return phase => {
        game.events.fire('reveal', phase);
        if (phase === 'flicker1' || phase === 'flicker2') game.audio.sfx?.flick(0.6);
        if (phase === 'grow') {
            game.audio.arrange(arrangement, 0.01);
            game.audio.music?.start(0);
        }
    };
}

export async function chapter1(game, { continued = false } = {}) {
    const { light, camera, parent, baby, input, audio, clock, interactions, narrator } = game;

    if (!continued) {
        input.enabled = false;
        atHome(game, 1, 'night', 1);
        audio.sfx?.setAmbience('night');
        stageOpening(game);
        const anchor = new Vec3(...MARKS.lightAnchor);
        await light.birthLightReveal({ anchor }, { onPhase: revealMusic(game, 'birth') });
    } else {
        // Carried straight on from the ending: the light is already up, the new parent holds the baby.
        ageParent(parent, 1);
    }

    // Play begins. The light and camera stay with the parent; the world is only as big as the pool.
    parent.walkable = [{ x0: MARKS.parent.pos[0] - 1.25, x1: MARKS.parent.pos[0] + 1.25, z0: MARKS.parent.pos[2] - 1.2, z1: MARKS.parent.pos[2] + 1.25 }];
    parent.obstacles = game.stage.house.obstacles;
    light.follow = () => {
        const hands = parent.handsPosition();
        hands.y = 0;
        return new Vec3().lerp(parent.position, hands, light.gather * 0.6);
    };
    // Carried on from the ending, the grandparent sits in the next pool of light: frame between
    // you, nearer you, so they stay whole in the picture while you play.
    camera.follow = () => {
        const f = parent.position.clone();
        if (game.grandparent) f.lerp(f, game.grandparent.position, LOOK.camera.grandparentWeight);
        return f.add(new Vec3(0, CHEST_HEIGHT, 0));
    };
    camera.heightTarget = LOOK.camera.orthoHeightTight;
    light.unsteadyTarget = 1;
    input.enabled = true;

    if (!continued) narrator.say('c1_reveal', { delay: 0.8 });
    await clock.wait(1.5); // the moment opens while the narrator is still talking

    let comfort = 0;
    let saidFinger = false;
    let letGo = 0; // counts releases, so a later one cancels the timers of an earlier one
    const moment = new Moment({
        id: 'finger-hold',
        lingerMax: 8,
        // The same soft floor ring every later moment uses, so the first one teaches it.
        hint: () => {
            const p = parent.position.clone();
            p.y = 0;
            return p;
        },
        hintSize: 0.6,
        onSignal: () => {
            // The tiny hand comes up and waves toward the parent's face: an invitation, not an instruction.
            // After a release it first follows your hand a moment (see onRelease), then asks again.
            const token = letGo;
            const ask = () => {
                if (token !== letGo || moment.state !== 'signal') return;
                // Up and a little toward you and the light: never a line across your face.
                baby.reachTo = () => {
                    const sh = baby.parts.shoulder.getPosition();
                    const h = parent.figure.parts.head.getPosition();
                    const d = new Vec3(h.x - sh.x, 0, h.z - sh.z).normalize().mulScalar(0.35);
                    return sh.clone().add(d.add(TO_CAMERA_FLAT).add(new Vec3(0, 1, 0)).normalize().mulScalar(0.17));
                };
                baby.reachTarget = 1;
            };
            if (letGo) clock.wait(1.3).then(ask);
            else ask();
        },
        onHoldStart: () => {
            letGo++; // a fresh hold cancels what a release had left to happen
            // Finger and fist meet just above the baby's chest, on the side toward the light, where
            // you can see them: the little arm comes up, your hand comes down to it.
            const fist = () => baby.parts.shoulder.getPosition().clone().add(new Vec3(0, 1, 0).add(TO_CAMERA_FLAT).normalize().mulScalar(0.15));
            const finger = () => fist().add(new Vec3(0, 0.035, 0));
            parent.fingerPose();
            parent.figure.reachFor('right', finger);
            baby.reachTo = fist;
            clock.wait(0.35).then(() => {
                if (moment.state === 'holding') baby.gripTarget = 1;
            });
            light.gatherTarget = 1;
            camera.heightTarget = LOOK.camera.orthoHeightHold;
            audio.startHeartbeat(level => {
                light.pulse(level);
                input.rumble(0.18 * level, 90);
            });
            audio.sfx?.cloth();
            input.rumble(0.35, 140);
        },
        onHold: (dt, { move }) => {
            // Rocking soothes fastest; just holding soothes too, so the game never waits forever.
            // It takes a while, as it does: the wriggling eases, the eyes grow heavy, open once
            // more, and close.
            const rocking = Math.min(1, move.length());
            comfort += dt * (LOOK.newborn.soothe + LOOK.newborn.sootheRocking * rocking);
            const c = Math.min(1, comfort);
            baby.restlessTarget = lerp(0.6, 0.05, c);
            const heavy = Math.max(0, (c - 0.55) / 0.45);
            // One last look up at you, just before they go.
            const peek = c > 0.82 && c < 0.88 ? 0.6 : 0;
            baby.eyesClosedTarget = Math.max(0, heavy * 0.85 - peek);
            light.unsteadyTarget = 1 - c;
            return comfort >= 1;
        },
        onComplete: () => {
            baby.restlessTarget = 0;
            baby.eyesClosedTarget = 1;
            light.unsteadyTarget = 0;
            audio.arrange('birth', 6);
            audio.musicLevel(1, 6);
            game.events.fire('milestone', 'finger-hold');
        },
        onRelease: (early, outlasted) => {
            // Letting go never drops the baby: the parent shifts their hold. But they hold on to you:
            // the little fist keeps your finger as your hand draws back, and only then lets it go.
            const token = ++letGo;
            const later = (s, fn) => clock.wait(s).then(() => token === letGo && fn());
            light.gatherTarget = 0;
            camera.heightTarget = LOOK.camera.orthoHeightTight;
            audio.stopHeartbeat();
            const hand = () => parent.figure.parts.arms.right.hand.getPosition().clone();
            if (outlasted) {
                // Asleep, the grip loosens by itself. Your finger stays where it was, a beat longer.
                const at = hand();
                parent.figure.reachFor('right', () => at);
                baby.gripTarget = 0;
                baby.reachTarget = 0; // the sleeping arm sinks back into the swaddle
                later(1.4, () => parent.cradlePose());
            } else {
                // Your hand draws back toward your chest; theirs comes with it, then opens.
                // A straight arm can only point: lift the hand up in front of your face, above the baby.
                const lift = () => {
                    const h = parent.figure.parts.head.getPosition().clone();
                    const r = (parent.yaw * Math.PI) / 180;
                    return h.add(new Vec3(Math.sin(r) * 0.3, -0.16, Math.cos(r) * 0.3));
                };
                parent.figure.reachFor('right', lift);
                baby.reachTo = hand;
                baby.reachTarget = 1;
                const open = early ? 0.8 : 1.1;
                later(open, () => (baby.gripTarget = 0));
                later(open + 0.35, () => parent.cradlePose());
                if (!early) later(open + 0.5, () => (baby.reachTarget = 0));
            }
            if (!saidFinger) {
                saidFinger = true;
                narrator.say('c1_finger', { delay: 0.3 });
            }
        },
        memory: { key: 'finger-hold', value: true }
    });

    await interactions.run(moment);
    const asleep = narrator.say('c1_asleep', { delay: 1.5 });
    // A quiet moment with the sleeping baby before time moves on: the line is finished and has
    // a breath of silence after it before the next chapter, never carried over the toddler.
    await clock.wait(LOOK.newborn.asleepLinger);
    await Promise.race([asleep, clock.wait(10)]);
    await clock.wait(1.2);
}
