// The ending. A time loop without a reset.
// The whole room fades to black. Chapter 1's opening plays again exactly: the same black, the same
// two flickers, the same settle and growth, the same camera, framing and light radius, and the same
// first notes. The light reveals the new parent holding their newborn on the same marks. Then the one
// difference: the glow keeps spreading, a little further, and finds the grandparent close by.
// The title fades in with one option, Continue your journey, which carries straight on into
// chapter 1 as the new parent.

import { LOOK } from '../look.js';
import { Vec3 } from 'playcanvas';
import { MARKS } from '../world/house.js';
import * as P from '../world/props.js';
import { fade, atHome, setChild, clearExtras } from '../story.js';
import { stageOpening, revealMusic, CHEST_HEIGHT } from './chapter1.js';
import { makeParent, makeNewborn } from '../cast.js';
import { loadPeople, personIds } from '../characters/people.js';
import { REVEAL } from '../light.js';
import { SCREEN_RIGHT } from '../parent.js';

export async function ending(game) {
    const { light, camera, clock, audio, stage, narrator, input } = game;
    input.enabled = false;

    // The whole room fades to black, not just the edges. The music thins to stillness.
    audio.arrange('silent', 2.5);
    await Promise.all([fade(game, 1, 2.8), light.setRelationship(0, light.radius, 2.6), stage.light('GenerationalTransfer', 2.6)]);
    audio.sfx.setAmbience(null);
    audio.music?.stop();
    // The next parent and their newborn are fetched in the background from the start; if they
    // are not here yet, the black waits for them a little (never long: the dolls stand in).
    await Promise.race([loadPeople(game.app, [`p${(game.gen + 1) % 4}-adult`, `p${(game.gen + 2) % 4}-baby`]), clock.wait(LOOK.ending.waitForPeople)]);
    await clock.wait(0.6);

    // In the dark, the next generation steps onto the marks. The black hides the swap completely.
    const grandparent = game.parent;
    clearExtras(game);
    setChild(game, null);
    game.baby?.destroy();
    const newParent = makeParent(game.app, game.gen + 1);
    newParent.input = input;
    newParent.onStep = () => audio.sfx?.step(0.5);
    game.parent = newParent;
    game.baby = makeNewborn(game.app, game.gen + 1);
    atHome(game, 1, 'GenerationalTransfer', 1);
    audio.sfx.setAmbience('night');

    // The grandparent waits in a chair just past where the light stopped in chapter 1.
    const g = MARKS.grandparent;
    const chair = P.armchair(game.app.root, [g.pos[0], 0, g.pos[2]], g.yaw);
    game.extras.add(chair);
    // The grandparent's armchair takes the old rocking chair's corner: two chairs side by side crowd it.
    const rocker = stage.house.rocking;
    rocker.enabled = false;
    grandparent.input = null;
    grandparent.walkable = [];
    grandparent.obstacles = [];
    grandparent.place(g.pos, g.yaw);
    grandparent.driven = true;
    grandparent.armsBusy = true;
    grandparent.figure.sitPose(LOOK.interior.sit.armchair);
    // Both hands on the arms of the chair.
    const armrest = sx => () => {
        const [x, y, z] = LOOK.ending.armrest;
        return grandparent.figure.root.getWorldTransform().transformPoint(new Vec3(sx * x, y, z));
    };
    grandparent.figure.reachFor('left', armrest(1));
    grandparent.figure.reachFor('right', armrest(-1));
    grandparent.figure.lookTarget = () => newParent.headPosition();
    grandparent.figure.snap();
    game.extras.add(grandparent);
    game.grandparent = grandparent; // chapter 1, carried on from here, keeps them in frame

    stageOpening(game);
    camera.setCloseness(1, true); // chapter 1's dark, exactly
    light.snapRelationship(0, REVEAL.radiusFlicker);
    document.getElementById('fade').style.opacity = '0';

    // Chapter 1's opening, shot for shot, from the same code. Then the glow spreads further.
    const anchor = new Vec3(...MARKS.lightAnchor);
    await light.birthLightReveal(
        { anchor },
        {
            onPhase: phase => {
                revealMusic(game, 'birth')(phase);
                if (phase === 'done') {
                    // Ease out just enough to hold both pools of light in frame.
                    const mid = new Vec3().lerp(newParent.position, grandparent.position, 0.42);
                    mid.y = CHEST_HEIGHT * 0.8;
                    camera.rate = 0.7;
                    camera.frameOn(mid, 1.95);
                    audio.arrange('second', 4);
                    // As the glow reaches them, the new parent looks up from the baby to their own
                    // parent, who lifts a hand from the arm of the chair: still here.
                    clock.wait(1.4).then(() => {
                        // Half a turn toward them, baby and all; the head does the rest.
                        const d = grandparent.position.clone().sub(newParent.position);
                        const to = (Math.atan2(d.x, d.z) * 180) / Math.PI;
                        const dy = ((to - MARKS.parent.yaw + 540) % 360) - 180;
                        newParent.faceYaw(MARKS.parent.yaw + dy * 0.45);
                        newParent.figure.lookTarget = () => grandparent.headPosition();
                    });
                    // A slow, open hand toward them, low, as a newborn once reached for this parent.
                    clock.wait(1.9).then(() => {
                        grandparent.figure.rate = LOOK.ending.reachRate;
                        // A hand lifted forward off the chair arm, elbow soft: an offer, not a point.
                        grandparent.figure.reachFor('right', () => {
                            const to = newParent.position.clone().sub(grandparent.position);
                            to.y = 0;
                            to.normalize().mulScalar(LOOK.ending.reachOut).add(grandparent.position);
                            to.y = LOOK.ending.reachHeight;
                            return to;
                        });
                    });
                }
            },
            second: { pos: grandparent.position.clone(), radius: 1.5 }
        }
    );
    narrator.say('end_final', { delay: 1.2 });
    await clock.wait(3.5);

    // The title, on the left, with one option beneath it. The lullaby resolves warmer and fuller.
    // The family drifts to the right of the frame as it fades in, so the words never sit on them.
    {
        const aspect = game.app.graphicsDevice.width / Math.max(1, game.app.graphicsDevice.height);
        // The middle of the two of them sits a little right of centre, below the words.
        const shift = LOOK.ending.titleShift * 2 * camera.heightTarget * aspect;
        const focus = new Vec3().lerp(newParent.position, grandparent.position, 0.5);
        focus.y = CHEST_HEIGHT * 0.8;
        focus.sub(SCREEN_RIGHT.clone().mulScalar(shift));
        camera.rate = 1.4;
        camera.frameOn(focus);
        await clock.wait(1.4); // most of the drift happens before the words fade in
    }
    audio.music?.resolve();
    const end = document.getElementById('end');
    end.classList.add('show');
    {
        let chosen = false;
        const go = () => (chosen = true);
        const btn = document.getElementById('continue');
        btn.addEventListener('click', go);
        btn.focus({ preventScroll: true });
        // The hold button chooses it too, but only a fresh press: a hold carried over doesn't count.
        // Polled on the game clock, so it pauses with the game and steps with captures.
        input.enabled = true;
        newParent.canWalk = false;
        let up = false;
        await clock.every(() => {
            if (!input.holding) up = true;
            else if (up) chosen = true;
            return chosen;
        });
        btn.removeEventListener('click', go);
        btn.blur();
    }
    end.classList.remove('show');
    // The hand goes back to the arm of the chair, slowly; they stay watching.
    grandparent.figure.reachFor('right', armrest(-1));
    newParent.figure.lookTarget = null;
    newParent.faceYaw(MARKS.parent.yaw); // back to the baby, on the mark, as play carries on
    // The rocking chair stays away while the armchair has its corner; it comes back with the next
    // chapter (see afterNewborn in main.js).
    input.forceRelease();
    newParent.canWalk = true;
    camera.rate = 2.2;

    // Carry straight on, no cut: the new parent's chapter 1.
    game.gen += 1;
    loadPeople(game.app, personIds((game.gen + 2) % 4)); // the next child, in the background
    game.memory.reset();
    game.memory.gen = game.gen;
    narrator.reset();
    return { grandparent };
}

