// Audio meter for checks without ears. Taps the master and each bus with analysers and keeps
// peak, loudest 400 ms RMS, and the times anything came within 1 dB of full scale.
//   ...|eval:import('/tools/audiometer.js').then(m=>m.start())|<play>|eval:import('/tools/audiometer.js').then(m=>m.report())
// Audio runs on the real clock while manualTime steps the game, so levels are real but the
// timeline is stretched; judge loudness and balance, not timing.

let meter = null;

export function start() {
    const a = window.game.audio;
    const ctx = a.ctx;
    const taps = { output: a.output, master: a.master, music: a.musicBus, sfx: a.sfxBus, narrator: a.narratorBus };
    meter = { ctx, rows: {}, timer: null, t0: performance.now() };
    for (const [name, node] of Object.entries(taps)) {
        if (!node) continue;
        const an = ctx.createAnalyser();
        an.fftSize = 2048;
        node.connect(an);
        const buf = new Float32Array(an.fftSize);
        meter.rows[name] = { an, buf, peak: 0, rmsMax: 0, win: [], hot: 0, active: 0, ticks: 0 };
    }
    meter.timer = setInterval(() => {
        for (const r of Object.values(meter.rows)) {
            r.an.getFloatTimeDomainData(r.buf);
            let p = 0, s = 0;
            for (const v of r.buf) {
                const x = Math.abs(v);
                if (x > p) p = x;
                s += v * v;
            }
            const rms = Math.sqrt(s / r.buf.length);
            r.peak = Math.max(r.peak, p);
            r.win.push(rms);
            if (r.win.length > 8) r.win.shift(); // about 400 ms at 50 ms ticks
            r.rmsMax = Math.max(r.rmsMax, Math.sqrt(r.win.reduce((q, v) => q + v * v, 0) / r.win.length));
            if (p > 0.89) r.hot++; // within 1 dB of full scale
            if (rms > 0.003) r.active++;
            r.ticks++;
        }
    }, 50);
    return 'metering';
}

export function report() {
    clearInterval(meter.timer);
    const db = x => (x > 0 ? (20 * Math.log10(x)).toFixed(1) : '-inf');
    const out = {};
    for (const [name, r] of Object.entries(meter.rows)) {
        out[name] = { peak_dBFS: db(r.peak), loudest_rms_dBFS: db(r.rmsMax), near_clip_ticks: r.hot, audible_share: (r.active / Math.max(1, r.ticks)).toFixed(2) };
    }
    return JSON.stringify(out);
}
