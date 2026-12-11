// The lullaby. One original melody written as note data, played through sampled piano
// (Salamander Grand Piano, CC-BY 3.0, Alexander Holm) plus a few soft synth layers.
// Each chapter switches parts on or off; the payoff is recognising the same tune at the end.
// The heartbeat runs on this clock so it always stays in time.

// F major, 3/4, 16 bars. Notes are [name, beats]; null is a rest.
const MELODY = [
    // A
    [['A4', 2], ['C5', 1]], [['F5', 2], ['E5', 1]], [['D5', 1], ['C5', 1], ['A4', 1]], [['C5', 3]],
    [['Bb4', 2], ['D5', 1]], [['C5', 2], ['A4', 1]], [['G4', 1], ['A4', 1], ['Bb4', 1]], [['A4', 3]],
    // A'
    [['A4', 2], ['C5', 1]], [['F5', 2], ['G5', 1]], [['A5', 1], ['G5', 1], ['F5', 1]], [['D5', 3]],
    [['C5', 2], ['A4', 1]], [['Bb4', 1], ['G4', 1], ['E4', 1]], [['F4', 3]], [[null, 3]]
];

// One chord per bar: root, third, fifth (bass plays the root an octave or two down).
const CHORDS = [
    ['F', 'A', 'C'], ['C', 'E', 'G'], ['Bb', 'D', 'F'], ['F', 'A', 'C'],
    ['Bb', 'D', 'F'], ['F', 'A', 'C'], ['C', 'E', 'G'], ['F', 'A', 'C'],
    ['F', 'A', 'C'], ['D', 'F', 'A'], ['F', 'A', 'C'], ['Bb', 'D', 'F'],
    ['F', 'A', 'C'], ['C', 'E', 'Bb'], ['F', 'A', 'C'], ['F', 'A', 'C']
];

// The resolution at the very end: warmer, fuller.
const FINAL_CHORD = ['F3', 'C4', 'F4', 'A4', 'C5', 'F5'];

/**
 * Arrangements. Layers: melody, bass, arp (gentle arpeggio), pad (sustained chord),
 * box (a music-box doubling an octave up). Values are levels 0..1. bars: which bars play (null = all).
 */
