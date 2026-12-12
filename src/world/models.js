// Textures for the world and the people, loaded once before anything is built: the painted
// flat textures the figures use, and the surface scans for the carved world. Never throws:
// anything missing falls back to its plain colour.

import { ADDRESS_REPEAT, Asset } from 'playcanvas';
import { carved, setWoodTextures } from './carve.js';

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

/** Load every texture. Never throws: anything missing keeps its plain colour. */
export async function loadModels(application) {
    app = application;
    carved.device = app.graphicsDevice;
    await Promise.all([...TEXTURES.map(loadTexture), ...WOOD.map(loadWood)]);
}
