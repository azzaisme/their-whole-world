// Player settings, saved between visits. URL parameters override them for testing,
// e.g. ?reducedFlicker=1 or ?skipMenu=1.

const KEY = 'twww.settings.v1';

const defaults = {
    toggleHold: false,
    reducedFlicker: false,
    reducedMotion: false,
    narration: true,
    subtitles: true, // on until the narrator's voice is recorded (src/voice/)
    masterVolume: 1,
    narratorVolume: 1
};

function load() {
    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
        saved = {};
    }
    const s = { ...defaults, ...saved };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches && !('reducedMotion' in saved)) {
        s.reducedMotion = true;
    }
    return s;
}

export const settings = load();

export function saveSettings() {
    localStorage.setItem(KEY, JSON.stringify(settings));
}

/** Debug and test flags read from the URL. Never shown to players. */
export const flags = (() => {
    // Test hooks only exist in development: a public build ignores the address bar entirely.
    if (!import.meta.env.DEV) return {};
    const p = new URLSearchParams(location.search);
    const f = {};
    for (const [k, v] of p) f[k] = v === '' ? true : isNaN(+v) ? v : +v;
    for (const k of Object.keys(defaults)) if (k in f) settings[k] = !!f[k];
    return f;
})();
