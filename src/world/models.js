// Kit models (KayKit, CC0). Loaded once before the world is built. Each model is measured on
// load and fitted to a size in metres, with its base on the floor and its footprint centred, so
// it drops into the same spot as the primitive prop it replaces. If a model fails to load, the
// props fall back to their primitive versions.

import { Entity, BoundingBox, Vec3, ADDRESS_REPEAT, Asset } from 'playcanvas';
import { carved, setWoodTextures } from './carve.js';

const BASE = './models/kaykit/';

/** Short names the props use, mapped to files under public/models/kaykit/. */
export const MODELS = {
    fridge: 'restaurant/fridge_A',
    counter: 'restaurant/kitchencounter_straight_A',
    counterSink: 'restaurant/kitchencounter_sink',
    chair: 'restaurant/chair_A',
    armchair: 'holiday/chair_large_brown',
    plushie: 'mixed1/chicken_plushie_A',
    box: 'mixed1/comicbox_closed',
    guitar: 'mixed1/guitar_A',
    hydrant: 'mixed1/fire_hydrant',
    skates: 'mixed1/rollerskate_pair',
    comics: 'mixed1/comicbooks_stacked',
    gamerChair: 'mixed2/gamer_chair_A',
    console: 'mixed2/handheld_console',
    helmet: 'mixed2/bicycle_helmet',
    tree1: 'forest/Tree_1_A_Color1',
    tree3: 'forest/Tree_3_A_Color1',
    bush1: 'forest/Bush_1_A_Color1',
    bush2: 'forest/Bush_2_A_Color1',
    bush4: 'forest/Bush_4_A_Color1',
    rock1: 'forest/Rock_1_A_Color1',
    rock3: 'forest/Rock_3_A_Color1',
    grass1: 'forest/Grass_1_A_Color1',
    grass2: 'forest/Grass_2_A_Color1'
};

const loaded = new Map(); // name -> { asset, size: Vec3, center: Vec3 }
let app = null;

function loadOne(name, path, attempt = 0) {
    return new Promise(resolve => {
        // A stalled file never holds up the game: the props fall back to the built shapes.
        const stall = setTimeout(() => {
            console.warn('[models] gave up waiting for', path);
            resolve();
        }, 20000);
        const done = resolve;
        resolve = () => {
            clearTimeout(stall);
            done();
        };
        const url = `${BASE}${path}.gltf${attempt ? `?retry=${attempt}` : ''}`;
        app.assets.loadFromUrl(url, 'container', (err, asset) => {
            if ((err || !asset) && attempt === 0) {
                // One more try after a moment (a dropped connection, a busy server).
                clearTimeout(stall);
                setTimeout(() => loadOne(name, path, 1).then(done), 800);
                return;
            }
            if (err || !asset) {
                console.warn('[models] could not load', path, err);
                return resolve();
            }
            // Measure the model once, at the origin, in its own units.
            const probe = asset.resource.instantiateRenderEntity({ castShadows: false });
            app.root.addChild(probe);
            const box = new BoundingBox();
            let first = true;
            for (const r of probe.findComponents('render')) {
                for (const mi of r.meshInstances) {
                    if (first) box.copy(mi.aabb);
                    else box.add(mi.aabb);
                    first = false;
                }
            }
            probe.destroy();
            if (first) return resolve();
            const size = box.halfExtents.clone().mulScalar(2);
            loaded.set(name, { asset, size, center: box.center.clone(), min: box.getMin().clone() });
            resolve();
        });
    });
}

/** Tiling detail textures painted with klad (tools/textures/paint.py). */
export const TEXTURES = ['wood', 'wallpaper', 'weave', 'grass', 'stone'];
const textures = new Map();

function loadTexture(name) {
    return new Promise(resolve => {
        app.assets.loadFromUrl(`./textures/${name}.png`, 'texture', (err, asset) => {
            if (err || !asset) {
                console.warn('[textures] could not load', name, err);
                return resolve();
            }
            const t = asset.resource;
            t.addressU = t.addressV = ADDRESS_REPEAT;
            t.anisotropy = 4;
            textures.set(name, t);
            resolve();
        });
    });
}

export const texture = name => textures.get(name) ?? null;

/** Surface scans for the carved world (tools/env/surfaces.py): colour in sRGB, the rest linear. */
export const WOOD = ['grain', 'fine', 'worn', 'weave', 'plaster', 'rock', 'rug', 'rug2', 'quilt', 'asphalt', 'paving', 'lino', 'lawn', 'leaves', 'brick', 'roof', 'bark'];

function loadImage(url, srgb) {
    return new Promise(resolve => {
        const a = new Asset(url, 'texture', { url }, { srgb, mipmaps: true });
        a.once('load', () => {
            const t = a.resource;
            t.addressU = t.addressV = ADDRESS_REPEAT;
            t.anisotropy = 8;
            resolve(t);
        });
        a.once('error', err => {
            console.warn('[textures] could not load', url, err);
            resolve(null);
        });
        app.assets.add(a);
        app.assets.load(a);
    });
}

async function loadWood(name) {
    const [diff, nor, arm] = await Promise.all([loadImage(`./textures/surface/${name}_diff.jpg`, true), loadImage(`./textures/surface/${name}_nor.jpg`, false), loadImage(`./textures/surface/${name}_arm.jpg`, false)]);
    if (diff && nor && arm) setWoodTextures(name, { diff, nor, arm });
}

/** Load every kit model and texture. Never throws: anything missing keeps its plain stand-in. */
export async function loadModels(application) {
    app = application;
    carved.device = app.graphicsDevice;
    await Promise.all([...Object.entries(MODELS).map(([n, p]) => loadOne(n, p)), ...TEXTURES.map(loadTexture), ...WOOD.map(loadWood)]);
}

export const hasModel = name => loaded.has(name);

/**
 * Place a kit model under `parent`. Returns a wrapper node at `pos` turned by `rot` (degrees),
 * or null if the model isn't loaded. Size it with one of:
 *   height / width (x) / depth (z): uniform scale so that dimension matches, in metres;
 *   dims: [x, y, z] to stretch it to an exact box (for counters and the like).
 * wrapper.size is its fitted size in metres.
 */
export function model(name, parent, { pos = [0, 0, 0], rot = [0, 0, 0], height, width, depth, dims, shadows = true } = {}) {
    const m = loaded.get(name);
    if (!m) return null;
    const wrap = new Entity(`kit-${name}`);
    wrap.setLocalPosition(...pos);
    wrap.setLocalEulerAngles(...(Array.isArray(rot) ? rot : [0, rot, 0]));
    parent.addChild(wrap);

    const inner = m.asset.resource.instantiateRenderEntity({ castShadows: shadows, receiveShadows: true });
    let s;
    if (dims) s = new Vec3(dims[0] / m.size.x, dims[1] / m.size.y, dims[2] / m.size.z);
    else {
        const k = height ? height / m.size.y : width ? width / m.size.x : depth ? depth / m.size.z : 1;
        s = new Vec3(k, k, k);
    }
    inner.setLocalScale(s);
    // Base on the floor, footprint centred on the wrapper.
    inner.setLocalPosition(-m.center.x * s.x, -m.min.y * s.y, -m.center.z * s.z);
    wrap.addChild(inner);
    wrap.size = new Vec3(m.size.x * s.x, m.size.y * s.y, m.size.z * s.z);
    return wrap;
}
