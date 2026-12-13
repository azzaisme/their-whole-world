// Chapter 3 (internal label: The Little Things). Enjoyment, family chaos.
// The home and garden open up. Stack a few blocks; the child gleefully knocks them over.
// One messy beat: a mural on the nursery wall. Then pick crayon colours for a drawing together,
// which goes on the fridge. Later they build a tower of their own.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { SPOTS } from '../world/house.js';
import * as P from '../world/props.js';
import { transition, setChild, atHome, frameBoth, lightBetween, until, dist, arc, clap, bounce } from '../story.js';
import { rand, damp } from '../util.js';
import { LOOK } from '../look.js';

const TOWER = new Vec3(0.2, 0, 0.75);
// Across the tower from each other, side by side on screen: the child to the right with the
// block pile between them and the tower, the parent to the left.
const CHILD_SEAT = new Vec3(TOWER.x + 0.45, 0, TOWER.z - 0.5);
const PARENT_SEAT = new Vec3(TOWER.x - 0.36, 0, TOWER.z + 0.36);
const BLOCK = 0.12;
// The tower of their own, on the living-room rug near the table where you were.
const OWN = new Vec3(5.4, 0, 0.5);
const OWN_SEAT = new Vec3(OWN.x + 0.4, 0, OWN.z - 0.42);
const BLOCK_COLORS = [P.COLORS.red, P.COLORS.blue, P.COLORS.yellow, P.COLORS.green, P.COLORS.red, P.COLORS.blue];

