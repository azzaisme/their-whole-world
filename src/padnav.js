// A controller reaches every screen: the title, pause, settings and the end.
// D-pad or left stick moves between options, A (or any face button, bumper or trigger) presses,
// left and right nudge a slider, B backs out, View/Back opens the settings. Start pauses (main.js).
// While one of these screens is up the pad drives it and not the game (input.padBlocked).

const PRESS = [0, 2, 3, 4, 5, 6, 7];
const BACK = 1, VIEW = 8;
const UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const FIRST = 380, REPEAT = 130; // ms before a held direction repeats, and between repeats

function pad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) return p;
    return null;
}

const visible = el => !el.disabled && el.getClientRects().length > 0 && !el.closest('[inert]');

/**
 * layer(): the screen that has the pad now (an element), or null during play.
 * back(): what B does there (close a dialog, resume). settings(): open the settings.
 */
export function padNav(app, input, { layer, back, settings }) {
    const was = new Set();
    const held = { dir: null, since: 0, last: 0 };

    const focusables = root => [...root.querySelectorAll('button, input')].filter(visible);
    const showFocus = () => document.body.classList.add('pad');
    for (const ev of ['pointerdown', 'keydown', 'mousemove']) window.addEventListener(ev, () => document.body.classList.remove('pad'));

    const step = (root, dir) => {
        const list = focusables(root);
        if (!list.length) return;
        const cur = list.indexOf(document.activeElement);
        const el = list[cur];
        if (el?.type === 'range' && (dir === LEFT || dir === RIGHT)) {
            const s = parseFloat(el.step) || 0.05;
            el.value = String(Math.min(+el.max, Math.max(+el.min, +el.value + (dir === RIGHT ? s : -s))));
            el.dispatchEvent(new Event('input', { bubbles: true }));
            return;
        }
        const next = cur < 0 ? 0 : (cur + (dir === UP || dir === LEFT ? -1 : 1) + list.length) % list.length;
        list[next].focus({ preventScroll: true });
    };

    app.on('update', () => {
        const p = pad();
        const root = layer();
        input.padBlocked = !!root;
        if (root) input._padLatch = true; // (the game's input may not tick while paused)
        if (!p) {
            was.clear();
            return;
        }
        const now = performance.now();
        const down = new Set();
        p.buttons.forEach((b, i) => b?.pressed && down.add(i));
        const [ax = 0, ay = 0] = p.axes;
        if (ay < -0.5) down.add(UP);
        if (ay > 0.5) down.add(DOWN);
        if (ax < -0.5) down.add(LEFT);
        if (ax > 0.5) down.add(RIGHT);
        const before = new Set(was);
        const fresh = i => down.has(i) && !before.has(i);
        was.clear();
        down.forEach(i => was.add(i));
        if (!root) {
            held.dir = null;
            return;
        }
        if (down.size) showFocus();

        // Directions, with repeat while held.
        const dir = [UP, DOWN, LEFT, RIGHT].find(d => down.has(d)) ?? null;
        if (dir !== held.dir) {
            held.dir = dir;
            held.since = held.last = now;
            if (dir !== null) step(root, dir);
        } else if (dir !== null && now - held.since > FIRST && now - held.last > REPEAT) {
            held.last = now;
            step(root, dir);
        }

        if (fresh(BACK)) return back(root);
        if (fresh(VIEW)) return settings(root);
        if (PRESS.some(fresh)) {
            const list = focusables(root);
            const el = list.includes(document.activeElement) ? document.activeElement : list[0];
            if (!el) return;
            el.focus({ preventScroll: true });
            if (el.type !== 'range') el.click();
        }
    });
}
