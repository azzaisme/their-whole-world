// Chapter 1 (internal label: A World Begins). Wonder, tenderness.
// Total black, then the birth reveal. The parent holds the newborn; only their immediate
// surroundings exist. The baby reaches for a finger and the player holds back, learning the
// only input with no text. Swaying while holding rocks the baby. They relax, the light steadies,
// and the music fades in softly.

import { Vec3, Quat } from 'playcanvas';
import { Moment } from '../interaction.js';
import { MARKS } from '../world/house.js';
import { LOOK } from '../look.js';
import { lerp, damp } from '../util.js';
import { atHome } from '../story.js';
import { ageParent } from '../cast.js';
import { TO_CAMERA_FLAT } from '../parent.js';

export const CHEST_HEIGHT = 0.52; // the 67% grown-up's chest, where the opening frames them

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
    game.camera.snap(focus, LOOK.camera.orthoHeightOpening);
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
        atHome(game, 1, 'BirthReveal', 1);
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
    camera.heightTarget = LOOK.camera.orthoHeightOpening;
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
            const fist = () => baby.parts.shoulder.getPosition().clone().add(new Vec3(0, LOOK.newborn.fistUp, 0).add(TO_CAMERA_FLAT).normalize().mulScalar(baby.reachLength * 0.9));
            // Your fingertips at the little fist, the palm a finger's length back toward your
            // shoulder and turned down, so the fist shows wrapped round your finger.
            const finger = () => {
                const f = fist();
                return f.sub(TO_CAMERA_FLAT.clone().normalize().mulScalar(LOOK.newborn.finger[1])).add(new Vec3(0, LOOK.newborn.finger[0], 0));
            };
            parent.fingerPose();
            parent.figure.reachFor('right', finger, { turn: LOOK.newborn.fingerTurn, pole: LOOK.newborn.fingerElbow });
            baby.reachTo = fist;
            clock.wait(0.35).then(() => {
                if (moment.state === 'holding') baby.gripTarget = 1;
            });
            light.gatherTarget = 1;
            camera.heightTarget = LOOK.camera.orthoHeightOpeningHold;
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
            camera.heightTarget = LOOK.camera.orthoHeightOpening;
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
    // A quiet moment with the sleeping baby, then the line has a breath of silence after it.
    await clock.wait(LOOK.newborn.asleepLinger);
    await Promise.race([asleep, clock.wait(10)]);
    await clock.wait(1.2);
    await layDown(game, baby);
}