export async function chapter3(game) {
    const { parent, light, camera, clock, narrator, audio, interactions, stage, memory } = game;
    const house = stage.house;
    let child;
    let blocks = [];
    let paper, crayons = [];

    await transition(game, async () => {
        atHome(game, 3, 'HomeSoftDay', 3);
        parent.place([2.0, 0, 1.4], 250);
        child = setChild(game, 'small');
        child.place([CHILD_SEAT.x, 0, CHILD_SEAT.z], (Math.atan2(TOWER.x - CHILD_SEAT.x, TOWER.z - CHILD_SEAT.z) * 180) / Math.PI);
        child.figure.sitPose(0.08);
        child.figure.snap();
        // The block pile on the rug.
        for (const c of [...house.blockPile.children]) c.destroy();
        blocks = BLOCK_COLORS.map((c, i) => P.block(house.blockPile, [((i % 3) - 1) * 0.15, BLOCK / 2, Math.floor(i / 3) * 0.15], c, BLOCK));
        blocks.forEach(b => b.setLocalEulerAngles(0, i2r(b), 0));
        light.snapRelationship(0.6, 1.7);
        light.follow = lightBetween(game);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.45);
        camera.snap(camera.follow(), 2.3);
        audio.arrange('play', 3);
    });
    narrator.say('c3_open', { delay: 1.2 });

    // --- The tower ---
    child.figure.lookTarget = () => parent.headPosition();
    child.armsBusy = true;
    child.figure.setArm('right', -150, 10); // holding up a block: come and play
    let placed = 0;
    let tick = 0;
    let seated = false;
    const tower = new Moment({
        id: 'tower',
        range: 1.0,
        where: () => TOWER,
        hint: () => TOWER,
        lingerMax: 2.5,
        onSignal: () => {
            child.figure.setArm('right', -150, 10);
        },
        onHoldStart: () => {
            // Line up first: across the tower from them, then down onto the rug.
            parent.canWalk = false;
            seated = false;
            parent.walkTo(PARENT_SEAT, 0.8).then(() => {
                if (tower.state !== 'holding') return;
                parent.faceTo(TOWER);
                parent.figure.sitPose(0.1);
                parent.armsBusy = true;
                audio.sfx.cloth(0.6);
                seated = true;
                tick = 0.3;
            });
            child.figure.armsDown();
            child.figure.lookTarget = () => TOWER.clone().add(new Vec3(0, placed * BLOCK, 0));
            light.gatherTarget = 0.6;
        },
        onHold: dt => {
            if (!seated) return false;
            tick += dt;
            // Turns: you place one, then they copy you and place the next, a little crooked.
            const theirs = placed % 2 === 1;
            if (tick >= (theirs ? 1.35 : 1.15) && placed < 5) {
                tick = 0;
                const b = blocks[placed];
                const level = placed;
                const to = TOWER.clone().add(new Vec3(theirs ? rand(-0.012, 0.012) : 0, BLOCK / 2 + level * BLOCK, theirs ? rand(-0.012, 0.012) : 0));
                b.reparent(game.app.root);
                const who = theirs ? child : parent;
                (theirs ? parent : child).figure.reachFor('right', null);
                if (theirs) {
                    parent.figure.armsDown();
                    child.figure.lookTarget = () => b.getPosition().clone();
                } else child.figure.lookTarget = () => TOWER.clone().add(new Vec3(0, level * BLOCK, 0));
                // The hand goes to the block first, then carries it: it stays on the block all the way.
                who.figure.reachFor('right', () => b.getPosition().clone().add(new Vec3(0, BLOCK * 0.5, 0)));
                clock.wait(0.4).then(() => {
                    who.figure.reachFor('right', () => b.getPosition().clone().add(new Vec3(0, BLOCK * 0.5, 0)), { tight: true });
                    return arc(game, b, to, theirs ? 0.6 : 0.5, theirs ? 0.16 : 0.2);
                }).then(() => {
                    audio.sfx.clack(theirs ? 0.6 : 0.7, 1 + level * 0.05);
                    b.setEulerAngles(0, theirs ? rand(-22, 22) : rand(-8, 8), 0);
                    who.figure.reachFor('right', null);
                    if (theirs) {
                        // So proud of that one. A bounce, and a look up at you.
                        child.figure.armsDown();
                        bounce(game, child, 1);
                        audio.sfx.giggle(1.3, 0.35);
                        child.figure.lookTarget = () => parent.headPosition();
                    }
                });
                placed++;
            }
            return placed >= 5 && tick > 0.6;
        },
        onRelease: () => {
            parent.stop();
            seated = false;
            parent.canWalk = true;
            parent.figure.standPose();
            parent.figure.reachFor('right', null);
            parent.figure.armsDown();
            parent.armsBusy = false;
            light.gatherTarget = 0;
        },
        memory: { key: 'tower', value: true }
    });
    await interactions.run(tower);

    // Gleeful destruction.
    child.figure.lookTarget = () => TOWER.clone().add(new Vec3(0, 0.3, 0));
    await clock.wait(0.5);
    child.figure.setArm('right', -80, 50);
    await clock.wait(0.2);
    child.figure.setArm('right', -80, -40);
    audio.sfx.clatter(6);
    for (let i = 0; i < 5; i++) {
        const b = blocks[i];
        const a = rand(0, Math.PI * 2), r = rand(0.3, 0.7);
        arc(game, b, TOWER.clone().add(new Vec3(Math.cos(a) * r, BLOCK / 2, Math.sin(a) * r)), rand(0.4, 0.7), rand(0.15, 0.35), rand(90, 300));
    }
    await clock.wait(0.4);
    audio.sfx.giggle(1.2);
    child.figure.armsDown();
    clap(game, child, 4);
    bounce(game, child, 3);
    narrator.say('c3_tower', { delay: 1.0 });
    await clock.wait(2.5);

    // --- The messy beat: a mural ---
    child.figure.standPose();
    child.figure.lookTarget = null;
    child.armsBusy = false;
    await clock.wait(0.6);
    // To the left of the mural, so their body never covers it: they reach across to draw.
    const wallSpot = new Vec3(SPOTS.scribbleWall.x - 0.32, 0, SPOTS.scribbleWall.z + 0.24);
    await child.walkTo(wallSpot, 0.95);
    child.faceYaw(180);
    child.armsBusy = true;
    const scribble = house.root.findByName('scribble');
    // The frame leans toward the wall while they draw, so you see the mural happen.
    camera.follow = frameBoth(game, 0.8);
    const strokes = scribble ? scribble.children : [];
    for (const st of strokes) st.enabled = false;
    if (scribble) scribble.enabled = true;
    const steps = 9;
    for (let i = 0; i < steps; i++) {
        // The hand goes to the wall where the next stroke lands, scrubbing back and forth.
        const k = Math.min(strokes.length - 1, Math.floor((i * strokes.length) / steps));
        const at = strokes[k]?.getPosition().clone().add(new Vec3(0, 0, 0.05));
        if (at) child.figure.reachFor('right', () => at);
        audio.sfx.scribble();
        await clock.wait(0.32);
        const upto = Math.ceil(((i + 1) * strokes.length) / steps);
        for (let j = 0; j < upto; j++) strokes[j].enabled = true;
    }
    child.figure.reachFor('right', null);
    memory.record('scribble');
    child.figure.armsDown();
    child.figure.lookTarget = () => parent.headPosition();
    audio.sfx.giggle(1.2, 0.7);
    narrator.say('c3_wall', { delay: 0.5 });
    await until(game, () => dist(parent.position, child.position) < 1.6, 7);
    camera.follow = frameBoth(game, 0.45);

    // --- The drawing at the table ---
    child.armsBusy = false;
    await child.walkTo(SPOTS.tableChairChild.clone().add(new Vec3(0, 0, -0.05)), 0.8);
    child.faceYaw(0);
    child.figure.sitPose(LOOK.interior.sit.chair);
    // On the dining table (sized to the people): the paper in front of them, crayons along the near edge.
    const top = LOOK.interior.top.table;
    paper = P.drawing(game.app.root, [6.9, top + 0.002, -0.64], [0, 0, 0], []);
    paper.setLocalScale(0.75, 1, 0.75);
    const crayonSpots = [[6.7, -0.42], [6.83, -0.37], [6.97, -0.37], [7.1, -0.42]];
    const names = ['red', 'blue', 'yellow', 'green'];
    crayons = crayonSpots.map(([x, z], i) => {
        const c = P.crayon(game.app.root, [x, top + 0.013, z], P.COLORS[names[i]]);
        c.colorName = names[i];
        return c;
    });
    const chosen = [];
    const nearestCrayon = () => {
        let best = null, bd = 9;
        for (const c of crayons) {
            if (c.taken) continue;
            const d = dist(parent.position, c.getPosition());
            if (d < bd) {
                bd = d;
                best = c;
            }
        }
        return best;
    };
    child.figure.lookTarget = () => parent.headPosition();
    for (let pick = 0; pick < 2; pick++) {
        let crayon = null;
        let t = 0;
        const m = new Moment({
            id: `crayon-${pick}`,
            range: 0.95,
            where: () => {
                const c = nearestCrayon();
                return c ? front(c.getPosition()) : null;
            },
            hint: () => front(nearestCrayon()?.getPosition() ?? new Vec3(6.9, 0, -0.3)),
            hintSize: 0.5,
            lingerMax: 1.5,
            onHoldStart: () => {
                crayon = nearestCrayon();
                crayon.taken = true;
                t = 0;
                parent.armsBusy = true;
                parent.faceTo(crayon.getPosition());
                parent.figure.reachFor('right', () => crayon.getPosition().clone());
            },
            onHold: dt => {
                t += dt;
                if (t > 0.45 && !crayon.given) {
                    crayon.given = true;
                    parent.figure.reachFor('right', () => child.handPosition('right'));
                    arc(game, crayon, child.handPosition('right'), 0.4, 0.1).then(() => {
                        crayon.reparent(child.figure.parts.arms.right.hand);
                        crayon.setLocalPosition(0, -0.03, 0.03);
                    });
                    child.figure.lookTarget = () => paper.getPosition();
                }
                if (t > 0.9 && !crayon.drawn) {
                    crayon.drawn = true;
                    chosen.push(crayon.colorName);
                    paper.setColors(chosen.map(n => P.COLORS[n]));
                    audio.sfx.scribble();
                    child.armsBusy = true;
                    child.figure.setArm('right', -75, 15);
                }
                return t > 1.4;
            },
            onRelease: early => {
                parent.figure.reachFor('right', null);
                parent.figure.armsDown();
                parent.armsBusy = false;
                if (early && crayon && !crayon.drawn) {
                    // Put back: nothing lost.
                    crayon.taken = false;
                    crayon.given = false;
                }
            }
        });
        await interactions.run(m);
        child.figure.armsDown();
        child.armsBusy = false;
        crayon?.destroy();
        crayons = crayons.filter(c => c !== crayon);
    }
    memory.record('crayonColours', chosen);
    for (const c of crayons) c.destroy();

    // Up on the fridge, in the colours picked.
    child.figure.standPose();
    paper.reparent(child.figure.parts.arms.right.hand);
    paper.setLocalPosition(0, -0.05, 0.05);
    paper.setLocalEulerAngles(90, 0, 0);
    child.armsBusy = true;
    child.figure.setArm('right', -110, -10);
    await child.walkTo(SPOTS.fridge.clone().add(new Vec3(-0.08, 0, 0.3)), 0.8);
    child.faceYaw(180);
    child.figure.setArm('right', -160, 0);
    await clock.wait(0.6);
    paper.destroy();
    house.setFridgeDrawing(chosen.map(n => P.COLORS[n]));
    child.figure.armsDown();
    child.armsBusy = false;
    clap(game, child, 3);
    narrator.say('c3_fridge', { delay: 0.6 });
    await clock.wait(2.5);

    // Later: a tower of their own, built alone on the living-room rug while you watch.
    // A short dip to dark says time has passed; it also brings the blocks through from the nursery.
    child.figure.lookTarget = null;
    await transition(game, async () => {
        child.figure.sitPose(0.08);
        child.place([OWN_SEAT.x, 0, OWN_SEAT.z], (Math.atan2(OWN.x - OWN_SEAT.x, OWN.z - OWN_SEAT.z) * 180) / Math.PI);
        child.figure.snap();
        blocks.forEach((b, i) => {
            b.reparent(game.app.root);
            b.setPosition(OWN_SEAT.x + 0.28 + (i % 2) * 0.14, BLOCK / 2, OWN_SEAT.z - 0.12 + Math.floor(i / 2) * 0.15);
            b.setEulerAngles(0, i * 23, 0);
        });
        camera.snap(camera.follow(), camera.height);
    }, { out: 0.8, inn: 1.0 });
    child.armsBusy = true;
    const own = OWN;
    for (let i = 0; i < 4; i++) {
        const b = blocks[i];
        child.figure.reachFor('right', () => b.getPosition().clone());
        await clock.wait(0.35);
        await arc(game, b, own.clone().add(new Vec3(0, BLOCK / 2 + i * BLOCK, 0)), 0.45, 0.2);
        b.setEulerAngles(0, rand(-6, 6), 0);
        audio.sfx.clack(0.6, 1.1);
        await clock.wait(0.5);
    }
    child.figure.reachFor('right', null);
    child.figure.armsDown();
    clap(game, child, 3);
    // Look what I did. They look round to find you and wait for you to come and see (not forever),
    // then hold the last block up to show you.
    child.figure.lookTarget = () => parent.headPosition();
    await until(game, () => dist(parent.position, child.position) < 2.2, 8);
    await clock.wait(0.6);
    const show = blocks[4];
    child.figure.reachFor('right', () => show.getPosition().clone());
    await clock.wait(0.35);
    show.reparent(child.figure.parts.arms.right.hand);
    show.setLocalPosition(0, -0.04, 0.03);
    child.figure.reachFor('right', null);
    child.figure.setArm('right', LOOK.people.waveRaise, 10);
    bounce(game, child, 2);
    await clock.wait(3);
    // The block goes on top: the tower is finished.
    show.reparent(game.app.root);
    child.figure.reachFor('right', () => own.clone().add(new Vec3(0, BLOCK * 4.5, 0)));
    await clock.wait(0.5);
    show.setPosition(own.x, BLOCK / 2 + 4 * BLOCK, own.z);
    show.setEulerAngles(0, rand(-8, 8), 0);
    audio.sfx.clack(0.5, 1.2);
    child.figure.reachFor('right', null);
    child.figure.armsDown();
    child.armsBusy = false;

    await nap(game, child);
    for (const b of blocks) b.destroy();
}

