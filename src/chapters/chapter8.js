// Chapter 8 (internal label: Another World Begins). Vulnerability, relief, continuity.
// The elderly parent enters a softly lit hospital room. Two variants share one interaction:
//   mother: their child is in labour, struggling, and reaches for the parent's hand;
//   father: their child is overwhelmed while their partner labours, and reaches for the parent's
//           hand while staying with their partner.
// The person giving birth is treated with dignity. Struggle and reassurance show through posture,
// grip and breathing; nothing graphic, never a skill challenge. Then the ending replays chapter 1.

import { Vec3 } from 'playcanvas';
import { Moment } from '../interaction.js';
import { HOSP } from '../world/hospital.js';
import { transition, setChild, frameBoth, lightBetween } from '../story.js';
import { ageParent, makePartner } from '../cast.js';

export async function chapter8(game) {
    const { parent, light, camera, clock, audio, interactions, stage, memory, narrator } = game;
    memory.hospitalVariant ??= Math.random() < 0.5 ? 'mother' : 'father';
    const variant = memory.hospitalVariant;
    let child, partner = null;
    let labouring; // whoever is giving birth

    const recline = (actor, x, z) => {
        actor.place([x, 0.52, z], 0);
        actor.driven = true;
        actor.figure.sitPose(0.1);
        actor.figure.target.pitch = -45;
        actor.figure.target.headTilt = -10;
        actor.figure.snap();
    };

    await transition(game, async () => {
        stage.show('hospital');
        stage.light('hospital', 0);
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
            recline(child, HOSP.bed.x, HOSP.bed.z - 0.25);
            labouring = child;
        } else {
            partner = makePartner(game.app);
            game.extras.add(partner);
            recline(partner, HOSP.bed.x, HOSP.bed.z - 0.25);
            labouring = partner;
            child.place([HOSP.chair.x, 0, HOSP.chair.z], -90);
            child.driven = true;
            child.figure.sitPose(0.42);
            child.armsBusy = partner.armsBusy = true;
            child.figure.reachFor('right', () => partner.handPosition('left'));
            partner.figure.reachFor('left', () => child.handPosition('right'));
            child.figure.target.lean = 14;
            child.figure.snap();
        }
        light.snapRelationship(0.45, 1.5);
        light.follow = lightBetween(game, 0.5);
        light.setAnchor(parent.position, true);
        camera.follow = frameBoth(game, 0.55);
        camera.snap(camera.follow(), 1.85);
        audio.arrange('hospital', 3);
        audio.sfx.setAmbience('hospital');
        narrator.enabled = false; // the narrator stays silent for the whole hospital scene
    });

    // They reach for the parent's hand.
    const near = camera.heightTarget;
    const reachSide = variant === 'mother' ? 'right' : 'left';
    child.armsBusy = true;
    const reachOut = () => child.figure.reachFor(reachSide, () => parent.headPosition().add(new Vec3(0, -0.45, 0)));
    reachOut();
    child.figure.lookTarget = () => parent.headPosition();

    let t = 0;
    let contractions = 0;
    let squeeze = 0; // 0..1, how hard they hold your hand right now
    // Your hand and theirs meet between you, as a finger and a small fist once did in chapter 1.
    // When a contraction comes they pull your hand in toward them.
    const meet = () => {
        const a = child.figure.parts.chest.getPosition().clone();
        const b = parent.figure.parts.chest.getPosition();
        const m = a.lerp(a, b, 0.5 - 0.08 * squeeze);
        m.y -= 0.16;
        // Beside the chair the parent stands between you and the pair: hold hands at their side, in view.
        if (variant === 'father') m.x += 0.16;
        return m;
    };
    const moment = new Moment({
        id: 'hospital-hand',
        range: 1.05,
        where: () => {
            const p = child.position.clone();
            return variant === 'mother' ? new Vec3(p.x - 0.65, 0, p.z + 0.1) : new Vec3(p.x, 0, p.z + 0.55);
        },
        hint: () => {
            const p = child.position.clone();
            return variant === 'mother' ? new Vec3(p.x - 0.75, 0, p.z + 0.1) : new Vec3(p.x, 0, p.z + 0.6);
        },
        hintSize: 0.7,
        lingerMax: 9,
        onSignal: reachOut,
        onHoldStart: () => {
            t = 0;
            parent.canWalk = false;
            parent.faceTo(child.position);
            parent.faceLocked = true;
            parent.armsBusy = true;
            parent.figure.target.lean = 18;
            parent.figure.reachFor('right', meet);
            child.figure.reachFor(reachSide, meet);
            light.gatherTarget = 1;
            camera.heightTarget = near * 0.9;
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
            // Contractions come in waves: posture curls, the grip tightens, breathing quickens.
            const cycle = 5.2;
            const phase = t % cycle;
            const c = phase < 2.4 ? Math.sin((Math.PI * phase) / 2.4) : 0;
            squeeze = c;
            contractions = Math.floor(t / cycle) + 1;
            labouring.figure.target.pitch = -45 + 18 * c;
            labouring.figure.target.headTilt = -10 + 22 * c;
            labouring.figure.target.bob = Math.sin(t * (2 + 3 * c)) * 0.01;
            if (variant === 'father') child.figure.target.lean = 14 + 10 * c;
            parent.figure.target.lean = 18 + 6 * c;
            audio.heartbeat(1 + 0.6 * c, c);
            if (c > 0.95 && !moment.squeezed) {
                moment.squeezed = true;
                light.pulse(1);
                game.input.rumble(0.45, 260);
            }
            if (c < 0.1) moment.squeezed = false;
            return contractions >= 3 && phase > 3.4;
        },
        onComplete: () => {
            squeeze = 0;
            labouring.figure.target.pitch = -45;
            labouring.figure.target.headTilt = -6;
            labouring.figure.target.bob = 0;
            audio.heartbeat(0.8, 0);
            // The wave passes. They turn their head to you, and stay holding on.
            child.figure.lookTarget = () => parent.headPosition();
        },
        onRelease: early => {
            light.gatherTarget = early ? 0 : 0.45;
            audio.stopHeartbeat();
            camera.heightTarget = near;
            parent.figure.target.lean = 10;
            squeeze = 0;
            if (early) {
                parent.figure.reachFor('right', null);
                parent.armsBusy = false;
                parent.faceLocked = false;
                parent.canWalk = true;
                parent.figure.target.lean = parent.stoop ?? 0;
                return;
            }
            // You ease your grip. They don't let go: your hand stays in theirs.
            game.input.rumble(0.15, 120);
        },
        memory: { key: 'hospital', value: true }
    });
    await interactions.run(moment);
    // A while longer, hand in hand, before the room goes dark.
    await clock.wait(4.5);
    narrator.enabled = true;
}
