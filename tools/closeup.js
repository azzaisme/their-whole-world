// Close look at a hold for look checks: frame a point (default: between the parent's and the
// child's hands) tight, for one capture, then hand the camera back.
//   |eval:import('/tools/closeup.js').then(m=>m.closeup())|t0.05|s:hands|eval:import('/tools/closeup.js').then(m=>m.restore())
import { Vec3 } from 'playcanvas';

let saved = null;
export function closeup({ height = 0.55, at = null } = {}) {
    const game = window.game;
    const cam = game.camera;
    saved ??= { follow: cam.follow, height: cam.heightTarget };
    let p = at ? new Vec3(...at) : null;
    if (!p) {
        // Every hand pivot in the scene; the closest pair belonging to two different people.
        const owner = e => { while (e.parent && e.parent !== game.app.root) e = e.parent; return e; };
        const hands = game.app.root.find(e => e.name === 'hand' && e.enabled && owner(e).enabled).map(e => ({ o: owner(e), p: e.getPosition().clone() }));
        let best = null;
        for (let i = 0; i < hands.length; i++) for (let j = i + 1; j < hands.length; j++) {
            if (hands[i].o === hands[j].o) continue;
            const d = hands[i].p.distance(hands[j].p);
            if (!best || d < best.d) best = { d, p: hands[i].p.clone().add(hands[j].p).mulScalar(0.5) };
        }
        p = best?.p ?? game.parent.figure.parts.arms.right.hand.getPosition().clone();
    }
    cam.follow = null;
    cam.snap(p, height);
    return p.toString();
}

export function restore() {
    if (!saved) return 'none';
    const cam = window.game.camera;
    cam.follow = saved.follow;
    cam.heightTarget = saved.height;
    saved = null;
    return 'ok';
}

/**
 * Close look at the people in a moment (a seat, a bed, the cot): frame the middle of every person
 * near the parent, or the child (who: 'child'), within `near` metres,, at `up` metres above the floor, for one capture.
 *   |eval:import('/tools/closeup.js').then(m=>m.people())|t0.05|s:crop|eval:import('/tools/closeup.js').then(m=>m.restore())
 */
export function people({ height = 0.8, up = 0.32, near = 1.6, who = 'parent' } = {}) {
    const game = window.game;
    const p0 = ((who === 'child' && game.child) || (who === 'grandparent' && game.grandparent) || game.parent).root.getPosition();
    const roots = game.app.root.find(e => e.enabled && e.parent === game.app.root && (e.findByName('person') || e.findByName('newborn') || e.name === 'newborn') && e.getPosition().distance(p0) < near);
    const c = new Vec3();
    for (const r of roots) c.add(r.getPosition());
    c.mulScalar(1 / Math.max(1, roots.length));
    if (!roots.length || who !== 'parent') c.copy(p0); // on that person
    c.y += up;
    return closeup({ height, at: [c.x, c.y, c.z] }) + ` (${roots.length})`;
}
