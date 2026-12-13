// Where the person lying in the hospital bed has their hips, knees and ankles, in the bed's own
// space (the units hospitalBed builds the duvet in, before the bed is fitted to the 67% people).
//   ...&chapter=8&variant=father|t9|eval:import('/tools/bedfit.js').then(m=>m.bedfit())
export function bedfit() {
    const app = window.game.app;
    const bed = app.root.findByName('hospital-bed');
    const inv = bed.getWorldTransform().clone().invert();
    const f = n => { const v = inv.transformPoint(n.getPosition()); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
    const out = {};
    for (const e of app.root.children) {
        const h = e.findByName?.('hips');
        if (!h || e.getPosition().y < 0.1) continue;
        const legs = e.findByName('legs').children;
        out[e.name] = { hips: f(h), knees: legs.map(s => f(s.findByName('knee'))), ankles: legs.map(s => f(s.findByName('ankle'))) };
    }
    return JSON.stringify(out);
}
