// The audio director. Everything here is synthesised or will be sampled from note data:
// no audio is generated from text at runtime. Day 1: the heartbeat pulse and a placeholder pad.
// The lullaby (note data through sampled piano) arrives on Day 2 and shares this clock.

import { settings } from './settings.js';

export class AudioDirector {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.bpm = 64; // the heartbeat and, later, the lullaby run on this tempo
        this._heart = null;
    }

    /** Must be called from a user gesture (the Start button). */
    unlock() {
        if (this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = settings.masterVolume;
        // A gentle low-pass on everything keeps the mix soft.
        this.tone = this.ctx.createBiquadFilter();
        this.tone.type = 'lowpass';
        this.tone.frequency.value = 6000;
        this.tone.connect(this.master);
        this.master.connect(this.ctx.destination);

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0;
        this.musicBus.connect(this.tone);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.connect(this.tone);
    }

    get now() {
        return this.ctx?.currentTime ?? 0;
    }

    /** One soft "lub-dub", felt more than heard. */
    _thump(time, gain) {
        const c = this.ctx;
        for (const [offset, freq, g] of [[0, 62, 1], [0.24, 52, 0.7]]) {
            const o = c.createOscillator();
            const env = c.createGain();
            const lp = c.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 180;
            o.type = 'sine';
            o.frequency.setValueAtTime(freq * 1.6, time + offset);
            o.frequency.exponentialRampToValueAtTime(freq, time + offset + 0.08);
            env.gain.setValueAtTime(0.0001, time + offset);
            env.gain.exponentialRampToValueAtTime(gain * g, time + offset + 0.02);
            env.gain.exponentialRampToValueAtTime(0.0001, time + offset + 0.32);
            o.connect(lp).connect(env).connect(this.sfxBus);
            o.start(time + offset);
            o.stop(time + offset + 0.4);
        }
    }

    /**
     * The heartbeat-like pulse that plays while holding. Scheduled ahead on the audio clock,
     * on the beat of the music, so it always stays in time.
     */
    startHeartbeat(onBeat) {
        if (!this.ctx || this._heart) return;
        const beat = 60 / this.bpm;
        const h = { level: 0, target: 0.5, nextTime: Math.ceil(this.now / beat) * beat, onBeat };
        this._heart = h;
        h.timer = setInterval(() => {
            h.level += (h.target - h.level) * 0.35;
            while (h.nextTime < this.now + 0.2) {
                if (h.level > 0.02) {
                    this._thump(h.nextTime, h.level * 0.5);
                    const delay = Math.max(0, (h.nextTime - this.now) * 1000);
                    setTimeout(() => h.onBeat?.(h.level), delay);
                }
                h.nextTime += beat;
            }
            if (h.target === 0 && h.level < 0.02) {
                clearInterval(h.timer);
                if (this._heart === h) this._heart = null;
            }
        }, 50);
    }

    stopHeartbeat() {
        if (this._heart) this._heart.target = 0;
    }

    /**
     * Placeholder until the lullaby: a soft sustained chord that fades in when the baby settles.
     * Same key as the lullaby will use (F major), so the swap on Day 2 is seamless.
     */
    startPad() {
        if (!this.ctx || this._pad) return;
        const c = this.ctx;
        const notes = [174.61, 220.0, 261.63, 349.23]; // F3 A3 C4 F4
        this._pad = notes.map((f, i) => {
            const o = c.createOscillator();
            const o2 = c.createOscillator();
            const g = c.createGain();
            o.type = 'sine';
            o2.type = 'triangle';
            o.frequency.value = f;
            o2.frequency.value = f * 1.003;
            g.gain.value = 0.05 / (i + 1);
            o.connect(g);
            o2.connect(g);
            g.connect(this.musicBus);
            o.start();
            o2.start();
            return { o, o2, g };
        });
    }

    /** Fade the music bus to a level over `seconds`. */
    music(level, seconds = 4) {
        if (!this.ctx) return;
        const g = this.musicBus.gain;
        g.cancelScheduledValues(this.now);
        g.setValueAtTime(g.value, this.now);
        g.linearRampToValueAtTime(level, this.now + seconds);
    }
}
