// Their Whole World: boot, the game loop, the candle menu, and the chapter runner.

import { EventHandler } from 'playcanvas';
import { platform } from './pause.js';
import { createApp, createCamera } from './engine.js';
import { Input } from './input.js';
import { padNav } from './padnav.js';
import { LightDirector, REVEAL } from './light.js';
import { CameraDirector } from './camera.js';
import { AudioDirector } from './audio.js';
import { InteractionSystem } from './interaction.js';
import { Memory } from './memory.js';
import { Stage } from './stage.js';
import { loadModels } from './world/models.js';
import { loadPeople, personIds } from './characters/people.js';
import { Hint } from './hint.js';
import { Narrator } from './narration.js';
import { Clock } from './util.js';
import { LOOK } from './look.js';
import { settings, saveSettings, flags } from './settings.js';
import { makeParent, makeNewborn } from './cast.js';
import { clearExtras } from './story.js';
import { chapter1 } from './chapters/chapter1.js';
import { chapter2 } from './chapters/chapter2.js';
import { chapter3 } from './chapters/chapter3.js';
import { chapter4 } from './chapters/chapter4.js';
import { chapter5 } from './chapters/chapter5.js';
import { chapter6 } from './chapters/chapter6.js';
import { chapter7 } from './chapters/chapter7.js';
import { chapter8 } from './chapters/chapter8.js';
import { ending } from './chapters/ending.js';

const CHAPTERS = [null, chapter1, chapter2, chapter3, chapter4, chapter5, chapter6, chapter7, chapter8];

const canvas = document.getElementById('game');
let app;
try {
    app = createApp(canvas);
} catch (err) {
    // Tell a visitor who can't play why, in the menu's own look, instead of a dead Start on black.
    document.getElementById('start').hidden = true;
    document.getElementById('settings-open').hidden = true;
    document.getElementById('nogl').hidden = false;
    throw err;
}
const { camera, frame, backdrop } = createCamera(app);

const clock = new Clock();
const memory = new Memory();
const resumed = memory.load();
if (flags.chapter >= 1 && flags.chapter <= 8) memory.chapter = flags.chapter; // tests jump straight to a chapter
if (flags.variant) memory.hospitalVariant = flags.variant;

const game = {
    app,
    clock,
    events: new EventHandler(),
    input: new Input(app, canvas),
    light: new LightDirector(app, clock),
    camera: new CameraDirector(camera, frame, backdrop),
    audio: new AudioDirector(),
    memory,
    stage: null,
    hint: new Hint(app),
    interactions: null,
    narrator: null,
    gen: memory.gen,
    parent: null,
    baby: null,
    child: null,
    extras: new Set(), // extra actors and props a chapter adds (friends, the partner, the grandparent)
    tickers: new Set(), // per-frame functions a chapter adds
    dt: 0,
    onDark: null
};
await loadModels(app); // textures first: the world is built over them
// The family's detailed figures. Boot waits only for what the first chapter shows (the parent
// and their newborn; everyone, if the game resumes later on); the rest of this generation and the
// next child load behind play, and each chapter waits for them a little in its black (the peg
// doll stands in for any still missing).
const generationIds = g => [`p${g % 4}-adult`, ...personIds((g + 1) % 4), 'partner', 'friend-0', 'friend-1', 'friend-2'];
await loadPeople(app, memory.chapter > 1 ? generationIds(game.gen) : [`p${game.gen % 4}-adult`, `p${(game.gen + 1) % 4}-baby`]);
loadPeople(app, generationIds(game.gen)).then(() => loadPeople(app, personIds((game.gen + 2) % 4)));
const buildStart = performance.now();
game.stage = new Stage(app, clock, camera, backdrop);
game.buildMs = Math.round(performance.now() - buildStart); // how long the sets take to build (tools/perf.js)
game.interactions = new InteractionSystem(game);
game.narrator = new Narrator(game, settings);
// The hospital variant is chosen once per journey, at random, and kept in the save.
memory.hospitalVariant ??= Math.random() < 0.5 ? 'mother' : 'father';