// The first time you let go: you carry them to the cot and lower them in. They stir as your arms
// leave them; your hand stays on them until they settle. Letting go early lifts them back to you.
async function layDown(game, baby) {
    const { light, camera, parent, audio, clock, interactions, narrator, input } = game;
    const N = LOOK.newborn;
    const stand = new Vec3(N.cotStand[0], 0, N.cotStand[1]);
    const ring = new Vec3(N.cotRing[0], 0, N.cotRing[1]);
    // Round the end of the cot to its far side.
    const route = [new Vec3(-1.08, 0, -0.92), new Vec3(-1.08, 0, stand.z), stand];
    const bed = new Vec3(...N.cotBed);
    // Lying on their back on the mattress, head toward you.
    // Turned a little toward the room, so you can see their face from where you stand.
    const bedRot = new Quat().setFromEulerAngles(N.cotFace[0], 0, N.cotFace[1]).mul(new Quat().setFromEulerAngles(-90, 0, 0));
    const inArms = new Quat().setFromEulerAngles(-50, 0, 0);
    // Room to walk over to the cot, past the edge of the first pool.
    const pool = parent.walkable;
    parent.walkable = [
        ...pool,
        { x0: ring.x - 0.2, x1: 0.9, z0: -1.0, z1: -0.6 }, // in front of the cot
        { x0: -1.15, x1: 0.9, z0: -1.76, z1: -0.6 }, // the gap between the cot and the drawers
        { x0: stand.x - 0.2, x1: -1.0, z0: -1.78, z1: -1.62 } // behind the cot, against the wall
    ];

    let down = 0, downTarget = 0, inCot = false, settled = 0, going = false;
    // On the way to the cot, the light and the frame lead toward it, so you see where you're going.
    const lightFollow = light.follow;
    light.follow = () => {
        const f = lightFollow();
        return going || inCot ? f.lerp(f, new Vec3(bed.x, 0, bed.z), 0.45) : f;
    };
    const lie = new Vec3(), rot = new Quat(), from = new Quat();
    const tick = dt => {
        // Carried across the room: head up in the crook of your arm (+z roll lowers the head end).
        if (going && !inCot) parent.cradle.setLocalEulerAngles(0, 0, N.carryTilt);
        if (!inCot) return;
        down = damp(down, downTarget, 1.9, dt);
        const s = smoothstep(down);
        // From your arms to the mattress: the cradle's place now, eased to the bed.
        from.copy(parent.cradle.getRotation()).mul(inArms);
        lie.lerp(parent.cradle.getPosition(), bed, s);
        lie.y += Math.sin(s * Math.PI) * 0.04;
        rot.slerp(from, bedRot, s);
        baby.root.setPosition(lie);
        baby.root.setRotation(rot);
        parent.figure.target.lean = N.cotLean * s;
        parent.figure.target.headTilt = 16 - N.cotLook * s; // bent over them, face still to the room
        // Back in your arms after a let-go: hold them as before.
        if (downTarget === 0 && down < 0.02) {
            inCot = false;
            parent.cradleBaby(baby);
        }
    };
    game.tickers.add(tick);
    // Down to the cot with you: the frame centres between you and the mattress, not on your chest.
    const follow = camera.follow;
    camera.follow = () => {
        if (!going && !inCot && down < 0.02) return follow();
        const f = new Vec3().lerp(parent.position, bed, 0.5);
        f.y = 0.32;
        return f;
    };
    // Your hands go with them, under their back and head, then one rests on their chest.
    const under = (along, lift) => () => {
        const p = baby.parts.body.getPosition().clone();
        const ax = new Vec3(1, 0, 0);
        baby.root.getRotation().transformVector(ax, ax);
        return p.add(ax.mulScalar(along)).add(new Vec3(0, lift, 0));
    };
    const chest = under(N.chestAlong, 0.06); // on the swaddle's chest, clear of the chin
    const lower = () => {
        // Out of the cradle: the baby is placed by hand from here (see tick).
        parent.carrying = null;
        parent.armsBusy = true;
        baby.root.reparent(game.app.root);
        inCot = true;
        downTarget = 1;
        parent.figure.reachFor('right', under(-0.094, -0.013));
        parent.figure.reachFor('left', under(0.067, -0.02));
        audio.sfx?.cloth(0.6);
    };
    const moment = new Moment({
        id: 'cot',
        range: 0.9,
        where: () => (inCot ? stand : ring),
        hint: () => (inCot ? stand : ring),
        hintSize: 0.6,
        lingerMax: 7,
        onHoldStart: () => {
            light.gatherTarget = 0.8;
            parent.canWalk = false;
            // Your hand back on them, if they are already down.
            if (inCot && downTarget === 1) {
                parent.figure.reachFor('right', chest);
                return;
            }
            // Walking, not rocking: they ride in your arms as you cross the room.
            parent.carrying = null;
            going = true;
            const go = () => {
                if (moment.state !== 'holding') return;
                parent.faceLocked = true;
                parent.yawTarget = 0; // over the cot, toward the room
                lower();
            };
            (async () => {
                for (const w of route) {
                    if (moment.state !== 'holding') return;
                    await parent.walkTo(w, N.cotWalk);
                }
                go();
            })();
        },
        onHold: dt => {
            if (!inCot || down < 0.9) return false;
            // Out of your arms, they stir: a wriggle, eyes half open, a hand up. Your hand stays.
            if (settled === 0) {
                // Eyes open, a squirm and a small complaint at the cool of the sheet.
                baby.restlessTarget = N.stir;
                baby.eyesClosedTarget = 0;
                parent.figure.reachFor('right', chest);
                parent.figure.reachFor('left', null);
                audio.sfx.sob(1.7, 0.35, 0.6);
                input.rumble(0.25, 120);
            }
            settled += dt;
            const c = Math.min(1, settled / N.settle);
            // Quiet under your hand, slowly: the squirm eases first, then the eyes go.
            baby.restlessTarget = lerp(N.stir, 0, Math.min(1, c * 1.4));
            baby.eyesClosedTarget = c < 0.35 ? 0 : lerp(0, 1, (c - 0.35) / 0.65);
            return settled >= N.settle;
        },
        onComplete: () => {
            light.gatherTarget = 1;
            audio.arrange('birth', 4);
        },
        onRelease: early => {
            light.gatherTarget = 0;
            if (early && down >= 0.9) {
                // Your hand hovers just above them; they wriggle a little, waiting for it.
                const at = chest().add(new Vec3(0, 0.1, 0));
                parent.figure.reachFor('right', () => at);
                baby.restlessTarget = 0.35;
                return;
            }
            if (early) {
                // Not yet: you lift them back into your arms.
                downTarget = 0;
                going = false;
                parent.stop();
                parent.figure.reachFor('right', null);
                parent.figure.reachFor('left', null);
                parent.cradlePose();
                parent.faceLocked = false;
                parent.canWalk = true;
                if (!inCot) parent.cradleBaby(baby);
                return;
            }
            // Your hand lifts away slowly, and you straighten up, watching them.
            baby.restlessTarget = 0;
            baby.eyesClosedTarget = 1;
            const at = chest().add(new Vec3(0, 0.12, 0));
            parent.figure.reachFor('right', () => at);
            clock.wait(1.1).then(() => {
                parent.figure.reachFor('right', null);
                parent.figure.armsDown();
                downTarget = 1;
            });
        },
        memory: { key: 'cot', value: true }
    });
    await interactions.run(moment);
    narrator.say('c1_cot', { delay: 1.8 });
    await clock.wait(1.2);
    parent.figure.target.lean = 8;
    parent.figure.target.headTilt = 18;
    parent.figure.lookTarget = () => baby.parts.head.getPosition();
    camera.heightTarget = LOOK.camera.orthoHeightOpening;
    await Promise.race([narrator.queue, clock.wait(8)]);
    await clock.wait(2.5);
    game.tickers.delete(tick); // the frame stays on the cot until the dark; the next chapter sets its own
    parent.figure.lookTarget = null;
    parent.armsBusy = false;
    parent.faceLocked = false;
    parent.canWalk = true;
    parent.walkable = pool;
}

const smoothstep = x => x * x * (3 - 2 * x);
