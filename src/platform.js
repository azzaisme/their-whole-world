// OpenGame: the page around the game. Nothing here is required to play: outside OpenGame
// (local dev, itch.io, offline review) every call answers at once and the game carries on.
// The game never waits on the platform, shows no names and keeps no scores (the brief has none).

import { og } from '@opengamehq/sdk';

const started = og.init(); // first, before the engine and models; never rejects

let paused = false;
let hostMuted = false;
const listeners = new Set();
const notify = () => listeners.forEach(f => f({ paused, hostMuted }));

og.onPause(p => {
    paused = !!p;
    notify();
});
og.audio.onHostMute(m => {
    hostMuted = !!m;
    notify();
});

export const platform = {
    started,
    get paused() {
        return paused;
    },
    get hostMuted() {
        return hostMuted;
    },
    /** Called with { paused, hostMuted } whenever the page pauses, resumes, mutes or unmutes. */
    onChange(f) {
        listeners.add(f);
        f({ paused, hostMuted });
        return () => listeners.delete(f);
    },
    _ready: false,
    /** Once, on the first frame the player can act in (the candle menu with its Start). */
    ready() {
        if (this._ready) return;
        this._ready = true;
        started.then(() => og.ready());
    },
    /** A fact for the creator's analytics. Only the SDK's allowed keys; never blocks. */
    track(name, props) {
        try {
            og.track(name, props);
        } catch {
            /* analytics never stops play */
        }
    }
};
