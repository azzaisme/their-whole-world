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

Built on the [PlayCanvas engine](https://github.com/playcanvas/engine) (2.24, code only, no cloud editor) and Vite.

## Controls

| Input | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick or d-pad | Drag on the left half |
| Hold / release | Hold Space or left mouse button | Hold any face button | Touch and hold on the right half |

Settings (the gear on the title screen): toggle-to-hold, reduced flicker, reduced motion.

## Where things live

| System | File | What it does |
|---|---|---|
| The look | `src/look.js` | Every value that decides how the game looks: camera angle, warm light colour, bloom, tilt-shift, vignette, palette |
| Engine | `src/engine.js` | PlayCanvas app, clustered lighting and shadows, the CameraFrame post-processing chain |
| Light director | `src/light.js` | The relationship light and `birthLightReveal()`, the shared opening and ending sequence |
| Camera director | `src/camera.js` | Fixed-angle orthographic framing, follow and ease-in. Never orbits |
| Parent controller | `src/parent.js` | Camera-relative movement; moving while holding a baby rocks them |
| Characters | `src/characters/pegdoll.js` | Peg-doll figures and the newborn, built from primitives and posed by tweens |
| Interaction system | `src/interaction.js` | The steps every milestone follows: signal, approach, align, hold, respond, resolve |
| Memory state | `src/memory.js` | Chapter, milestones, a few memory choices, the hospital variant. Saved at each chapter boundary |
| Audio director | `src/audio.js` | Heartbeat pulse and a placeholder pad. The lullaby comes in as note data on Day 2 |
| Chapters | `src/chapters/` | One async function per chapter. `stageOpening()` puts characters on the marks the ending reuses |
| World | `src/world/` | The nursery diorama and the primitive helpers that kit models will replace |

## Screenshots and playtest hooks

`window.game` is exposed for testing. `?skipMenu=1` starts straight into chapter 1. `?manualTime=1` together with `game.step(seconds)` advances game time exactly, which is how the screenshot script gets repeatable frames on slow machines.

```sh
npm run dev &
node tools/screenshot.mjs "http://localhost:5173/?skipMenu=1&manualTime=1" shots "w2|t9.6|s:revealed|hold|t2|s:hold"
```

Steps are separated by `|`: `w2` waits 2 s real time, `t3` steps game time 3 s, `s:name` saves a PNG, `hold`/`release` press Space, `rock`/`stop` hold D, `eval:<js>` runs JavaScript in the page.

## Build plan status

Day 1 (Fri 11):

- [x] Repo, brief and reference screenshot
- [x] One lit room with the look locked (warm light, shadows, bloom, tilt-shift, vignette, grading)
- [x] Peg-doll parent and newborn
- [x] Movement, hold and release (keyboard, mouse, gamepad, touch, toggle-to-hold)
- [x] BirthLightReveal with the timings from the doc, reduced-flicker variant
- [x] Chapter 1 playable: reveal, the baby reaches, finger-hold, rock to settle, release
- [ ] Apply the jam restriction (narrator lines, Day 2 test line)
- [ ] Asset packs: download blocked from this environment, see [ASSETS.md](ASSETS.md)