function setupParent() {
    game.parent?.destroy();
    game.parent = makeParent(app, game.gen);
    game.parent.input = game.input;
    game.parent.onStep = () => game.audio.sfx?.step(0.5);
    game.baby?.destroy();
    game.baby = makeNewborn(app, game.gen);
}
setupParent();

/** Keep the last few faults where a playtester can read them back after a reload. */
const reported = new Set();
function crashed(where, err) {
    const msg = `${where}: ${err?.message ?? err}`;
    if (reported.has(msg)) return;
    reported.add(msg);
    console.error('[crash]', msg, err?.stack);
    try {
        const log = JSON.parse(localStorage.getItem('twww.crashes') || '[]');
        log.push({ at: new Date().toISOString(), where, message: String(err?.message ?? err), stack: String(err?.stack ?? '').slice(0, 800) });
        localStorage.setItem('twww.crashes', JSON.stringify(log.slice(-10)));
    } catch {
        /* storage full or blocked: the console line is enough */
    }
}

function tick(dt) {
    game.dt = dt;
    game.input.update();
    clock.update(dt);
    game.interactions.update(dt);
    game.parent.update(dt);
    game.child?.update(dt);
    for (const a of game.extras) a.update?.(dt);
    for (const f of game.tickers) f(dt);
    game.stage.update(dt, game.light.level);
    game.baby?.update(dt);
    game.light.update(dt);
    game.hint.update(dt);
    game.camera.update(dt);
    game.stage.followSun(game.camera.focus);
}

let userPaused = false; // the player's own pause (Escape, P, pad Start)
let manualTime = !!flags.manualTime; // tests drive time with game.step() instead of the frame clock
// The game pauses while the tab is hidden.
// A pause stops the story clock and the sound; resuming does not replay the missed time.
app.on('update', dt => {
    // While the graphics context is lost nothing can be seen, so the story waits for it to return.
    if (manualTime || platform.paused || userPaused || app.graphicsDevice.contextLost) return;
    try {
        tick(Math.min(dt, 1 / 10) * Math.max(0.1, flags.speed ?? 1));
    } catch (err) {
        crashed('frame', err); // reported once; the next frame tries again
    }
});
platform.onChange(({ paused, hostMuted }) => {
    game.audio.setHostState?.({ paused: paused || userPaused, hostMuted });
    if (paused) game.input.releaseAll?.();
});

/** Advance game time by `seconds` in fixed steps, for screenshots and tests. */
game.step = (seconds, dt = 1 / 60) => {
    if (!flags.manualTime) return; // in real play the frame clock already runs
    for (let t = 0; t < seconds - 1e-6; t += dt) tick(dt);
};

// Exposed for playtests and automated screenshots. Not a player feature.
if (import.meta.env.DEV) {
    window.game = game;
    /** What a test or capture is looking at right now: proves a screenshot shows what it claims. */
    game.state = () => ({
        chapter: memory.chapter,
        gen: game.gen,
        moment: game.interactions.active?.spec.id ?? null,
        momentState: game.interactions.active?.state ?? null,
        set: game.stage.current,
        menu: menuOpen,
        paused: userPaused,
        time: +clock.time.toFixed(2),
        build: import.meta.env.MODE,
        renderer: app.graphicsDevice.isWebGL2 ? 'webgl2' : app.graphicsDevice.deviceType,
        pixels: [app.graphicsDevice.width, app.graphicsDevice.height],
        draws: app.stats.drawCalls.total, // draw calls in the last rendered frame (all passes)
        texMB: +((app.graphicsDevice._vram?.tex ?? 0) / 1048576).toFixed(1) // texture memory on the GPU, MiB
    });
}
window.addEventListener('unhandledrejection', e => console.error('[story]', e.reason?.stack ?? e.reason));

// ---- The journey ----

/** Clean-up between the newborn chapter and chapter 2: the newborn becomes the toddler. */
function afterNewborn() {
    game.onDark = () => {
        game.baby?.destroy();
        game.baby = null;
        clearExtras(game); // the grandparent's chair and the grandparent, after the ending
        game.grandparent = null;
        game.light.second.light.intensity = 0;
        game.stage.house.rocking.enabled = true; // the ending put it away for the armchair
    };
}

