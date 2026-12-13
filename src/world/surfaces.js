// The shared surface library (docs/visual-overhaul.md sections 6 and 7, docs/overhaul/phase-p.md).
// The world's surfaces are hand-painted textures (tools/paint/paint.py: a toy set, painted, not
// photographed), each a grey of mean 0.72 that a colour in LOOK is multiplied over, so the same
// grass, asphalt, paving, brick or roof looks the same wherever it is used. This file adds what
// is generated at load:
//
// Broad variation: a smooth, tileable noise laid in metres over a surface (a detail map on the
// mesh's second UV set, which toMesh writes in metres), so a lawn varies softly over several
// metres instead of repeating every metre and a half. Soil: banded warm earth for the chunk's
// exposed sides, generated from LOOK.surfaces.soil. And soften, for the one scan left (the
// figures' fine grain).
//
// Everything here is deterministic: the same LOOK always makes the same textures.

import { Texture, ADDRESS_REPEAT, FILTER_LINEAR, FILTER_LINEAR_MIPMAP_LINEAR, PIXELFORMAT_RGBA8, PIXELFORMAT_SRGBA8 } from 'playcanvas';
import { LOOK } from '../look.js';

const S = () => LOOK.surfaces;

// ---- Small helpers ----------------------------------------------------------------------------

function seeded(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Tileable smooth value noise, n x n, `octaves` from a `cells`-wide lattice, 0..1. */
export function noise(n, { cells = 4, octaves = 3, seed = 1, gain = 0.5 } = {}) {
    const out = new Float32Array(n * n);
    let amp = 1, total = 0, c = cells;
    const r = seeded(seed);
    for (let o = 0; o < octaves; o++) {
        const lat = Float32Array.from({ length: c * c }, r);
        for (let y = 0; y < n; y++) {
            const fy = (y / n) * c, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
            for (let x = 0; x < n; x++) {
                const fx = (x / n) * c, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
                const a = lat[(y0 % c) * c + (x0 % c)], b = lat[(y0 % c) * c + ((x0 + 1) % c)];
                const d = lat[((y0 + 1) % c) * c + (x0 % c)], e = lat[((y0 + 1) % c) * c + ((x0 + 1) % c)];
                out[y * n + x] += amp * ((a + (b - a) * sx) * (1 - sy) + (d + (e - d) * sx) * sy);
            }
        }
        total += amp;
        amp *= gain;
        c *= 2;
    }
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < out.length; i++) { out[i] /= total; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo || 1);
    return out;
}

function canvasOf(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}

// ---- The one scan left ------------------------------------------------------------------------

/** Pull every colour of a scan toward its mean by k (the figures' fine grain, LOOK.carve.grime). */
export function soften(tex, k) {
    if (k >= 1) return;
    const img = tex.getSource();
    if (!img || !img.width) return;
    const c = canvasOf(img.width, img.height);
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

// ---- Generated textures -----------------------------------------------------------------------

function makeTexture(device, name, w, h, pixels, srgb) {
    const t = new Texture(device, {
        name, width: w, height: h, format: srgb ? PIXELFORMAT_SRGBA8 : PIXELFORMAT_RGBA8, mipmaps: true,
        addressU: ADDRESS_REPEAT, addressV: ADDRESS_REPEAT, minFilter: FILTER_LINEAR_MIPMAP_LINEAR, magFilter: FILTER_LINEAR, anisotropy: 8
    });
    t.lock().set(pixels);
    t.unlock();
    return t;
}

/**
 * The broad variation for one surface: a linear multiply map, `dark` where the noise is low and
 * `light` where it is high (both sRGB tints of at most 1). Returns { tex, mean } where mean is the
 * map's average tint in sRGB, which woodMat divides back out so the material keeps its colour.
 */
export function broadMap(device, name, B) {
    const N = 128;
    const f = noise(N, { cells: B.cells ?? 3, octaves: 3, seed: B.seed ?? 7 });
    const px = new Uint8Array(N * N * 4), mean = [0, 0, 0];
    const lin = v => Math.pow(Math.max(0, Math.min(1, v)), 2.2);
    for (let k = 0; k < N * N; k++) {
        // Ease the noise toward the middle so the patches have soft edges and no hard extremes.
        const t = Math.max(0, Math.min(1, 0.5 + (f[k] - 0.5) * (B.contrast ?? 1.6)));
        for (let j = 0; j < 3; j++) {
            const v = B.dark[j] + (B.light[j] - B.dark[j]) * t;
            mean[j] += v;
            px[k * 4 + j] = Math.round(lin(v) * 255);
        }
        px[k * 4 + 3] = 255;
    }
    return { tex: makeTexture(device, `broad-${name}`, N, N, px, false), mean: mean.map(m => m / (N * N)), size: B.size };
}

/**
 * Soil for the chunk's exposed sides: horizontal bands of warm earth from the top (v = 0) down,
 * their boundaries gently wavy, a little soft speckle so it is not flat paint. sRGB colour.
 */
export function soilMap(device) {
    const Sl = S().soil;
    const W = 512, H = 512;
    const wave = noise(W, { cells: 6, octaves: 2, seed: 11 });
    const grain = noise(128, { cells: 32, octaves: 2, seed: 12 });
    const total = Sl.bands.reduce((s, b) => s + b[1], 0);
    const px = new Uint8Array(W * H * 4);
    const bandAt = v => {
        let acc = 0;
        for (let i = 0; i < Sl.bands.length; i++) {
            acc += Sl.bands[i][1] / total;
            if (v < acc || i === Sl.bands.length - 1) return [i, (v - (acc - Sl.bands[i][1] / total)) / (Sl.bands[i][1] / total)];
        }
        return [0, 0];
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        // Bands wander by a few per cent of the height across the width.
        const v = Math.max(0, Math.min(0.9999, y / H + (wave[(y % W) * W + x] - 0.5) * Sl.wave));
        const [i, t] = bandAt(v);
        const a = Sl.bands[i][0], b = Sl.bands[Math.min(Sl.bands.length - 1, i + 1)][0];
        // A soft blend into the next band over its last `blend` of height.
        const m = Math.max(0, (t - (1 - Sl.blend)) / Sl.blend);
        const s = 1 + (grain[(y % 128) * 128 + (x % 128)] - 0.5) * Sl.speckle;
        const k = (y * W + x) * 4;
        for (let j = 0; j < 3; j++) px[k + j] = Math.round(Math.max(0, Math.min(1, (a[j] + (b[j] - a[j]) * m * m) * s)) * 255);
        px[k + 3] = 255;
    }
    return makeTexture(device, 'soil', W, H, px, true);
}
