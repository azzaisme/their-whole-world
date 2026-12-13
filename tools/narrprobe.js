// Narrator probe for checks without ears: logs every line the narrator plays, on the game clock.
// Install before the chapter plays (it waits for the game), then play, then read the report:
//   node tools/screenshot.mjs "<url>?skipMenu=1&manualTime=1&chapter=3" out \
//     "eval:import('/tools/narrprobe.js').then(m=>m.install())|t3|eval:import('/tools/autoplay.js').then(m=>m.autoplay())|t10|eval:import('/tools/narrprobe.js').then(m=>m.report())"
// Per line: start and end (game seconds), clip length, voiced or subtitle-only, the chapter at
// start and end, how long a hold was down while it spoke, the music duck gain mid-line, and how
// long the subtitle showed. The report flags lines that overlap, play over a hold, or run past a
// chapter change, and every line asked for but dropped.

const rows = [];
const asked = [];

export async function install({ unlock = true } = {}) {
    while (!window.game?.narrator || !window.game.ready) await new Promise(r => setTimeout(r, 100));
    await window.game.ready;
    const game = window.game;
    const n = game.narrator;
    if (n.__probe) return 'already installed';
    n.__probe = true;
    if (unlock) {
        await game.audio.unlock();
        await game.audio.ctx?.resume?.();
        await n.load();
    }
    const say = n.say.bind(n);
    n.say = (id, opts = {}) => {
        asked.push({ id, t: +game.clock.time.toFixed(2), chapter: game.state().chapter, opts });
        return say(id, opts);
    };
    const play = n._play.bind(n);
    n._play = async id => {
        const buf = n.buffers.get(id);
        const row = {
            id,
            start: +game.clock.time.toFixed(2),
            clip: buf ? +buf.duration.toFixed(2) : null,
            chapter: game.state().chapter,
            heldDuring: 0,
            heldAtStart: !!game.input.holding,
            subtitle: 0,
            duck: null
        };
        rows.push(row);
        let el = 0;
        let done = false;
        game.clock.every(dt => {
            el += dt;
            if (game.input.holding) row.heldDuring += dt;
            if (n.el?.classList.contains('show')) row.subtitle += dt;
            if (row.duck === null && el > Math.min(1, (row.clip ?? 1) / 2)) row.duck = +(game.audio.musicDuck?.gain.value ?? NaN).toFixed(2);
            return done;
        });
        await play(id);
        done = true;
        row.end = +game.clock.time.toFixed(2);
        row.endChapter = game.state().chapter;
        row.heldDuring = +row.heldDuring.toFixed(2);
        row.subtitle = +row.subtitle.toFixed(2);
    };
    return `probe on: ${n.available.size} voiced lines, ctx ${game.audio.ctx?.state}`;
}

export function report() {
    const out = [];
    let prevEnd = -Infinity;
    for (const r of rows) {
        const flags = [];
        if (r.start < prevEnd - 0.01) flags.push('OVERLAP');
        if (r.heldAtStart || r.heldDuring > 0.05) flags.push(`HOLD ${r.heldDuring}s`);
        if (r.end === undefined) flags.push('STILL PLAYING');
        else if (r.endChapter !== r.chapter) flags.push(`CHAPTER ${r.chapter}->${r.endChapter}`);
        if (r.clip === null) flags.push('NO VOICE');
        out.push(`${String(r.start).padStart(7)}-${String(r.end ?? '?').padEnd(7)} ${r.id.padEnd(13)} clip ${r.clip}s sub ${r.subtitle}s duck ${r.duck} ${flags.join(' ')}`);
        prevEnd = r.end ?? Infinity;
    }
    const played = new Set(rows.map(r => r.id));
    const dropped = asked.filter(a => !played.has(a.id)).map(a => `${a.id}@${a.t}`);
    const twice = rows.map(r => r.id).filter((id, i, a) => a.indexOf(id) !== i);
    out.push(`asked ${asked.length}, played ${rows.length}; dropped: ${dropped.join(' ') || 'none'}; played twice: ${twice.join(' ') || 'none'}`);
    return out.join('\n');
}
