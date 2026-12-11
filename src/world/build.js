// Helpers for building dioramas and characters from primitives.
// Placeholder geometry until the chosen low-poly kit (see ASSETS.md) is dropped in;
// the kit models replace these calls one prop at a time.

import { Entity, StandardMaterial, Color, Vec2, Texture, PIXELFORMAT_RGBA8, ADDRESS_CLAMP_TO_EDGE, SHADOW_PCF3_32F, LIGHTFALLOFF_INVERSESQUARED } from 'playcanvas';
import { LOOK } from '../look.js';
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

const cookies = new Map();

/**
 * A window-frame cookie: soft-edged panes on black, so a spot light through it paints the shape
 * of the window on the floor. `cols` x `rows` panes; `aspect` is width / height of the glass.
 */
function windowCookie(device, cols, rows, aspect) {
    const key = `${cols}x${rows}|${aspect}`;
    if (cookies.has(key)) return cookies.get(key);
    const size = 128;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, size, size);
    // The glass fills the middle of the cookie; the black margin keeps the patch rectangular
    // inside the round cone. Blur softens the edges like light through a real frame.
    const w = size * 0.62 * Math.min(1, aspect), h = size * 0.62 * Math.min(1, 1 / aspect);
    const x0 = (size - w) / 2, y0 = (size - h) / 2, bar = size * 0.035;
    g.filter = 'blur(2.5px)';
    g.fillStyle = '#fff';
    const pw = (w - bar * (cols - 1)) / cols, ph = (h - bar * (rows - 1)) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) g.fillRect(x0 + i * (pw + bar), y0 + j * (ph + bar), pw, ph);
    const tex = new Texture(device, { name: `window-cookie-${key}`, width: size, height: size, format: PIXELFORMAT_RGBA8, mipmaps: false, addressU: ADDRESS_CLAMP_TO_EDGE, addressV: ADDRESS_CLAMP_TO_EDGE });
    tex.setSource(c);
    cookies.set(key, tex);
    return tex;
}

/**
 * Daylight through a window: a shadowed spot just inside the glass, tilted down into the room,
 * with a window-frame cookie. Returns a setter for its colour (already scaled by intensity).
 */
export function windowLight(app, parent, { cols = 2, rows = 2, aspect = 1.25 } = {}) {
    const W = LOOK.light.window;
    const e = new Entity('window-light');
    e.addComponent('light', {
        type: 'spot',
        color: new Color(0, 0, 0),
        intensity: 1,
        range: W.range,
        innerConeAngle: W.angle * 0.8,
        outerConeAngle: W.angle,
        falloffMode: LIGHTFALLOFF_INVERSESQUARED,
        castShadows: true,
        shadowType: SHADOW_PCF3_32F,
        shadowResolution: W.shadowResolution,
        shadowBias: 0.2,
        normalOffsetBias: 0.05,
        cookie: windowCookie(app.graphicsDevice, cols, rows, aspect),
        cookieIntensity: 1,
        affectSpecularity: false
    });
    e.setLocalPosition(0, 0.25, 0.08);
    e.setLocalEulerAngles(W.tilt, 0, 0);
    parent.addChild(e);
    return col => {
        e.light.color = new Color(col[0], col[1], col[2]);
        e.light.enabled = col[0] + col[1] + col[2] > 0.001;
    };
}
