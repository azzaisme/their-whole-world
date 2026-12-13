// Textures for the world and the people, loaded once before anything is built: the painted
// flat textures the figures use, the hand-painted surfaces of the world (tools/paint/paint.py)
// and the one scan left, the figures' fine grain. Never throws: anything missing falls back to
// its plain colour.

import { ADDRESS_REPEAT, Asset } from 'playcanvas';
import { carved, setWoodTextures, getWoodTextures } from './carve.js';
import { soften, broadMap, soilMap } from './surfaces.js';
import { LOOK } from '../look.js';

let app = null;

export const TEXTURES = ['wood', 'weave'];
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

/** Hand-painted surfaces of the world (tools/paint/paint.py): colour in sRGB, the rest linear. */
export const PAINTED = ['grain', 'worn', 'satin', 'toy', 'weave', 'plaster', 'rock', 'rug', 'rug2', 'quilt', 'asphalt', 'paving', 'gravel', 'lino', 'lawn', 'leaves', 'brick', 'roof', 'bark'];
/** Scans still in use: only the figures' fine grain (tools/env/surfaces.py), for the people (Phase D) and the candle's small parts. */
export const SCANS = ['fine'];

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

async function loadWood(name, painted) {
    const [dir, ext] = painted ? ['painted', 'png'] : ['surface', 'jpg'];
    const [diff, nor, arm] = await Promise.all(['diff', 'nor', 'arm'].map((k, i) => loadImage(`./textures/${dir}/${name}_${k}.${ext}`, i === 0)));
    // Painted surfaces are clean as painted; the one scan keeps its old softening of its grime.
    if (diff && !painted) soften(diff, LOOK.carve.grime[name] ?? 1);
    if (diff && nor && arm) {
        const B = LOOK.surfaces.broad[name];
        setWoodTextures(name, { diff, nor, arm, broad: B ? broadMap(app.graphicsDevice, name, B) : null });
    }
}

/** Load every texture. Never throws: anything missing keeps its plain colour. */
export async function loadModels(application) {
    app = application;
    carved.device = app.graphicsDevice;
    await Promise.all([...TEXTURES.map(loadTexture), ...PAINTED.map(n => loadWood(n, true)), ...SCANS.map(n => loadWood(n, false))]);
    // Soil: generated bands of warm earth, on a smooth painted surface's relief.
    const base = getWoodTextures(LOOK.surfaces.soil.relief);
    if (base) setWoodTextures('soil', { diff: soilMap(app.graphicsDevice), nor: base.nor, arm: base.arm, broad: null });
}
