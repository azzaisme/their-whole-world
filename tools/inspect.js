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
export function look(x, y, z, h = 3) { const g = window.game; g.camera.follow = null; g.camera.snap(new (g.app.root.getPosition().constructor)(x, y, z), h); return 1; }
export function info(name) { const g = window.game; return JSON.stringify(g.app.root.find(e => e.name === name).map(e => { const mi = e.render?.meshInstances?.[0]; const a = mi?.aabb; return { en: e.enabled && e.parent?.enabled, path: e.path, mask: mi?.mask, vis: mi?.visible, c: a && [a.center.x, a.center.y, a.center.z].map(v => +v.toFixed(2)), h: a && [a.halfExtents.x, a.halfExtents.y, a.halfExtents.z].map(v => +v.toFixed(2)), batch: e.render?.batchGroupId, layers: e.render?.layers }; })); }
export function parts(name) { const f = window.game.app.root.findByName(name); const s = new Set(); f.forEach(e => e.render && s.add(e.name + ':' + e.render.meshInstances.map(m => m.material.name + '/' + m.material.diffuse.toString()).join(','))); return [...s].join(' | '); }
export function only(fig, names, on = false) { const f = window.game.app.root.findByName(fig); let n = 0; f.forEach(e => { if (e.render && names.includes(e.name)) { e.enabled = on; n++; } }); for (const gr of Object.values(window.game.app.batcher._batchGroups ?? {})) window.game.app.batcher.markGroupDirty(gr.id); return n; }
export function recv(fig, part, on) { const e = window.game.app.root.findByName(fig).findByName(part); e.render.receiveShadows = on; for (const mi of e.render.meshInstances) mi.receiveShadow = on; for (const gr of Object.values(window.game.app.batcher._batchGroups ?? {})) window.game.app.batcher.markGroupDirty(gr.id); return 1; }
export function lights() { const out = []; window.game.app.root.forEach(e => e.light && out.push([e.name, e.light.type, +e.light.intensity.toFixed(2), e.light.mask, e.light.castShadows, e.enabled].join(':'))); return out.join(' | '); }
export function unbatch(fig, part) { const e = window.game.app.root.findByName(fig).findByName(part); const id = e.render.batchGroupId; e.render.batchGroupId = -1; for (const gr of Object.values(window.game.app.batcher._batchGroups ?? {})) window.game.app.batcher.markGroupDirty(gr.id); return id; }
export function facets(fig, part) { const e = window.game.app.root.findByName(fig).findByName(part); const m = e.render.meshInstances[0].mesh; const P = [], N = []; m.getPositions(P); m.getNormals(N); let small = [], tot = 0; for (let i = 0; i < P.length; i += 9) { const a = [P[i], P[i + 1], P[i + 2]], b = [P[i + 3], P[i + 4], P[i + 5]], c = [P[i + 6], P[i + 7], P[i + 8]]; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ar = Math.hypot(...cr) / 2; const d = (cr[0] * N[i] + cr[1] * N[i + 1] + cr[2] * N[i + 2]); tot++; if (d <= 0) small.push(['flip', i / 9]); } return JSON.stringify({ tot, small: small.slice(0, 10), n: small.length }); }
export function lightOff(name) { const out = []; window.game.app.root.forEach(e => { if (e.light && e.name === name) { out.push(e.light.intensity); e.light.intensity = 0; } }); return out.join(','); }
export function matSet(fig, part, props) { const e = window.game.app.root.findByName(fig).findByName(part); e.render.batchGroupId = -1; const m = e.render.meshInstances[0].material.clone(); for (const [k, v] of Object.entries(props)) { if (Array.isArray(v)) m[k].set(...v); else m[k] = v; } m.update(); e.render.meshInstances[0].material = m; for (const gr of Object.values(window.game.app.batcher._batchGroups ?? {})) window.game.app.batcher.markGroupDirty(gr.id); return 1; }
export function where(names) { const g = window.game; const bed = g.app.root.findByName('hospital-bed'); const inv = bed.getWorldTransform().clone().invert(); const out = []; g.app.root.forEach(e => { if (names.includes(e.name) && e.enabled && e.parent?.enabled) { const p = inv.transformPoint(e.getPosition()); out.push(e.name + '@' + e.parent.name + ':' + [p.x, p.y, p.z].map(v => v.toFixed(2)).join(',')); } }); return out.join(' | '); }
export function at(name, y = 0.3, h = 0.6) { const g = window.game; const e = g.app.root.findByName(name); const p = e.getPosition().clone(); p.y += y; g.camera.follow = null; g.camera.snap(p, h); return [p.x, p.y, p.z].map(v => v.toFixed(2)).join(','); }
export function atIn(root, name, y = 0.3, h = 0.6, dx = 0, dz = 0) { const g = window.game; const e = g.app.root.findByName(root).findByName(name); const p = e.getPosition().clone(); p.y += y; p.x += dx; p.z += dz; g.camera.follow = null; g.camera.snap(p, h); return 1; }
