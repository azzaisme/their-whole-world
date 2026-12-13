# Phase A — shared light and colour pipeline

Brief: `docs/visual-overhaul.md` sections 4, 5, 8 (backdrop) and 14.3 Phase A. Branch `claude/overhaul-a-light`, from `claude/visual-overhaul`.

Every claim below is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels, not read from code. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`, made with `tools/lookshots.sh` (the same frames before and after) and tiled with `tools/contact.py`.

## Evidence (in `docs/overhaul/phase-a/`)

| File | What it shows |
|---|---|
| `before-all.jpg`, `after-all.jpg` | The same 28 frames before and after: menu, Start blow-out, the birth reveal (black, flicker, settle, early, grow, revealed), chapters 2–7 at their start and mid-play, chapter 8 (start, hand-hold, fade, black, flicker, reveal, title) |
| `ch4-before-after.jpg` | Chapter 4 at the reference state: just after releasing the child's hand at the school gate, child walking to the school door, friends by the wall |
| `ch4-reference-vs-after.jpg` | `docs/reference/ch4-before.png` beside the new frame |
| `ch3-before-after.jpg` | The indoor check scene (chapter 3, the block tower) |
| `ch1-reveal-before-after.jpg`, `menu-before-after.jpg` | The narrative scenes, which should barely change |
| `diagnosis-ch4-bypass.jpg`, `diagnosis-ch3-bypass.jpg` | The bypass sequence below, on the old pipeline |
| `swatch-card-before-after.jpg` | The swatch card in chapter 4, old pipeline above, new below |

Frame state: each frame was saved with `game.state()` beside it (chapter, moment, set, time). Chapter 4's frame is `moment: null, set: outdoors`, autoplay 28 s with `steer: ['KeyD','KeyS']`, released `school-hand` at 24.5 s. The reference's exact camera position could not be reproduced (it was a hand-played moment); the state (parent at the gate, child heading in, friends by the school) matches.

## 1. Diagnosis of the brown cast

Method: chapter 4 (outdoors) and chapter 3 (indoors), a swatch card laid at the camera's focus (`tools/swatch.js`: white 0.8, grey 0.18, dark, and the brief's grass, asphalt, paving, cream, powder blue), then each suspect bypassed in turn, cumulatively, sampling the card's lit top face and side face.

Middle grey (linear 0.18), top / side, sRGB 0–255, chapter 4:

| Step | Grey | Asphalt swatch | Reading |
|---|---|---|---|
| Old pipeline | 148,122,84 / 110,87,56 | 155,137,105 | strongly orange |
| − warm grade (tint 1.03,1,0.93, saturation 1.08) | 145,122,92 / 106,87,64 | 151,137,113 | slightly less yellow |
| − vignette | same at centre | | corners only |
| − relationship light | same | | not on the card |
| − SSAO | 145,122,92 / 125,105,82 | | side face +18% |
| − DOF | same | | |
| sun colour set to white | 145,140,134 / 125,120,118 | 151,158,161 | **neutral** |
| − sky, bounce and ambient fill | 143,138,133 / 121,116,111 | | almost no change |

Findings:

1. **Main cause: light colours written as if linear, read by the engine as sRGB** — observed pass (cause confirmed). PlayCanvas 2.24 linearises every light colour and the scene ambient (`Light._updateLinearColor`, `tmpColor.linear(scene.ambientLight)` in the engine build), and raises an intensity below 1 to the power 2.2. The morning sun `[1, 0.88, 0.72]` therefore lit the world at linear `[1, 0.75, 0.49]`, about 3300 K, where a gentle 5000 K tint was meant. Setting only the sun to white removed nearly all of the cast.
2. **The cool fill never existed** — observed pass. For the same reason the sky fill `[0.24, 0.27, 0.35]` came out at linear ≈ 0.05 and the ambient `0.05` at ≈ 0.004. Removing all fill changed the card by 1–4 levels. Shaded sides were lit only by the orange sun's bounce off warm floors, so they went brown, not cool.
3. **Warm grade** — observed pass (secondary). `grading.tint (1.03, 1.0, 0.93)` and saturation 1.08 pulled blue down by 8 levels on grey.
4. **SSAO as a second shadow layer** — observed pass. `combine`, intensity 0.65, radius 0.45 m darkened whole shaded faces by about 15%, not just contacts.
5. **Vignette and black void** — observed pass. Chapters 2–5 carried a 0.6–0.82 black vignette over a near-black clear colour: the dark corners in the reference.
6. **Tone mapping and exposure** — observed pass (not a cause). `TONEMAP_NEUTRAL`, exposure 1, no LUT, no fog, no auto-exposure.
7. **Texture colour spaces** — observed pass (not a cause). Scan colour maps load with `srgb: true`, normal and ARM maps linear (`src/world/models.js`); painted heads are `PIXELFORMAT_SRGBA8`. Measured means of the `*_diff.jpg` scans: all neutral grey except `roof` (r/b 3.25), `brick` (1.43), `bark` (1.56), `rug` (1.57), `rug2`, `quilt`, which carry their own colour. Those are surface choices for Phase B, not a pipeline fault.
8. **Black leak in the birth reveal** (found on the way, pre-existing) — observed fail before, observed pass after. In the reveal's "total black" the earth under the chunk showed in the lower-left corner (pixel values up to 52 over 24 718 pixels): the earth's night light (`underside`, always on) and a small emissive glow on the earth.
9. **"Dark specks near the lower edge" in ch4** — unverified as to the exact specks in the reference (not visible in my captures of the same state). The only particles near the lower edge are the fireflies that drift round each chunk in every preset, day included; over the dark void they read as dim dots. They are now off in daylight (see 5 below).

## 2. Shared lighting presets

`LOOK.lighting.presets` in `src/look.js`. Colours are sRGB as seen; intensities are linear energy, and the stage splits each energy into a colour and an intensity that the engine turns back into exactly that energy (`setEnergy` in `src/stage.js`). A preset can name a `base` and override only what it needs; the stage eases between presets in linear space as before.

| Preset | Used by | Key | Fill |
|---|---|---|---|
| DaylightHopeful | ch4 walk to school, ch5 | warm-neutral sun ≈ 5500 K, 2.0 | cool sky 0.5, green-grey bounce, cool ambient 0.2 |
| DaylightAfternoon (base DaylightHopeful) | ch4 home time | lower, slightly warmer sun | — |
| HomeSoftDay | ch3 (also `tools/lineup.js`, `tools/newborn.js`) | warm-neutral 2.0 | cool sky, cream bounce |
| HomeEvening | ch2, ch6 night | dim cool moon key | amber lamps, neutral-cool sky and ambient |
| HomeSunset (base HomeEvening) | ch6 opening | low golden sun | |
| QuietHome, QuietHomeLate | ch7, and its last walk round the house | restrained daylight, then a long gold afternoon | |
| HospitalSoft | ch8 | soft neutral 0.8 | generous neutral fill and ambient |
| BirthReveal | ch1, the Start blow-out | nothing: black | nothing; fireflies and the earth light follow the relationship light |
| GenerationalTransfer (base BirthReveal) | the hospital fade and the ending | same | same |
| CandleMenu (base BirthReveal) | the menu | nothing: the candle is the only light | no fireflies, no earth light |

- Neutral swatches stay neutral under the daylight rig — observed pass. Grey under DaylightHopeful: 160,150,140 lit / 120,116,110 shaded (was 148,122,84 / 110,87,56); white 249,237,223; asphalt swatch 170,173,169 (was 155,137,105). The mild warm lean on the lit face is the warm-neutral sun, and the shaded side leans cool, as the brief asks.
- Shaded side about one stop below lit in daylight — observed pass (measured on the card: (160/120)^2.2 ≈ 1.9×). The brief's range is 1–2 stops; this is the soft end.
- Grass, asphalt, paving, brick and skin keep separate hues in ch4 — observed pass (`ch4-before-after.jpg`). The surfaces themselves (olive lawn texture, orange brick and roof, dark windows) are still Phase B/C.
- Day, evening, indoor and hospital remain distinct — observed pass (`after-all.jpg`). Evening (ch2) still leans a little lavender on the far wall: acceptable but worth a look in Phase E.
- `LightDirector.birthLightReveal()` unchanged — observed pass for determinism and timing: `src/light.js` is untouched; the reveal frames at the same game times show the same stage of the reveal before and after (`ch1-reveal-before-after.jpg`). Pixels differ slightly (mean difference 1.8 of 255 on `ch1-revealed`) because the warm grade and saturation push are gone and the black now really is black. **Pixel-identical to the old build: observed fail, by design** (the old frames carried the leak and the grade).
- The menu candle is the only light in the menu — observed pass (CandleMenu zeroes every world light, fill, ambient, firefly and the earth light; the menu frame matches the old one within a mean 1.5/255, its vignette kept). Start still goes to true black — observed pass: after Start only the wick's ember (4 pixels, the authored "bright for a moment after the puff") is above black, as before; the reveal's black, first flicker and gap measure exactly 0 on every pixel outside the subtitle band (was up to 52).
- The hospital fade reaches black — observed pass: `ch8-flicker` (after the fade) is 0 everywhere. `ch8-black` is captured mid-fade (max value 5), same as before.
- Lights never disabled — observed in code only (unverified on screen): the sun, sky, bounce and earth lights stay enabled and go to intensity 0.

## 3. Shadows and AO

- SSAO reduced to a contact cue: combine, intensity 0.32, radius 0.2 m, power 2 — observed pass: no dark halos round the characters, fence or gate in `ch4-before-after.jpg` and `ch3-before-after.jpg`; feet and blocks still sit on the floor.
- Shadows soft and readable — partly: shadows now carry cool fill and stay coloured (observed pass); the sun's shadow edge is still a fairly crisp PCF5 edge (observed; I did not change the filter — PCSS was rejected earlier in this project for self-shadowing grain). No acne or floating contacts seen in the captured frames (observed pass at this resolution; not checked in motion).

## 4. Post

- Tone map: neutral (unchanged; it already is the soft neutral curve) — observed pass.
- Grade: tint 1,1,1, saturation 1 — observed pass.
- Vignette: 0 in every chapter except chapter 1 and the ending (the birth motif keeps its close dark) and the menu (kept as it was) — observed pass.
- Bloom: 0.008 in play (was 0.022), the menu keeps 0.022 for the candle. The engine's bloom has no threshold, so "only on genuine light sources" is approximated by keeping it tiny — observed: no haze on walls or characters in daytime frames.
- DOF: tilt-shift kept but restrained (blur radius 3, was 5; focus band 3.6, was 2.6) — observed pass: characters and interactables sharp in every chapter frame.
- No grain, dirty lens or chromatic aberration exist in the chain — observed in code (`src/engine.js`).

## 5. Backdrop

- `src/backdrop.js`: a card at the far end of the orthographic view carrying a vertical gradient from the preset (`backdrop: [top, bottom]`), warm cream at the top to soft blue-grey at the bottom in daylight, dusk blue in the evening, light grey in the hospital, black in BirthReveal, GenerationalTransfer and CandleMenu. Hidden in the menu's perspective view — observed pass in every chapter frame of `after-all.jpg`; the floating chunk now reads as a miniature against a lit space.
- True black only for the menu blow-out, the birth reveal, the hospital fade and the ending — observed pass (pixel checks above).
- Fireflies: a preset sets their level. Off in daylight and the hospital, on in the evening and the night presets, and in the reveal they rise only with the relationship light — observed pass (none in daytime frames; none in the reveal's black).

## Build and play-through

- `npm run build` — observed pass.
- Autoplay of every chapter from its start (`?chapter=N`, chapter 4 with `steer: ['KeyD','KeyS']`) — observed pass, `crashes: none` for all of 1–8; each reached the next chapter (8 reached the title).
- Not checked: real GPU rendering (all captures are SwiftShader), frame time, and live motion.

## Not done

- No surface textures, colours of individual materials or geometry changed (Phase B/C): olive lawn scan, orange brick and roof scans, the near-black window glass, the dark door, the dark green school fence, the rocky chunk edge, the slightly mauve asphalt.
- No character work (Phase D) and no per-scene framing (Phase E). Chapter 1 after the reveal is still lit only by the relationship light, as the design asks; whether its room should get a little more fill is a Phase E decision because the ending must match it.
- The relationship light still makes an orange pool at the parent's feet in daylight chapters; it is the story's motif, so I left its colour alone.
- The sun's shadow filter and resolution are unchanged.
- Lamp colour (`LOOK.light.lamp.color`) is unchanged.
- The lit/shade ratio and preset values were tuned on SwiftShader captures only; they need a look on real hardware.
- The exact dark specks in the reference frame could not be reproduced; the likely cause (daytime fireflies over the void) is removed, but this is not proven.
- No playtester feedback (brief 16, review) was gathered.
