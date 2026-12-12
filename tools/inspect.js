// Look-check helpers for screenshot runs (dev only): focus the camera on a figure, hide parts by
// name, check a mesh's normals and tangents, try a material without one of its features.
export function hide(names){const g=window.game;const r=g.app.root.findByName('lineup');let n=0;r.forEach(e=>{if(names.includes(e.name)){e.enabled=false;n++;}});g.app.batcher&&g.app.batcher._dirtyGroups&&0;for(const gr of Object.values(g.app.batcher._batchGroups??{}))g.app.batcher.markGroupDirty(gr.id);return n;}
export function focus(name, y = 0.5, h = 0.3) { const g = window.game; const p = g.app.root.findByName(name).getPosition().clone(); p.y += y; g.camera.snap(p, h); return 1; }
export function meshCheck(fig, part) {
    const g = window.game; const f = g.app.root.findByName(fig); const e = f.findByName(part);
    const mi = e.render.meshInstances[0]; const m = mi.mesh;
    const P = [], N = [], T = [], U = [];
    m.getPositions(P); m.getNormals(N); m.getUvs(0, U);
    const vb = m.vertexBuffer; const fmt = vb.format; const tEl = fmt.elements.find(x => x.name === 'vertex_tangent');
    const out = { verts: P.length / 3, mat: mi.material.name, diffuse: mi.material.diffuse.toString(), badN: 0, badT: 0, bigUV: 0 };
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]); if (!(Math.abs(l - 1) < 0.01)) out.badN++; }
    for (const u of U) if (!isFinite(u) || Math.abs(u) > 50) out.bigUV++;
    if (tEl) { const data = new Float32Array(vb.lock()); const stride = fmt.size / 4; const off = tEl.offset / 4; const bad = []; for (let i = 0; i < P.length / 3; i++) { const x = data[i * stride + off], y = data[i * stride + off + 1], z = data[i * stride + off + 2]; const l = Math.hypot(x, y, z); if (!(l > 0.5 && l < 1.5)) { out.badT++; bad.push([i, x, y, z]); } } vb.unlock(); out.badTs = bad.slice(0, 6); }
    return JSON.stringify(out);
}
export function matTry(fig, part, what) {
    const g = window.game; const e = g.app.root.findByName(fig).findByName(part); const m = e.render.meshInstances[0].material;
    if (what === 'nospec') { m.useSpecularityFactor = true; m.specularityFactor = 0; }
    if (what === 'nosky') m.useSkybox = false;
    if (what === 'flat') { m.normalMap = null; m.diffuseMap = null; m.aoMap = null; m.glossMap = null; }
    if (what === 'nolight') m.useLighting = false;
    m.update(); for (const gr of Object.values(g.app.batcher._batchGroups ?? {})) g.app.batcher.markGroupDirty(gr.id); return what;
}
export function noCast(fig, part) { const g = window.game; const e = g.app.root.findByName(fig).findByName(part); e.render.castShadows = false; for (const gr of Object.values(g.app.batcher._batchGroups ?? {})) g.app.batcher.markGroupDirty(gr.id); g.stage?.refreshShadows?.(); return 1; }
