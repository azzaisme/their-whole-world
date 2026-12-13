// The child's hands on the bike's grips (chapter 5), for look checks. Run in the page while riding:
//   node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1&chapter=5" out "t12|eval:import('/tools/grip.js').then(m=>m.grips())"
// For each hand: the gap from the hand pivot (in the palm) to its grip (metres), the shoulder's
// distance to the grip against the arm's length, and the hand's height over the grip.
export function grips() {
    const game = window.game;
    const bike = game.stage.outdoors.bike;
    const f = game.child?.figure;
    if (!f) return 'no child';
    const out = {};
    for (const side of ['left', 'right']) {
        const arm = f.parts.arms[side];
        const g = bike.findByName(`grip-${side}`).getPosition();
        const h = arm.hand.getPosition();
        const s = arm.shoulder.getPosition();
        out[side] = { gap: +h.distance(g).toFixed(4), up: +(h.y - g.y).toFixed(4), shoulderToGrip: +s.distance(g).toFixed(4), arm: +(arm.upper + arm.lower).toFixed(4) };
    }
    return JSON.stringify(out);
}
