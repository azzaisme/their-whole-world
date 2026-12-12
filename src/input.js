// One input surface for the whole game: a move vector and a single hold.
// Keyboard: WASD or arrows to move; Space or left mouse button to hold.
// Gamepad: left stick to move; any face button, bumper or trigger to hold. E and F hold too.
// Touch: drag on the left half to move; touch and hold anywhere else (or keep still on the left) to hold.
// Toggle-to-hold (settings) turns a press into hold-on, press again to let go.

import { Vec2 } from 'playcanvas';
import { settings } from './settings.js';

export class Input {
    constructor(app, canvas) {
        this.app = app;
        this.canvas = canvas;
        this.move = new Vec2();
        this.holding = false; // the resolved hold state the game reads
        this.pressed = false; // hold went down this frame
        this.released = false; // hold went up this frame
        this.enabled = true;
        this.pressId = 0; // counts presses, so a moment can tell a carried-over hold from a fresh one
        this.padBlocked = false; // a menu has the pad (padnav.js): its buttons don't hold
        this._padLatch = false; // the pad's buttons stay ignored until let go after a menu had them

        this._rawHold = false;
        this._prevRaw = false;
        this._toggled = false;
        this._mouseHold = false;
        this._touchHold = null;
        this._touchMove = null;
        this._keys = new Set();

        // When embedded in a page (itch.io), keys the game consumes must not scroll the page, Tab must not
        // walk focus out, and a key held while focus leaves is released (its keyup goes elsewhere).
        const control = t => t instanceof Element && !!t.closest('input, select, textarea, button, a[href], dialog');
        const CONSUMED = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);
        window.addEventListener('keydown', e => {
            if (control(e.target)) return; // the menu's own buttons keep their keys
            if (CONSUMED.has(e.code) || e.key === 'Tab') e.preventDefault();
            if (e.repeat) return;
            this._keys.add(e.code);
        });
        window.addEventListener('keyup', e => this._keys.delete(e.code));
        const release = () => {
            this._keys.clear();
            this._mouseHold = false;
            this._touchHold = null;
            this._touchMove = null;
        };
        this.releaseAll = release;
        window.addEventListener('blur', release);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) release();
        });
        canvas.addEventListener('wheel', e => e.preventDefault(), { passive: false });

        canvas.addEventListener('mousedown', e => {
            if (e.button === 0) this._mouseHold = true;
        });
        window.addEventListener('mouseup', e => {
            if (e.button === 0) this._mouseHold = false;
        });
        canvas.addEventListener('contextmenu', e => e.preventDefault());

        canvas.addEventListener('touchstart', e => this._onTouch(e, 'start'), { passive: false });
        canvas.addEventListener('touchmove', e => this._onTouch(e, 'move'), { passive: false });
        canvas.addEventListener('touchend', e => this._onTouch(e, 'end'), { passive: false });
        canvas.addEventListener('touchcancel', e => this._onTouch(e, 'end'), { passive: false });
    }

    _onTouch(e, phase) {
        e.preventDefault();
        const w = this.canvas.clientWidth;
        for (const t of e.changedTouches) {
            if (phase === 'start') {
                if (t.clientX < w / 2 && !this._touchMove) this._touchMove = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, t0: performance.now(), dragged: false };
                else if (!this._touchHold) this._touchHold = { id: t.identifier };
            } else if (phase === 'move') {
                if (this._touchMove?.id === t.identifier) {
                    const m = this._touchMove;
                    m.x = t.clientX;
                    m.y = t.clientY;
                    if (Math.hypot(m.x - m.x0, m.y - m.y0) > 12) m.dragged = true;
                }
            } else {
                if (this._touchMove?.id === t.identifier) this._touchMove = null;
                if (this._touchHold?.id === t.identifier) this._touchHold = null;
            }
        }
    }

    _gamepad() {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const p of pads) if (p && p.connected) return p;
        return null;
    }

    /** Controller rumble where available. Never required to play. */
    rumble(strength = 0.3, ms = 120) {
        const p = this._gamepad();
        p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, weakMagnitude: strength, strongMagnitude: strength * 0.6 }).catch?.(() => {});
    }

    update() {
        let x = 0, y = 0;
        const k = this._keys;
        if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
        if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
        if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
        if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;

        let hold = this._mouseHold || k.has('Space') || k.has('Enter') || k.has('KeyE') || k.has('KeyF') || !!this._touchHold;
        // A touch on the move side that stays put is a hold too: a tap and hold works anywhere.
        const tm = this._touchMove;
        if (tm && !tm.dragged && performance.now() - tm.t0 > 180) hold = true;

        const pad = this._gamepad();
        if (pad) {
            const dz = 0.18;
            const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
            if (!this.padBlocked && Math.hypot(ax, ay) > dz) {
                x += ax;
                y -= ay;
            }
            let padHold = false;
            for (let i = 0; i < 8; i++) if (pad.buttons[i]?.pressed) padHold = true; // face buttons, bumpers, triggers
            // A press that chose a menu option is not a hold in the game: it counts once let go.
            if (this.padBlocked) this._padLatch = true;
            else if (!padHold) this._padLatch = false;
            if (padHold && !this._padLatch) hold = true;
            if (pad.buttons[12]?.pressed) y += 1;
            if (pad.buttons[13]?.pressed) y -= 1;
            if (pad.buttons[14]?.pressed) x -= 1;
            if (pad.buttons[15]?.pressed) x += 1;
        }

        if (this._touchMove) {
            const dx = this._touchMove.x - this._touchMove.x0, dy = this._touchMove.y - this._touchMove.y0;
            const r = 50;
            if (Math.hypot(dx, dy) > 8) {
                x += dx / r;
                y -= dy / r;
            }
        }

        this.move.set(x, y);
        if (this.move.length() > 1) this.move.normalize();

        // Resolve press, release and toggle-to-hold.
        const rawPressed = hold && !this._prevRaw;
        if (rawPressed) this.pressId++; // a real press edge; re-enabling input doesn't make a new one
        this._prevRaw = hold;
        let resolved = hold;
        if (settings.toggleHold) {
            if (rawPressed) this._toggled = !this._toggled;
            resolved = this._toggled;
        }
        if (!this.enabled) {
            resolved = false;
            this._toggled = false;
            this.move.set(0, 0);
        }
        this.pressed = resolved && !this.holding;
        this.released = !resolved && this.holding;
        this.holding = resolved;
    }

    /** Clear a toggled hold, e.g. when a moment resolves on its own. */
    forceRelease() {
        this._toggled = false;
    }
}
