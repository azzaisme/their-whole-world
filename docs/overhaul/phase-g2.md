# Phase G2 — the world's geometry and the rendering pipeline

Brief: `docs/visual-overhaul.md` section 0 (owner notes of 13 Dec: geometry density, "Stop holding back"; the rendering and geometry audit, verbatim there; "Keep the people faceted"), the Not-done lists of `docs/overhaul/phase-d2.md` and `phase-g1.md`. Branch `claude/overhaul-g2-render`, from `claude/visual-overhaul` at `3c43ee3` (Phase G1 merged).

Every claim is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels or the game's own numbers. All captures are headless Chromium with SwiftShader (software WebGL2), 1280×720, device pixel ratio 1, `manualTime`. Before frames come from an untouched checkout of `3c43ee3` (a `git worktree` on its own dev server), after frames from this branch, at the same story beats.

**What SwiftShader cannot show.** Real-GPU MSAA resolve quality, the device-pixel-ratio path above 1 (the capture runs at DPR 1), shimmer and crawl in motion at 60 fps, real frame time, and driver-specific shader behaviour. Those are checked afterwards on the owner's PC; every claim about them below is **unverified** unless a number says otherwise.

## 1. The pipeline as it is (read before changing anything)

### Frame

`src/engine.js` `createApp`, `createCamera`; `src/camera.js`.

