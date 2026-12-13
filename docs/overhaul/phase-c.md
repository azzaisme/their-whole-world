# Phase C — environment geometry and props

Brief: `docs/visual-overhaul.md` sections 0, 7 and 8, and 14.3 Phase C. Branch `claude/overhaul-c-geometry`, from `claude/visual-overhaul` (Phases A and B merged).

Every claim below is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame, not read from code. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`, made with `tools/lookshots.sh` at the same 28 frames before and after (the before frames come from an untouched checkout of the branch base `6b8d86b`, served on a second port), tiled with `tools/contact.py`.

## Evidence (in `docs/overhaul/phase-c/`)

| File | What it shows |
|---|---|
| `before-all.jpg`, `after-all.jpg` | The same 28 frames before and after (menu, Start blow-out, birth reveal, chapters 2–7 start and mid, chapter 8 to the title) |
| `ch4-before-after.jpg` | Chapter 4 at the reference state (`school-hand` released at 24.5 s, autoplay paused at 28 s) |
| `crop-gate`, `crop-fence`, `crop-fence-home` | School gate and railing, home picket fence (1:1) |
| `crop-chunk-edge`, `crop-chunk-edge-park` | The floating chunk's edge under the road (ch4, ch5) |
| `crop-kerb-path`, `crop-pavement-end` | Kerb, paving seams, the gate path, the pavement's end past the school |
| `crop-door-home`, `crop-door-school`, `crop-window` | Doors and windows |
| `crop-bush`, `crop-bushes-park`, `crop-tree`, `crop-trees-park` | Vegetation |
| `crop-hydrant`, `crop-bench` | Props |
| `hospital-ch8.jpg`, `interior-ch3.jpg`, `interior-ch6.jpg` | Hospital slab and the house interior |

## What changed (all values in `src/look.js`)

- **Fences** (`src/world/yard.js` `picket`, `LOOK.yard.fenceShape`): pickets are extruded boards with a half-round top (6 facets), 0.075 wide and 0.03 thick (were 0.022 thick with a knife point), evenly spaced at 0.13 m on one top line with no missing pickets; capped posts every ~1.2 m standing 0.07 above the pickets; two rails; three close paint tones instead of three contrasting ones; pickets skip post positions.
- **School gate** (`gateway`, `gateLeaf`, `LOOK.yard.gate`): 0.13 m capped posts and a thick cream-painted arch (an 8×10 cm board swept along a 0.14 m rise; was a 3 cm rod) in the trim colour; the leaf is a framed gate (two rails, a diagonal brace, round-topped pickets, two iron hinge straps on the hinge side and a ring latch) hung on the left post and standing 75° open into the yard, the same place the old leaf stood. A paved path now runs through the opening from the pavement into the yard.
- **Chunk edge** (`src/world/diorama.js` `earth`, `LOOK.diorama.earth`): rebuilt as smooth-shaded rings of a rounded rectangle: a 6 cm rounded bevel under the ground (the lawn or road overhangs it slightly, a tidy lip), a straight band of even depth (0.34 m), then a gentle taper to a rounded underside, with only a slow wander in the outline (0.4 cm at the top, 7 cm at the bottom) instead of per-vertex jitter. Roots start on the new surface. Outdoors, the chunk is now flush with the lawn and road above it (was 0.2 m wider, leaving a soil shelf). Soil bands are about half as far from their mean colour (`LOOK.surfaces.soil.bands`). Used by the house, outdoors and hospital chunks.
- **Ground slabs** (`ground`): the lawn's and road's top edges are rounded (`LOOK.yard.lip`), no ragged sides. The lawn now stops under the kerb and the road's near edge tucks under it.
- **Paving** (`slabs`, `LOOK.yard.paver`): **cause of the light-green lines found**: the slabs are laid with gaps on top of the lawn, which runs under the whole pavement, so the lawn showed in every seam. Each paved area now has a jointing bed (a pale grey slab 8 mm below the slab tops, above the lawn), and the slabs sit flatter (less tilt and height jitter).
- **Kerb** (`kerb`, `LOOK.yard.kerbShape`, `kerbTop`): 0.12 m wide stones with a 4 cm rounded top, laid true (rotation jitter 0.3°, was 1.2°), top at 3.5 cm (above the pavement, well above the road; was 6 cm). The pavement ends past the school with a kerb return along its end.
- **Paths**: a slab path from the home's step to its garden gate; the gate path at the school (above). The house garden's stepping-stone path also gets the jointing bed.
- **Doors** (`src/world/furniture.js` `door`, `LOOK.furniture.door.shape`): **cause of the notched top found**: the two upper panels were laid out for the 1.86 m inside door and poked out above the 1.36–1.45 m front doors. Panels now follow each door's own height (four raised, bevelled panels a shade deeper than the stiles), a 7.5 cm architrave with a head running past the jambs (outdoors in the cream trim colour), a hardwood threshold, and a handle with a backplate at a height scaled to the door.
- **Front step** (`house`, `LOOK.yard.building`): one rise with a rounded nose on a slightly wider, lower stone, so it grounds.
- **Windows** (`windowFrame`): outdoors the frame and sill stand 4.5 cm proud of the glass with a lining between, so the pane reads set back; cream trim; curtains drawn back to each side (smooth-shaded folds, three colours across the buildings, `LOOK.yard.curtains`, `LOOK.furniture.curtain`). Inside windows are unchanged (no reveal, no curtains).
- **Buildings**: wall corners bevelled 4.5 cm (was 2 cm), plinth 3 cm, roof slabs 10 cm thick with a 3.5 cm edge (were 7 cm and 2 cm), deeper fascia boards, a rounder flat-roof edge.
- **Vegetation**: bushes are clusters of 5–7 smooth rounded leaf masses (wider low down), in two tones (sunlit top, shaded base), each bush one of three greens (`LOOK.yard.bushes`); tree crowns are built from the same smooth masses (3 per blob instead of 9 knobbly clumps each); trees vary in leaf and bark tone between plants (three set variants, `LOOK.yard.plant`), never within one. Leaf and bark scans now have surface-library recipes (`LOOK.surfaces.scan.leaves`, `bark`). Extra sparse tufts along fences, paths and gate posts (outdoors and the house garden), tuft colour fresher, and one small clump of flowers beside the school gate.
- **Props**: the hydrant is a smooth turned body (16 sides, a collar and domed bonnet). The bench is unchanged. No bins, lamps or signs were added (none existed outdoors; the brief asks for no arbitrary props).
- **Furniture**: every furniture block gets a scale-aware minimum bevel (22% of its thinnest side, capped at 2.2 cm, `LOOK.furniture.bevel`).
- **Hospital slab**: no rock scan and no spalled chips: a clean pale slab with a 4.5 cm bevel on the smooth plaster scan (`LOOK.furniture.hospital.slab`).
- **Dev only**: `game.state()` now reports `draws` (the renderer's draw calls in the last frame), for the measurements below.

## Results

- Fence: rounded tops, readable capped posts, one top line, no flicker-thin pickets — observed pass (`crop-fence.jpg`, `crop-fence-home.jpg`, `crop-pavement-end.jpg`). Flicker in motion: unverified (stills only).
- School gate reads as an inviting threshold: clear opening, arch readable, hinge on the post the leaf hangs from, paved path through it into the yard — observed pass (`crop-gate.jpg`, `ch4-before-after.jpg`).
- Chunk edge: rounded, even thickness, tidy lip, no hard facets or torn rock — observed pass (`crop-chunk-edge.jpg`, `crop-chunk-edge-park.jpg`, `hospital-ch8.jpg`, `interior-ch3.jpg`). The soil bands are softer but still clearly striped at the chunk's front: observed; whether they are "understated enough" is a judgement for Phase E.
- Light-green lines between slabs: gone — observed pass (`crop-kerb-path.jpg`). Green strip between kerb and road: gone — observed pass (`ch4-before-after.jpg`).
- Kerb raised with a rounded top — observed pass (`crop-kerb-path.jpg`). Pavement ends with a kerb return instead of running dead into grass — observed pass, though at gameplay zoom the return is small (`crop-pavement-end.jpg`).
- Doors: no notched top; panels, trim, handle and step readable — observed pass (`crop-door-home.jpg`, `crop-door-school.jpg`). The sage door is still a little minty (not retuned).
- Windows: depth, cream trim, curtains — observed pass (`crop-window.jpg`).
- Bevels on walls, roofs, steps, furniture — observed pass on walls and steps at 1:1; on furniture the difference is barely visible at gameplay zoom (`interior-ch3.jpg`, `interior-ch6.jpg`).
- Bushes as rounded foliage clusters, not dark lumps; trees readable with varied leaf and bark — observed pass (`crop-bush.jpg`, `crop-bushes-park.jpg`, `crop-tree.jpg`, `crop-trees-park.jpg`). The crowns now read a little smooth and "cloud-like"; a judgement for Phase E.
- Hydrant readable, satin, smooth — observed pass (`crop-hydrant.jpg`).
- Hospital slab clean — observed pass (`hospital-ch8.jpg`).
- House garden (fence, tufts, stepping-stone bed, tree) — unverified: no capture frame shows the garden. The code paths are the same as outdoors.

## Narrative frames, play-through and build

- Black frames stay true black — observed pass (pixels above the subtitle band): `ch1-black`, `ch1-flicker`, `ch1-settle`, `ch8-flicker` max 0 before and after; `ch8-black` (mid-fade) max 5 before and after; `menu-out` the same 4 ember pixels (max 100) before and after. `src/light.js` untouched.
- Autoplay of every chapter from its start (`?chapter=N`, chapter 4 with `steer: ['KeyD','KeyS']`) — observed pass: `crashes: none` for all of 1–8; each reached the next chapter, 8 reached the title. Every moment and walk-to-ring completed (ch2 and ch6 "walk to ring", ch7 "walk to ring"; ch4 `school-hand` and `pickup` at the same times as before).
- Marks, walking paths, interaction spots, camera — unchanged in code (no `OUT`, `MARKS`, `SPOTS` or camera values touched); the road's near edge moved 6 cm under the kerb and the centre dashes 3 cm with it (no walkable area or collision depends on it). The new gate leaf stands where the old one stood; nothing new stands on the child's route through the gate (observed in `ch4-before-after.jpg`). No new geometry hides the action in any after frame — observed pass (`after-all.jpg`).
- New statics are all batched by `batchStatics`; nothing new is moved or reskinned by a chapter, so no `dynamic` list changed (the garden tree, already dynamic, keeps its `setGrowth`).
- `npm run build` — observed pass.
- No page errors or console errors in any capture log.

## Draw calls

`game.state().draws` on the steady mid-chapter frames (start frames read loading or shadow-refresh frames and are not comparable):

| Frame | Before | After |
|---|---|---|
| ch1-mid | 301 | 303 |
| ch2-mid | 305 | 310 |
| ch3-mid | 344 | 345 |
| ch4-mid | 335 | 363 (+8%) |
| ch5-mid | 316 | 346 (+9%) |
| ch6-mid | 354 | 359 |
| ch7-mid | 431 | 436 |
| ch8-mid | 186 | 186 |
| ch8-end | 317 | 319 |

The outdoor rise comes from new materials (curtains, door panels, cream trim, gate, joint beds, two-tone bushes) multiplied by the shadow passes. Per-plant tints were first one material per plant (ch4 +21 on its own); they are now three set variants, so plants still batch.

## Not done

- No gentle sway on plants: the park and street trees are static-batched, and moving them would mean taking them out of the batches (more draws). Left out on purpose.
- The park's gravel loop still runs over the road at its near side (pre-existing; the loop is the fixed bicycle path, so it was not moved). The road and pavement still simply stop at the chunk's left and right ends (cropped by the rounded edge, which is the intent), but no other road ending was designed.
- No bins, street lamps or mailboxes added; the bench is unchanged.
- Inside windows (house, hospital) get no reveal or curtains; the house's own windows are chapter-driven glass.
- Rugs, floor–wall joins and the plank floor are unchanged (the joins already have skirting); only furniture got the minimum bevel. Cutaway wall edges keep their broken plaster style (diorama character), not bevelled.
- The sage door's minty tone and the soil bands' remaining stripe strength are left for Phase E's eye.
- The house garden was not captured (no frame shows it); its changes are unverified on screen.
- Fence flicker and everything else checked in stills only: not checked in motion, on real GPU hardware or at other resolutions.
- No playtester feedback gathered.
