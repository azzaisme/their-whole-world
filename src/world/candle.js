// The main menu: a single candle on a wooden table in a dark room, close and warm.
// The candle is the only light there is: its flame lights the table, the brass and the wall, its
// glow passes through the top of the wax, and its shadows breathe with it. Its warmth is the
// birth reveal's, so the two read as one light.

import {
    Entity, Color, Vec3, Mesh, MeshInstance, BoundingBox, ShaderMaterial, StandardMaterial,
    SEMANTIC_POSITION, BLEND_ADDITIVE, BLEND_NORMAL, CULLFACE_NONE, SHADERLANGUAGE_GLSL,
    LIGHTFALLOFF_INVERSESQUARED, SHADOW_PCF5_32F
} from 'playcanvas';
import { node, mat } from './build.js';
import { block, lathe, rod, curve, merge, transform, carved, woodMat, setAsBuilt } from './carve.js';
import { plasterWall } from './diorama.js';
import { LOOK, PALETTE } from '../look.js';
import { settings } from '../settings.js';
import { damp, ease, lerp } from '../util.js';

export const CANDLE_ORIGIN = new Vec3(0, 0, 90);

const WICK_TOP = LOOK.candle.wax.top + 0.006; // where the flame stands, on the holder (the wick curls up through it)

// ---- Shaders ----

