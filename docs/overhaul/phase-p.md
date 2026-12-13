# Phase P — hand-painted textures

Brief: `docs/visual-overhaul.md` section 0 (owner's note: "add a hand-painted texture pass after geometry. And make sure to keep that warm feel. Right now, the textures are too grungy (maybe go for a cute candy kind of look …)", then "But like, not too candy. More toy than Candy"). Branch `claude/overhaul-p-painted`, from `claude/visual-overhaul` (Phases A, B and C merged).

Every claim below is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels or files, not read from code. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`, made with `tools/lookshots.sh` at the same 28 frames before and after. The before frames come from an untouched checkout of the branch base (`git worktree` at the base commit plus the dev-only `texMB` stat, on a second port), tiled with `tools/contact.py`.

## Texture inventory (every source found)

Found by listing `public/` and grepping `src/` for `.jpg`, `.png`, `.webp` and every `tex:` name.

| Source | Was | Now |
|---|---|---|
| `public/textures/surface/{grain,worn,weave,plaster,rock,asphalt,paving,lino,lawn,leaves}_{diff,nor,arm}.jpg` | Poly Haven scans, greyed | **Removed**; painted sets of the same names |
| `public/textures/surface/{brick,roof,bark}_*.jpg` | Poly Haven colour scans | **Removed**; painted grey sets (colour from LOOK) |
| `public/textures/surface/{rug,rug2,quilt}_*.jpg` | Painted by `tools/env/surfaces.py` over the hessian scan, with fading and dirt | **Removed**; repainted clean |
| `public/textures/surface/fine_*.jpg` | Oak scan, used by the figures, the candle's brass, wick and match, and some small world parts | **Kept** for the figures (Phase D) and the candle (approved); world uses moved to the new painted `satin` |
| `public/textures/wood.png`, `weave.png` | Painted (klad) textures for the people's heads and clothes | Unchanged (people are Phase D) |
| Generated at load (`src/world/surfaces.js`): broad variation maps, soil bands | Generated | Unchanged (already soft, painted-like) |
| New | — | `satin` (small painted parts: knobs, chrome, saddle, guitar, frames), `gravel` (park paths, was `paving`) |

## How it works

- **`tools/paint/paint.py`** (new, numpy + Pillow, seeded): paints every world surface as a toy-maker would. Shared helpers: wrap-around FFT blur (so every map tiles), soft noise, `plateaus` (a soft posterise: broad tone settles into a few painted tones with soft edges), and `dab` (soft ellipse, tapered grass blade or almond leaf, painted over the canvas with wrap). Each surface writes `<name>_diff.png` (sRGB; grey sets at mean 0.72 as before, so every LOOK colour reads the same), `_nor.png` (linear, OpenGL, from a painted height field, gentle) and `_arm.png` (linear: soft painted occlusion, roughness, metal 0). It prints each roughness mean; `LOOK.carve.roughMean` holds them. 512 px for everything, 1024 for the rugs and the quilt (laid once across a whole rug or in large patches), 256 for `satin`. Texel density per surface stays as before (the materials' `texSize` is unchanged; motif scales are painted to match: 14 brick courses and 5 bricks per 1.1 m tile, 10 rows × 8 roof tiles per 1.2 m, 6 × 6 lino tiles per 1.8 m).
- Surfaces: **lawn** (soft tone patches, stylised blade dabs, tips a touch lighter), **asphalt** (smooth, broad soft swell, fine painted stipple; no cracks), **paving** (pale concrete, calm trowel sweeps; slabs and kerb are geometry), **gravel** (small round pebbles lit on their upper side), **rock** (soft rounded tone patches), **brick** (soft rounded mortar lighter than the brick, a light painted line along each brick's top and soft shade at its foot, small per-brick tone, pale scuffs on a few corners), **roof** (rounded tiles, paler toward the rounded lower edge, soft shadow under the overlap), **plaster** (almost flat, broad soft brushed tone), **lino** (two close tones, soft pale grout, faint sheen per tile), **grain** / **worn** (painted-toy wood: lazy soft grain lines swirling round a few knots, long soft streaks, pale scuffs on `worn`), **satin**, **bark** (long soft vertical strokes, gentle grooves), **leaves** (overlapping leaf dabs with a lit side and a faint midrib), **weave** (gentle plain weave), **rug**/**rug2** (woven kilims: cream border with a run of little diamonds, a big stepped medallion of concentric bands, half medallions, four small diamonds; terracotta and dusty-blue fields; no fading, no dirt), **quilt** (8 × 8 patches in muted toy colours, plain, dots, stripes, gingham or a little flower, each softly puffed, pale running stitches).
- **Loader** (`src/world/models.js`): `PAINTED` sets load from `textures/painted/*.png` as they are; `SCANS` (`fine` only) from `textures/surface/*.jpg` with its old softening. **Library** (`src/world/surfaces.js`): the scan normaliser and normal flattener are gone (nothing to normalise); broad variation, soil and `soften` stay. **LOOK** (`src/look.js`): `LOOK.surfaces.scan` recipes removed, `carve.grime` keeps only `fine`, new `roughMean`, `bump`, `broad.gravel` and `surfaces.ao.gravel` entries.
- **Tools**: `tools/env/surfaces.py` now only makes `fine` (the rest of its scan pipeline is gone); `ASSETS.md` lists the painted set as ours and keeps the Poly Haven credit only for `fine`.
- Nothing is re-skinned at run time by a chapter that was not before; no `dynamic` arrays changed (the gravel path and the `satin` parts are static and batched as before).

## Evidence (in `docs/overhaul/phase-p/`)

| File | What it shows |
|---|---|
| `before-all.jpg`, `after-all.jpg` | The same 28 frames before and after: menu, Start blow-out, birth reveal, chapters 2–7 start and mid, chapter 8 to the title |
| `ch4-before-after.jpg` | Chapter 4 at the same state as Phase C's ch4 frame (`school-hand` released at 24.5 s, autoplay paused at 28 s, `steer: ['KeyD','KeyS']`) |
| `interior-ch3.jpg`, `interior-ch7.jpg`, `park-ch5.jpg`, `hospital-ch8.jpg`, `menu-before-after.jpg` | Full frames before and after |
| `crop-*.jpg` (29) | 1:1 crops before (left) and after (right): grass, asphalt, paving and kerb, brick, roof, window, school door, home door and render, neighbour, fence, gate, hydrant, bush, tree, soil, gravel, bench, park trees and bushes, floor planks, plaster, quilt, nursery rug, furniture, sofa, living rug, lino, hospital wall and curtain, menu table |
| `toy-set-check.jpg` | The toy-set check: an after-only crop of each of 30 surfaces side by side |

## Results

- **Toy-set check** — observed pass (`toy-set-check.jpg`): grass, asphalt and markings, paving and kerb, brick, roof tiles, window frames, door paint, fence paint, gate, hydrant, bush, home door and render, soil, gravel, bench, leaves, bark, stones, floor planks, plaster, skirting, quilt, both rugs, furniture wood, sofa fabric, lino, hospital wall, curtain and bed, menu table. None shows cracks, stains, streaks, grime or photographic noise; each reads as painted: soft tonal plateaus, simple motifs, soft painted edges. Colours stay the Phase A–C palette (they live in LOOK and were not changed), so warmth is unchanged; the textures add no saturation of their own except the rugs and quilt, which were repainted in muted warm tones.
- **Grass** — observed pass (`crop-grass.jpg`): fresh green with soft patches and small painted blade dabs instead of the scan's leaf litter.
- **Asphalt** — observed pass (`crop-asphalt.jpg`): quiet blue-grey with a soft swell and a faint stipple; the last faint crack lines are gone. Road markings are geometry and unchanged.
- **Paving, kerb, step** — observed pass (`crop-paving-kerb.jpg`): calm pale concrete, no seams in the texture.
- **Brick** — observed pass (`crop-brick.jpg`, `crop-home.jpg`, `crop-neighbour.jpg`): courses now read clearly (Phase B noted they had gone flat) with soft pale mortar and a light top edge per brick, without per-brick colour jumps.
- **Roof** — observed pass (`crop-roof.jpg`, `crop-neighbour.jpg`): rows of rounded tiles; their lit lower edges face the eave (checked at 3×).
- **Doors, window frames, fences, gate, trim** (`worn`, `grain`) — observed pass (`crop-door-school.jpg`, `crop-home.jpg`, `crop-fence.jpg`, `crop-gate.jpg`, `crop-window.jpg`): smooth painted wood with soft grain; the school door's streaky scan grain is gone.
- **Hydrant, bench** — observed pass (`crop-hydrant.jpg`, `crop-bench.jpg`).
- **Trees and bushes** — observed pass (`crop-tree.jpg`, `crop-trees-park.jpg`, `crop-bush.jpg`, `crop-bushes-park.jpg`): crowns read as dabbed painted foliage; bark as soft strokes.
- **Gravel path** — observed pass (`crop-gravel.jpg`): now reads as fine warm gravel (it was flat paving before).
- **Soil sides** — observed pass (`crop-soil.jpg`): the generated bands are unchanged; their relief comes from the (now near-flat) painted plaster.
- **Floor planks, furniture** — observed pass (`crop-floor.jpg`, `crop-furniture.jpg`, `interior-ch3.jpg`): warm honey boards with soft painted grain; no open cracks or dark streaks.
- **Plaster walls** — observed pass after one fix (`crop-plaster.jpg`): the first painted plaster read blotchy on a whole wall (observed fail in an intermediate capture); its tone range and relief were cut to about a third and it now reads calm.
- **Rugs** — observed pass after two fixes (`crop-rug-nursery.jpg`, `crop-rug-living.jpg`): the first repaint was pastel salmon (too candy, observed fail), the second had too small a medallion and showed a large plain orange field under the warm lamp; the final pair are muted terracotta and dusty blue with a full medallion.
- **Quilt, cushions, sofa, curtains, bedding** — observed pass (`crop-quilt.jpg`, `crop-sofa.jpg`, `crop-hospital.jpg`): the patchwork has gentle motifs, no fading or dirt; the first repaint was washed out and was deepened.
- **Hospital** — observed pass (`hospital-ch8.jpg`, `crop-lino.jpg`): calm two-tone tiles with soft pale grout (softened once after the first capture) instead of the octagon lino.
- **Menu** — observed pass (`menu-before-after.jpg`, `crop-menu-table.jpg`): the table is smooth, warm painted wood; the wall stays dark and calm. The candle's code and materials are untouched; in its region of the frame the mean pixel difference is 0.07 levels (0–255), the whole frame 1.44.
- **Figures** — unchanged (they still use `fine` and `wood.png`); observed: the people look the same in every before/after pair.
- **Determinism** — observed pass: running `tools/paint/paint.py` twice gives byte-identical files (md5 of all 54 maps).
- **Colour spaces** — `_diff` loaded sRGB, `_nor` and `_arm` linear (`loadImage(url, i === 0)` in code); no double-gamma look on screen (the grey sets read at the same brightness as the old scans: grass, paving and brick keep their Phase B tones in the frames).

## Narrative frames (must not change)

- Black frames stay true black — observed pass (pixels above the subtitle band): `ch1-black`, `ch1-flicker`, `ch1-settle`, `ch8-flicker` max 0 before and after; `ch8-black` (mid-fade) max 5 before and after; `menu-out` the same 4 ember pixels (max 100) before and after. `src/light.js` untouched.

## Build and play-through

- `npm run build` — observed pass.
- Autoplay of every chapter from its start (`?chapter=N`, chapter 4 with `steer: ['KeyD','KeyS']`) — observed pass: `crashes: none` for all of 1–8; each reached the next chapter and chapter 8 reached the title (hospital-hand held 23 s, title at 55.7 s).
- No page errors or console errors in any capture or autoplay log. One engine warning ("Emissive map is set but emissive color is black") appears in both before and after logs; it predates this phase.

## Draw calls and texture memory

`game.state()` on the steady mid-chapter frames. `texMB` is new (dev only): the engine's tracked GPU texture memory (`device._vram.tex`), including render targets and shadow maps.

| Frame | Draws before | Draws after | Texture MiB before | Texture MiB after |
|---|---|---|---|---|
| menu | 40 | 40 | 345.5 | 198.5 |
| ch1-mid | 304 | 303 | 352.9 | 206.0 |
| ch2-mid | 310 | 310 | 356.9 | 210.0 |
| ch3-mid | 345 | 345 | 356.9 | 210.0 |
| ch4-mid | 363 | 363 | 352.9 | 206.0 |
| ch5-mid | 346 | 346 | 352.9 | 206.0 |
| ch6-mid | 359 | 359 | 356.9 | 210.0 |
| ch7-mid | 436 | 436 | 356.9 | 210.0 |
| ch8-mid | 186 | 186 | 356.9 | 210.0 |

Draw calls are unchanged (one new material key, `gravel`, replaces the gravel's paving material one for one). Texture memory falls by about 147 MiB (−41%): 51 maps at 1024 became mostly 512. `public/textures` went from 18 MB to 7.5 MB on disk.

## Not done

- `fine` (the oak scan) is still shipped: the carved figures use it (Phase D owns them) and so do the candle's brass, wick and match (the candle is approved and must not change). Its world uses moved to `satin`. Phase D should paint the figures' grain and then the scan and `tools/env/surfaces.py` can go.
- The people's `wood.png` and `weave.png` (already painted, not scans) are unchanged (Phase D).
- The generated soil bands and broad-variation maps are unchanged; the soil's stripe strength is still Phase E's judgement (Phase C's note).
- Road markings, kerb, slab shapes and every other geometry are unchanged; this phase changed textures only.
- `tools/env/fetch_ph.py` is kept (generic; needed to rebuild `fine`).
- The house garden and the ch6/ch7 garden era lawns were not captured in a frame of their own (no frame shows the garden); they use the same painted lawn — unverified on screen.
- Everything was judged on SwiftShader stills at 1280×720 only: not checked in motion (shimmer of the fine grass and leaf dabs at a distance is unverified), on real GPU hardware, or at other resolutions.
- No playtester or owner feedback gathered on "toy, not candy".
