const step = async () => { for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); };
export async function probe() {
  const g = window.game, app = g.app;
  const roots = app.root.find(e => e.parent === app.root && e.enabled && e.findByName('person'));
  await step(); const all = app.stats.drawCalls.total;
  const out = { all, people: {} };
  for (const r of roots) {
    const rec = {};
    r.enabled = false; await step(); rec.total = all - app.stats.drawCalls.total; r.enabled = true; await step();
    for (const rc of r.findComponents('render')) {
      if (!rc.entity.enabled) continue;
      for (const mi of rc.meshInstances) {
        if (!mi.visible) continue;
        mi.visible = false; await step();
        rec[(mi.skinInstance ? 'S:' : '') + rc.entity.name] = (rec[(mi.skinInstance ? 'S:' : '') + rc.entity.name] ?? 0) + (all - app.stats.drawCalls.total);
        mi.visible = true; await step();
      }
    }
    out.people[r.name] = rec;
  }
  return JSON.stringify(out);
}
