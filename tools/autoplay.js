// Autoplay for checks: plays the current chapter to its end the way a patient player would.
// Walks the parent onto each moment (or to any hint ring), holds until the moment resolves,
// lets go, and repeats. Dev server only, with manualTime:
//   node tools/screenshot.mjs "http://localhost:5179/?skipMenu=1&manualTime=1&chapter=4" out "t3|eval:import('/tools/autoplay.js').then(m=>m.autoplay())"
// Resolves with a log of what happened, and any crash the game recorded on the way.

// steer: keys to hold down while a held moment has not completed yet, for moments you walk
// through (chapter 4's walk to school: ['KeyD', 'KeyS'] heads for the gate).
// timers: also yield to the browser's timers each step, so the music scheduler (a 25 ms
// interval) keeps running; use it with tools/audiometer.js.
// pauseAt: stop after this many seconds of play and keep everything (a held key stays held), so a
// screenshot step can run; call autoplay({ resume: true, pauseAt: ... }) to carry on from there.
// pauseOn: [momentId, seconds, 'hold' | 'release'] pauses that many seconds after that moment is
// first held (or let go), so look checks land on the same beat even when a chapter's timing moves.
export async function autoplay({ maxSeconds = 300, holdMax = 40, through = false, steer = [], timers = false, pauseAt = Infinity, pauseOn = null, resume = false } = {}) {
    const game = window.game;
    const keys = game.input._keys;
    const start = game.state().chapter;
    const log = [];
    const dt = 1 / 30;
    let t = 0, held = 0, holding = null, idle = 0;
    const press = () => keys.add('Space');
    const lift = () => keys.delete('Space');
    const ended = () => document.getElementById('end')?.classList.contains('show');
    if (resume && window.__autoplay) {
        ({ t, held, holding, idle, through } = window.__autoplay);
        log.push(...window.__autoplay.log);
    } else localStorage.removeItem('twww.crashes');

    const startChapter = resume && window.__autoplay ? window.__autoplay.start : start;
    // When each moment was first held and let go (kept across resumes).
    const marks = (resume && window.__autoplay?.marks) || {};
    const onKey = pauseOn ? `${pauseOn[0]}:${pauseOn[2] ?? 'hold'}` : null;
    let onAt = onKey && marks[onKey] !== undefined ? marks[onKey] + pauseOn[1] : Infinity;
    const mark = (id, what) => {
        marks[`${id}:${what}`] ??= t;
        if (`${id}:${what}` === onKey && onAt === Infinity) onAt = t + pauseOn[1];
    };
    while (t < maxSeconds) {
        if (t >= pauseAt || t >= onAt) {
            window.__autoplay = { t, held, holding, idle, through, log: [], start: startChapter, marks };
            return `paused at ${t.toFixed(1)}\n${log.join('\n')}`;
        }
        const m = game.interactions.active;
        if (holding) {
            held += dt;
            for (const k of steer) (held > 1.5 && !holding.complete ? keys.add(k) : keys.delete(k));
            const gone = !m || m !== holding || m.state === 'signal' || m.state === 'done';
            if (gone || held > holdMax) {
                log.push(`${t.toFixed(1)} release ${holding.spec.id} after ${held.toFixed(1)}s${held > holdMax ? ' (gave up)' : ''}`);
                mark(holding.spec.id, 'release');
                lift();
                for (const k of steer) keys.delete(k);
                holding = null;
            }
        } else if (m && m.state === 'signal' && !m.needFresh) {
            const w = m.spec.where?.();
            if (w) game.parent.place([w.x, 0, w.z]);
            press();
            holding = m;
            held = 0;
            log.push(`${t.toFixed(1)} hold ${m.spec.id}`);
            mark(m.spec.id, 'hold');
        } else if (!m && game.hint.target && game.input.enabled) {
            // A ring with no moment: somewhere to walk to (the gate in chapter 7).
            idle += dt;
            if (idle > 3) {
                const p = game.hint.target();
                game.parent.place([p.x, 0, p.z]);
                log.push(`${t.toFixed(1)} walk to ring`);
                idle = 0;
            }
        }
        if (ended()) {
            log.push(`${t.toFixed(1)} title shown`);
            if (!through) break;
            lift();
            game.step(0.5);
            press();
            game.step(0.2);
            lift();
            through = false;
        }
        if (game.state().chapter !== startChapter && !holding) {
            log.push(`${t.toFixed(1)} chapter ${game.state().chapter}`);
            break;
        }
        game.step(dt);
        for (let k = 0; k < 30; k++) await null;
        if (timers) await new Promise(r => setTimeout(r, 0));
        t += dt;
    }
    lift();
    if (t >= maxSeconds) log.push(`${t.toFixed(1)} stopped: out of time`);
    log.push(`crashes: ${localStorage.getItem('twww.crashes') ?? 'none'}`);
    return log.join('\n');
}
