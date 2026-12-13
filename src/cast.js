// The family, across generations. Each person keeps a signature colour and hair shape for life,
// so the adult is recognisable as the toddler, and the new parent at the end is your child.

import { Color } from 'playcanvas';
import { PALETTE, LOOK } from './look.js';
import { Actor } from './characters/actor.js';
import { Parent } from './parent.js';
import { createNewborn } from './characters/pegdoll.js';
import { hasPerson } from './characters/people.js';

// Generation 0 is the player's first parent; each child becomes the next generation's parent.
const PEOPLE = [
    { top: PALETTE.parentTop, bottom: new Color(0.3, 0.28, 0.32), hair: PALETTE.parentHair, hairStyle: 'updo', skin: PALETTE.skin[0], scarf: null, garment: 'cardigan' },
    { top: new Color(0.3, 0.55, 0.62), bottom: new Color(0.28, 0.3, 0.4), hair: PALETTE.childHair, hairStyle: 'tuft', skin: PALETTE.skin[1], scarf: PALETTE.childSignature, garment: 'jumper', stripe: new Color(0.92, 0.9, 0.84) },
    { top: new Color(0.86, 0.5, 0.42), bottom: new Color(0.35, 0.3, 0.3), hair: new Color(0.1, 0.08, 0.08), hairStyle: 'bob', skin: PALETTE.skin[2], scarf: new Color(0.5, 0.84, 0.7), garment: 'hoodie' },
    { top: new Color(0.55, 0.45, 0.72), bottom: new Color(0.3, 0.3, 0.34), hair: new Color(0.3, 0.18, 0.1), hairStyle: 'curls', skin: PALETTE.skin[3], scarf: new Color(0.95, 0.6, 0.7), garment: 'cardigan' }
];

export const person = gen => PEOPLE[gen % PEOPLE.length];

/**
 * Ages: height and head size. Age is never stated, only shown. Heights are the wooden people's
 * (LOOK.people.height); headScale shapes the peg-doll stand-in, used only if a figure's file
 * fails to load, so a stand-in is the same size as the person it stands in for.
 */
const H = LOOK.people.height;
export const AGES = {
    toddler: { height: H.toddler, headScale: 1.75 },
    small: { height: H.small, headScale: 1.5 },
    school: { height: H.school, headScale: 1.38 },
    bike: { height: H.bike, headScale: 1.3 },
    teen: { height: H.teen, headScale: 0.94 },
    adult: { height: H.adult, headScale: 0.86 }
};

export function makeParent(app, gen) {
    const p = person(gen);
    return new Parent(app, { ...p, name: `parent-${gen}`, model: `p${gen % PEOPLE.length}-adult`, height: LOOK.people.height.adult, headScale: AGES.adult.headScale });
}

export function makeChild(app, gen, age) {
    const p = person(gen + 1);
    const a = AGES[age];
    const model = `p${(gen + 1) % PEOPLE.length}-${age}`;
    const height = LOOK.people.height[age] ?? a.height;
    const actor = new Actor(app, { ...p, height, headScale: a.headScale, name: `child-${gen + 1}-${age}`, model });
    actor.speed = { toddler: 0.35, small: 0.8, school: 0.95, bike: 1, teen: 0.9, adult: 1.0 }[age];
    actor.age = age;
    return actor;
}

export function makeNewborn(app, gen) {
    const p = person(gen + 1);
    return createNewborn(app, { skin: p.skin, hair: p.hair, swaddle: p.scarf, model: `p${(gen + 1) % 4}-baby` });
}

/** A school friend at the gate (chapter 4): their own colours and skin. */
export function friend(i) {
    const tops = [new Color(0.82, 0.36, 0.32), new Color(0.36, 0.6, 0.38), new Color(0.6, 0.45, 0.75)];
    const hair = [PALETTE.parentHair, new Color(0.12, 0.09, 0.08), new Color(0.75, 0.55, 0.3)];
    return { model: `friend-${i}`, headScale: 1.35, top: tops[i], bottom: new Color(0.3, 0.32, 0.4), hair: hair[i], hairStyle: ['bob', 'curls', 'crop'][i], skin: PALETTE.skin[5 + i] };
}

/** The partner in the father variant of the hospital scene. */
export function makePartner(app) {
    return new Actor(app, { model: 'partner', height: LOOK.people.height.partner, top: LOOK.hospital.gown, bottom: new Color(0.62, 0.74, 0.8), hair: new Color(0.2, 0.13, 0.1), hairStyle: 'bun', skin: PALETTE.skin[4], garment: 'shirt', name: 'partner' });
}

/** The parent ages: greying hair, a slight stoop, a slower walk. */
export function ageParent(parent, chapter) {
    // The body itself: the young parent to chapter 3, the middle years from school to the day the
    // child leaves, old age at the hospital and after (LOOK.people.ages midlife, elder).
    const age = chapter >= 8 ? 'elder' : chapter >= 4 ? 'midlife' : 'adult';
    const model = parent.figure.parts.opts.model;
    const id = model?.replace(/-(adult|midlife|elder)$/, `-${age}`);
    if (id && id !== model && hasPerson(id)) parent.rebuild({ model: id, height: LOOK.people.height[age] });
    // Visible from chapter to chapter: a first grey in the school years, salt and pepper by the
    // teenage sofa, grey by the leaving, white at the hospital.
    const grey = [0, 0, 0, 0, 0.12, 0.25, 0.45, 0.65, 0.95][chapter] ?? 0;
    parent.figure.setGrey(grey);
    // A detailed parent also ages in the face and body (the bake's age morph).
    parent.figure.setAge([0, 0, 0, 0, 0.04, 0.1, 0.22, 0.45, 1][chapter] ?? 0);
    parent.stoop = chapter >= 8 ? 12 : chapter >= 7 ? 5 : chapter >= 6 ? 2 : 0;
    parent.figure.target.lean = parent.stoop;
    parent.speed = chapter >= 8 ? 0.62 : chapter >= 7 ? 0.95 : 1.05;
}
