# Their Whole World

Jam game (Jamference 6, theme Tiny Worlds, build week 11–18 Dec 2026). Brief: `docs/design.md`. Art targets: `docs/reference/floating-nursery.jpg` and `docs/reference/carved-wood.jpg`. Smooth carved wooden figures, wooden furniture, and every other material true to itself (a woven rug with fringe, plaster walls, a quilt, painted blocks). All of it lived-in and imperfect, but warm and cared-for: never grungy (no heavy grime, dark streaks or dirt passes; scan contrast is softened by `LOOK.carve.grime`). The room is a floating chunk with joists and earth and roots below. The camera angle and light direction in those pictures are not the target; lit-room.png sets the camera and the warm pool of light.
PlayCanvas engine 2.24 used from code (no cloud editor), Vite, plain JavaScript modules.

## Rules from the brief that code must never break

- No on-screen text during play. The only words are the title and its one option (menu and end), plus narrator subtitles if switched on.
- No fail states, meters, scores or punishment. Releasing is always safe. The game never waits forever on a hold.
- One action for every milestone: hold and release.
- The camera is orthographic at a fixed angle (`LOOK.camera`). No orbiting, sudden zooms or perspective changes.
- `LightDirector.birthLightReveal()` is shared by chapter 1 and the ending and must stay deterministic: no randomness.
- Characters stand on the fixed `MARKS` in `src/world/house.js` for the opening; the ending reuses them.
- Keep the architecture small: no general-purpose narrative engine.

## Working

- `npm run dev`, `npm run build`.
- Look checks: `node tools/screenshot.mjs "<url>?skipMenu=1&manualTime=1" <dir> "<steps>"` (see README). Headless Chromium renders at about 1 fps, so always use `manualTime` and `t<seconds>` steps; `?chapter=N` jumps to a chapter.
- Play-through checks: `|t3|eval:import('/tools/autoplay.js').then(m=>m.autoplay())` plays the current chapter to its end and returns a log with any crashes (chapter 4 needs `{steer:['KeyD','KeyS']}`; `{through:true}` continues past the title).
- Character checks: add `|t9|eval:import('/tools/lineup.js').then(m=>m.lineup())|t2|s:lineup` to a screenshot run to stand every generation at every age in a row (it returns heights and heads-tall); `m.canon(n)` stands one person at every age.
- Every person, newborn to grandparent, is one of the owner's two wooden figures (`public/models/people/wood-{male,female}.glb`), skinned to the pivots in `pegdoll.js`; each age scales the carving bone by bone (`LOOK.people.ages`, never a uniformly shrunk adult) and `woodperson.js` paints them. Grown-ups are 1.05 m (67% of the first carving). Keep the part names (hips, chest, neck, head, arms.*.hand), chapters attach props to them.
- The lathed peg doll (`shapes.js`, `woodhead.js`) is only the fallback if a figure fails to load; it is painted like the wooden people and sized from `LOOK.people.height`.
- The rooms are sized to the 67% people: `LOOK.interior` holds each furniture piece's scale, seat (hip) heights, table and cabinet tops, walls, windows and doors. Seats come to knee height (the sit pose tips the thighs so feet reach the floor), worktops to the waist. Anything a chapter puts on or against furniture reads these values, never a literal height.
- The parent is rebuilt at chapter starts as they age (`ageParent`: adult, midlife from chapter 4, elder from chapter 8; `LOOK.people.ages`). Hair styles per person are carved variants in the figure files (`tools/people/wood.py` HAIR, `LOOK.people.hair`).
- PlayCanvas primitives: capsule is 2 units tall (scale y = height / 2); cylinder and cone are 1 tall; sphere and box are 1 across.
- All look values belong in `src/look.js`.
- Each set's still scenery is merged into static batches (`batchStatics` in `src/world/build.js`). Anything a chapter moves, grows, reparents or swaps the material of must be listed in that set's `dynamic` array, or it will not move on screen.
- Lamp and window shadows are drawn once per scene change (`Stage.refreshShadows`); characters cast shadows from the warm key light and the sun only. Lights are never switched off (intensity 0 instead): enabling a light recompiles shaders.
- Tests wait on `game.ready` and read `game.state()`; both, `window.game` and every URL flag exist in dev builds only.
