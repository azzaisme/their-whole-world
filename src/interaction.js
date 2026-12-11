// The interaction system. Every milestone follows the same steps:
//   1. signal   - the child or object shows an opportunity (body language, a faint ring of light)
//   2. approach - the parent comes within a generous range
//   3. align    - the two line up smoothly, no visible teleporting
//   4. hold     - the player holds
//   5. respond  - the child responds while the hold lasts
//   6. resolve  - the player releases, or the moment resolves on its own
// Then any memory it creates is recorded. Releasing is always safe: a moment never fails.

export class Moment {
    /**
     * spec: {
     *   id, range (metres), where(): Vec3 | null (the opportunity's position; null = not available now),
     *   hint(): Vec3 (where the faint ring of light sits while waiting), hintSize,
     *   onSignal(), onHoldStart(), onHold(dt, ctx) -> true when complete, onComplete(),
     *   onLinger(dt, lingered) while still held after completing,
     *   onRelease(early: bool, outlasted: bool), onResolve(), memory: { key, value } | null,
     *   lingerMax: seconds the game waits at most once complete before resolving by itself.
     *     Then the moment ends on its own (outlasted = true): the child slips free, or lets go first.
     * }
     */
    constructor(spec) {
        this.spec = { range: 1.0, lingerMax: 6, hintSize: 1, ...spec };
        this.state = 'waiting';
        this.heldFor = 0;
        this.complete = false;
        this.lingered = 0;
    }
}

export class InteractionSystem {
    constructor(game) {
        this.game = game;
        this.active = null;
    }

    /** Run one moment to its end. Resolves when it has resolved. */
    run(moment) {
        this.active = moment;
        this._signal(moment);
        return new Promise(resolve => {
            moment._resolve = resolve;
        });
    }

    _signal(m) {
        m.state = 'signal';
        m.heldFor = 0;
        // A hold carried over from the moment before doesn't count: it needs a fresh press.
        // A press made early, while the scene was still settling, is kept: no input is dropped.
        const input = this.game.input;
        m.needFresh = input.holding && input.pressId === this._spentPress;
        m.spec.onSignal?.();
        if (m.spec.hint) this.game.hint.show(m.spec.hint, m.spec.hintSize);
    }

    /** True when the parent is within range of the opportunity right now. */
    isNear(m) {
        const s = m.spec;
        if (!s.where) return true;
        const w = s.where();
        if (!w) return false;
        const p = this.game.parent.position;
        return Math.hypot(p.x - w.x, p.z - w.z) <= s.range;
    }

    update(dt) {
        const m = this.active;
        const { input } = this.game;
        // Every press is answered, even when there is nothing to hold yet or it is out of reach:
        // the warm light gathers for a beat and cloth rustles. Press means reach, taught without words.
        const takes = m && m.state === 'signal' && !m.needFresh && this.isNear(m);
        if (input.pressed && !takes && input.enabled) {
            this.game.light.pulse(0.35);
            this.game.audio.sfx?.cloth(0.5);
        }
        if (!m) return;
        const s = m.spec;

        if (!input.holding) m.needFresh = false;
        if (m.state === 'signal' && input.holding && !m.needFresh && this.isNear(m)) {
            m.state = 'holding';
            this.game.hint.hide();
            s.onHoldStart?.();
        } else if (m.state === 'holding') {
            if (!input.holding) {
                if (m.complete) {
                    m.state = 'resolving';
                    s.onRelease?.(false, false);
                } else {
                    s.onRelease?.(true, false);
                    this._signal(m); // the child invites another try
                }
            } else {
                m.heldFor += dt;
                if (!m.complete && s.onHold?.(dt, { heldFor: m.heldFor, move: input.move }) === true) {
                    m.complete = true;
                    s.onComplete?.();
                }
                if (m.complete) {
                    // Holding longer lets the moment linger, but the game never waits forever on a hold:
                    // in the end the moment lets go of you.
                    m.lingered += dt;
                    s.onLinger?.(dt, m.lingered);
                    if (m.lingered >= s.lingerMax) {
                        m.state = 'resolving';
                        input.forceRelease();
                        s.onRelease?.(false, true);
                    }
                }
            }
        }

        if (m.state === 'resolving') {
            m.state = 'done';
            this._spentPress = input.holding ? input.pressId : -1;
            this.game.hint.hide();
            s.onResolve?.();
            if (s.memory) this.game.memory.record(s.memory.key, s.memory.value);
            this.active = null;
            m._resolve();
        }
    }

    /** Abandon the active moment (scene change). */
    cancel() {
        if (this.active) {
            this.game.hint.hide();
            const m = this.active;
            this.active = null;
            m._resolve?.();
        }
    }
}
