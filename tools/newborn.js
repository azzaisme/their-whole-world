// Newborn look check: the room hidden, the newborn alone in day light, close up.
// eval:import('/tools/newborn.js').then(m=>m.newborn({yaw, reach, grip, closed}))
import { Vec3 } from 'playcanvas';
import { makeNewborn } from '/src/cast.js';
import { loadPeople } from '/src/characters/people.js';

export async function newborn({ gen = 0, yaw = 0, pitch = -50, reach = 0, grip = 0, closed = 0, view = 0.4 } = {}) {
    const game = window.game;
    for (const e of Object.values(game.stage.sets)) e.enabled = false;
    game.parent.root.enabled = false;
    game.stage.light('HomeSoftDay', 0);
    await loadPeople(game.app, [`p${(gen + 1) % 4}-baby`]);
    game.baby?.destroy();
    const b = makeNewborn(game.app, gen);
    game.baby = b;
    const at = new Vec3(100, 0.8, 100);
    b.root.setPosition(at);
    b.root.setEulerAngles(pitch, yaw, 0);
    b.restless = b.restlessTarget = 0;
    b.reach = b.reachTarget = reach;
    b.grip = b.gripTarget = grip;
    b.eyesClosed = b.eyesClosedTarget = closed;
    if (reach) b.reachTo = () => at.clone().add(new Vec3(0.15, 0.35, 0.15));
    game.camera.follow = null;
    game.camera.snap(at, view);
    return 'ok';
}
