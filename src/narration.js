// The narrator: the family's old candle. Dry and warm. Jokes about the chaos of parenting,
// never instructs, never explains, and goes quiet for the moments that matter.
// The game plays lines by ID. Voice files are pre-rendered (public/audio/narration/<id>.mp3);
// nothing is generated while the game runs. tools/export-script.mjs writes this script out
// for the text-to-speech tool.

export const SCRIPT = {
    menu_idle: "Oh good, someone's here. Press Start. I'll handle the dramatic lighting.",
    menu_blowout: '…Rude.',
    dark_open: "Fine. I'll do it myself.",
    c1_reveal: 'Eight pounds, and already in charge of the house.',
    c1_finger: "Rule one: they grab your finger, and you never fully get it back.",
    c1_asleep: "Asleep. Don't move. Don't breathe. You live here now.",
    c1_cot: "Now check they're breathing. And again. You'll do this for years.",
    c2_crawl: 'And so begins the age of everything in the mouth.',
    c2_sitdown: 'A controlled landing. Mostly.',
    c2_steps: 'Three whole steps. Alert the relatives.',
    c2_mark: 'First line on the doorframe. The paint never stood a chance.',
    c2_up: 'Again. Again. Again. Your arms will give out before they do.',
    c3_open: "The house used to be tidy. I'm told.",
    c3_tower: 'Forty seconds to build. Half a second to destroy. A natural.',
    c3_wall: 'Ah. A mural.',
    c3_fridge: 'The fridge: the only gallery that never closes.',
    c3_nap: 'Out like a light. On you, naturally.',
    c4_gate: "They'll be fine. You, I'm less sure about.",
    c4_pickup: 'Six hours apart. You both survived. Barely.',
    c4_runahead: 'They know the way now. Better than you, apparently.',
    c5_wobble: 'Gravity: undefeated, but tactful.',
    c5_seat: "You're still holding the seat. They know. Everyone knows.",
    c5_ride: 'And there they go. Faster than anyone agreed to.',
    c5_laps: 'A wave every lap. You wave back every time.',
    c5_scrape: "Nothing broken. Just the knee, and the pride. You hold both.",
    c6_room: 'Their room has opinions now. Loud ones.',
    c6_late: "Past eleven. Not that you're counting. You're counting.",
    c6_sofa: "I'll be quiet for this bit.",
    c7_boxes: 'All those years, and it fits in three boxes. Four with the shoes.',
    c7_choose: 'Of course they took that one.',
    c7_quiet: "It's very tidy now. I hate it.",
    end_final: "Every time, they think they're the first."
};

// The recorded voice lines, found at build time (none yet). Each is fingerprinted by the build.
const VOICES = import.meta.glob('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

export class Narrator {
    /**
     * game: needs audio (ctx, narratorBus, duck()), input (holding), settings, clock.
     */
    constructor(game, settings) {
        this.game = game;
        this.settings = settings;
        this.buffers = new Map();
        this.available = new Set();
        this.queue = Promise.resolve();
        this.said = new Set();
        this.el = document.getElementById('subtitle');
        this.enabled = true;
    }

    /** Try to load every voice file. Missing ones fall back to subtitles. */
    async load() {
        const ctx = this.game.audio.ctx;
        if (!ctx) return;
        // Only lines that were actually recorded are fetched: drop <id>.mp3 into src/voice/.
        await Promise.all(
            Object.keys(SCRIPT).filter(id => VOICES[`./voice/${id}.mp3`]).map(async id => {
                try {
                    const res = await fetch(VOICES[`./voice/${id}.mp3`]);
                    if (!res.ok || !(res.headers.get('content-type') || '').includes('audio')) return;
                    this.buffers.set(id, await ctx.decodeAudioData(await res.arrayBuffer()));
                    this.available.add(id);
                } catch {
                    /* no voice yet */
                }
            })
        );
    }

    /**
     * Say a line, once per playthrough unless `repeat`. Never over a held moment: it waits
     * for the hold to end (up to `patience` seconds), else the line is dropped.
     */
    say(id, { delay = 0, repeat = false, patience = 6, duringHold = false } = {}) {
        if (!this.settings.narration || !this.enabled) return Promise.resolve();
        if (this.said.has(id) && !repeat) return Promise.resolve();
        this.said.add(id);
        this.queue = this.queue.then(async () => {
            const { clock, input } = this.game;
            if (delay) await clock.wait(delay);
            if (!duringHold) {
                let waited = 0;
                await clock.every(dt => {
                    waited += dt;
                    return !input.holding || waited > patience;
                });
                if (input.holding) return;
            }
            await this._play(id);
            await clock.wait(0.4);
        });
        return this.queue;
    }

    async _play(id) {
        const text = SCRIPT[id];
        const audio = this.game.audio;
        const buf = this.buffers.get(id);
        const words = text.split(/\s+/).length;
        const dur = buf ? buf.duration : 0.9 + words * 0.36;
        // Subtitles only when switched on (the brief's one exception to no text in play). They are on
        // by default while the voice isn't recorded; switched off, an unvoiced line passes silently.
        const showText = this.settings.subtitles;
        if (showText) this._subtitle(text);
        if (buf) audio.duck(true);
        if (buf && audio.ctx) {
            const src = audio.ctx.createBufferSource();
            src.buffer = buf;
            src.connect(audio.narratorBus);
            src.start();
        }
        await this.game.clock.wait(dur);
        if (buf) audio.duck(false);
        if (showText) this._subtitle(null);
    }

    _subtitle(text) {
        if (!this.el) return;
        if (text) {
            this.el.textContent = text;
            this.el.classList.add('show');
        } else {
            this.el.classList.remove('show');
        }
    }

    reset() {
        this.said.clear();
    }
}