1. **Canvas**: `FILLMODE_FILL_WINDOW`, `RESOLUTION_AUTO`; `graphicsDevice.maxPixelRatio = min(devicePixelRatio, 2)` (1.25 on touch screens), re-read on resize. The default framebuffer is created with `antialias: false` (correct: the post chain renders off-screen, MSAA on the backbuffer would be wasted).
2. **CameraFrame** (`pc.CameraFrame`, the engine's render-pass post chain) on one orthographic camera, pitch −35°, yaw 45°, distance 30, orthoHeight 1.1–2.9 m during play:
   - `rendering.samples = 4`: the scene renders into a 4× multisampled HDR target (RG11B10F), resolved before post. Because samples > 1, the engine cannot write scene depth into the scene target (`sceneTexturesUnsupportedReason`), so **a separate depth prepass** (single-sampled) renders the scene again for SSAO and DOF.
   - `rendering.renderTargetScale`: the pixel budget (`LOOK.pixelBudget` 2.2 M pixels). Above it the scene and post render smaller and the compose pass stretches them to the canvas.
   - Effects in order: SSAO (`combine`, intensity 0.32, radius 0.2 m, 10 samples, blurred; the perspective reconstruction is patched to orthographic in `orthoSsao`), DOF (tilt-shift, half resolution, near blur, radius 3), bloom (0.008 in play, 0.022 in the menu; the engine's bloom has no threshold), grading (neutral), vignette (0 in play; chapter 1, the ending and the menu keep theirs), tone map `neutral`, exposure 1, CAS sharpening 0, TAA off.
3. **Backdrop**: an emissive gradient card at the far plane (`src/backdrop.js`).

### Light and shadow

`src/stage.js`, `src/light.js`, `src/world/build.js` `windowLight`, `src/world/props.js` `lampLight`.

- Sun: directional, PCF5, 1024² map over a fixed 14 × 4.5 × 14 m box round the focus, realtime. Sky and bounce fill: two shadowless directionals. Ambient: flat colour. Presets in `LOOK.lighting.presets` (Phase A).
- Lamps (omni, 512² cube, PCF3) and window spots (1024², cookie) draw their shadows once per scene change (`Stage.refreshShadows`).
- The relationship light (`light.js`, PCF3 1024²).
- No contact-shadow pass beyond SSAO.

### Geometry factories (every prop in the world goes through these)

`src/world/carve.js` (furniture, yard, house, hospital, diorama, props: about 260 call sites) and `src/world/build.js` `prim` (engine primitives: 22 call sites, small paper and toy details).

- `boxGeo` + `chamfer` + `block`: a box on an even grid of `cell` (0.1 m), corners rounded by clamping to an inner box. With an even grid, the rounding of an edge is the one or two grid vertices that happen to fall inside the bevel: **a bevel is one or two knife cuts, never a round**.
- `lathe(profile, { sides })`: sides as given by the caller (5–18 in the world; 3 for grass, 4–6 for spokes, rods and stems, 8–11 for pots, knobs and hydrant parts), rows **staggered** half a side ("facets, not stripes"); the profile is used point for point.
- `rod(points, radius, { sides })`: same, along a path; `curve(pts, steps)` samples 4–10 points per curve whatever its length.
- `jitter(g, amp)`: a **per-vertex hash**: each vertex moves independently, so the denser a mesh is, the noisier its surface.
- `toMesh`: **flat shading for everything** (one normal per triangle, "every triangle is its own chisel cut"), except pieces built with `smooth: true` (cloth, pillows, the tree's trunk and crown, the hydrant), which average every normal at a point with no crease limit. Three vertices per triangle, never indexed. UVs are a planar projection per triangle on the axis it most faces.
- `prim`: the engine's cached primitives: a 16 × 16 sphere, 20-sided cylinder and cone, 20-sided capsule.
- The people: `tools/people/wood.py` GLBs, faceted on purpose (Phase G1), plus pieces built with `toMesh({ facet })` (`woodperson.js`, `pegdoll.js`). Out of scope here except unintended seams.

### Materials

- `woodMat` (`carve.js`): `StandardMaterial`, metalness workflow, **metalness 0 for everything including the chrome, iron and steel**, a painted diffuse/normal/ARM set per surface (`tools/paint/paint.py`), a gloss that scales the painted roughness map to an asked mean, full dielectric specular unless `spec` is given. Glow: a flat emissive colour, optionally modulated by the diffuse map.
- `mat` (`build.js`): plain colour, gloss 0.25, full specular, used by `prim` pieces.
- The foliage (`yard.js` `leafMat`, `canopyMat`): felt texture, sheen, vertex-painted light.
- Emissive: the lamp shade (`house.js`, flat colour × 1.5, no map), the night window glass (flat colour × glow), the hint ring and floor ring (additive), the candle flame (approved, left alone), the backdrop.

### Batching, culling, LOD

`batchStatics`: each set's still pieces are merged per material into 6 m cells. No LOD: the camera is a fixed orthographic one, so every piece is drawn at the same scale wherever it stands; "distance" here only means a piece's size on screen.

## 2. Cause list (what produces each symptom in the brief)

| Symptom (audit line) | Cause in the pipeline | Where it is fixed |
|---|---|---|
| Curves read as polygons; "shiny procedural primitives" | Low, caller-chosen side counts in `lathe`/`rod`, coarse profiles and curves, the engine's 16–20 segment primitives | `carve.js` `sidesFor`, `refineProfile`, `curve`; `build.js` dense primitive cache |
| Hard shading seams, faceted walls, earth and props | `toMesh` flat-shades every triangle by design (the old "carved" look) | `toMesh` crease-angle normals (`creaseNormals`) |
| Bevels don't catch light | Even grid: a bevel is one or two cuts | `boxGeo` sweeps the rounded band in even angular steps |
| Dense meshes would look speckled | Per-vertex hash jitter | `jitter` becomes a smooth noise over `roughCell` |
| Metal reads as plastic | Metalness 0 on chrome, iron, steel | material kinds in `LOOK.materials` |
| Lamp shade and night glass lose detail | Flat emissive colour, no map | emissive through the surface's own texture |
| Aliasing after post | To be measured: MSAA is on, but SSAO and DOF read the single-sampled prepass depth | see section 3 |
| Blurry on high-DPI screens | The pixel budget lowers `renderTargetScale` and the compose pass stretches the result (a 1080p window at DPR 2 renders at 0.51 scale) | `engine.js` budget |

Symptoms not yet traced to a cause are tested one at a time in section 3; each change below has a before/after pair at the same frame.

## 3. Changes, one at a time

Each change has a before/after pair at the same frame (`c<N>-*.jpg`: before left, after right; the start frame of chapters 3, 4, 6 and 8 at game time 9 s, unless named otherwise). The "before" of change N is the build after change N−1.

**C1. Shared geometry factories** (`src/world/carve.js`, `build.js`, `hint.js`; `LOOK.geometry`). Cause: low caller-chosen side counts, point-for-point profiles, an even box grid, per-vertex jitter and flat shading for every triangle. Effect: turned and swept pieces get the sides their radius needs at the closest zoom (`sidesFor`, chord 1 mm = half a pixel at orthoHeight 1.1 on 1080p, 5–72 sides), smooth profile stretches are refined and creases kept (`refineProfile`), curves get a point every 2.5 cm, box bevels are swept in up to three 15° steps per face, the wobble is a smooth 7 cm noise, normals are smooth up to a 40° crease (`creaseNormals`, angle-weighted), corners are welded into indexed vertices, and `prim` draws dense primitives (40 × 56 sphere, 64-sided cylinder and cone). The people's own pieces keep their facets (`adapt: false`, `facet`). Evidence `c1-geometry-ch{3,4,6,8}.jpg`, `c1-geometry-ch4-crop.jpg` (kerbs, steps, fence posts, bike tyres): **observed pass** — kerb tops and door steps are rounded, the plaster walls and the hospital wall lose their triangle facets, the road dashes are clean bars, the tyres and the floor's front edge are round.

**C2. Anti-aliasing through the pipeline: measured, MSAA kept** (no code change). Method: chapter 4 at 9 s, the post passes switched off one at a time (`tools/swatch.js` `bypass`, now also `msaa`), mean absolute difference over a crop of fence pickets, bush and paving: all passes → without DOF 0.0 levels; → also without SSAO 0.6; → also without MSAA 1.7 mean, 112 max at the picket edges (`c2-aa-passes.jpg`: all passes, no DOF, no DOF/SSAO, no MSAA). Cause/effect: the 4× multisampled scene target is resolved before post and nothing after it re-aliases the play area (DOF leaves the focus band untouched; SSAO, computed from the single-sampled prepass depth, moves edges by under one level) — **observed pass** on SwiftShader. No post AA pass added: TAA would trade the clean MSAA edges for ghosting on the moving people, and FXAA would soften the painted textures. Shimmer in motion and the real GPU's resolve: **unverified** (owner's PC).

**C3. Native resolution and device pixel ratio** (`src/engine.js`, `LOOK.render`). Cause: the 2.2 M pixel budget scaled the whole frame down and stretched it on any screen above 1080p: a 1280 × 720 window at DPR 2 (a 1080p laptop at 125–150 % is the same story) rendered at scale 0.77. Effect: native pixels up to 3.7 M (2560 × 1440); only larger screens scale; a frame-time governor steps the budget down (by 0.8, not below 1.44 M, never back up) when over half of 90 real frames miss 40 fps, so a weak laptop stays smooth. Measured at DPR 2 in a 1280 × 720 window: canvas 2560 × 1440, scale 0.77 → 1.0 — **observed pass**; `c2-resolution-dpr2-crop.jpg` (a 400 × 340 crop at full canvas resolution, base left; the right also carries C1's geometry) is visibly crisper. The governor's behaviour on a real slow GPU: **unverified**.

**C4. Materials by kind** (`LOOK.materials`, `carve.js` `woodMat`, `stage.js`). Audit first (`tools/perf.js` `materials()`, every material in chapters 3, 4 and 8): no world material was glossy beyond its kind (painted roughness maps scaled to a mean gloss of 0.18 almost everywhere; ceramic 0.45–0.5; water 0.9), so the "shiny primitive" look was the flat-shaded facets catching the sun (C1), not specular. Two real faults: **bare metal had metalness 0** (the chrome handle, knobs and tap, the bike's steel read as grey plastic), and every non-metal had the same 0.18 gloss and full specular whatever it was made of, so wood, cloth and plaster answered the light the same way. Effect: each surface texture belongs to a kind with its own gloss and specular (wood 0.3 / 0.6, fabric 0.06 / 0.3, plaster-stone-earth 0.12 / 0.45, lino 0.32 / 0.7); the four bare-metal materials have metalness 1 and reflect a soft room (`metalEnv`, a generated sphere map) whose strength follows the preset's sky and ambient (0 in the black presets). The people, the painted toy wood and the felt foliage keep their own values. Evidence `c4-materials-ch{3,6}.jpg` (whole-frame mean change 0.9–1.3 levels: floors a touch more satin, rugs and quilts flatter), `c4-materials-bike.jpg` (spokes and bars read as thin bright metal, 4× crop), `c4-materials-ch8-bed.jpg` — **observed pass** for the difference; whether the metals read as metal at play zoom is subtle (small pieces), **observed, minor**.

**C5. Emissive surfaces keep colour and detail** (`house.js`, `furniture.js` `lampStand`, `LOOK.light.lamp`, `carve.js`). Cause: the lit lamp shade was a plain material with a flat emissive colour × 1.5 and no map, on 32 sides carrying 16 pleats (two vertices per pleat: a zigzag rim), so it read as a flat near-white blob (peak 253, 215, 176). Effect: the shade is woven cloth (`weave`, fabric kind) whose glow comes through its own painted texture (`shadeGlow`, a warm 1.0, 0.78, 0.5 before the tone map), on 128 sides, 8 per pleat. Peak 251, 201, 151; the pleats and warm colour read and the rim is smooth (`c5-emissive-lamp-crop.jpg`, `c5-emissive-floorlamp-crop.jpg`, 3× crops, chapter 6 at 9 s) — **observed pass**. The night window glass (flat colour × glow, already tinted, never white), the hint ring and the relationship light's pool were checked and left: the pool peaks warm, not white (`ch1-revealed`). A black `glow` no longer sets an invisible emissive map (the engine warned about it on the earth). The menu candle is untouched.

**C6. Bloom with a threshold; exposure and tone map checked** (`LOOK.post.bloom`, `engine.js`, `camera.js`). Cause: the play bloom had no threshold (the comment said the engine had none; 2.24 has a soft-knee `threshold`), so 0.008 of a blurred copy of the whole frame lay over everything. Measured as the frame minus the same frame with bloom off: chapter 4 daylight **+5.7 levels mean** — a haze on every wall. Effect: threshold 1.5 in linear light (a sunlit cream wall is about 1.3), intensity 0.03: chapter 4 mean +0.07 (99th percentile 1 level), the lit lamps in chapter 6 keep a local glow (99th percentile 24 levels), the reveal's pool −0.03 (no haze, no glow added) — **observed pass**. The menu switches the threshold off and keeps its approved 0.022 (`menuMode`). Exposure (1.0, fixed per preset, no auto-exposure) and the neutral tone map were checked against Phase A's swatch numbers and left: whole-frame clipping in daylight is 0 pixels at or above 254 (chapter 4), 42 pixels in chapter 6 (the lit lamp's core) — **observed pass**. `c6-bloom-ch4.jpg` (before C1 left, after C6 right; the lift is gone).

**C7. Ambient occlusion and contact shadows** (`src/characters/contact.js`, `pegdoll.js` `Figure`, `LOOK.contact`). Investigation: Phase A's SSAO (combine, 0.32, radius 0.2 m) gives no halos; four variants were tried at the same frame (`c7-ssao-variants-ch{4,6}.jpg`: current; 0.6 / 0.12 m / power 1.6; the same with a 2048² sun map; 0.9 / 0.08 m / 1.4 with 2048²): none puts a visible cue where a shoe meets the floor or a rocker meets the boards at play zoom, because SSAO is computed at the depth prepass's resolution and the feet are a few pixels; the sun's shadow falls away from the feet, and the warm pool and lamps cast theirs from above. SSAO is therefore left as Phase A tuned it (a small contact cue in creases, **observed pass**: no halos in any frame of this phase), and the sun map stays 1024² (no visible gain). Effect of the change: every person gets a soft contact shadow under each foot (a smooth radial darkening, 0.42 at its middle, 5 % of their height across, a little ahead of the ankle), fading as the foot lifts 1–9 cm above its standing height and absent when the person is off the floor (carried, lifted, in the hospital bed). Two draws per person. `c7-contact-feet-ch4.jpg` (the child in the warm pool: the shoes now sit on the paving) — **observed pass**; in motion (fade during a step): **unverified** visually, by construction only.
