// Feet on the pedals through a full turn of the crank (chapter 5). Run while the child rides:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1&chapter=5" out "t3|eval:import('/tools/autoplay.js').then(m=>m.autoplay({pauseOn:['bicycle',4]}))|eval:import('/tools/crank.js').then(m=>m.sweep())"
// sweep(): turns the crank through `n` even steps (the chapter turns it back next frame), lets
// the legs settle on the pedals each time, and reports how far each ankle ends up from where it
// should be over its pedal (metres), and the knee bend. turn(k, n) leaves the crank at step k
// and frames the bike from the side for a capture.
import { Vec3 } from 'playcanvas';

const bikeOf = game => game.app.root.find(e => e.crank && e.pedals && e.enabled && e.pedals.some(p => game.child?.figure.feet)).at(0)
    ?? game.app.root.find(e => e.crank && e.pedals && e.enabled)[0];

function setCrank(bike, deg) {
    bike.crank.setLocalEulerAngles(deg, 0, 0);
    for (const p of bike.pedals) p.setLocalEulerAngles(-deg, 0, 0);
}

function settle(f) {
    for (let i = 0; i < 4; i++) f.update(0);
}

export function sweep({ n = 16 } = {}) {
    const game = window.game, f = game.child.figure, bike = bikeOf(game);
    if (!f.feet || !bike) return 'not riding';
    const start = bike.crank.getLocalEulerAngles().x;
    const rows = [];
    let worst = 0;
    for (let k = 0; k < n; k++) {
        const deg = (360 * k) / n;
        setCrank(bike, deg);
        settle(f);
        const gaps = f.feet.map((t, i) => +t().distance(f.parts.ankles[i].getPosition()).toFixed(4));
        const knees = f.parts.knees.map(e => Math.round(e.getLocalEulerAngles().x));
        worst = Math.max(worst, ...gaps);
        rows.push({ deg, gaps, knees });
    }
    setCrank(bike, start);
    settle(f);
    return JSON.stringify({ worst, rows });
}

export function turn(k, n = 8, { height = 0.62 } = {}) {
    const game = window.game, f = game.child.figure, bike = bikeOf(game);
    setCrank(bike, (360 * k) / n);
    settle(f);
    const c = bike.getPosition().clone().add(new Vec3(0, 0.3, 0));
    game.camera.follow = null;
    game.camera.snap(c, height);
    // Hold the crank there for the capture: the chapter's ticker sets it from the wheel each frame.
    game.__crankHold ??= () => {};
    game.tickers.delete(game.__crankHold);
    game.__crankHold = () => { setCrank(bike, (360 * k) / n); settle(f); };
    game.tickers.add(game.__crankHold);
    return (360 * k) / n;
}
