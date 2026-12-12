// Shared helpers for chapters: transitions, framing, waiting, and putting people in places.
// Time passes through in-world transitions, never loading screens: the same camera on the same
// room at a later age, behind a short soft fade.

import { Vec3 } from 'playcanvas';
import { makeChild, ageParent } from './cast.js';
import { clamp, lerp } from './util.js';
import { SCREEN_RIGHT, SCREEN_UP } from './parent.js';
import { LOOK } from './look.js';

const fadeEl = () => document.getElementById('fade');

export function fade(game, to, seconds = 1) {
    const el = fadeEl();
    const from = +(el.style.opacity || 0);
    return game.clock.tween(seconds, k => {
        el.style.opacity = String(lerp(from, to, k));
    });
}

/** Fade out, rebuild the scene in the dark, fade back in. */
export async function transition(game, setup, { out = 1.1, inn = 1.6 } = {}) {
    game.input.enabled = false;
    game.hint.hide();
    await fade(game, 1, out);
    game.audio.sfx?.wheels(0);
    // One-off clean-up that must happen out of sight (e.g. the grandparent after the ending).
    const dark = game.onDark;
    game.onDark = null;
    dark?.();
    await setup();
    game.step?.(0); // settle poses before the picture comes back
    await game.clock.wait(0.25);
    await fade(game, 0, inn);
    game.input.enabled = true;
}

/** Replace the child with a figure of a new age. */
export function setChild(game, age) {
    game.child?.destroy();
    game.child = age ? makeChild(game.app, game.gen, age) : null;
    return game.child;
}

/** Remove the extra actors a chapter added (friends, partner). */
export function clearExtras(game) {
    // One extra failing to clean up must not leave the rest behind (still updated, still drawn).
    for (const a of game.extras) {
        try {
            a.destroy();
        } catch (e) {
            console.error('[extras] could not remove', e);
        }
    }
    game.extras.clear();
    game.tickers.clear();
}

/** Standard house setup for a chapter. */
export function atHome(game, era, preset, chapter) {
    const { stage, parent } = game;
    stage.show('house');
    stage.house.setEra(era, game.memory);
    stage.refreshShadows();
    stage.light(preset, 0);
    parent.walkable = stage.house.walkable;
    parent.obstacles = stage.house.obstacles;
    parent.releaseBaby();
    parent.figure.standPose();
    parent.faceLocked = false;
    parent.canWalk = true;
    parent.speedScale = 1;
    parent.pull = null;
    parent.figure.lookTarget = null;
    ageParent(parent, chapter);
    game.audio.sfx?.setAmbience('room');
}

/** The camera frames the parent and the child together, always keeping the parent on screen. */
export function frameBoth(game, weight = 0.5, height = 0.6) {
    return () => {
        const p = game.parent.position;
        const c = game.child?.position;
        if (c) game.camera.fit = fitHeight(game, p, c, weight);
        const f = c ? new Vec3().lerp(p, c, weight) : p.clone();
        const off = f.clone().sub(p);
        const max = game.camera.height * 0.75;
        if (off.length() > max) f.copy(p).add(off.normalize().mulScalar(max));
        f.y = height;
        return f;
    };
}

/**
 * The camera height that keeps two people framed about a point `weight` of the way from a to b:
 * the far one's distance from the middle of the frame, across and up the screen, plus room for
 * their whole body.
 */
export function fitHeight(game, a, b, weight = 0.5) {
    const d = b.clone().sub(a);
    const k = Math.max(weight, 1 - weight);
    const g = game.app.graphicsDevice;
    const aspect = g.width / Math.max(1, g.height);
    const across = Math.abs(d.dot(SCREEN_RIGHT)) * k;
    const up = Math.abs(d.dot(SCREEN_UP)) * k * Math.sin((-LOOK.camera.pitch * Math.PI) / 180);
    const m = LOOK.camera.fitMargin;
    return Math.max((across + m.across) / aspect, up + m.up);
}

