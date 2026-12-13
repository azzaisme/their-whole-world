// Cost of the current frame for the Phase G2 measurements. Dev server only:
//   ...|t9|eval:import('/tools/perf.js').then(m=>m.perf())
// Returns draws and triangles of one rendered frame (all passes), the vertices and triangles of
// every mesh in the enabled scene (each mesh counted once), the texture memory, the average time
// of `frames` rendered frames in ms (game.step(0) renders a frame without moving the story;
// on SwiftShader this is software time, useful only to compare two builds on one machine),
// and how long the sets took to build at start (game.buildMs, if recorded).
export async function perf({ frames = 8 } = {}) {
    const { resolution } = await import('/src/engine.js');
    const game = window.game, app = game.app;
    const meshes = new Set();
    let verts = 0, tris = 0;
    for (const r of app.root.findComponents('render')) {
        if (!r.enabled || !r.entity.enabled) continue;
        let e = r.entity, on = true;
        while (e) { if (!e.enabled) { on = false; break; } e = e.parent; }
        if (!on) continue;
        for (const mi of r.meshInstances ?? []) {
            const m = mi.mesh;
            if (!m || meshes.has(m)) continue;
            meshes.add(m);
            verts += m.vertexBuffer?.numVertices ?? 0;
            tris += (m.primitive?.[0]?.count ?? 0) / 3;
        }
    }
    const t0 = performance.now();
    for (let i = 0; i < frames; i++) { game.step(0); await new Promise(r => requestAnimationFrame(r)); }
    const ms = (performance.now() - t0) / frames;
    const s = app.stats;
    return JSON.stringify({ chapter: game.state().chapter, draws: s.drawCalls.total, frameTris: s.frame.triangles, sceneVerts: verts, sceneTris: Math.round(tris), meshes: meshes.size, texMB: game.state().texMB, vbMB: +((app.graphicsDevice._vram?.vb ?? 0) / 1048576).toFixed(1), ibMB: +((app.graphicsDevice._vram?.ib ?? 0) / 1048576).toFixed(1), frameMs: +ms.toFixed(1), buildMs: game.buildMs ?? null, canvas: [app.graphicsDevice.width, app.graphicsDevice.height], resolution: resolution.read() });
}

/** The meshes with the most vertices in the enabled scene, by entity name (summed). */
export function heavy(n = 25) {
    const app = window.game.app, by = new Map(), seen = new Set();
    for (const r of app.root.findComponents('render')) {
        let e = r.entity, on = true;
        while (e) { if (!e.enabled) { on = false; break; } e = e.parent; }
        if (!on) continue;
        for (const mi of r.meshInstances ?? []) {
            if (!mi.mesh || seen.has(mi.mesh)) continue;
            seen.add(mi.mesh);
            const k = r.entity.name, o = by.get(k) ?? [0, 0];
            o[0] += mi.mesh.vertexBuffer?.numVertices ?? 0; o[1]++;
            by.set(k, o);
        }
    }
    return JSON.stringify([...by].sort((a, b) => b[1][0] - a[1][0]).slice(0, n));
}

/** Every material in the enabled scene: name, diffuse map, gloss as shown, metalness, specular factor, emissive. */
export function materials() {
    const app = window.game.app, out = new Map();
    for (const r of app.root.findComponents('render')) {
        let e = r.entity, on = true;
        while (e) { if (!e.enabled) { on = false; break; } e = e.parent; }
        if (!on) continue;
        for (const mi of r.meshInstances ?? []) {
            const m = mi.material;
            if (!m || out.has(m)) continue;
            out.set(m, [r.entity.name, m.diffuseMap?.name?.replace(/.*\//, '') ?? '-', +m.gloss.toFixed(2), m.glossInvert ? 'inv' : '', m.metalness, +(m.specularityFactor ?? 1).toFixed(2), m.useMetalnessSpecularColor ? 'sc' : '', m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b].map(x => +x.toFixed(2)).join(',') : '', +(m.emissiveIntensity ?? 0).toFixed(2), m.useSheen ? 'sheen' : '']);
        }
    }
    return [...out.values()].map(v => v.join(' ')).join('\n');
}
