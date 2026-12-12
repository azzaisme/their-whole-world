// Textures for the world and the people, loaded once before anything is built: the painted
// flat textures the figures use, and the surface scans for the carved world. Never throws:
// anything missing falls back to its plain colour.

import { ADDRESS_REPEAT, Asset } from 'playcanvas';
import { carved, setWoodTextures } from './carve.js';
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
    if (diff) soften(diff, LOOK.carve.grime[name] ?? LOOK.carve.grime.default);
    if (diff && nor && arm) setWoodTextures(name, { diff, nor, arm });
}

/** Load every texture. Never throws: anything missing keeps its plain colour. */
export async function loadModels(application) {
    app = application;
    carved.device = app.graphicsDevice;
    await Promise.all([...TEXTURES.map(loadTexture), ...WOOD.map(loadWood)]);
}

/**
 * Pull a scan's colours toward its own mean by k (1 leaves it, 0 flattens it): the grain and
 * the worn edges still read, the grime and dark streaks go soft. Warmth, not grunge.
 */
function soften(tex, k) {
    if (k >= 1) return;
    const img = tex.getSource();
    if (!img || !img.width) return;
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height);
    const px = d.data, mean = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) { mean[0] += px[i]; mean[1] += px[i + 1]; mean[2] += px[i + 2]; }
    const n = px.length / 4;
    for (let j = 0; j < 3; j++) mean[j] /= n;
    for (let i = 0; i < px.length; i += 4) for (let j = 0; j < 3; j++) px[i + j] = mean[j] + (px[i + j] - mean[j]) * k;
    g.putImageData(d, 0, 0);
    tex.setSource(c);
}
