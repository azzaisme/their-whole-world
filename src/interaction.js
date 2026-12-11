// The interaction system. Every milestone follows the same steps:
//   1. signal   - the child or object shows an opportunity (body language, a faint ring of light)
//   2. approach - the parent comes within a generous range
//   3. align    - the two line up smoothly, no visible teleporting
//   4. hold     - the player holds
//   5. respond  - the child responds while the hold lasts
//   6. resolve  - the player releases, or the moment resolves on its own
// Then any memory it creates is recorded. Releasing is always safe: a moment never fails.

import { Vec3 } from 'playcanvas';

export class Moment {
    /**
     * spec: {
     *   id, range (metres), where(): Vec3 (the opportunity's position),
     *   onSignal(), onAlign(), onHoldStart(), onHold(dt, ctx) -> true when the moment is complete,
     *   onRelease(early: bool), onResolve(), memory: { key, value } | null,
     *   lingerMax: seconds the game waits at most once complete before resolving by itself
     * }
     */
    constructor(spec) {
        this.spec = { range: 1.2, lingerMax: 6, ...spec };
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
        moment.state = 'signal';
        moment.spec.onSignal?.();
        return new Promise(resolve => {
            moment._resolve = resolve;
        });
    }

    update(dt) {
        const m = this.active;
        if (!m) return;
        const { input, parent } = this.game;
        const s = m.spec;

        const near = s.where ? parent.position.distance(s.where()) <= s.range : true;

        if (m.state === 'signal' && near && input.holding) {
            m.state = 'holding';
            s.onAlign?.();
            s.onHoldStart?.();
        } else if (m.state === 'holding') {
            if (!input.holding) {
                m.state = m.complete ? 'resolving' : 'signal';
                s.onRelease?.(!m.complete);
                if (!m.complete) s.onSignal?.(); // the child invites another try
            } else {
                m.heldFor += dt;
                if (!m.complete && s.onHold?.(dt, { heldFor: m.heldFor, move: input.move }) === true) {
                    m.complete = true;
                    s.onComplete?.();
                }
                if (m.complete) {
                    // Holding longer just lets the moment linger. The game never waits forever on a hold.
                    m.lingered += dt;
                    if (m.lingered >= s.lingerMax) {
                        m.state = 'resolving';
                        input.forceRelease();
                        s.onRelease?.(false);
                    }
                }
            }
        }

        if (m.state === 'resolving') {
            m.state = 'done';
            s.onResolve?.();
            if (s.memory) this.game.memory.record(s.memory.key, s.memory.value);
            this.active = null;
            m._resolve();
        }
    }
}

export { Vec3 };
