// Samples the skin palettes of every skinned person while a chapter plays, for the joint audit
// (tools/people/jointaudit.py poses each body offline with the same matrices). Run in the page:
//   eval:import('/tools/posesample.js').then(m=>m.start())|...autoplay...|eval:import('/tools/posesample.js').then(m=>m.dump())
import { Mat4 } from 'playcanvas';

const samples = [];
const rests = new Map(); // each figure's skin at rest (people.js restPalette), by its root
let frame = 0;
let handler = null;

function people(app) {
    const out = [];
    const seen = new Set();
    for (const r of app.root.findComponents('render')) {
        if (!r.entity.enabled || !r.enabled) continue;
        for (const mi of r.meshInstances) {
            const si = mi.skinInstance;
            if (!si || si.bones.length < 16 || seen.has(si.rootBone)) continue;
            seen.add(si.rootBone);
            out.push({ si, verts: mi.mesh.vertexBuffer.numVertices, root: si.rootBone });
        }
    }
    return out;
}

/** Start sampling every `every` frames. */
export function start({ every = 10 } = {}) {
    const app = window.game.app;
    samples.length = 0;
    rests.clear();
    frame = 0;
    handler = () => {
        if (frame++ % every) return;
        const st = window.game.state();
        for (const p of people(app)) {
            if (!p.root.enabled) continue;
            p.root.turnMids?.();
            const inv = new Mat4().copy(p.root.getWorldTransform()).invert();
            const mats = p.si.bones.map((b, i) => Array.from(new Mat4().copy(inv).mul(b.getWorldTransform()).mul(p.si.skin.inverseBindPose[i]).data, v => +v.toFixed(5)));
            if (!rests.has(p.root) && p.root.restPalette) rests.set(p.root, { id: rests.size, mats: p.root.restPalette.map(m => Array.from(m.data, v => +v.toFixed(5))) });
            samples.push({ who: p.root.name, body: p.root.woodBody, age: p.root.woodAge, verts: p.verts, ch: st.chapter, moment: st.moment, t: st.time, mats, rest: rests.get(p.root)?.id });
        }
    };
    // Chapters clear the tickers when they change: keep this one in.
    const t = window.game.tickers;
    t.add(handler);
    const clear = t.clear.bind(t);
    t.clear = () => { clear(); t.add(handler); };
    return 'sampling';
}

export function dump() {
    window.game.tickers.delete(handler);
    delete window.game.tickers.clear;
    return 'POSES ' + JSON.stringify(samples) + '\nRESTS ' + JSON.stringify([...rests.values()].map(r => r.mats));
}
