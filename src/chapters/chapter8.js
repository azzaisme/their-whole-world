// Chapter 8 (internal label: Another World Begins). Vulnerability, relief, continuity.
// The elderly parent enters a softly lit hospital room. Two variants share one interaction:
//   mother: their child is in labour, struggling, and reaches for the parent's hand;
//   father: their child is overwhelmed while their partner labours, and reaches for the parent's
//           hand while staying with their partner.
// The person giving birth is treated with dignity. Struggle and reassurance show through posture,
// grip and breathing; nothing graphic, never a skill challenge. Then the ending replays chapter 1.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { HOSP, HOSPITAL_ORIGIN } from '../world/hospital.js';
import { prim } from '../world/build.js';
import { transition, setChild, frameBoth, lightBetween, clasp } from '../story.js';
import { ageParent, makePartner } from '../cast.js';
import { LOOK } from '../look.js';
import { bodyOf } from '../characters/people.js';
import { flags } from '../settings.js';
import * as P from '../world/props.js';

/** The round of the bump under their jumper, and bare feet under the duvet, for whoever is in labour. */
function dressForLabour(actor) {
    const parts = actor.figure.parts;
    const s = parts.scale;
    const torso = parts.chest.findByName('torso')?.render?.meshInstances?.[0]?.material;
    // A detailed person carries the bump in their own body (a baked morph, clothes and all).
    const grow = parts.person?.morphs.pregnant;
    const setBump = w => grow.forEach(([mi, i]) => mi.setWeight(i, w));
    // (Clearing the scene may remove the figure first: then there is nothing to reset.)
    const bump = grow ? { destroy: () => actor.figure.root.parent && setBump(0) } : prim(parts.hips, 'sphere', {
        name: 'bump',
        pos: [0, 0.15 * s, 0.085 * s],
        scale: [0.29 * s, 0.27 * s, 0.25 * s],
        material: torso,
        color: actor.figure.parts.opts?.top
    });
    // Their legs lie under the bed's duvet; under it they are barefoot, so the shoes go.
    const shoes = actor.figure.root.find(e => e.name === 'shoe' || e.name === 'sole' || e.name === 'turn-up');
    const showShoes = on => {
        for (const e of shoes) e.enabled = on;
        for (const mi of parts.person?.meshes.shoes ?? []) mi.visible = on;
        actor.figure.markDirty?.();
    };
    showShoes(false);
    if (grow) setBump(LOOK.hospital.bump);
    return {
        destroy: () => {
            bump.destroy();
            if (actor.figure.root.parent) showShoes(true); // unless the figure has already gone
        }
    };
}

