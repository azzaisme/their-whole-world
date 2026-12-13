// Wooden peg-doll heads (the stand-in if a carved figure fails to load): a turned bead painted
// like the wooden people (LOOK.figure): matte toy paint over the wood, natural skin, soft cheeks,
// the hair painted on in the person's style, a whisper of the painted toy surface's grain.
// Each head is one sphere with a painted texture. The sphere's UVs are equirectangular:
// u = 0.5 is the front (+z), u = 0.75 the figure's left (+x), v = 0 the crown.
// Hairlines are written as the elevation (degrees above the eyes' equator) at each azimuth.

import { Color, StandardMaterial, Texture, PIXELFORMAT_SRGBA8, FILTER_LINEAR_MIPMAP_LINEAR, FILTER_LINEAR, ADDRESS_REPEAT, ADDRESS_CLAMP_TO_EDGE } from 'playcanvas';
import { getWoodTextures } from '../world/carve.js';
import { LOOK } from '../look.js';
import { paint } from './woodperson.js';

const W = 512, H = 256;
const X = az => (az / 360 + 0.5) * W;
const Y = el => ((90 - el) / 180) * H;
const css = (c, k = 1) => `rgb(${Math.round(Math.min(1, c.r * k) * 255)},${Math.round(Math.min(1, c.g * k) * 255)},${Math.round(Math.min(1, c.b * k) * 255)})`;
const smooth = (a, b, t) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
};

/** Hairline per style: how far down the hair is painted at each azimuth (az 0 = the face). */
const HAIRLINES = {
    // A centre parting: two soft arcs over the forehead, down behind the ears.
    bun: az => {
        const a = Math.abs(az);
        return 40 - 6 * Math.cos((a / 45) * Math.PI) * (a < 45 ? 1 : 0) - 48 * smooth(40, 120, a);
    },
    // A straight fringe, then hair falling past the jaw at the sides and back.
    bob: az => {
        const a = Math.abs(az);
        return 38 - 80 * smooth(46, 62, a);
    },
    // A short fringe cut in points, short at the back.
    tuft: az => {
        const a = Math.abs(az);
        return 44 + 5 * Math.cos(az * 0.38) * (a < 60 ? 1 : 0) - 44 * smooth(50, 110, a);
    },
    // Swept to one side from a parting on the left: low on the right of the forehead.
    crop: az => {
        const a = Math.abs(az);
        return 46 + az * 0.12 - 30 * smooth(55, 110, a);
    },
    // Gathered up and back (with a bead for the knot): as the bun's line.
    updo: az => HAIRLINES.bun(az),
    // Round curls: a scalloped line all the way round, short at the back.
    curls: az => {
        const a = Math.abs(az);
        return 42 + 4 * Math.cos(az * 0.5) - 30 * smooth(60, 120, a);
    },
    // A newborn: a little soft hair on the crown.
    baby: az => 58 + 6 * Math.cos(az * 0.1)
};

const cache = new Map();

/**
 * Paint a head. opts: skin, hair (colour), style, cheeks (default true).
 * Returns a varnished material; the same look is cached and shared.
 */
export function woodHeadMaterial(device, { skin, hair, style, cheeks = true }) {
    const key = `${skin}|${hair}|${style}|${cheeks}`;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    // Painted skin over the wood, as on the wooden people.
    const F = LOOK.figure;
    g.fillStyle = css(paint(skin, F.skinPaint));
    g.fillRect(0, 0, W, H);
    grain(g, 0.35);

    if (cheeks) {
        for (const side of [-1, 1]) {
            const cx = X(side * 34), cy = Y(-16);
            const grad = g.createRadialGradient(cx, cy, 0, cx, cy, 15);
            grad.addColorStop(0, 'rgba(226,120,104,0.34)');
            grad.addColorStop(0.6, 'rgba(226,120,104,0.18)');
            grad.addColorStop(1, 'rgba(226,104,96,0)');
            g.fillStyle = grad;
            g.save();
            g.translate(cx, cy);
            g.scale(1.25, 1);
            g.translate(-cx, -cy);
            g.fillRect(cx - 24, cy - 18, 48, 36);
            g.restore();
        }
    }

    // The hair: one painted shape from the crown down to the hairline, with a soft painted edge.
    const line = HAIRLINES[style] ?? HAIRLINES.tuft;
    g.beginPath();
    g.moveTo(0, 0);
    for (let az = -180; az <= 180; az += 2) g.lineTo(X(az), Y(line(az)));
    g.lineTo(W, 0);
    g.closePath();
    const hairPaint = paint(hair, F.hairPaint);
    g.fillStyle = css(hairPaint);
    g.fill();
    g.save();
    g.clip();
    // Brush strokes in the paint: darker and lighter lines combed the way the hair goes.
    for (let az = -180; az < 180; az += 7) {
        const end = line(az) + 3;
        for (const [k, a, w] of [[0.72, 0.35, 2.2], [1.25, 0.25, 1.4]]) {
            g.strokeStyle = css(hairPaint, k);
            g.globalAlpha = a * 0.6;
            g.lineWidth = w;
            g.beginPath();
            const sway = style === 'crop' ? -18 : style === 'tuft' ? 6 : 0;
            g.moveTo(X(az + (k > 1 ? 3 : 0)), Y(90));
            g.quadraticCurveTo(X(az + sway * 0.5), Y((90 + end) / 2), X(az + sway + (k > 1 ? 3 : 0)), Y(end));
            g.stroke();
        }
    }
    g.globalAlpha = 1;
    grain(g, 0.18);
    g.restore();
    // The brush edge: a slightly darker line where the paint stops.
    g.beginPath();
    for (let az = -180; az <= 180; az += 2) (az === -180 ? g.moveTo : g.lineTo).call(g, X(az), Y(line(az)));
    g.strokeStyle = css(hairPaint, 0.85);
    g.globalAlpha = 0.5;
    g.lineWidth = 1.6;
    g.stroke();
    g.globalAlpha = 1;

    const tex = new Texture(device, {
        name: `wood-head-${key}`,
        width: W,
        height: H,
        format: PIXELFORMAT_SRGBA8,
        mipmaps: true,
        minFilter: FILTER_LINEAR_MIPMAP_LINEAR,
        magFilter: FILTER_LINEAR,
        addressU: ADDRESS_REPEAT,
        addressV: ADDRESS_CLAMP_TO_EDGE,
        anisotropy: 4
    });
    tex.setSource(c);
    // Matte paint, like the wooden people's skin: no varnish, no wax.
    const m = new StandardMaterial();
    m.diffuse = new Color(1, 1, 1);
    m.diffuseMap = tex;
    m.useMetalness = true;
    m.metalness = 0;
    m.gloss = F.skinGloss;
    m.useMetalnessSpecularColor = true;
    m.specular = new Color(1, 1, 1);
    m.specularityFactor = F.spec;
    m.update();
    cache.set(key, m);
    return m;
}

/** A whisper of the painted toy surface's grain (tools/paint/paint.py), multiplied over the paint. */
function grain(g, alpha) {
    const toy = getWoodTextures('toy')?.diff?.getSource();
    if (!toy) return;
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = alpha;
    // The bead is turned on a lathe, so the grain runs round it.
    for (let x = 0; x < W; x += H) g.drawImage(toy, x, 0, H, H);
    g.restore();
}
