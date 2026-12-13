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
