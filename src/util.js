// Small helpers shared by every system: easing, damping and time-based waiting.

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const rand = (lo, hi) => lo + Math.random() * (hi - lo);

export const ease = {
    linear: t => t,
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuad: t => 1 - (1 - t) * (1 - t)
};

/** Frame-rate independent exponential approach: move `current` toward `target` at `rate` per second. */
export const damp = (current, target, rate, dt) => lerp(current, target, 1 - Math.exp(-rate * dt));

/**
 * A clock driven by the app's update loop, so waits and tweens pause with the game
 * and stay in step with rendering.
 */
export class Clock {
    constructor() {
        this.time = 0;
        this._tasks = new Set();
    }

    update(dt) {
        this.time += dt;
        for (const task of [...this._tasks]) {
            if (task(dt) === true) this._tasks.delete(task);
        }
    }

    /** Resolve after `seconds` of game time. */
    wait(seconds) {
        return new Promise(resolve => {
            let t = 0;
            this._tasks.add(dt => {
                t += dt;
                if (t >= seconds) {
                    resolve();
                    return true;
                }
                return false;
            });
        });
    }

    /** Call `fn(eased t)` every frame for `seconds`, then resolve. */
    tween(seconds, fn, easing = ease.inOutSine) {
        return new Promise(resolve => {
            let t = 0;
            fn(easing(0));
            this._tasks.add(dt => {
                t += dt;
                const k = seconds <= 0 ? 1 : clamp(t / seconds);
                fn(easing(k));
                if (k >= 1) {
                    resolve();
                    return true;
                }
                return false;
            });
        });
    }

    /** Run `fn(dt)` every frame until it returns true. */
    every(fn) {
        return new Promise(resolve => {
            this._tasks.add(dt => {
                if (fn(dt)) {
                    resolve();
                    return true;
                }
                return false;
            });
        });
    }
}