const NOISE = /* glsl */ `
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

// A quad that turns about the vertical to face the camera. vP is the point in metres across the
// quad (x) and above its foot (y), so the fragment shaders draw in real sizes.
const BILLBOARD_VS = /* glsl */ `
attribute vec3 vertex_position;
uniform mat4 matrix_model;
uniform mat4 matrix_viewProjection;
uniform vec3 view_position;
varying vec2 vP;
void main(void) {
    vec3 c = (matrix_model * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec3 to = view_position - c;
    to.y = 0.0;
    to = normalize(to);
    vec3 right = vec3(to.z, 0.0, -to.x);
    vec3 p = c + right * vertex_position.x + vec3(0.0, vertex_position.y, 0.0);
    vP = vertex_position.xy;
    gl_Position = matrix_viewProjection * vec4(p, 1.0);
}
`;

// A candle flame: a round foot that tapers to a point, blue at the foot, dim round the wick, a
// white-gold heart, an orange skin and a tip that flutters and frays. Additive, in linear HDR.
const FLAME_FS = /* glsl */ `
varying vec2 vP;
uniform float uTime;
uniform float uLit;
uniform float uFlick;
uniform float uLean;
uniform float uW;
uniform float uH;
uniform float uFlutter;
uniform vec3 uBlue;
uniform vec3 uTip;
uniform vec3 uBody;
uniform vec3 uHeart;
uniform vec3 uHalo;
${NOISE}
void main(void) {
    float lit = uLit;
    float H = uH * uFlick * mix(0.3, 1.0, lit);
    float W = uW * mix(0.55, 1.0, lit) * (0.94 + 0.06 * uFlick);
    float yc = W;                       // centre of the round foot
    float y = vP.y;
    float v = clamp((y - yc) / max(H - yc, 1e-4), 0.0, 1.0);
    // The flame bends and flutters more the higher it goes; the foot stays on the wick.
    float bend = v * v;
    float x = vP.x - uLean * bend
        - (vnoise(vec2(y * 95.0 - uTime * 15.0, uTime * 2.1)) - 0.5) * uFlutter * bend * 2.0
        - (vnoise(vec2(y * 38.0 - uTime * 6.5, 7.0 + uTime * 0.7)) - 0.5) * uFlutter * v;
    float w;
    if (y < yc) {
        float b = (yc - y) / (yc * 1.1);
        w = W * sqrt(max(0.0, 1.0 - b * b));
    } else {
        w = W * pow(1.0 - v, 0.6) * (1.0 + 0.2 * sin(3.14159 * v));
    }
    float d = abs(x) / max(w, 1e-5);
    float body = smoothstep(1.0, 0.62, d) * (1.0 - smoothstep(0.72, 1.0, v));

    // Zones: the bright yellow body from just above the foot, the white heart inside it, the dim
    // cone round the wick, and the blue cup along the foot's rim.
    float luminous = smoothstep(1.0, 0.35, d) * smoothstep(-0.05, 0.22, v);
    float heart = smoothstep(0.8, 0.1, d) * smoothstep(0.08, 0.32, v) * (1.0 - smoothstep(0.5, 0.9, v));
    float dark = smoothstep(0.65, 0.0, d) * (1.0 - smoothstep(0.02, 0.26, v)) * step(yc * 0.25, y);
    float cup = (1.0 - smoothstep(yc * 0.9, yc * 2.1, y)) * smoothstep(0.25, 0.85, d);

    vec3 col = uTip * body;
    col = mix(col, uBody * body, luminous * body);
    col = mix(col, uHeart, heart * body);
    col *= mix(1.0, 0.3, dark);
    col = mix(col, uBlue * smoothstep(1.0, 0.7, d), cup);
    // The tip reddens as it cools.
    col = mix(col, uTip * body * 0.8, smoothstep(0.55, 0.95, v) * (1.0 - heart));

    // The glow in the air round the flame (a little smoke and dust catching it).
    vec2 hp = vec2(vP.x - uLean * 0.3, (vP.y - H * 0.45) * 0.72);
    float r2 = dot(hp, hp);
    float halo = exp(-r2 / (0.018 * 0.018)) * 0.55 + exp(-sqrt(r2) / 0.045) * 0.22;
    halo *= smoothstep(0.14, 0.09, abs(vP.x)) * smoothstep(-0.08, -0.05, vP.y) * smoothstep(0.22, 0.16, vP.y);
    col += uHalo * halo * uFlick;

    gl_FragColor = vec4(col * lit, 1.0);
}
`;

// Smoke after the puff: a thin strand that rises off the wick, sways, splits in two and spreads
// as it thins. Its foot lifts away once the wick stops smoking.
const SMOKE_FS = /* glsl */ `
varying vec2 vP;
uniform float uAge;
uniform float uRise;
uniform float uLife;
uniform float uOpacity;
uniform vec3 uColour;
${NOISE}
void main(void) {
    float t = uAge;
    float y = vP.y;
    float front = t * uRise;
    float s = clamp(y / 0.3, 0.0, 1.0);
    float sway = s * s;
    // It leaves the wick as a fine straight thread, then the air takes it: slow wide curls,
    // quicker small ones, and a drift to one side.
    float drift = 0.022 * sin(y * 16.0 - t * 2.2) * sway
        + 0.008 * sin(y * 41.0 - t * 4.1 + 0.6) * s
        + (vnoise(vec2(y * 6.0 - t * 0.9, 1.7)) - 0.5) * 0.09 * sway
        + 0.03 * sway;
    float th = 0.0009 + 0.011 * sway;
    float dx = (vP.x - drift) / th;
    float strand = exp(-dx * dx);
    float drift2 = drift + 0.014 * sin(y * 24.0 - t * 3.4 + 1.3) * sway;
    float dx2 = (vP.x - drift2) / (th * 0.7);
    strand += 0.6 * exp(-dx2 * dx2) * smoothstep(0.05, 0.14, y);
    float foot = max(0.0, (t - uLife * 0.45) * uRise * 1.4);
    float dens = strand
        * smoothstep(front, front - 0.05, y)
        * smoothstep(foot, foot + 0.05, y)
        * smoothstep(0.0, 0.006, y)
        * (1.0 - smoothstep(0.22, 0.42, y));
    dens *= (1.0 - 0.55 * s) * (1.0 - smoothstep(uLife * 0.5, uLife, t));
    dens *= 0.55 + 0.45 * vnoise(vec2(vP.x * 90.0, y * 34.0 - t * 3.0));
    gl_FragColor = vec4(uColour, clamp(dens * uOpacity, 0.0, 1.0));
}
`;

// The room's falloff: a true inverse square from a flame a little over a centimetre across. (The
// engine's own adds a metre squared, which at a candle's few tens of centimetres lights the wall
// as brightly as the table.)
const falloff = (soft, gain = 1) => /* glsl */ `
float getFalloffWindow(float lightRadius, vec3 lightDir) {
    float sqrDist = dot(lightDir, lightDir);
    float invRadius = 1.0 / lightRadius;
    return square(saturate(1.0 - square(sqrDist * square(invRadius))));
}
float getFalloffInvSquared(float lightRadius, vec3 lightDir) {
    float sqrDist = dot(lightDir, lightDir);
    float invRadius = 1.0 / lightRadius;
    return square(saturate(1.0 - square(sqrDist * square(invRadius)))) * ${gain.toFixed(3)} / (sqrDist + ${soft.toFixed(4)});
}
`;

// Light through the wax: brightest beside the flame, fading as it goes deeper into the candle.
const WAX_EMISSIVE = /* glsl */ `
uniform vec3 uFlamePos;
uniform vec3 uWaxGlow;
uniform vec3 uWaxDepth;
uniform vec4 uWaxWrap;
uniform vec3 uWaxKey;
uniform vec3 uWaxKeyDir;
void getEmission() {
    float d = distance(vPositionW, uFlamePos);
    // (the third term: the table's warm bounce on the candle's lower body)
    dEmission = uWaxGlow * (min(exp(-(d - uWaxDepth.y) / uWaxDepth.x), 2.5) + uWaxDepth.z);
    // Stylised wax: the flame's light wraps softly round it, so every swelling that turns up
    // toward the flame (the drips, their beads, the lip) catches a glow and shows its shape.
    vec3 toFlame = uFlamePos - vPositionW;
    float w = clamp((dot(dNormalW, normalize(toFlame)) + uWaxWrap.w) / (1.0 + uWaxWrap.w), 0.0, 1.0);
    dEmission += uWaxWrap.rgb * w * w / (dot(toFlame, toFlame) + 0.004);
    // And a soft glow from the upper left, the wax's own (it lights nothing else and dies with
    // the flame): it rounds every tube, bulb and the lip from the front, the way soft wax reads.
    float k = clamp(dot(dNormalW, uWaxKeyDir.xyz) * 0.5 + 0.5, 0.0, 1.0);
    dEmission += uWaxKey * (k * k * k);
}
`;

function quad(device, x0, x1, y0, y1) {
    const mesh = new Mesh(device);
    mesh.setPositions([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0]);
    mesh.setIndices([0, 1, 2, 0, 2, 3]);
    mesh.update();
    // It turns to face the camera in its shader: bound it all the way round.
    const r = Math.max(-x0, x1);
    mesh.aabb = new BoundingBox(new Vec3(0, (y0 + y1) / 2, 0), new Vec3(r, (y1 - y0) / 2, r));
    return mesh;
}

function billboard(parent, name, mesh, material) {
    const e = new Entity(name);
    e.addComponent('render', { meshInstances: [new MeshInstance(mesh, material)], castShadows: false, receiveShadows: false });
    parent.addChild(e);
    return e;
}

function shaderMat(name, fs, blend) {
    const m = new ShaderMaterial({ uniqueName: name, attributes: { vertex_position: SEMANTIC_POSITION }, vertexGLSL: BILLBOARD_VS, fragmentGLSL: fs });
    m.blendType = blend;
    m.depthWrite = false;
    m.cull = CULLFACE_NONE;
    m.update();
    return m;
}

// Smooth noise on game time, so the flicker is the same in every capture.
function noise1(t) {
    const i = Math.floor(t), f = t - i;
    const h = k => {
        const s = Math.sin(k * 127.1 + 311.7) * 43758.5453;
        return s - Math.floor(s);
    };
    const u = f * f * (3 - 2 * f);
    return h(i) * (1 - u) + h(i + 1) * u;
}
const smooth = (a, b, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
};
const scaled = (c, g) => [c.r * g, c.g * g, c.b * g];

/**
 * The candle as one surface, soft and toy-like: a lobed puddle spread over the dish, a squat
 * column, a fat rounded lip that overhangs it, and the melt pool dipping to the wick. The drips
 * are round tubes of the same surface hanging from under the lip, each ending in a bulb.
 * Nothing is stuck on and no seam shows. W: LOOK.candle.wax.
 */
function waxCandle(W) {
    const R = W.radius, top = W.top, base = W.base, P = W.puddle, ph = W.puddleHeight, L = W.lip;
    const prof = []; // [r, y, part]
    // The puddle: tucked under, a rounded edge, then up its gentle slope into the column.
    prof.push([R * 0.8, base - 0.001, 'puddle']);
    for (let k = 0; k <= 8; k++) {
        const a = -Math.PI / 2 + (k / 8) * Math.PI;
        prof.push([P - ph / 2 + Math.cos(a) * ph * 0.55, base + ph / 2 + Math.sin(a) * ph / 2, 'puddle']);
    }
    prof.push([P - ph * 1.3, base + ph * 1.05, 'puddle'], [R + 0.01, base + ph * 1.3, 'puddle'], [R + 0.003, base + ph * 1.75, 'puddle']);
    // The column, finely, so the drips' round sections hold.
    const lipY = top - L;
    for (let y = base + ph * 2.3; y < lipY - L * 0.55; y += 0.0016) prof.push([R, y, 'column']);
    // The lip: a fat rounded roll, overhanging the column, over and into the pool.
    const cx = R + W.overhang - L;
    for (let k = 0; k <= 20; k++) {
        const a = -Math.PI * 0.55 + (k / 20) * Math.PI * 1.45;
        prof.push([cx + Math.cos(a) * L, lipY + Math.sin(a) * L, a < 0 ? 'under' : 'lip']);
    }
    for (const [r, dy] of [[cx - L * 1.25, -0.0045], [cx - L * 2.2, -0.0085], [0.012, -0.0105], [0.005, -0.011], [0, -0.011]]) prof.push([r, top + dy, 'pool']);

    const N = W.sides;
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const dome = x => (x < 1 ? Math.pow(1 - x, 0.55) : 0); // a round section: steep sides, full top
    const lobes = th => 1 + W.lobes * (0.6 * Math.sin(3 * th + 1.1) + 0.4 * Math.sin(5 * th + 2.3));
    const v = [], t = [];
    const dripped = part => part === 'column' || part === 'under' || part === 'puddle';
    // First how far the drips stand out at every point, then that field softened a few times, so
    // where a tube meets the column or its bulb there is a soft fillet, not a crease.
    const offs = prof.map(([, y0, part]) => {
        const row = new Float32Array(N);
        if (!dripped(part)) return row;
        for (let j = 0; j < N; j++) {
            const th = (j / N) * Math.PI * 2;
            let off = 0;
            for (const [a, yEnd, tr] of W.drips) {
                const sArc = Math.abs(wrap(th - a)) * R; // distance round the column, metres
                const br = tr * W.bulb; // the bulb at the end
                const yb = yEnd + br;
                // The tube from under the lip down to the bulb, a touch narrower in its middle.
                const neck = 1 - 0.12 * Math.sin(Math.PI * Math.min(1, Math.max(0, (lipY - y0) / (lipY - yb))));
                if (y0 > yb) off = Math.max(off, tr * neck * dome((sArc / (tr * neck)) ** 2));
                // The bulb: a round drop, a little longer than wide.
                const q = (sArc / br) ** 2 + ((y0 - yb) / (br * 1.15)) ** 2;
                off = Math.max(off, br * dome(q));
            }
            // Where a drip reaches the puddle, it melts into it.
            if (part === 'puddle') off *= Math.max(0, Math.min(1, (y0 - base - ph * 0.9) / (ph * 0.9)));
            row[j] = off;
        }
        return row;
    });
    for (let pass = 0; pass < W.soften; pass++) {
        const prev = offs.map(r => r.slice());
        for (let i = 0; i < prof.length; i++) {
            if (!dripped(prof[i][2])) continue;
            const up = dripped(prof[i + 1]?.[2]) ? prev[i + 1] : prev[i];
            const dn = dripped(prof[i - 1]?.[2]) ? prev[i - 1] : prev[i];
            for (let j = 0; j < N; j++) {
                const l = prev[i][(j + N - 1) % N], rr = prev[i][(j + 1) % N];
                offs[i][j] = 0.4 * prev[i][j] + 0.15 * (l + rr + up[j] + dn[j]);
            }
        }
    }
    prof.forEach(([r0, y0, part], i) => {
        for (let j = 0; j < N; j++) {
            const th = (j / N) * Math.PI * 2;
            let r = r0, y = y0;
            if (part === 'puddle') r = R + (r0 - R) * lobes(th);
            // The lip sags a little unevenly round the candle.
            if (part === 'lip' || part === 'under' || part === 'pool') y += W.slump * (0.6 * Math.sin(2 * th + 0.7) + 0.4 * Math.sin(3 * th + 2.1));
            r += offs[i][j];
            v.push([Math.sin(th) * r, y, Math.cos(th) * r]);
        }
    });
    for (let i = 0; i < prof.length - 1; i++) {
        for (let j = 0; j < N; j++) {
            const a = i * N + j, b = i * N + ((j + 1) % N), c = (i + 1) * N + j, d = (i + 1) * N + ((j + 1) % N);
            t.push([a, c, b], [b, c, d]);
        }
    }
    // Wind the whole surface outward (one check: it is all one consistent sheet).
    const k = (prof.findIndex(p => p[2] === 'column') + 2) * N;
    const [a, b, c] = [v[k], v[k + N], v[k + 1]];
    // (the first triangle of a quad is a, b, c in that order: its normal is (b - a) x (c - a))
    const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), 0, (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    if (n[0] * a[0] + n[2] * a[2] < 0) for (const tr of t) [tr[1], tr[2]] = [tr[2], tr[1]];
    return { v, t };
}

/** The menu's candle room, built exactly as approved (setAsBuilt: none of Phase G2's shared changes). */
export function buildCandle(app, clock) {
    setAsBuilt(true);
    try {
        return buildCandleRoom(app, clock);
    } finally {
        setAsBuilt(false);
    }
}

function buildCandleRoom(app, clock) {
    const C = LOOK.candle;
    const device = app.graphicsDevice;
    const root = new Entity('candle-scene');
    root.setPosition(CANDLE_ORIGIN);
    app.root.addChild(root);
    const roomMats = [];
    const room = m => {
        roomMats.push(m);
        return m;
    };

    // The table: the family's table, worn boards; behind it a dark plaster wall.
    const boards = [];
    for (let i = 0; i < 6; i++) boards.push(transform(block(0.495, 0.1, 1.8, { edge: 0.012, rough: 0.004, cell: 0.3, seed: 200 + i }), { pos: [-1.5 + i * 0.5 + 0.43, -0.1 + (i % 2) * 0.003, 0] })); // no seam under the candle
    carved(root, merge(...boards), room(woodMat(PALETTE.wood, { tex: 'grain', key: 'candle-table' })), { name: 'table', grain: 'z', texSize: 0.8 });
    const wall = plasterWall(root, [-2, -0.96], [2, -0.96], { height: 2.4, thick: 0.1, color: new Color(0.3, 0.22, 0.16), seed: 210, brokenTop: false, name: 'wall' });
    // Matt: a glossy wall threw the flame's highlight up behind the title's Start.
    const wallMat = room(woodMat(new Color(0.39, 0.29, 0.21), { tex: 'plaster', gloss: 0.02, bump: 0.6, key: 'matt-wall' }));
    for (const mi of wall.findComponents('render').flatMap(r => r.meshInstances)) mi.material = wallMat;

    const holder = node(root, 'holder');
    // A dented brass dish with a rolled rim and a finger ring.
    const brass = room(woodMat(new Color(0.75, 0.6, 0.38), { tex: 'fine', key: 'brass', gloss: 0.35, bump: 0.3 }));
    // Convex parts only: the kit turns every facet away from the centre, so a folded profile breaks.
    const dish = [lathe([[0, 0], [0.105, 0.002], [0.116, 0.012], [0.112, 0.024], [0.1, 0.022], [0, 0.02]], { sides: 18, seed: 211, rough: 0.001 })];
    carved(holder, merge(...dish), brass, { name: 'dish', texSize: 0.2, smooth: true, shadows: true });
    const ringPts = [];
    for (let i = 0; i <= 12; i++) ringPts.push([0.13 + Math.cos((i / 12) * Math.PI * 2) * 0.025, 0.02 + Math.sin((i / 12) * Math.PI * 2) * 0.025, 0]);
    carved(holder, rod(ringPts, 0.006, { sides: 6, cap: false }), brass, { name: 'ring', shadows: true, smooth: true });

    // The wax: its own material, lit from inside near the flame (the glow fades with the flame).
    const waxMat = mat(C.wax.colour, { gloss: C.wax.gloss }).clone();
    waxMat.emissive = new Color(1, 1, 1);
    waxMat.getShaderChunks(SHADERLANGUAGE_GLSL).set('emissivePS', WAX_EMISSIVE);
    waxMat.shaderChunksVersion = '2.24';
    room(waxMat);
    // The candle is one smooth piece of wax (waxCandle above), standing in its own puddle.
    // Wax lets the flame's light through: no hard shadow over its own dish.
    carved(holder, waxCandle(C.wax), waxMat, { name: 'wax', smooth: true, shadows: false });
    // The wick: black and curled over at the top, where it burns.
    const T = C.wax.top;
    const wickTip = [0.0035, T + 0.0155, 0];
    carved(holder, rod(curve([[0, T - 0.014, 0], [0.0003, T + 0.003, 0], [0.0012, T + 0.011, 0], wickTip], 4), s => 0.0011 - 0.0003 * s, { sides: 5 }), room(woodMat(new Color(0.06, 0.045, 0.035), { tex: 'fine', key: 'wick' })), { name: 'wick', shadows: false });
    // The ember at its tip: a dull red while it burns, bright for a moment when the flame goes.
    const emberMat = new StandardMaterial();
    emberMat.diffuse = new Color(0.05, 0.03, 0.02);
    emberMat.emissive = C.ember.color.clone();
    emberMat.emissiveIntensity = C.ember.lit;
    emberMat.update();
    const ember = new Entity('ember');
    ember.addComponent('render', { type: 'sphere', material: emberMat, castShadows: false });
    ember.setLocalPosition(...wickTip);
    ember.setLocalScale(0.0024, 0.0024, 0.0024);
    holder.addChild(ember);

    // A spent match beside the dish: pale pine, its head burnt black and curled.
    const matchWood = room(woodMat(new Color(0.86, 0.72, 0.52), { tex: 'fine', key: 'match' }));
    const charred = room(woodMat(new Color(0.07, 0.05, 0.04), { tex: 'fine', key: 'match-head' }));
    const match = node(root, 'match', [-0.2, 0.0045, 0.05], [0, 22, 0]);
    carved(match, rod([[0, 0, 0], [0.034, 0, 0]], 0.0013, { sides: 4, rough: 0.0002 }), matchWood, { name: 'stick', shadows: true });
    carved(match, rod(curve([[0.034, 0, 0], [0.04, 0.0006, 0], [0.045, 0.002, 0.0015]], 3), s => 0.0016 - 0.0006 * s, { sides: 5, rough: 0.0003 }), charred, { name: 'head', shadows: true });

    // Every surface in the room falls off as a real candle's light does.
    for (const m of roomMats) {
        // The wax scatters the flame's light inside it rather than taking it all on its skin: its
        // surface takes a share, and its own glow (WAX_EMISSIVE) gives it the rest of its shape.
        m.getShaderChunks(SHADERLANGUAGE_GLSL).set('falloffInvSquaredPS', falloff(C.light.soft, m === waxMat ? C.waxGlow.surface : 1));
        m.shaderChunksVersion = '2.24';
        m.update();
    }

    // The flame.
    const flameMat = shaderMat('candle-flame', FLAME_FS, BLEND_ADDITIVE);
    const F = C.flame, K = C.colours;
    flameMat.setParameter('uW', F.width);
    flameMat.setParameter('uH', F.height);
    flameMat.setParameter('uFlutter', F.flutter);
    flameMat.setParameter('uBlue', scaled(K.blue, K.blueGain));
    flameMat.setParameter('uTip', scaled(K.tip, K.tipGain));
    flameMat.setParameter('uBody', scaled(K.body, K.bodyGain));
    flameMat.setParameter('uHeart', scaled(K.heart, K.heartGain));
    flameMat.setParameter('uHalo', scaled(K.halo, K.haloGain));
    const flame = billboard(holder, 'flame', quad(device, -0.15, 0.15, -0.09, 0.24), flameMat);
    flame.setLocalPosition(0, WICK_TOP, 0);

    // Smoke, drawn only after the flame goes out.
    const smokeMat = shaderMat('candle-smoke', SMOKE_FS, BLEND_NORMAL);
    smokeMat.setParameter('uColour', [C.smoke.colour.r, C.smoke.colour.g, C.smoke.colour.b]);
    smokeMat.setParameter('uOpacity', C.smoke.opacity);
    smokeMat.setParameter('uRise', C.smoke.rise);
    smokeMat.setParameter('uLife', C.smoke.life);
    const smoke = billboard(holder, 'smoke', quad(device, -0.12, 0.16, 0, 0.45), smokeMat);
    smoke.setLocalPosition(...wickTip);
    smoke.enabled = false;

    // The light itself, at the heart of the flame, moving with it so the shadows sway.
    const L = C.light;
    const light = new Entity('candle-light');
    light.addComponent('light', { type: 'omni', color: L.color, intensity: L.intensity, range: L.range, falloffMode: LIGHTFALLOFF_INVERSESQUARED, castShadows: true, shadowType: SHADOW_PCF5_32F, shadowResolution: L.shadowResolution, shadowBias: 0.15, normalOffsetBias: 0.03 });
    holder.addChild(light);

    const state = { lit: 1, t: 0, lean: 0, flick: 1, ember: C.ember.lit, smokeAge: -1 };
    const flamePos = new Vec3();
    const pos3 = [0, 0, 0];
    const glow3 = [0, 0, 0];
    const wrap4 = [0, 0, 0, C.waxGlow.wrapAround];
    const key3 = [0, 0, 0];
    const kd = new Vec3(...C.waxGlow.keyDir).normalize();
    waxMat.setParameter('uWaxKeyDir', [kd.x, kd.y, kd.z]);
    waxMat.setParameter('uWaxDepth', [C.waxGlow.depth, C.waxGlow.from, C.waxGlow.bounce]);

    const candle = {
        root,
        cameraPos: new Vec3(CANDLE_ORIGIN.x + 0.035, CANDLE_ORIGIN.y + 0.33, CANDLE_ORIGIN.z + 0.8),
        lookAt: new Vec3(CANDLE_ORIGIN.x, CANDLE_ORIGIN.y + C.wax.top - 0.01, CANDLE_ORIGIN.z),
        update(dt) {
            const t = (state.t += dt);
            const Q = C.flicker, amp = settings.reducedFlicker ? Q.reduced : 1;
            // Breathing, a quicker shiver, and now and then a draught that bends it and dips it.
            const draught = smooth(0.62, 0.9, noise1(t * 0.21 + 5.3)) * amp;
            let flick = 1 + amp * (Q.breathe * (noise1(t * 0.9) - 0.5) * 2 + Q.shiver * (noise1(t * 7.3 + 11) - 0.5) * 2);
            flick -= Q.draught * draught * (0.55 + 0.45 * Math.sin(t * 8.7) * Math.sin(t * 3.1));
            const lean = amp * F.lean * ((noise1(t * 0.47 + 3) - 0.5) * 1.4 + draught * (noise1(t * 2.3 + 1) * 2.4 - 0.6));
            state.flick = damp(state.flick, flick, 30, dt);
            state.lean = damp(state.lean, lean, 12, dt);
            const lit = state.lit;
            flameMat.setParameter('uTime', t);
            flameMat.setParameter('uLit', lit);
            flameMat.setParameter('uFlick', state.flick);
            flameMat.setParameter('uLean', state.lean + (1 - lit) * 0.012);
            flame.enabled = lit > 0.001;

            // The light sits in the flame's heart and leans with it.
            const heartY = WICK_TOP + F.height * 0.42 * state.flick;
            light.setLocalPosition(state.lean * 0.4, heartY, 0);
            light.light.intensity = L.intensity * Math.pow(state.flick, 1.6) * lit;
            flamePos.copy(light.getPosition());
            flamePos.y = holder.getPosition().y + WICK_TOP + F.height * 0.3;
            pos3[0] = flamePos.x;
            pos3[1] = flamePos.y;
            pos3[2] = flamePos.z;
            waxMat.setParameter('uFlamePos', pos3);
            const g = C.waxGlow.gain * state.flick * lit;
            glow3[0] = C.waxGlow.color.r * g;
            glow3[1] = C.waxGlow.color.g * g;
            glow3[2] = C.waxGlow.color.b * g;
            waxMat.setParameter('uWaxGlow', glow3);
            const wg = C.waxGlow.wrap * state.flick * lit;
            wrap4[0] = C.light.color.r * wg;
            wrap4[1] = C.light.color.g * wg;
            wrap4[2] = C.light.color.b * wg;
            waxMat.setParameter('uWaxWrap', wrap4);
            const kg = C.waxGlow.key * state.flick * lit;
            key3[0] = C.wax.colour.r * C.light.color.r * kg;
            key3[1] = C.wax.colour.g * C.light.color.g * kg;
            key3[2] = C.wax.colour.b * C.light.color.b * kg;
            waxMat.setParameter('uWaxKey', key3);

            // The ember: steady while the flame stands over it, then it flares and dies.
            if (lit > 0.5 && state.smokeAge < 0) state.ember = C.ember.lit * (0.9 + 0.1 * state.flick);
            if (state.smokeAge >= 0) {
                state.smokeAge += dt;
                smokeMat.setParameter('uAge', state.smokeAge);
                state.ember = C.ember.puff * Math.exp(-state.smokeAge / (C.ember.fade * 0.35)) * (0.85 + 0.15 * noise1(t * 6));
                if (state.smokeAge > C.smoke.life) smoke.enabled = false;
            }
            if (Math.abs(emberMat.emissiveIntensity - state.ember) > 0.01) {
                emberMat.emissiveIntensity = state.ember;
                emberMat.update();
            }
        },
        relight() {
            state.lit = 1;
            state.smokeAge = -1;
            smoke.enabled = false;
        },
        /** A puff: the flame bends away and goes out, the wick glows and a thin curl of smoke rises. */
        async blowOut() {
            await clock.tween(0.35, k => {
                state.lit = 1 - k;
            }, ease.outQuad);
            state.lit = 0;
            state.smokeAge = 0;
            smokeMat.setParameter('uAge', 0);
            smoke.enabled = true;
            await clock.wait(2.2);
        }
    };
    candle.update(0);
    return candle;
}

export { damp, lerp };
