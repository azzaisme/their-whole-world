// The audio director: buses, the lullaby, sound effects, the heartbeat, and ducking under the narrator.
// Nothing is generated from text at runtime.

import { settings } from './settings.js';
import { Music } from './music.js';
import { Sfx } from './sfx.js';

/** Gain before the limiter, about +12 dB. */
const MAKEUP_GAIN = 4;
/**
 * The narrator's lines are mastered to -18 LUFS (tools/voice/render.py), which the make-up gain
 * would push about 16 dB over the music and into the limiter. This trim (about -13 dB) puts
 * the voice's peaks near -3 dBFS at the output, clear of the limiter, and about 12 dB over the
 * ducked music (measured with tools/audiometer.js).
 */
const NARRATOR_TRIM = 0.22;

export class AudioDirector {
    constructor() {
        this.ctx = null;
        this.bpm = 64;
        this._heart = null;
    }

    /** Must be called from a user gesture (the Start button). */
    unlock() {
        if (this.ctx) {
            if (!this._hostPaused) this.ctx.resume?.();
            return this.ready;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        let ctx;
        try {
            ctx = new AC();
        } catch (err) {
            // No Web Audio (or too many contexts): the game plays on in silence.
            console.warn('[audio] unavailable', err);
            const silent = new Proxy({}, { get: () => () => {} });
            this.sfx = silent;
            this.music = silent;
            this.ready = Promise.resolve();
            return this.ready;
        }
        this.ctx = ctx;
        this.master = ctx.createGain();
        // A brick-wall limiter at the very end: nothing the game plays (voice included) can clip.
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -2;
        limiter.knee.value = 0;
        limiter.ratio.value = 20;
        limiter.attack.value = 0.002;
        limiter.release.value = 0.12;
        // Make-up gain: the piano and the soft effects are recorded and synthesised quietly, so
        // the whole mix sat about 20 dB under a normal game level (measured with
        // tools/audiometer.js). The limiter after it keeps the loudest moments from clipping.
        const makeup = ctx.createGain();
        makeup.gain.value = MAKEUP_GAIN;
        this.master.connect(makeup);
        makeup.connect(limiter);
        this.output = limiter; // what the speakers get (metered by tools/audiometer.js)
        limiter.connect(ctx.destination);
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 3;
        comp.connect(this.master);

        this.musicBus = ctx.createGain();
        this.musicBus.connect(comp);
        this.musicDuck = ctx.createGain();
        this.musicDuck.connect(this.musicBus);
        this.sfxBus = ctx.createGain();
        this.sfxBus.connect(comp);
        this.narratorBus = ctx.createGain();
        this.narratorBus.connect(this.master);
        this.applyVolumes();
        if (this._hostPaused) ctx.suspend?.();

        this.music = new Music(ctx, this.musicDuck);
        this.music.bpm = this.bpm;
        this.sfx = new Sfx(ctx, this.sfxBus);
        this.ready = this.music.load();
        return this.ready;
    }

    /** The OpenGame page's pause and mute. Paused suspends the context, muted silences the master. */
    setHostState({ paused, hostMuted }) {
        this._hostPaused = paused;
        this._hostMuted = hostMuted;
        if (!this.ctx) return;
        if (paused) this.ctx.suspend?.();
        else this.ctx.resume?.();
        this.applyVolumes();
    }

    applyVolumes() {
        if (!this.ctx) return;
        this.master.gain.value = this._hostMuted ? 0 : settings.masterVolume;
        this.narratorBus.gain.value = settings.narratorVolume * NARRATOR_TRIM;
    }

    get now() {
        return this.ctx?.currentTime ?? 0;
    }

    /** Music and ambience dip under each narrator line. */
    duck(on) {
        if (!this.ctx) return;
        const t = this.now;
        this.musicDuck.gain.setTargetAtTime(on ? 0.35 : 1, t, on ? 0.15 : 0.6);
        this.sfxBus.gain.setTargetAtTime(on ? 0.6 : 1, t, on ? 0.15 : 0.6);
    }

    arrange(name, fade = 4) {
        this.music?.setArrangement(name, fade);
    }

    musicLevel(level, seconds = 3) {
        if (!this.ctx) return;
        const g = this.musicBus.gain;
        g.cancelScheduledValues(this.now);
        g.setValueAtTime(g.value, this.now);
        g.linearRampToValueAtTime(level, this.now + seconds);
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
     * The heartbeat-like pulse that plays while holding, on the beat of the lullaby.
     * onBeat(level) fires in time with each thump (the light swells, the controller rumbles).
     */
    startHeartbeat(onBeat) {
        if (!this.ctx) return;
        if (this._heart) {
            this._heart.target = 1;
            this._heart.quick = 0;
            this._heart.onBeat = onBeat;
            return;
        }
        const h = (this._heart = { level: 0, target: 1, onBeat });
        const fire = time => {
            h.level += (h.target - h.level) * 0.6;
            if (h.level > 0.03) {
                this._thump(time, h.level * 0.45);
                // Quickening: an extra beat between beats, as the heart races at a parting.
                if (h.quick > 0.5) this._thump(time + 30 / this.bpm, h.level * 0.3);
                setTimeout(() => h.onBeat?.(h.level), Math.max(0, (time - this.now) * 1000));
            } else if (h.target === 0) {
                h.off?.();
                clearInterval(h.timer);
                if (this._heart === h) this._heart = null;
            }
        };
        fire(this.now + 0.02); // the first thump answers the press at once; then onto the beat
        if (this.music?.playing) {
            // On every beat of the lullaby: a slow, calm pulse that stays in time with the music.
            h.off = this.music.onBeat((beat, time) => fire(time));
        } else {
            let next = this.now + 0.05;
            h.timer = setInterval(() => {
                while (next < this.now + 0.2) {
                    fire(next);
                    next += 60 / this.bpm;
                }
            }, 50);
        }
    }

    /** How hard the heart is beating while holding: level 1 is calm, up to about 1.8; quick > 0.5 doubles the beat. */
    heartbeat(level = 1, quick = 0) {
        if (!this._heart || this._heart.target === 0) return;
        this._heart.target = level;
        this._heart.quick = quick;
    }

    /** The lift when a child sets off on their own. */
    flourish(level = 1) {
        this.music?.flourish?.(level);
    }

    stopHeartbeat() {
        if (this._heart) this._heart.target = 0;
    }
}
