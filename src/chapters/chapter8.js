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
    const reachSide = variant === 'mother' ? 'right' : 'left';
    child.armsBusy = true;
    const reachOut = () => child.figure.reachFor(reachSide, () => parent.headPosition().add(new Vec3(0, -0.45, 0)));
    reachOut();
    child.figure.lookTarget = () => parent.headPosition();

    let t = 0;
    let contractions = 0;
    const handSpot = () => child.handPosition(reachSide);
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
        lingerMax: 0.1,
        onSignal: reachOut,
        onHoldStart: () => {
            t = 0;
            parent.canWalk = false;
            parent.faceTo(child.position);
            parent.armsBusy = true;
            parent.figure.target.lean = 18;
            parent.figure.reachFor('right', () => handSpot());
            child.figure.reachFor(reachSide, () => parent.handPosition('right'));
            light.gatherTarget = 1;
            audio.startHeartbeat(l => light.pulse(l));
        },
        onHold: dt => {
            t += dt;
            // Contractions come in waves: posture curls, the grip tightens, breathing quickens.
            const cycle = 5.2;
            const phase = t % cycle;
            const c = phase < 2.4 ? Math.sin((Math.PI * phase) / 2.4) : 0;
            contractions = Math.floor(t / cycle) + 1;
            labouring.figure.target.pitch = -45 + 18 * c;
            labouring.figure.target.headTilt = -10 + 22 * c;
            labouring.figure.target.bob = Math.sin(t * (2 + 3 * c)) * 0.01;
            if (variant === 'father') child.figure.target.lean = 14 + 10 * c;
            if (c > 0.95 && !moment.squeezed) {
                moment.squeezed = true;
                light.pulse(1);
                game.input.rumble(0.45, 260);
            }
            if (c < 0.1) moment.squeezed = false;
            return contractions >= 3 && phase > 3.4;
        },
        onComplete: () => {
            labouring.figure.target.pitch = -45;
            labouring.figure.target.headTilt = -6;
        },
        onRelease: () => {
            parent.figure.reachFor('right', null);
            light.gatherTarget = 0;
            audio.stopHeartbeat();
        },
        memory: { key: 'hospital', value: true }
    });
    await interactions.run(moment);
    narrator.enabled = true;
}