async function journey(from, { continued = false } = {}) {
    for (let c = from; c <= 8; c++) {
        memory.checkpoint(c);
        if (c > 1) await Promise.race([loadPeople(app, generationIds(game.gen)), game.clock.wait(LOOK.people.waitAtChapter)]);
        if (c === 2) afterNewborn();
        else if (c > 2 && game.baby) {
            game.baby.destroy();
            game.baby = null;
        }
        // A fault in one chapter never ends the journey. Chapters 2 to 8 rebuild their own set,
        // so a failed one is played once more from its start; if it fails again, the story moves on.
        game.camera.setCloseness(c, c === 1);
        // The lullaby starts with chapter 1's light. A game resumed at a later chapter never saw
        // that, so it starts here, quietly under the chapter's own arrangement.
        if (c > 1 && game.audio.music && !game.audio.music.playing) game.audio.music.start(0);
        for (let attempt = 0; attempt < (c === 1 ? 1 : 2); attempt++) {
            try {
                await CHAPTERS[c](game, c === 1 ? { continued } : undefined);
                // A line still being spoken finishes before the next chapter starts (or gives up
                // after a while: the story never waits forever on the narrator).
                await Promise.race([game.narrator.queue, game.clock.wait(8)]);
                break;
            } catch (err) {
                crashed(`chapter ${c}`, err);
                game.interactions.cancel();
                game.tickers.clear();
                game.hint.hide();
                game.input.forceRelease();
                game.input.enabled = true;
            }
        }
    }
    // The ending carries straight on as the next generation's chapter 1. A time loop without a reset.
    await ending(game);
    memory.hospitalVariant = Math.random() < 0.5 ? 'mother' : 'father';
    return journey(1, { continued: true });
}

// ---- The candle menu ----

const menu = document.getElementById('menu');
const settingsDialog = document.getElementById('settings');

function bindSettings() {
    for (const el of settingsDialog.querySelectorAll('[data-setting]')) {
        const key = el.dataset.setting;
        if (el.type === 'checkbox') el.checked = !!settings[key];
        else el.value = settings[key];
        el.addEventListener('input', () => {
            settings[key] = el.type === 'checkbox' ? el.checked : +el.value;
            saveSettings();
            game.audio.applyVolumes?.();
        });
    }
    document.getElementById('settings-open').addEventListener('click', () => settingsDialog.showModal());
    // Begin again wipes the journey, so it takes two presses: the first arms it (it glows and
    // a screen reader hears why), the second within a few seconds does it.
    const again = document.getElementById('begin-again');
    let armed = null;
    again.addEventListener('click', () => {
        if (!armed) {
            again.classList.add('armed');
            again.setAttribute('aria-label', 'Begin again: press once more to erase this journey');
            armed = setTimeout(() => {
                armed = null;
                again.classList.remove('armed');
                again.removeAttribute('aria-label');
            }, 4000);
            return;
        }
        clearTimeout(armed);
        memory.clear();
        location.reload();
    });
}
bindSettings();

function showMenu() {
    const { stage } = game;
    stage.show('candle');
    stage.light('CandleMenu', 0);
    stage.candle.relight();
    game.camera.menuMode(stage.candle.cameraPos, stage.candle.lookAt);
    game.light.snapRelationship(0, REVEAL.radiusFlicker);
    game.input.enabled = false;
}

// Audio can only start after a gesture. The first touch anywhere wakes it, and the narrator
// greets whoever is lingering on the menu.
let menuOpen = true;
let audioWoken = false;
function wakeAudio() {
    // Every gesture asks again until the sound is running: a pad press may not be allowed to start
    // it, and Safari only counts a touch once the finger lifts.
    if (game.audio.ctx?.state !== 'running') game.audio.unlock();
    if (audioWoken) return;
    audioWoken = true;
    game.narrator.load().then(() => {
        clock.wait(6).then(() => {
            if (menuOpen) game.narrator.say('menu_idle');
        });
    });
}
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(ev, wakeAudio);