export async function chapter8(game) {
    const { parent, light, camera, clock, audio, interactions, stage, memory, narrator } = game;
    memory.hospitalVariant ??= Math.random() < 0.5 ? 'mother' : 'father';
    // A grown child carved as a man is the father (his partner labours); as a woman, the mother.
    const body = bodyOf(`p${(game.gen + 1) % 4}-adult`);
    if (body && !flags.variant) memory.hospitalVariant = body === 'male' ? 'father' : 'mother';
    const variant = memory.hospitalVariant;
    const H = LOOK.hospital;
    let child, partner = null;
    let labouring; // whoever is giving birth

    const recline = (actor, x, z) => {
        actor.place([x, LOOK.hospital.mattress, z], 0);
        actor.driven = true;
        actor.figure.sitPose(0.1);
        actor.figure.target.pitch = -45;
        actor.figure.target.headTilt = -10;
        actor.figure.snap();
    };

    await transition(game, async () => {
        stage.show('hospital');
        stage.light('HospitalSoft', 0);
        parent.releaseBaby();
        parent.figure.standPose();
        parent.canWalk = true;
        parent.faceLocked = false;
        parent.speedScale = 1;
        parent.pull = null;
        parent.figure.lookTarget = null;
        parent.walkable = HOSP.walk;
        parent.obstacles = [];
        ageParent(parent, 8);
        parent.place([HOSP.enter.x, 0, HOSP.enter.z], 250);
        child = setChild(game, 'adult');
        if (variant === 'mother') {
            recline(child, HOSP.bed.x, HOSP.bed.z - LOOK.hospital.lieBack);
            labouring = child;
        } else {
            partner = makePartner(game.app);
            game.extras.add(partner);
            recline(partner, HOSP.bed.x, HOSP.bed.z - LOOK.hospital.lieBack);
            labouring = partner;
            // Beside the bed, by their partner's head, holding their hand with their left.
            child.place([HOSP.chair.x, 0, HOSP.chair.z], -90);
            child.driven = true;
            child.figure.sitPose(LOOK.interior.sit.stool); // thighs on the stool, not in it
            child.armsBusy = partner.armsBusy = true;
            child.figure.reachFor('left', () => partner.handPosition('left'));
            partner.figure.reachFor('left', () => child.handPosition('left'));
            child.figure.lookTarget = () => partner.headPosition();
            child.figure.target.lean = 14;
            child.figure.snap();
        }
        game.extras.add(dressForLabour(labouring));
        // What they took from home when they left, brought along tonight, on the bedside cabinet.
        const kept = game.memory.choices.keptObject;
        const k = [HOSPITAL_ORIGIN.x + H.keepsake[0], H.keepsake[1], HOSPITAL_ORIGIN.z + H.keepsake[2]];
        const root = game.app.root;
        const keepsake = kept === 'photo' ? P.photo(root, [k[0], k[1] + 0.105, k[2]], [0, 20, 0], P.COLORS.blue)
            : kept === 'toy' ? P.softToy(root, [k[0], k[1], k[2]], [0, 30, 0])
            : kept === 'drawing' ? P.drawing(root, [k[0], k[1] + 0.004, k[2]], [0, 15, 0], (game.memory.choices.crayonColours ?? ['yellow', 'blue']).map(c => P.COLORS[c]))
            : null;
        if (keepsake) game.extras.add(keepsake);
        // Already in a wave as the room fades in: curled forward, eyes shut.
        labouring.figure.target.lean = H.curl * H.waveStart;
        labouring.figure.target.headTilt = -10 + 26 * H.waveStart;
        labouring.figure.eyesClosedTarget = 1;
        labouring.figure.snap();
        light.snapRelationship(0.45, 1.5);
        light.follow = lightBetween(game, 0.5);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.55);
        camera.snap(camera.follow(), H.orthoHeight);
        audio.arrange('hospital', 3);
        audio.sfx.setAmbience('hospital');
        narrator.enabled = false; // the narrator stays silent for the whole hospital scene
    });

    // When you come in they are in the middle of a wave, breathing through it on their own,
    // eyes shut. Only as it lets go do they see you there; then they reach for you.
    {
        const lf = labouring.figure;
        const len = H.wave * H.alone;
        // Picked up near the top of the wave (sin = waveStart on the way up), not at its start.
        let w = (len * Math.asin(H.waveStart)) / Math.PI;
        if (variant === 'mother') child.figure.lookTarget = null;
        await clock.every(dt => {
            w += dt;
            const c = w < len ? Math.sin((Math.PI * w) / len) : 0;
            lf.target.lean = H.curl * c;
            lf.target.headTilt = -10 + 26 * c;
            lf.target.sway = Math.sin(w * 0.9) * 3 * c;
            lf.target.bob = Math.sin(w * (1.6 + 5 * c)) * (0.008 + 0.01 * c);
            lf.eyesClosedTarget = c > 0.25 ? 1 : 0;
            if (variant === 'father') child.figure.target.lean = 14 + 12 * c;
            return w > len + 1.4;
        });
        lf.target.lean = 0;
        lf.target.headTilt = -6;
        lf.target.sway = 0;
        lf.target.bob = 0;
        lf.eyesClosedTarget = 0;
        if (variant === 'father') child.figure.target.lean = 14;
        // They see you. A breath out.
        child.figure.lookTarget = () => parent.headPosition();
        await clock.wait(1.2);
    }

    // They reach for the parent's hand: the mother from the bed, the father over his shoulder.
    const near = camera.heightTarget;
    const reachSide = 'right';
    // Where the parent stands to hold it: at the bedside facing the camera, or by the window behind
    // the chair, so nothing stands between you and the two hands.
    const spot = variant === 'mother' ? HOSP.holdMother : HOSP.holdFather;
    child.armsBusy = true;
    // The father, on the stool with his back half to you, puts his hand up to his own shoulder for
    // yours: you rest your hand there and his closes over it (never an arm twisted behind his back).
    const arm = (figure, side) => figure.parts.arms[side].length;
    const shoulder = (figure, side) => figure.parts.arms[side].shoulder.getPosition();
    const onShoulder = () => shoulder(child.figure, reachSide).add(new Vec3(0, H.shoulderLift, 0));
    const reachOut = () => child.figure.reachFor(reachSide, variant === 'father' ? () => onShoulder().add(new Vec3(0, 0.05, 0)) : () => parent.headPosition().add(new Vec3(0, -0.45, 0)));
    reachOut();
    if (variant === 'mother') child.figure.lookTarget = () => parent.headPosition();

    let t = 0;
    let contractions = 0;
    let squeeze = 0; // 0..1, how hard they hold your hand right now
    let held = false;
    // Your hand and theirs meet between you, as a finger and a small fist once did in chapter 1:
    // both arms end at one point, so the hands touch whatever the two of them are doing.
    const meet = variant === 'father' ? onShoulder : () => clasp(shoulder(child.figure, reachSide), shoulder(parent.figure, 'right'), arm(child.figure, reachSide), arm(parent.figure, 'right'), 0.02 * squeeze);
    // Their hand over yours on the shoulder; at the bedside, your other hand over the top of theirs.
    const theirs = variant === 'father' ? () => onShoulder().add(new Vec3(0, 0.04, 0)) : meet;
    const cover = () => meet().add(new Vec3(0, 0.075, 0));

    const moment = new Moment({
        id: 'hospital-hand',
        range: 0.9,
        where: () => spot.clone(),
        hint: () => spot.clone(),
        hintSize: 0.6,
        lingerMax: 9,
        onSignal: () => {
            reachOut();
            if (variant === 'father') child.figure.lookTarget = () => parent.headPosition();
        },
        onHoldStart: () => {
            t = 0;
            held = true;
            parent.canWalk = false;
            parent.armsBusy = true;
            // A slow step to their side, so you are close enough to take the hand.
            parent.walkTo(spot, 0.45, 0.03).then(() => {
                if (!held) return;
                parent.velocity.set(0, 0, 0);
                parent.faceLocked = true;
                parent.faceTo(child.position);
            });
            parent.faceTo(child.position);
            parent.figure.target.lean = H.parentLean;
            parent.figure.reachFor('right', meet);
            parent.figure.lookTarget = () => child.headPosition();
            child.figure.reachFor(reachSide, theirs);
            child.figure.lookTarget = () => parent.headPosition();
            if (variant === 'mother') clock.wait(1.1).then(() => held && parent.figure.reachFor('left', cover));
            light.gatherTarget = 1;
            camera.heightTarget = H.orthoHeightHold;
            // The same touch as the night they were born: the same heartbeat, the same pulse in your hands.
            audio.startHeartbeat(level => {
                light.pulse(level);
                game.input.rumble(0.18 * level, 90);
            });
            audio.sfx.cloth();
            game.input.rumble(0.35, 140);
        },
        onHold: dt => {
            t += dt;
            // Contractions come in waves: they curl forward round the bump, eyes shut, breath quick
            // and shallow, and grip hard; between waves they sink back into the pillow and breathe slow.
            const cycle = H.contraction;
            const phase = t % cycle;
            const c = phase < H.wave ? Math.sin((Math.PI * phase) / H.wave) : 0;
            squeeze = c;
            contractions = Math.floor(t / cycle) + 1;
            const lf = labouring.figure;
            lf.target.lean = H.curl * c;
            lf.target.headTilt = -10 + 26 * c;
            lf.target.sway = Math.sin(t * 0.9) * 3 * c;
            lf.target.bob = Math.sin(t * (1.6 + 5 * c)) * (0.008 + 0.01 * c);
            lf.eyesClosedTarget = c > 0.35 ? 1 : 0;
            if (variant === 'father') {
                // He leans in to her through the wave, and looks back to you when it lets go.
                child.figure.target.lean = 14 + 12 * c;
                child.figure.lookTarget = c > 0.3 ? () => partner.headPosition() : () => parent.headPosition();
            }
            parent.figure.target.lean = H.parentLean + 8 * c;
            parent.figure.target.headTilt = 8 * c;
            audio.heartbeat(1 + 0.6 * c, c);
            if (c > 0.95 && !moment.squeezed) {
                moment.squeezed = true;
                light.pulse(1);
                game.input.rumble(0.45, 260);
            }
            if (c < 0.1) moment.squeezed = false;
            return contractions >= 3 && phase > H.wave + 1;
        },
        onComplete: () => {
            squeeze = 0;
            const lf = labouring.figure;
            lf.target.lean = 0;
            lf.target.headTilt = -6;
            lf.target.sway = 0;
            lf.target.bob = 0;
            lf.eyesClosedTarget = 0;
            parent.figure.target.headTilt = 6;
            audio.heartbeat(0.8, 0);
            // The wave passes. They turn their head to you, and stay holding on.
            child.figure.lookTarget = () => parent.headPosition();
            if (variant === 'father') child.figure.target.lean = 16;
        },
        onRelease: early => {
            held = false;
            light.gatherTarget = early ? 0 : 0.45;
            audio.stopHeartbeat();
            camera.heightTarget = near;
            parent.figure.target.lean = 10;
            parent.figure.target.headTilt = 0;
            parent.figure.reachFor('left', null);
            parent.figure.armsDown();
            squeeze = 0;
            const lf = labouring.figure;
            lf.target.lean = 0;
            lf.target.sway = 0;
            lf.target.bob = 0;
            lf.eyesClosedTarget = 0;
            if (early) {
                parent.figure.reachFor('right', null);
                parent.armsBusy = false;
                parent.faceLocked = false;
                parent.canWalk = true;
                parent.figure.lookTarget = null;
                parent.figure.target.lean = parent.stoop ?? 0;
                return;
            }
            // You ease your grip. They don't let go: your hand stays in theirs.
            parent.figure.reachFor('right', meet);
            game.input.rumble(0.15, 120);
        },
        memory: { key: 'hospital', value: true }
    });
    await interactions.run(moment);
    // A while longer, hand in hand, before the room goes dark.
    await clock.wait(4.5);
    narrator.enabled = true;
}
