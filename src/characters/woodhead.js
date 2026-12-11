// Wooden peg-doll heads: a turned bead, varnished, with the hair, cheeks and grain painted on.
// Each head is one sphere with a painted texture. The sphere's UVs are equirectangular:
// u = 0.5 is the front (+z), u = 0.75 the figure's left (+x), v = 0 the crown.
// Hairlines are written as the elevation (degrees above the eyes' equator) at each azimuth.

import { Color, StandardMaterial, Texture, PIXELFORMAT_SRGBA8, FILTER_LINEAR_MIPMAP_LINEAR, FILTER_LINEAR, ADDRESS_REPEAT, ADDRESS_CLAMP_TO_EDGE } from 'playcanvas';
import { texture } from '../world/models.js';
import { LOOK } from '../look.js';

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

    // Painted skin over the wood, the grain showing through.
    g.fillStyle = css(skin);
    g.fillRect(0, 0, W, H);
    grain(g, 0.6);

    if (cheeks) {
        for (const side of [-1, 1]) {
            const cx = X(side * 34), cy = Y(-16);
            const grad = g.createRadialGradient(cx, cy, 0, cx, cy, 15);
            grad.addColorStop(0, 'rgba(226,104,96,0.62)');
            grad.addColorStop(0.6, 'rgba(226,104,96,0.35)');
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
    g.fillStyle = css(hair);
    g.fill();
    g.save();
    g.clip();
    // Brush strokes in the paint: darker and lighter lines combed the way the hair goes.
    for (let az = -180; az < 180; az += 7) {
        const end = line(az) + 3;
        for (const [k, a, w] of [[0.72, 0.35, 2.2], [1.25, 0.25, 1.4]]) {
            g.strokeStyle = css(hair, k);
            g.globalAlpha = a;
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
    g.strokeStyle = css(hair, 0.7);
    g.globalAlpha = 0.6;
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
    const m = varnished(new Color(1, 1, 1), tex);
    cache.set(key, m);
    return m;
}

/** The wood grain, multiplied over whatever is painted, at a given strength. */
function grain(g, alpha) {
    const wood = texture('wood')?.getSource();
    if (!wood) return;
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = alpha;
    // The bead is turned on a lathe, so the grain runs round it.
    for (let x = 0; x < W; x += 256) g.drawImage(wood, x, 0, 256, H);
    g.restore();
    // Fine rings from the lathe, wavering a little: a fixed pattern, the same on every head.
    g.save();
    g.globalCompositeOperation = 'multiply';
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 4; y < H; y += 3 + rnd() * 6) {
        g.globalAlpha = alpha * (0.12 + rnd() * 0.22);
        g.strokeStyle = 'rgb(150,105,70)';
        g.lineWidth = 0.6 + rnd() * 1.4;
        const amp = 1 + rnd() * 2.5, f = 2 + Math.floor(rnd() * 3), ph = rnd() * 6;
        g.beginPath();
        for (let x = 0; x <= W; x += 8) {
            const yy = y + amp * Math.sin((x / W) * Math.PI * 2 * f + ph);
            x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
        }
        g.stroke();
    }
    g.restore();
}

const plainCache = new Map();

/**
 * Varnished wood in a painted colour, for hands, necks and the hair bun: lacquer over paint,
 * the grain just showing. Pass a texture to use instead of the wood detail.
 */
export function varnished(color, map = null) {
    const key = map ? null : color.toString();
    if (key && plainCache.has(key)) return plainCache.get(key);
    const V = LOOK.wood;
    const m = new StandardMaterial();
    m.diffuse = color.clone();
    const wood = texture('wood');
    m.diffuseMap = map ?? wood;
    if (!map && wood) m.diffuseMapTiling.set(1, 1);
    m.useMetalness = true;
    m.metalness = 0;
    m.gloss = V.gloss;
    m.clearCoat = V.clearCoat;
    m.clearCoatGloss = V.clearCoatGloss;
    m.update();
    if (key) plainCache.set(key, m);
    return m;
}
