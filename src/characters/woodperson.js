// The grown-ups carved from the player's own wooden figures (tools/people/wood.py): one body each
// for the men and the women, skinned to the same pivots as everyone else, dressed here in the
// honey wood of every figure with each person's clothes and hair stained into it.

import { Color } from 'playcanvas';
import { lathe, transform, carved, woodMat } from '../world/carve.js';
import { scarf } from './carvedperson.js';
import { LOOK } from '../look.js';

const mix = (a, b, k) => new Color(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k);

/**
 * Materials for each part of a wood figure, the pregnancy bump, the scarf. P: the pivots,
 * J: joints in game metres, info: the index entry, k: metres per figure unit.
 * meshes: the figure's mesh instances by part name. Returns the `person` fields the Figure reads.
 */
export function dressWood(app, o, P, J, info, k, meshes) {
    const L = LOOK.figure;
    const honey = L.wood;
    const H = o.height;
    const seed = [...(o.model ?? o.name ?? 'x')].reduce((a, c) => a + c.charCodeAt(0), 0);
    const top = o.top ?? new Color(0.6, 0.45, 0.35), bottom = o.bottom ?? new Color(0.35, 0.3, 0.3);
    const topM = woodMat(mix(honey, top, L.stain), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' });
    const mats = {
        skin: woodMat(mix(honey, o.skin ?? honey, L.skinTint), { tex: 'fine', gloss: L.skinGloss, spec: L.spec, key: 'figure-skin' }),
        top: topM,
        bottom: woodMat(mix(honey, bottom, L.stain), { tex: 'fine', gloss: L.clothGloss, spec: L.spec, key: 'figure-cloth' }),
        shoes: woodMat(L.shoe, { tex: 'fine', gloss: 0.3, spec: L.spec, key: 'figure-shoe' }),
        eyes: woodMat(L.woodEyes, { tex: 'fine', gloss: 0.5, spec: L.spec, key: 'figure-eyes' })
    };
    // The hair has its own material, so greying one person greys no one else.
    const hairColor = o.hair ?? new Color(0.3, 0.2, 0.12);
    const hairM = woodMat(mix(honey, hairColor, L.hairStain), { tex: 'fine', gloss: 0.08, spec: L.spec * 0.5, key: `figure-hair-${o.name}-${seed}` }).clone();
    hairM.update();
    mats.hair = hairM;
    for (const [name, list] of Object.entries(meshes)) {
        for (const mi of list) mi.material = mats[name] ?? mats.skin;
    }

    // The front of the body at a height above the chest pivot (chest space), from the baked samples.
    const fr = info.extra.front.map(([y, z]) => [y * k - J.chest.y, z * k - J.chest.z]);
    const front = y => {
        if (y <= fr[0][0]) return fr[0][1];
        for (let i = 1; i < fr.length; i++) {
            if (fr[i][0] >= y) return fr[i - 1][1] + (fr[i][1] - fr[i - 1][1]) * ((y - fr[i - 1][0]) / (fr[i][0] - fr[i - 1][0]));
        }
        return fr[fr.length - 1][1];
    };
    const ts = { texSize: L.texSize, grain: 'x', uvSeed: seed };

    // The bump: a dome on the lower belly, its base sunk into the top, grown from there.
    const B = L.woodBump;
    const by = J.hips.y - J.chest.y + B.y * H;
    const dome = lathe([[1, 0], [0.96, 0.3], [0.82, 0.6], [0.52, 0.86], [0, 1]].map(([r, y]) => [r * B.radius * H, y * B.depth * H]), { sides: 16, sz: 1.1, rough: 0.001, seed });
    transform(dome, { rotX: 90 });
    const bump = carved(P.chest, dome, topM, { name: 'bump', pos: [0, by, front(by) - B.sink * H], smooth: true, ...ts });
    bump.setLocalScale(0.001, 0.001, 0.001);
    bump.enabled = false;
    const setBump = w => {
        const s = Math.max(0.001, Math.min(1, w / B.full));
        bump.enabled = w > 0.01;
        bump.setLocalScale(s, s, s);
    };

    if (o.scarf) {
        const collarY = J.neck.y - J.chest.y - 0.005 * H;
        const put = (parent, g, m, name, extra = {}) => carved(parent, g, m, { name, ...ts, ...extra });
        scarf(P.chest, o, { put, H, neckR: L.woodNeck * H, collarY, front, seed });
    }

    return {
        carved: true, wood: true, info, k, mats: { hair: [hairM] }, meshes: { shoes: meshes.shoes ?? [] },
        tintHair: color => {
            hairM.diffuse.copy(mix(honey, color, L.hairStain));
            hairM.update();
        },
        morphs: { pregnant: [[{ setWeight: (_i, w) => setBump(w) }, 0]] },
        setAge: () => {},
        eyeY: info.extra['eye-left'][1] * k - J.head.y
    };
}