/** The relationship light gathers between parent and child. */
export function lightBetween(game, weight = 0.5) {
    return () => {
        const p = game.parent.position;
        const c = game.child?.position;
        const base = c && p.distance(c) < 3 ? new Vec3().lerp(p, c, weight) : p.clone();
        if (game.light.gather > 0.01) {
            const h = game.parent.handsPosition();
            h.y = 0;
            base.lerp(base, h, game.light.gather * 0.5);
        }
        return base;
    };
}

export const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) <= r;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function until(game, fn, timeout = Infinity) {
    let t = 0;
    return game.clock.every(dt => {
        t += dt;
        return fn() || t >= timeout;
    });
}

/** Tween an entity along an arc from its position to a target, in world space. */
export function arc(game, entity, to, seconds = 0.5, height = 0.2, spin = 0) {
    const from = entity.getPosition().clone();
    const r0 = entity.getEulerAngles().clone();
    return game.clock.tween(seconds, k => {
        const p = new Vec3().lerp(from, to, k);
        p.y += Math.sin(Math.PI * k) * height;
        entity.setPosition(p);
        if (spin) entity.setEulerAngles(r0.x + spin * k, r0.y + spin * 0.6 * k, r0.z);
    });
}

/** Direction from a to b on the floor, normalised. */
export function dir(a, b) {
    const d = new Vec3(b.x - a.x, 0, b.z - a.z);
    return d.lengthSq() > 1e-8 ? d.normalize() : new Vec3(0, 0, 1);
}

export const yawTo = (a, b) => (Math.atan2(b.x - a.x, b.z - a.z) * 180) / Math.PI;

/** A short clap: both hands meet in front a few times. */
export async function clap(game, actor, times = 3) {
    const f = actor.figure;
    actor.armsBusy = true;
    for (let i = 0; i < times; i++) {
        f.setArm('left', -70, -30);
        f.setArm('right', -70, 30);
        await game.clock.wait(0.14);
        f.setArm('left', -70, 10);
        f.setArm('right', -70, -10);
        await game.clock.wait(0.14);
    }
    f.armsDown();
    actor.armsBusy = false;
}

/** A little bounce of joy. */
export function bounce(game, actor, times = 2) {
    let t = 0;
    return game.clock.every(dt => {
        t += dt;
        actor.figure.target.bob = Math.abs(Math.sin(t * 9)) * 0.06 * actor.figure.scale;
        if (t > times * 0.35) {
            actor.figure.target.bob = 0;
            return true;
        }
        return false;
    });
}

/**
 * The pull of a child who is ready to go. While you keep holding, it builds: you are drawn a step
 * after them, your heart beats harder and then quickens, the warm light and the rumble swell, and
 * the camera leans in a little. Let go and they surge off with a lift in the music. Hold on long
 * enough and they slip free by themselves (the moment's lingerMax). Chapters pose the child from
 * tug.e (0..1, eased).
 *   away(): direction the child pulls toward, on the floor (normalised), or null for no drag.
 */
export function tug(game, { away = null, build = 3.2, drag = 0.22 } = {}) {
    const { parent, light, audio, input, camera } = game;
    const s = { t: 0, e: 0, active: false, _rumble: 0, _height: null };
    s.start = () => {
        s.t = s.e = 0;
        s.active = true;
        s._height = camera.heightTarget;
    };
    s.update = dt => {
        if (!s.active) return;
        s.t = Math.min(1, s.t + dt / build);
        const e = (s.e = s.t * s.t * (3 - 2 * s.t));
        const d = away?.();
        parent.pull = d && drag ? new Vec3(d.x, 0, d.z).mulScalar(drag * e) : null;
        audio.heartbeat(1 + 0.75 * e, e);
        light.gatherTarget = 0.75 + 0.25 * e;
        camera.heightTarget = s._height * (1 - 0.07 * e);
        s._rumble -= dt;
        if (s._rumble <= 0) {
            s._rumble = 0.22;
            input.rumble(0.06 + 0.3 * e, 120);
        }
    };
    /** End the pull. surge: they set off (the lift); false: the moment ended some other way. */
    s.end = (surge = true) => {
        if (!s.active) return;
        s.active = false;
        parent.pull = null;
        if (s._height !== null) camera.heightTarget = s._height;
        if (surge) {
            light.pulse(1.5);
            audio.flourish(0.7 + 0.4 * s.e);
            input.rumble(0.55, 240);
        }
    };
    return s;
}

