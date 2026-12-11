// Helpers for building dioramas and characters from primitives.
// Placeholder geometry until the chosen low-poly kit (see ASSETS.md) is dropped in;
// the kit models replace these calls one prop at a time.

import { Entity, StandardMaterial, Color, Vec2 } from 'playcanvas';
import { texture } from './models.js';

const materialCache = new Map();

/**
 * A matte, slightly soft material. Painterly comes from the lighting, so materials stay simple:
 * a base colour, low gloss, and an optional faint emissive for things that glow (the candle flame).
 */
export function mat(color, { gloss = 0.25, emissive = null, emissiveIntensity = 1, opacity = 1 } = {}) {
    const key = `${color.toString()}|${gloss}|${emissive?.toString()}|${emissiveIntensity}|${opacity}`;
    if (materialCache.has(key)) return materialCache.get(key);
    const m = new StandardMaterial();
    m.diffuse = color.clone();
    m.useMetalness = true;
    m.metalness = 0;
    m.gloss = gloss;
    if (emissive) {
        m.emissive = emissive.clone();
        m.emissiveIntensity = emissiveIntensity;
    }
    if (opacity < 1) {
        m.opacity = opacity;
        m.blendType = 2; // BLEND_NORMAL
        m.depthWrite = false;
    }
    m.update();
    materialCache.set(key, m);
    return m;
}

/**
 * The same matte material with a painted detail texture multiplied over the colour, repeated
 * `tiling` times across each face. Falls back to the plain colour if the texture isn't there.
 */
export function texMat(color, name, tiling = [1, 1], { gloss = 0.2, offset = [0, 0] } = {}) {
    const tex = texture(name);
    if (!tex) return mat(color, { gloss });
    const key = `tex|${name}|${color.toString()}|${tiling.join(',')}|${offset.join(',')}|${gloss}`;
    if (materialCache.has(key)) return materialCache.get(key);
    const m = new StandardMaterial();
    m.diffuse = color.clone();
    m.diffuseMap = tex;
    m.diffuseMapTiling = new Vec2(tiling[0], tiling[1]);
    m.diffuseMapOffset = new Vec2(offset[0], offset[1]);
    m.useMetalness = true;
    m.metalness = 0;
    m.gloss = gloss;
    m.update();
    materialCache.set(key, m);
    return m;
}

/** Add a primitive child: type is box | sphere | cylinder | capsule | cone | plane. */
export function prim(parent, type, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color = new Color(1, 1, 1), material = null, shadows = true, name = type } = {}) {
    const e = new Entity(name);
    e.addComponent('render', {
        type,
        material: material ?? mat(color),
        castShadows: shadows,
        receiveShadows: true
    });
    e.setLocalPosition(...pos);
    e.setLocalEulerAngles(...rot);
    e.setLocalScale(...scale);
    parent.addChild(e);
    return e;
}

/** An empty transform node, used as a pivot (shoulders, hips, the baby's cradle). */
export function node(parent, name, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const e = new Entity(name);
    e.setLocalPosition(...pos);
    e.setLocalEulerAngles(...rot);
    parent.addChild(e);
    return e;
}

export const rgb = (r, g, b) => new Color(r / 255, g / 255, b / 255);
