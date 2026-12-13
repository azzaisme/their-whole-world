// Helpers for building dioramas and characters from primitives.
// Placeholder geometry until the chosen low-poly kit (see ASSETS.md) is dropped in;
// the kit models replace these calls one prop at a time.

import { Entity, StandardMaterial, BLEND_NONE, Color, Texture, Mesh, SphereGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry, PIXELFORMAT_RGBA8, ADDRESS_CLAMP_TO_EDGE, SHADOW_PCF3_32F, SHADOWUPDATE_THISFRAME, LIGHTFALLOFF_INVERSESQUARED } from 'playcanvas';
import { LOOK } from '../look.js';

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

const denseMeshes = new Map();
export function denseMesh(device, type) {
    const G = LOOK.geometry.prim;
    if (denseMeshes.has(type)) return denseMeshes.get(type);
    const geo = {
        sphere: () => new SphereGeometry({ radius: 0.5, latitudeBands: G.sphere[0], longitudeBands: G.sphere[1] }),
        cylinder: () => new CylinderGeometry({ radius: 0.5, height: 1, capSegments: G.cylinder }),
        cone: () => new ConeGeometry({ baseRadius: 0.5, peakRadius: 0, height: 1, capSegments: G.cone }),
        capsule: () => new CapsuleGeometry({ radius: 0.5, height: 2, sides: G.capsule })
    }[type];
    const m = geo ? Mesh.fromGeometry(device, geo()) : null;
    m?.incRefCount(); // shared: never freed with one prop
    denseMeshes.set(type, m);
    return m;
}

/** Add a primitive child: type is box | sphere | cylinder | capsule | cone | plane. */
export function prim(parent, type, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color = new Color(1, 1, 1), material = null, shadows = 'auto', name = type } = {}) {
    const e = new Entity(name);
    // Shadow casting costs a draw in every shadow pass (six for each lamp). Small pieces (a
    // button, an eye, a book spine) cast nothing you could see, so by default only parts at least
    // LOOK.shadowMinSize across cast. Pass shadows: true or false to decide explicitly.
    const casts = shadows === 'auto' ? Math.max(...scale.map(Math.abs)) * worldScale(parent) >= LOOK.shadowMinSize : !!shadows;
    e.addComponent('render', {
        type,
        material: material ?? mat(color),
        castShadows: casts,
        receiveShadows: true
    });
    // The engine's own primitives are coarse (a 16-band sphere, a 20-sided cylinder): swap in the
    // shared dense ones, same size and UV layout (LOOK.geometry.prim).
    const dense = denseMesh(e.render.system.app.graphicsDevice, type);
    if (dense) e.render.meshInstances[0].mesh = dense;
    e.setLocalPosition(...pos);
    e.setLocalEulerAngles(...rot);
    e.setLocalScale(...scale);
    parent.addChild(e);
    return e;
}

/**
 * Merge a set's still scenery into static batches, one draw per material per cell instead of one
 * per piece (in every shadow pass too). Anything a chapter moves, grows, swaps or animates is
 * listed in `keepOut` and stays a separate draw, as does anything see-through. Turning a batched
 * piece on or off (eras, showing a set) rebuilds its batch, which happens behind the fades.
 */
export function batchStatics(app, name, root, keepOut = []) {
    const group = app.batcher.addGroup(name, false, LOOK.batchCell);
    const skip = new Set(keepOut.filter(Boolean).map(e => (e instanceof Entity ? e : e.root))); // figures carry .root
    let n = 0;
    const walk = e => {
        if (skip.has(e)) return;
        const r = e.render;
        if (e.tags.has('nobatch')) return void e.children.forEach(walk);
        if (r && r.meshInstances?.length && r.meshInstances.every(mi => mi.material && mi.material.blendType === BLEND_NONE)) {
            r.batchGroupId = group.id;
            n++;
        }
        for (const c of e.children) walk(c);
    };
    walk(root);
    return n;
}

/** The largest world scale of a node (parents can scale their children: the figures do). */
function worldScale(parent) {
    const s = parent.getWorldTransform().getScale();
    return Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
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
    e.tags.add('static-shadow');
    e.addComponent('light', {
        type: 'spot',
        color: new Color(0, 0, 0),
        intensity: 1,
        range: W.range,
        innerConeAngle: W.angle * 0.8,
        outerConeAngle: W.angle,
        falloffMode: LIGHTFALLOFF_INVERSESQUARED,
        castShadows: true,
        // The window never moves: its shadow is drawn once per scene (Stage.refreshShadows).
        shadowUpdateMode: SHADOWUPDATE_THISFRAME,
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