export const ARRANGEMENTS = {
    silent: {},
    birth: { melody: 0.55, pad: 0.12, sparse: true },
    play: { melody: 0.6, bass: 0.35, box: 0.22, pad: 0.1 },
    grow: { melody: 0.6, bass: 0.4, arp: 0.28, pad: 0.18 },
    independence: { melody: 0.45, bass: 0.3, pad: 0.22, space: true },
    teen: { melody: 0.35, pad: 0.25, space: true },
    quiet: { pad: 0.16, bass: 0.15, space: true },
    hospital: { pad: 0.08 },
    second: { melody: 0.6, pad: 0.2, arp: 0.2, bass: 0.3 }
};

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export function midi(name) {
    const m = /^([A-G][b#]?)(-?\d)$/.exec(name);
    return 12 * (+m[2] + 1) + NOTE[m[1]];
}
const freq = n => 440 * Math.pow(2, (n - 69) / 12);

const SAMPLE_NOTES = ['A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6', 'Fs6', 'A6', 'C2', 'Ds2', 'Fs2', 'C7'];

export class Music {
    constructor(ctx, out) {
        this.ctx = ctx;
        this.out = out;
        this.bpm = 64;
        this.samples = new Map(); // midi -> AudioBuffer
        this.layers = {};
        for (const name of ['melody', 'bass', 'arp', 'pad', 'box']) {
            const g = ctx.createGain();
            g.gain.value = 0;
            g.connect(out);
            this.layers[name] = g;
        }
        // A soft room: a feedback delay as a cheap reverb tail.
        this.verb = ctx.createDelay(1);
        this.verb.delayTime.value = 0.23;
        const fb = ctx.createGain();
        fb.gain.value = 0.35;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2200;
        this.verb.connect(lp).connect(fb).connect(this.verb);
        const wet = ctx.createGain();
        wet.gain.value = 0.25;
        lp.connect(wet).connect(out);
        for (const g of Object.values(this.layers)) g.connect(this.verb);

        this.arrangement = 'silent';
        this.playing = false;
        this.bar = 0;
        this.beat = 0;
        this.nextTime = 0;
        this.listeners = new Set(); // beat listeners (heartbeat)
        this._pads = [];
        this._ending = false;
    }

    async load(base = './audio/piano/') {
        await Promise.all(
            SAMPLE_NOTES.map(async n => {
                try {
                    const res = await fetch(`${base}${n}.mp3`);
                    if (!res.ok) return;
                    const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
                    this.samples.set(midi(n.replace('s', '#')), buf);
                } catch {
                    /* a missing sample falls back to the nearest one, or to a soft sine */
                }
            })
        );
    }

    get beatDur() {
        return 60 / this.bpm;
    }

    /** Play one piano note at a time on the audio clock. */
    piano(note, time, dur, vel, layer) {
        const n = typeof note === 'string' ? midi(note) : note;
        let best = null, bestD = 99;
        for (const k of this.samples.keys()) {
            const d = Math.abs(k - n);
            if (d < bestD) {
                bestD = d;
                best = k;
            }
        }
        const g = this.ctx.createGain();
        g.connect(this.layers[layer]);
        if (best === null) {
            const o = this.ctx.createOscillator();
            o.type = 'triangle';
            o.frequency.value = freq(n);
            g.gain.setValueAtTime(0, time);
            g.gain.linearRampToValueAtTime(vel * 0.3, time + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, time + dur + 1.5);
            o.connect(g);
            o.start(time);
            o.stop(time + dur + 1.6);
            return;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.samples.get(best);
        src.playbackRate.value = Math.pow(2, (n - best) / 12);
        g.gain.setValueAtTime(vel, time);
        g.gain.setValueAtTime(vel, time + dur);
        g.gain.exponentialRampToValueAtTime(0.0001, time + dur + 2.2);
        src.connect(g);
        src.start(time);
        src.stop(time + dur + 2.3);
    }

    /** A music-box ping: a bright sine with a quick decay. */
    ping(note, time, vel) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.value = freq(midi(note) + 12);
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(vel * 0.25, time + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, time + 1.2);
        o.connect(g).connect(this.layers.box);
        o.start(time);
        o.stop(time + 1.3);
    }

    /** The pad: a slow, breathy chord that follows the harmony. */
    padChord(chord, time, dur) {
        const notes = chord.map((n, i) => 12 * 4 + NOTE[n] + (i > 0 && NOTE[n] < NOTE[chord[0]] ? 12 : 0));
        for (const n of notes) {
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0, time);
            g.gain.linearRampToValueAtTime(0.06, time + dur * 0.4);
            g.gain.linearRampToValueAtTime(0, time + dur + 0.4);
            for (const detune of [-6, 6]) {
                const o = this.ctx.createOscillator();
                o.type = 'triangle';
                o.frequency.value = freq(n);
                o.detune.value = detune;
                o.connect(g);
                o.start(time);
                o.stop(time + dur + 0.5);
            }
            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 900;
            g.connect(lp).connect(this.layers.pad);
        }
    }

    /** Switch arrangement; layers crossfade over a few seconds. */
    setArrangement(name, fade = 4) {
        this.arrangement = name;
        const a = ARRANGEMENTS[name] ?? {};
        const t = this.ctx.currentTime;
        for (const [k, g] of Object.entries(this.layers)) {
            g.gain.cancelScheduledValues(t);
            g.gain.setValueAtTime(g.gain.value, t);
            g.gain.linearRampToValueAtTime(a[k] ?? 0, t + fade);
        }
        if (!this.playing && name !== 'silent') this.start();
    }

    /** Start from bar 1 (the reveal calls this so the first notes always land the same way). */
    start(fromBar = 0) {
        this.playing = true;
        this.bar = fromBar;
        this.beat = 0;
        this.nextTime = this.ctx.currentTime + 0.1;
        clearInterval(this._timer);
        this._timer = setInterval(() => this._schedule(), 25);
    }

    stop() {
        this.playing = false;
        clearInterval(this._timer);
    }

    onBeat(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    _schedule() {
        const ctx = this.ctx;
        // After a throttled background tab, skip the missed beats instead of playing them all at once.
        if (this.nextTime < ctx.currentTime - 0.1) this.nextTime = ctx.currentTime + 0.05;
        while (this.nextTime < ctx.currentTime + 0.15) {
            const time = this.nextTime;
            const a = ARRANGEMENTS[this.arrangement] ?? {};
            const bar = this.bar % 16;
            // Sparse: only the first phrase of each pass, then breathe. Space: skip every other pass.
            const pass = Math.floor(this.bar / 16);
            const muted = (a.sparse && bar >= 8) || (a.space && pass % 2 === 1 && bar < 8);
            if (this.beat === 0) {
                let at = 0;
                if (!muted) {
                    for (const [n, beats] of MELODY[bar]) {
                        if (n) {
                            this.piano(n, time + at * this.beatDur, beats * this.beatDur, 0.5 + 0.1 * Math.random(), 'melody');
                            if (a.box) this.ping(n, time + at * this.beatDur, 0.8);
                        }
                        at += beats;
                    }
                }
                const ch = CHORDS[bar];
                this.piano(`${ch[0]}2`, time, 2 * this.beatDur, 0.4, 'bass');
                this.padChord(ch, time, 3 * this.beatDur);
                if (a.arp) {
                    [0, 1, 2, 1, 2, 1].forEach((k, i) => this.piano(`${ch[k]}${k === 0 ? 3 : 3}`, time + i * this.beatDur * 0.5, this.beatDur * 0.5, 0.25, 'arp'));
                }
            } else if (this.beat === 2) {
                const ch = CHORDS[bar];
                this.piano(`${ch[2]}2`, time, this.beatDur, 0.28, 'bass');
            }
            const b = this.beat;
            const delay = Math.max(0, (time - ctx.currentTime) * 1000);
            setTimeout(() => this.listeners.forEach(fn => fn(b, time)), delay);
            this.beat = (this.beat + 1) % 3;
            if (this.beat === 0) this.bar++;
            this.nextTime += this.beatDur;
        }
    }

    /**
     * A rising phrase on the chord of the moment: the lift when a child sets off on their own.
     * Its own gain, so it sounds in every arrangement, and always in the key of what is playing.
     */
    flourish(level = 1) {
        const ctx = this.ctx;
        if (!this.layers.flourish) {
            this.layers.flourish = ctx.createGain();
            this.layers.flourish.gain.value = 0.55;
            this.layers.flourish.connect(this.out);
        }
        const ch = CHORDS[(this.bar ?? 0) % 16];
        const t = ctx.currentTime + 0.03;
        const notes = [`${ch[0]}4`, `${ch[1]}4`, `${ch[2]}4`, `${ch[0]}5`, `${ch[1]}5`].map(midi);
        for (let i = 1; i < notes.length; i++) while (notes[i] <= notes[i - 1]) notes[i] += 12;
        notes.forEach((n, i) => this.piano(n, t + i * 0.11, 0.6 + i * 0.15, (0.28 + 0.05 * i) * level, 'flourish'));
    }

    /** The lullaby resolves warmer and fuller: one held final chord. */
    resolve() {
        const t = this.ctx.currentTime + 0.1;
        FINAL_CHORD.forEach((n, i) => this.piano(n, t + i * 0.12, 5, 0.42, 'melody'));
        this.layers.melody.gain.setTargetAtTime(0.7, t, 0.5);
    }
}