// Worn out: a heavy head, a slow climb onto the sofa. You sit with them and they fall asleep
// against you, the way they once did in your arms, and the way, years on, they will lean again.
async function nap(game, child) {
    const { parent, light, camera, clock, narrator, audio, interactions } = game;
    const N = LOOK.nap;
    await clock.wait(1.2);
    child.figure.lookTarget = null;
    child.figure.target.headTilt = 20;
    child.figure.eyesClosedTarget = 0.35;
    await clock.wait(1.6);
    child.figure.standPose();
    child.figure.target.headTilt = 16;
    await clock.wait(0.8);
    const sofa = SPOTS.sofaSeatRight.clone();
    // Out from the table first, so the walk is in the open and not behind the dining chairs.
    if (child.position.x > sofa.x + 0.3) await Promise.race([child.walkTo(new Vec3(child.position.x - 0.2, 0, Math.max(child.position.z, N.clear)), 0.42), clock.wait(3)]);
    await child.walkTo(sofa.clone().add(new Vec3(0, 0, 0.55)), 0.42);
    child.faceYaw(0);
    await clock.wait(0.4);
    child.driven = true;
    child.velocity.set(0, 0, 0);
    child.position.copy(sofa);
    child.yaw = child.yawTarget = 0;
    child.figure.sitPose(N.seatHeight, { legsOut: 1 });
    child.figure.target.headTilt = N.headTilt;
    child.figure.eyesClosedTarget = 0.4;
    audio.sfx.cloth(0.6);
    // A look for you: come and sit.
    child.figure.lookTarget = () => parent.headPosition();

    const seat = SPOTS.sofaSeatLeft.clone();
    const wide = camera.heightTarget;
    let seated = false, quiet = 0, leaning = false, asleep = false;
    let breath = 0;
    const closer = dt => {
        if (leaning) child.position.x = damp(child.position.x, seat.x + N.close, 1.6, dt);
        // Slow, deep breaths once their eyes close: the only thing that moves.
        breath += dt;
        const deep = Math.max(0, child.figure.eyesClosed - 0.5) * 2;
        child.figure.target.bob = N.breath * Math.sin(breath * N.breathRate) * deep;
    };
    const upright = () => {
        child.figure.target.sway = 0;
        child.figure.target.headRoll = 0;
        child.figure.target.headTurn = 0;
        child.figure.target.headTilt = N.headTilt;
        child.figure.eyesClosedTarget = 0.4;
        child.figure.lookTarget = () => parent.headPosition();
    };
    // Your arm round them, low behind their back: the hand on their far side, below the head that
    // rests on you, so the arm never crosses their face.
    const shoulder = () => child.figure.parts.chest.getPosition().clone().add(new Vec3(...N.hand));
    const moment = new Moment({
        id: 'nap',
        range: 1.25,
        where: () => seat,
        hint: () => seat.clone().add(new Vec3(0, 0, 0.5)),
        hintSize: 0.7,
        lingerMax: N.wait,
        onHoldStart: () => {
            quiet = 0;
            parent.canWalk = false;
            parent.walkTo(seat.clone().add(new Vec3(0, 0, 0.7)), 0.7).then(() => {
                if (moment.state !== 'holding') return;
                parent.driven = true;
                parent.velocity.set(0, 0, 0);
                parent.faceLocked = true;
                parent.position.copy(seat);
                parent.yaw = parent.yawTarget = 0;
                parent.figure.sitPose(LOOK.interior.sit.sofa);
                audio.sfx.cloth(0.7);
                seated = true;
                camera.heightTarget = LOOK.camera.orthoHeightTight;
            });
        },
        onHold: dt => {
            if (!seated) return false;
            closer(dt);
            const was = quiet;
            quiet += dt;
            const at = t => quiet >= t && was < t;
            if (at(0.8)) child.figure.lookTarget = null;
            if (at(1.4)) {
                // They tip over onto your side, the way small children do: all at once.
                leaning = true;
                child.figure.target.sway = N.sway;
                child.figure.target.headRoll = N.headRoll;
                // Cheek on your arm, face turned out to the room, so you can see them go.
                child.figure.target.headTurn = N.faceTurn;
                child.figure.target.headTilt = N.sleepTilt; // face up, not to the floor
                child.figure.eyesClosedTarget = N.droop;
                audio.sfx.cloth(0.5);
            }
            if (at(2.4)) {
                parent.armsBusy = true;
                parent.figure.reachFor('left', shoulder);
                parent.figure.target.headRoll = N.parentRoll;
                parent.figure.target.headTilt = N.parentTilt; // looking down at them
                parent.figure.lookTarget = () => child.headPosition();
                light.gatherTarget = 1;
                game.input.rumble(0.25, 120);
            }
            if (at(3.4)) child.figure.eyesClosedTarget = 0.85;
            return quiet > N.quiet;
        },
        onComplete: () => {
            asleep = true;
            child.figure.eyesClosedTarget = 1;
            child.figure.target.headTilt = N.sleepTilt + 4;
            audio.arrange('birth', 6);
            narrator.say('c3_nap', { delay: 1.5, patience: 12 });
        },
        onLinger: dt => closer(dt),
        onRelease: early => {
            light.gatherTarget = 0;
            if (early) {
                parent.figure.reachFor('left', null);
                parent.armsBusy = false;
                parent.driven = false;
                parent.canWalk = true;
                parent.figure.standPose();
                parent.figure.target.headRoll = 0;
                parent.figure.target.headTilt = 0;
                parent.figure.lookTarget = null;
                if (seated) parent.position.add(new Vec3(0, 0, 0.7));
                parent.faceLocked = false;
                parent.stop();
                seated = false;
                leaning = false;
                camera.heightTarget = wide;
                upright();
                return;
            }
            // Asleep. Your arm stays where it is.
            const at = parent.handPosition('left');
            parent.figure.reachFor('left', () => at);
        },
        memory: { key: 'nap', value: true }
    });
    await interactions.run(moment);
    const breathe = dt => closer(dt);
    game.tickers.add(breathe);
    // A while longer like this, before the evening carries on without either of you.
    await Promise.race([narrator.queue, clock.wait(8)]);
    await clock.wait(asleep ? 3 : 2);
    game.tickers.delete(breathe);
    child.figure.target.bob = 0;
    audio.arrange('quiet', 6);
    light.gatherTarget = 0;
}

const floor = p => new Vec3(p.x, 0, p.z);
// Where you stand to pick up a crayon: in front of the table, opposite the child.
const front = p => new Vec3(p.x, 0, -0.1); // in front of the table, near enough to reach across
const i2r = b => (b.getLocalPosition().x * 300) % 40;