let started = false;
async function start() {
    if (started) return;
    started = true;
    menuOpen = false;
    document.body.classList.add('playing');
    wakeAudio();
    const loaded = Promise.race([game.audio.ready, clock.wait(4)]);
    menu.classList.add('hidden');
    menu.inert = true; // the hidden menu can't take focus or keys during play
    document.activeElement?.blur?.(); // the game hears Space and Enter, not the hidden Start button
    const from = resumed || flags.chapter ? memory.chapter : 1;

    // The player blows the candle out, on the press itself. The narrator is not impressed.
    game.audio.sfx?.puff();
    await game.stage.candle.blowOut();
    // (Only at the start of a life: resuming into a later chapter, a joke would land wrong.)
    if (from === 1) game.narrator.say('menu_blowout', { delay: 0.2 });
    await loaded;
    await clock.wait(0.8);

    // Total darkness. Its black is chapter 1's black.
    const fadeEl = document.getElementById('fade');
    fadeEl.style.opacity = '1';
    game.camera.isoMode();
    game.stage.show('house');
    game.stage.light('BirthReveal', 0);
    game.step(0);
    fadeEl.style.opacity = from === 1 ? '0' : '1';
    if (from === 1) {
        game.narrator.say('dark_open');
        await clock.wait(1.2);
    }
    await journey(from);
}

// ---- Pause: Escape, P or the pad's Start. The title, its one option (carry on) and the gear. ----
const startBtn = document.getElementById('start');
function setPaused(on) {
    if (!started || userPaused === on) return;
    if (on && document.getElementById('end').classList.contains('show')) return; // the end has its own option
    userPaused = on;
    game.input.releaseAll?.();
    game.audio.setHostState?.({ paused: on || platform.paused, hostMuted: false });
    menu.classList.toggle('paused', on);
    document.body.classList.toggle('paused', on);
    menu.classList.toggle('hidden', !on);
    menu.inert = !on;
    startBtn.textContent = on ? 'Continue' : 'Start';
    if (on) startBtn.focus({ preventScroll: true });
    else document.activeElement?.blur?.();
}
game.isPaused = () => userPaused;
window.addEventListener('keydown', e => {
    if (settingsDialog.open) return;
    if (e.code === 'Escape' || e.code === 'KeyP') setPaused(!userPaused);
});
let padStart = false;
app.on('update', () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const down = [...pads].some(p => p?.connected && p.buttons[9]?.pressed);
    if (down && !padStart && !settingsDialog.open) setPaused(!userPaused);
    if ([...pads].some(p => p?.connected && p.buttons.some(b => b?.pressed))) wakeAudio();
    padStart = down;
});
// Touch has no Escape: a faint pause mark in the corner, there only for touch players in play.
document.getElementById('pause-touch').addEventListener('click', () => setPaused(true));
window.addEventListener('pointerdown', e => document.body.classList.toggle('touch', e.pointerType === 'touch'));

// The pad drives whichever screen is up: settings, the end, then the title or pause.
const endEl = document.getElementById('end');
padNav(app, game.input, {
    layer: () => (settingsDialog.open ? settingsDialog : endEl.classList.contains('show') ? endEl : !menu.classList.contains('hidden') ? menu : null),
    back: root => {
        if (root === settingsDialog) {
            settingsDialog.close();
            document.getElementById('settings-open').focus({ preventScroll: true });
        } else if (root === menu && userPaused) setPaused(false);
    },
    settings: root => {
        if (root !== menu) return;
        settingsDialog.showModal();
        settingsDialog.querySelector('input')?.focus({ preventScroll: true });
    }
});

startBtn.onclick = () => (started ? setPaused(false) : start());
showMenu();
game.ready = true; // boot is done: the world is built and the menu can act (tests wait on this)
if (flags.skipMenu || window.__startPressed) start(); // a click made while loading still counts
else document.getElementById('start').focus({ preventScroll: true });

// Keyboard, pad and touch start the game from the menu too: any fresh hold press while it is up
// (the hold that later plays the game). The settings dialog keeps its own keys.
let menuPress = game.input.pressId;
app.on('update', () => {
    if (!menuOpen || started) return;
    if (settingsDialog.open) {
        menuPress = game.input.pressId;
        return;
    }
    if (game.input.pressId !== menuPress) start();
});
