// Sound effects, synthesised so they ship with no files: cloth, footsteps, the rocking chair,
// blocks clacking, bicycle wheels, doors, birds, wind, room tone, and soft wordless giggles.
// Swap any of them for recorded CC0 sounds later (see ASSETS.md); the names stay the same.

export class Sfx {
    constructor(ctx, out) {
        this.ctx = ctx;
        this.out = out;
        const len = ctx.sampleRate * 2;
        this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        let b = 0;
        for (let i = 0; i < len; i++) {
            // Slightly pinked noise.
            b = 0.97 * b + 0.03 * (Math.random() * 2 - 1);
            d[i] = (Math.random() * 2 - 1) * 0.5 + b * 4;
        }
        this.ambience = {};
    }

    get now() {
        return this.ctx.currentTime;
    }

    _noise(time, dur, { type = 'bandpass', freq = 1000, q = 1, gain = 0.2, attack = 0.005, out = this.out } = {}) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        const f = this.ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(gain, time + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
        src.connect(f).connect(g).connect(out);
        src.start(time, Math.random());
        src.stop(time + dur + 0.05);
        return { f, g };
    }

    _tone(time, f0, f1, dur, { type = 'sine', gain = 0.2, out = this.out } = {}) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f0, time);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), time + dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(gain, time + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
        o.connect(g).connect(out);
        o.start(time);
        o.stop(time + dur + 0.05);
    }

    step(vol = 1) {
        this._noise(this.now, 0.12, { type: 'lowpass', freq: 500, gain: 0.08 * vol });
    }

    cloth(vol = 1) {
        this._noise(this.now, 0.35, { type: 'bandpass', freq: 2500, q: 0.6, gain: 0.08 * vol, attack: 0.015 });
    }

    creak() {
        this._tone(this.now, 180, 140, 0.4, { type: 'sawtooth', gain: 0.015 });
        this._noise(this.now, 0.4, { type: 'bandpass', freq: 900, q: 8, gain: 0.03, attack: 0.1 });
    }

    clack(vol = 1, pitch = 1) {
        const t = this.now;
        this._noise(t, 0.06, { type: 'bandpass', freq: 2200 * pitch, q: 4, gain: 0.25 * vol });
        this._tone(t, 900 * pitch, 700 * pitch, 0.07, { type: 'triangle', gain: 0.08 * vol });
    }

    /** A little tower falling: a run of clacks. */
    clatter(n = 6) {
        for (let i = 0; i < n; i++) setTimeout(() => this.clack(0.8 - i * 0.08, 0.8 + Math.random() * 0.5), i * 60 + Math.random() * 40);
    }

    scribble() {
        for (let i = 0; i < 6; i++) setTimeout(() => this._noise(this.now, 0.08, { type: 'highpass', freq: 3000, gain: 0.03 }), i * 70);
    }

    door() {
        this._tone(this.now, 120, 70, 0.3, { type: 'sine', gain: 0.2 });
        this._noise(this.now, 0.2, { type: 'lowpass', freq: 400, gain: 0.1 });
    }

    /** The click of the reveal light catching. */
    flick(vol = 1) {
        this._noise(this.now, 0.05, { type: 'highpass', freq: 4000, gain: 0.03 * vol });
    }

    puff() {
        this._noise(this.now, 0.5, { type: 'lowpass', freq: 700, gain: 0.25, attack: 0.03 });
    }

    /**
     * Soft wordless giggles: short voiced bursts through two formants, falling in pitch.
     * pitch ~ 1 child, higher for little ones. Kept quiet: a background sound.
     */
    giggle(pitch = 1, vol = 1) {
        const ctx = this.ctx;
        const t0 = this.now + 0.02;
        const n = 3 + Math.floor(Math.random() * 3);
        const base = 420 * pitch;
        const out = ctx.createGain();
        out.gain.value = 0.11 * vol;
        out.connect(this.out);
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.value = 900 * pitch;
        f1.Q.value = 4;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.value = 2400 * pitch;
        f2.Q.value = 5;
        f1.connect(out);
        f2.connect(out);
        for (let i = 0; i < n; i++) {
            const t = t0 + i * 0.13;
            const o = ctx.createOscillator();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(base * (1.15 - i * 0.05), t);
            o.frequency.exponentialRampToValueAtTime(base * (0.95 - i * 0.05), t + 0.09);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(1, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
            o.connect(g);
            g.connect(f1);
            g.connect(f2);
            o.start(t);
            o.stop(t + 0.12);
            // A breathy 'h' at the start of each burst.
            this._noise(t - 0.02, 0.05, { type: 'highpass', freq: 2000, gain: 0.03 * vol });
        }
    }

    /** A tumble: a soft thump on the path and a rattle of the bike. */
    thud() {
        this._tone(this.now, 90, 50, 0.25, { type: 'sine', gain: 0.22 });
        this._noise(this.now, 0.25, { type: 'lowpass', freq: 500, gain: 0.18 });
        for (let i = 0; i < 3; i++) setTimeout(() => this.clack(0.35 - i * 0.08, 1.6 + Math.random() * 0.4), 60 + i * 70);
    }

    /**
     * A small child crying, wordless and quiet: a hitched breath in, then two or three falling,
     * wavering 'uh' sounds through low vowel formants. strength 0..1 eases it toward sniffles.
     */
    sob(pitch = 1, vol = 1, strength = 1) {
        const ctx = this.ctx;
        const t0 = this.now + 0.02;
        // The catch of breath before.
        this._noise(t0, 0.22, { type: 'bandpass', freq: 1700, q: 1.2, gain: 0.035 * vol, attack: 0.15 });
        const n = strength > 0.4 ? 2 + Math.floor(Math.random() * 2) : 1;
        const base = 380 * pitch;
        const out = ctx.createGain();
        out.gain.value = 0.09 * vol * (0.4 + 0.6 * strength);
        out.connect(this.out);
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.value = 720 * pitch;
        f1.Q.value = 3;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.value = 1350 * pitch;
        f2.Q.value = 4;
        f1.connect(out);
        f2.connect(out);
        for (let i = 0; i < n; i++) {
            const t = t0 + 0.26 + i * 0.3;
            const len = 0.22 + 0.06 * strength;
            const o = ctx.createOscillator();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(base * (1.12 - i * 0.04), t);
            o.frequency.linearRampToValueAtTime(base * (1.04 - i * 0.04), t + len * 0.4);
            o.frequency.exponentialRampToValueAtTime(base * (0.8 - i * 0.04), t + len);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(1, t + 0.04);
            g.gain.setValueAtTime(1, t + len * 0.6);
            g.gain.exponentialRampToValueAtTime(0.001, t + len);
            o.connect(g);
            g.connect(f1);
            g.connect(f2);
            o.start(t);
            o.stop(t + len + 0.02);
        }
    }

    bird() {
        const t = this.now;
        const f = 2500 + Math.random() * 1500;
        for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) this._tone(t + i * 0.12, f, f * 1.3, 0.08, { gain: 0.03 });
    }

    /** The bicycle: a soft tick that follows wheel speed (0..1). */
    wheels(speed) {
        if (!this._wheel) {
            this._wheel = { t: 0 };
        }
        this._wheelSpeed = speed;
        if (speed > 0.05 && !this._wheelTimer) {
            this._wheelTimer = setInterval(() => {
                if (this._wheelSpeed > 0.05 && this.ctx.state === 'running') this._noise(this.now, 0.03, { type: 'highpass', freq: 5000, gain: 0.02 * this._wheelSpeed });
            }, 90);
        } else if (speed <= 0.05 && this._wheelTimer) {
            clearInterval(this._wheelTimer);
            this._wheelTimer = null;
        }
    }

    /** Looping ambience beds: 'room' (low room tone), 'outdoor' (wind and birds), 'hospital' (soft air), or null. */
    setAmbience(kind) {
        const ctx = this.ctx;
        for (const [k, a] of Object.entries(this.ambience)) {
            if (k === kind) continue;
            a.g.gain.setTargetAtTime(0, this.now, 0.8);
            setTimeout(() => {
                a.src.stop();
                clearInterval(a.timer);
            }, 4000);
            delete this.ambience[k];
        }
        if (!kind || this.ambience[kind]) return;
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        g.gain.value = 0;
        const level = { room: 0.02, outdoor: 0.035, hospital: 0.015, night: 0.008 }[kind] ?? 0.02;
        f.type = 'lowpass';
        f.frequency.value = { room: 260, outdoor: 700, hospital: 400, night: 200 }[kind] ?? 300;
        src.connect(f).connect(g).connect(this.out);
        src.start();
        g.gain.setTargetAtTime(level, this.now, 1.5);
        let timer = null;
        // Birds only while the sound runs: a suspended (paused) context must not queue up a flock.
        if (kind === 'outdoor') timer = setInterval(() => this.ctx.state === 'running' && Math.random() < 0.45 && this.bird(), 1400);
        this.ambience[kind] = { src, g, timer };
    }
}
