# Their Whole World

A wordless, isometric game about the tiny world you make for your child, watching it grow beyond you, and the bond that lasts.
Jamference 6 · Theme: Tiny Worlds · Build week 11–18 December 2026.

The brief is [docs/design.md](docs/design.md), a snapshot of the living design doc. The art target is [docs/reference/lit-room.png](docs/reference/lit-room.png).

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ is the itch.io HTML5 upload (zip its contents)
```

Every push to the default branch builds the game and pushes `dist/` to itch.io (`.github/workflows/itch.yml`, with butler, to the `html5` channel). It needs the repository secrets `ITCH_KEY` (an itch.io API key) and `ITCH_URL` (the game's page). It can also be run by hand from the Actions tab.

Built on the [PlayCanvas engine](https://github.com/playcanvas/engine) (2.24, code only, no cloud editor) and Vite.

## Controls

| Input | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick or d-pad | Drag on the left half |
| Hold / release | Hold Space or left mouse button | Hold any face button, bumper or trigger | Touch and hold anywhere (a still finger on the left half holds too) |
| Pause | Escape or P | Start | The faint mark in the top right corner |
| Menus | Tab, Enter, Escape | D-pad or stick to choose, A to press, B to go back, View/Back for settings | Tap |

Settings (the gear on the title and pause screens): toggle-to-hold, reduced flicker, reduced motion, narrator, subtitles, volume.
A pad press that chooses a menu option never counts as a hold in the game until it is let go (`src/padnav.js`).

## Where things live

| System | File | What it does |
|---|---|---|
| Boot and loop | `src/main.js` | Builds everything, the candle menu, the chapter runner and checkpoints |
| The look | `src/look.js` | Every value that decides how the game looks: camera angle, warm light colour, the shared lighting presets (`LOOK.lighting`), bloom, tilt-shift, vignette, palette |
| Engine | `src/engine.js` | PlayCanvas app, clustered lighting and shadows, the CameraFrame post-processing chain |
| Stage | `src/stage.js` | The sets (house, outdoors, hospital, candle) and the world light: it eases between the presets in `LOOK.lighting.presets` (DaylightHopeful, HomeSoftDay, HomeEvening, QuietHome, HospitalSoft, BirthReveal, ...) |
| Backdrop | `src/backdrop.js` | The soft gradient behind the floating chunk; black only in the narrative presets |
| Light director | `src/light.js` | The relationship light and `birthLightReveal()`, the shared opening and ending sequence |
| Camera director | `src/camera.js` | Fixed-angle orthographic framing, follow and ease-in. Never orbits. A perspective close-up only for the menu candle |
| Characters | `src/characters/` | People (`people.js`: every person, newborn to grandparent, is one of the author's two wooden figures in `public/models/people/`, given its age's proportions bone by bone and posed on the figure's pivots; `woodperson.js` paints them), the peg-doll fallback, the newborn, and `Actor` (walking, facing, following) |
| People rig | `tools/people/` | `python3 -I tools/people/wood.py` rigs the author's two wooden figures (`tools/people/wood/`) to the game's joints and writes `public/models/people/wood-{male,female}.glb` and `people.json`; then `node tools/people/compress.mjs` meshopt-compresses the figures (decoded at load, `src/engine.js`). Who is carved from which figure, and each age's proportions and height, are in `LOOK.people` (`src/look.js`) |
| Joint audit | `tools/people/jointaudit.py`, `tools/posesample.js` | Poses the wooden people through every chapter as played and measures each shoulder, elbow, wrist, hip, knee, waist and neck (thickness kept, bulge, torn skin); `--show` draws a frame with stretched skin coloured. Sampling steps are in the script's header |
| Parent | `src/parent.js` | Camera-relative movement; moving while holding a baby rocks them |
| Cast | `src/cast.js` | The family across generations: signature colours, ages, ageing the parent |
| Interaction system | `src/interaction.js` | The steps every milestone follows: signal, approach, align, hold, respond, resolve |
| Hint | `src/hint.js` | The faint ring of light that marks an opportunity |
| Memory state | `src/memory.js` | Chapter, generation, milestones, memory choices, the hospital variant. Saved at each chapter start |
| Story helpers | `src/story.js` | Fades, transitions, framing, waits shared by the chapters |
| Chapters | `src/chapters/` | One async function per chapter, chapters 1–8 and the ending |
| World | `src/world/` | House (with eras), outdoors, hospital, candle, props, all built from primitives |
| Audio | `src/audio.js`, `src/music.js`, `src/sfx.js` | Buses, heartbeat, the lullaby as note data on piano samples, synthesised sound effects |
| Narrator | `src/narration.js` | The script and playback; shows a subtitle when a line has no voice file yet |

## Playtest flags

`?skipMenu=1` starts straight away. `?chapter=N` jumps to chapter N (1–8). `?variant=mother` or `?variant=father` picks the hospital scene. Settings has **Begin again**, which clears the saved journey.

## Narration

`node tools/export-script.mjs > narration.tsv` lists every line and the file name the game looks for in `src/voice/`. Only recorded lines are loaded. `python3 -I tools/voice/render.py` renders them with a local open-licensed voice (Kokoro-82M); see `src/voice/README.txt`. Subtitles are optional and off by default.

## Screenshots and playtest hooks

`window.game` is exposed for testing in dev builds only (the public build ignores every URL flag). `game.ready` turns true once the menu can act; `game.state()` reports chapter, moment, set and time, and each screenshot writes it beside the frame. `?skipMenu=1` starts straight into chapter 1. `?manualTime=1` together with `game.step(seconds)` advances game time exactly, which is how the screenshot script gets repeatable frames on slow machines.

```sh
npm run dev &
node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1" shots "w2|t9.6|s:revealed|hold|t2|s:hold"
```

Scale and motion checks: `tools/moments.sh <dir> [port]` captures the interior moments (seats, beds, cot) at fixed story beats with close crops; `tools/body.js` measures every age (knee, hip, waist, reach) for sizing the world; `tools/feet.js` measures foot sliding in the walk at every age; `tools/crank.js` checks the feet on the bike pedals through a crank turn; `tools/playall.sh <dir> [port]` plays every chapter with joint sampling for `tools/people/jointaudit.py`; `lineup.js` `pegs()` stands the peg-doll fallback.

Whole-game look checks: `tools/lookshots.sh <dir>` saves the same frames of the menu, the birth reveal, every chapter and the hospital fade on each run; `python3 -I tools/contact.py <dir> <sheet.jpg>` tiles them. `tools/swatch.js` lays a grey and palette swatch card under the current light and can bypass one part of the picture at a time (grade, vignette, SSAO, ...).

Steps are separated by `|`: `w2` waits 2 s real time, `t3` steps game time 3 s, `s:name` saves a PNG, `hold`/`release` press Space, `rock`/`stop` hold D, `eval:<js>` runs JavaScript in the page.

## Status

The whole game is built end to end: candle menu, chapters 1–8, the ending, and the loop into the next generation. Everything is made from primitives; the narrator is voiced (Kokoro-82M, rendered by `tools/voice/render.py`).
