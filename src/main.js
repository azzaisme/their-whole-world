// Their Whole World: boot, the game loop, and the menu.

import { EventHandler } from 'playcanvas';
import { createApp, createCamera } from './engine.js';
import { buildNursery } from './world/nursery.js';
import { createNewborn } from './characters/pegdoll.js';
import { Parent } from './parent.js';
import { Input } from './input.js';
import { LightDirector } from './light.js';
import { CameraDirector } from './camera.js';
import { AudioDirector } from './audio.js';
import { InteractionSystem } from './interaction.js';
import { Memory } from './memory.js';
import { Clock } from './util.js';
import { settings, saveSettings, flags } from './settings.js';
import { chapter1, stageOpening } from './chapters/chapter1.js';
import { PALETTE } from './look.js';

const canvas = document.getElementById('game');
const app = createApp(canvas);
const { camera, frame } = createCamera(app);

const clock = new Clock();
const game = {
    app,
    clock,
    events: new EventHandler(),
    input: new Input(app, canvas),
    light: new LightDirector(app, clock),
    camera: new CameraDirector(camera, frame),
    audio: new AudioDirector(),
    memory: new Memory(),
    room: buildNursery(app),
    parent: null,
    baby: null,
    interactions: null
};
game.parent = new Parent(app, { hairStyle: 'bun' });
game.baby = createNewborn(app, { skin: PALETTE.skin[0] });
game.interactions = new InteractionSystem(game);
stageOpening(game);

function tick(dt) {
    game.input.update();
    clock.update(dt);
    game.interactions.update(dt);
    game.parent.update(dt, game.input);
    game.baby.update(dt);
    game.light.update(dt);
    game.camera.update(dt);
}

let manualTime = !!flags.manualTime; // tests drive time with game.step() instead of the frame clock
app.on('update', dt => {
    if (!manualTime) tick(Math.min(dt, 1 / 20) * (flags.speed ?? 1));
});

/** Advance game time by `seconds` in fixed steps, for screenshots and tests. */
game.step = (seconds, dt = 1 / 60) => {
    manualTime = true;
    for (let t = 0; t < seconds - 1e-6; t += dt) tick(dt);
};

// Exposed for playtests and automated screenshots. Not a player feature.
window.game = game;

// ---- Menu (placeholder for the candle menu, Day 6) ----
const menu = document.getElementById('menu');
const settingsDialog = document.getElementById('settings');
for (const box of settingsDialog.querySelectorAll('input[data-setting]')) {
    box.checked = !!settings[box.dataset.setting];
    box.addEventListener('change', () => {
        settings[box.dataset.setting] = box.checked;
        saveSettings();
    });
}
document.getElementById('settings-open').addEventListener('click', () => settingsDialog.showModal());

let started = false;
async function start() {
    if (started) return;
    started = true;
    game.audio.unlock();
    menu.classList.add('hidden');
    // The candle blow-out lands here on Day 6; its black is chapter 1's black.
    await chapter1(game);
}
document.getElementById('start').addEventListener('click', start);
if (flags.skipMenu) start();
