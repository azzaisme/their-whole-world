// Draw calls of one kind of piece on the people: hide every entity of that name and count the drop.
const step = async () => { for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); };
export async function pieces(names = ['brow', 'bun', 'eye', 'bump', 'specs', 'specs-bridge', 'scarf', 'scarf-tail']) {
    const app = window.game.app;
    await step();
    const all = app.stats.drawCalls.total, out = { all };
    for (const n of names) {
        const es = app.root.find(e => e.name === n && e.enabled);
        es.forEach(e => (e.enabled = false));
        await step();
        out[n] = `${es.length} pieces, ${all - app.stats.drawCalls.total} draws, casts ${es.filter(e => e.render?.castShadows).length}`;
        es.forEach(e => (e.enabled = true));
        await step();
    }
    return JSON.stringify(out);
}