/**
 * The hand that was holding on stays where the other hand was for a beat after it has gone, then
 * slowly comes down, while the eyes follow them. Used when a child slips free or lets go first.
 *   watch: the actor whose going the parent watches; lean: keep leaning toward where they were.
 */
export async function emptyHand(game, actor, side = 'right', seconds = 1.1, { watch = null, lean = null } = {}) {
    const at = actor.handPosition(side);
    actor.armsBusy = true;
    actor.figure.reachFor(side, () => at);
    if (lean !== null) actor.figure.target.lean = lean;
    if (watch) actor.figure.lookTarget = () => watch.headPosition();
    await game.clock.wait(seconds);
    actor.figure.reachFor(side, null);
    actor.figure.rate = 2.5; // the arm comes down slowly, and the body straightens
    actor.figure.armsDown();
    if (lean !== null) actor.figure.target.lean = actor.stoop ?? 0;
    await game.clock.wait(1.0);
    actor.figure.rate = 6;
    actor.armsBusy = false;
    if (watch) game.clock.wait(1.5).then(() => {
        if (actor.figure.lookTarget && !actor.armsBusy) actor.figure.lookTarget = null;
    });
}

export { clamp, lerp };

/**
 * Arms round someone: each hand reaches past their side to their back, so the arms wrap the body
 * instead of pointing through it. `height` is how far up the back (0 waist, 1 shoulders);
 * `lift(side)` adds a little height for a pat.
 */
export function hugAround(actor, other, { height = 0.6, lift = () => 0 } = {}) {
    for (const side of ['left', 'right']) {
        actor.figure.reachFor(side, () => {
            const f = other.position.clone().sub(actor.position);
            f.y = 0;
            if (f.lengthSq() < 1e-6) f.set(0, 0, 1);
            f.normalize();
            // Facing +z, a figure's left is +x: left = (f.z, 0, -f.x).
            const sx = side === 'left' ? 1 : -1;
            const across = new Vec3(f.z * sx, 0, -f.x * sx);
            const s = other.figure.scale;
            const back = other.figure.parts.chest.getPosition();
            back.add(across.mulScalar(0.13 * s)).add(f.mulScalar(0.13 * s));
            back.y += (0.12 + 0.26 * height) * s + lift(side);
            return back;
        });
    }
}

const UP = new Vec3(0, 1, 0);

/**
 * Where a hand should aim so that two rigid arms, from shoulders a and b with lengths la and lb,
 * end at the same point: the lower crossing of the two reach spheres in the upright plane through
 * both shoulders. Out of reach, the hands stop short on the line between them.
 */
export function clasp(a, b, la, lb, pull = 0) {
    const u = b.clone().sub(a);
    const d = u.length();
    u.mulScalar(1 / Math.max(d, 1e-4));
    if (d >= la + lb - 1e-3) return a.clone().add(u.clone().mulScalar(d * (la / (la + lb)) - pull));
    const x = (d * d + la * la - lb * lb) / (2 * d);
    const h = Math.sqrt(Math.max(0, la * la - x * x));
    // Straight down, made square to the line between the shoulders.
    const down = UP.clone().mulScalar(-1).sub(u.clone().mulScalar(-u.y)).normalize();
    return a.clone().add(u.mulScalar(x)).add(down.mulScalar(h));
}

/** Hand in hand: a's hand on `sideA` and b's on `sideB` meet at one point between their shoulders. */
export function holdHands(a, sideA, b, sideB) {
    const arm = (f, side) => f.parts.arms[side].length;
    const at = () => clasp(a.figure.parts.arms[sideA].shoulder.getPosition(), b.figure.parts.arms[sideB].shoulder.getPosition(), arm(a.figure, sideA), arm(b.figure, sideB));
    a.figure.reachFor(sideA, at);
    b.figure.reachFor(sideB, at);
}
