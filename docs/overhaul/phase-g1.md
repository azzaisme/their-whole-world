# Phase G1 — the people: carved facets on dense figures, joints, the bike grip, draw calls

Brief: `docs/visual-overhaul.md` section 0 (owner notes of 13 Dec: faceted people, "Keep the people faceted, go ahead"; geometry density, "Stop holding back") and the Not-done list of `docs/overhaul/phase-d2.md`. Branch `claude/overhaul-g1-people`, from `claude/visual-overhaul` at `3cdac03` (Phase D2 merged).

Every claim is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels or the game's own numbers. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`. Before frames come from an untouched checkout of `3cdac03` (`git worktree`, its own dev server) running this phase's capture tools; after frames from this branch, at the same story beats (`tools/moments.sh`, `tools/lookshots.sh`, `tools/facets.js`). Phase D numbers come from a checkout of `4f12f71`.

Note on the starting point: section 0 says the faceted people were "Done in Phase D2", but at `3cdac03` every person was still smooth-shaded (`wood.py` wrote averaged vertex normals; `before` columns of every close-up sheet). This phase does it.

## What changed

### 1. Carved facets on dense figures (`tools/people/wood.py`, re-baked `public/models/people/`)

- **Density**: the figures are rounded with two steps of Loop subdivision instead of one (`--levels`, default 2): every surface has 4× the triangles, so outlines stay round at any zoom. Weight smoothing scales with it (10 × 4^(levels−1) passes) so the joints blend over the same distance as before.
- **Facets**: the dense surface is cut into small facets (`facet_patches`): seeds about one facet apart (a jittered grid per size), grown over the surface as a geodesic Voronoi that will not run round a sharp crease, evened out (two Lloyd steps) and their borders straightened (a face most of whose neighbours are in another facet joins it). Each facet is lit as one plane (`facet_normals`: its mean direction, turned up to `TILT` = 3° seeded, so even a flat back shows its cuts). Facet size by place (`FACET`, figure units ≈ metres on a grown-up): face 0.020, hands 0.013, hair 0.024, shoes 0.024, body 0.032. Male 3,713 facets on 35,836 triangles, female 3,919 on 33,468.
- **Only the shading is faceted**: a vertex is split per facet (one per corner and facet) with one position and one set of weights, so the outline is the dense round surface and no bend can open a seam between facets. UVs are planar on the plane each facet faces, so the painted-toy surface sits on each cut.
- **Hair styles**: each hair part gets its own facets. The quiff's lift was a hard cut-off, which showed as stair-step ledges at the crown once faceted; it now eases in (`smoothstep`). The curls keep their extra subdivision; the bob and quiff are already dense enough at this level and are not subdivided again.
- **The older face is a morph of the skin** (one `old` target with positions and facet normals, weight 1 in old age; `woodperson.js`), not a separate face part: the face is back in the skin, one draw at every age, and there is no longer a crack where a separate old face met the neck.

Triangles and files (per figure, every part in the file; visible per person in brackets):

| Figure | Triangles before → after | Visible per person before → after | File before → after |
|---|---|---|---|
| wood-male | 19,656 → 60,636 | 8,960 → 35,836 (crop; quiff 4,960 both, curls 4,960 → 19,840) | 0.93 MB → 4.23 MB |
| wood-female | 22,150 → 46,844 | 8,366 → 33,468 (updo; bob 13,376 both) | 0.97 MB → 3.37 MB |

Per part after (male / female): skin with face 12,912 / 7,824; hair 4,960 / 13,376; top 9,644 / 7,324; bottom 4,976 / 2,880; shoes 3,344 / 2,064.

### 2. The pieces built in code (`src/world/carve.js`, `woodperson.js`, `pegdoll.js`, `shapes.js`)

- `toMesh` takes `facet` (a cell size, or `[x, y, z]`): neighbouring triangles that face about the same way within a cell are lit as one plane (`facetNormals`), and `color` (per-vertex paint). `fine()` refines a lathe profile (Catmull-Rom).
- **Scarf** (torus 14×7 → 44×16, tails on a 6× finer grid), **bump** (16 → 48 sides, refined profile), **bun** (14 → 40 sides), **brows** (finer block), **spectacles** (16×5 → 40×8 rings, rounded bridge), **eye dots** (lathe spheres): dense, faceted (`LOOK.figure.facet` = 0.024 of the carving) except the painted eye dots and the spectacle wire, which stay smooth.
- **Newborn**: swaddle, wrap and foot fold 14 → 48 sides on refined profiles, hood 12 → 40 sides, rim 16×7 → 44×14, faceted at 0.6 of the grown-ups' size (`LOOK.newborn.facet`).
- **Peg-doll fallback**: the lathes are dense (56 around, 8 steps per span) and faceted (`shapes.js` `faceted`), its balls are a dense faceted sphere with the engine sphere's UVs (so the painted heads, `woodhead.js`, still map; `facetSphere`), its rings and the snood are dense carved tori, the fallback newborn's capsules are lathes. The hoodie pocket stays a smooth primitive (faceted, its squashed sphere read as a hole).
- **One accent material** (`accentMat`): eye dots, brows, spectacles and the bun are painted per vertex (`vertexColorGamma`, as every material's colours are sRGB) on one shared material, so a figure's accents are one batch. Greying repaints the brows and bun and rebuilds the figure's batch (`Figure.setGrey` now marks it dirty). The bun casts no shadow (it pulled the accent batch into every shadow pass: +3 draws on the partner).

### 3. Joints (`wood.py` weights; `jointaudit.py`)

On the male carving: the inner arm parts from the ribs higher up (`armJoin` 0.06, as the female's does: 138 contact faces taken away and capped), and more of the side under the arm lifts with it (`ARMPIT` 0.8, a wider band); the blends at the neck, the nape (head) and the hip are wider; weights are smoothed longer in the two folds where the carving folds over itself, the collar over the neck (60 passes) and the hair over the nape (140) (`foldSmooth`, male only: on the female it made the neck bulge); the seat between the thighs splits between the two legs more softly.

`jointaudit.py` now poses only the vertices it measures (about 20× faster on the dense figures), and takes `--dir` (audit bodies written elsewhere by `wood.py --out`, against poses already sampled in play: weights can be tried without playing again) and `--only`.

### 4. The bike grip (`src/world/yard.js` `bicycle`)

The far hand "a few centimetres above its grip" was both hands stopping 10.8 cm short: from the bike-age child's shoulder the grips were 0.37 m away, the arm is 0.27 m. The bars are now a child's: a taller stem and bars swept back toward the rider (grips at z 0.14 from 0.30, y 0.58 from 0.52, in the bike's units). `tools/grip.js` measures it.

### 5. Draw calls

Traced (`tools/drawprobe.js`: each person hidden in turn, then each of their parts): Phase D2's rise was the **face as its own part** (3–6 draws a person: one per pass it is drawn in, main, prepass and the shadow passes) and the **bun casting a shadow** (3); the brows and spectacles were already merged into the figure's batches and cost nothing extra. The face is now a morph of the skin and the bun casts no shadow.

### Tools

`tools/facets.js` (close rows of one person at given ages and turn; `raise` lifts both arms), `tools/walk.js` (two people walking for a motion sheet), `tools/grip.js`, `tools/drawprobe.js`, `tools/drawprobe2.js` (draws per kind of piece); `tools/moments.sh` now also covers chapter 4 (school hand-hold, pick-up carry) and chapter 5 (bike, bench, scrape hug).

## Evidence (`docs/overhaul/phase-g1/`)

| File | What |
|---|---|
| `close-p{0..3}-young-{front,threequarter,back}.jpg` | Each person newborn, toddler, small, school, bike age; before (top) / after (bottom) |
| `close-p{0..3}-old-{front,threequarter,back}.jpg` | Each person teen, adult, mid-life, old age; before / after |
| `close-extras-{front,threequarter,back}.jpg` | The partner (bun) and the three school friends (bob, curls, crop) |
| `closeup-faces-p0.jpg`, `closeup-faces-p1.jpg`, `closeup-hands-p1.jpg` | Face-level and hand-level close-ups, before (left) / after |
| `moments-ch1.jpg` … `moments-ch8.jpg` | Gameplay camera, before (left) / after, at the same beats: carry, finger hold, cot; first steps, lift; tower, crayons, nap; school hand-hold, pick-up carry; bike, bench, scrape hug; desk, waiting up, sofa; memory, goodbye hug, echo; hospital hand-hold, the hold, the ending reveal, the title; with close crops |
| `walk-motion.jpg` | One walk, 12 frames at 1/12 s, grown-up and school-age child |
| `bike-grip.jpg` | The bike from the side, before (top) / after |
| `armpit-side.jpg`, `armpit-back.jpg` | Toddler, school, teen, adult with both arms raised 165°, before / after |
| `pegdoll-fallback-after.jpg` | The peg-doll fallback, every person at four ages and its newborn |
| `lookshots.jpg` | The 28 standard lookshots, before / after |
| `jointaudit-before.txt`, `jointaudit-after.txt` | Before: Phase D2's own audit of a full play-through (its bake). After: this branch's bake, a full play-through (`tools/playall.sh`), 10,849 samples |

## Results

Facets and density

- Every person, every age, is shaded in carved facets that read as separate planes, front, three-quarter and back, with round outlines; the hair styles, the older face, brows, bun, scarf and the newborn's swaddle and hood included — **observed pass** (`close-*.jpg`, `closeup-faces-*.jpg`).
- No visible polygon corners on outlines at the close-ups or from the gameplay camera — **observed pass** (`close-*.jpg`, `moments-*.jpg`). Before, the scarf and the newborn's hood and swaddle showed low-poly outlines; after they are round.
- Painted skin, hair and clothes stay crisp across the facets: the paint boundaries are where they were, facets run across them — **observed pass** (`closeup-*.jpg`).
- Varnish stays subtle, no glossy facets: materials unchanged (`LOOK.figure` gloss and specular), facets never flash white in the frames checked — **observed pass**.
- Facets read from the gameplay camera — **observed pass, faint**: at play zoom they read as a soft carved texture on clothes and hair; on faces they are subtle (`moments-*.jpg`). Judged against the owner's "without looking low-poly or broken", not against a target size.
- At hand-level zoom the hand facets are busy and the hand's shading edge looks slightly ragged (the outline itself is smooth) — **observed**, `closeup-hands-p1.jpg`; not seen at play zoom.
- The children's faces carry finer facets than the grown-ups' (every age is the same carving scaled bone by bone, so facets scale with the figure) — **observed**, by design.
- The peg-doll fallback is dense and faceted like the people — **observed pass** (`pegdoll-fallback-after.jpg`).

Skinning

- No seam opens or tears between facets at shoulders, elbows, hips, knees, neck or face: split vertices share one position and one set of weights by construction — **observed pass** in every frame captured (close-ups, moments, the armpit raise, the walk sheet). The older face no longer has a separate border.
- The walk, frame by frame: legs alternate through stance and swing with the knee lifted, feet planted, nothing opens at hips, knees or shoulders — **observed pass** (`walk-motion.jpg`; the motion sheet Phase D2 lacked).

Joints (`jointaudit-after.txt`; band: mean ≥ 0.85, bulge ≤ 1.25, rip ≤ 3%)

- Every joint of both carvings at every age in band — **observed pass**. Phase D2's open faults: male armpit with the arm raised past ~145° 5.7–6.7% → ≤ 1.5%; neck 3.5–5.7% → ≤ 2.8%; nape 3.4–4.5% → ≤ 1.6%; a child's hip at a deep sit 3.5–4.0% → ≤ 2.1%; the grown son's elbow at the hospital hold 3.4% → 2.3%. Over every non-newborn joint: smallest mean 0.86, largest bulge 1.23, largest rip 2.8%.
- The 12 joints still marked are all the newborn's legs, far arm and wrist, folded to nothing inside the swaddle by design (as in Phase D2) — not faults.
- The parted armpit shows no gap with the arms raised, from the side or behind — **observed pass** (`armpit-*.jpg`).

The bike

- Both hands on their grips: hand-to-grip gap 10.8 cm → 0.2 cm at the bicycle beat (`tools/grip.js`); the far hand sits on its grip from the side — **observed pass** (`bike-grip.jpg`, `moments-ch5.jpg`). The swept-back bars change the bike's look a little (taller, curved bars) — **observed**.
- Feet on the pedals through a crank turn after the bars changed: ankle-to-pedal gap at most 7.9 mm over 16 crank angles (Phase D2: 1.3–8.6 mm), hands 1.8–1.9 mm from the grips — **observed pass** (`tools/crank.js` `sweep`, `tools/grip.js`).

Draw calls (`game.state().draws`; per person: `tools/drawprobe.js`)

- Per person, Phase D (`4f12f71`) → this branch at the same moments: chapter 1 reveal, parent with the newborn 71 → 71; chapter 8 hold, grandparent 28 → 28, grown son 20 → 20, partner 17 → 17 (20 before the bun stopped casting a shadow; the whole frame 192 → 195); chapter 7, mid-life parent 24 → 27, grown son 32 → 33. Every person draws the same units as in Phase D (5 skinned parts and one batch of accents, plus the scarf or bump where worn; checked in the batcher). The chapter 7 differences come from where they stand that frame (how many lamp shadow passes reach them: the parts' counts vary 4–8 between runs) — **observed pass** for chapters 1 and 8 (every person equal to Phase D); chapter 7 within that noise, not proven equal.
- Whole frames, Phase D2 → this branch (lookshots): ch1 revealed 240 → 231, ch2 mid 305 → 297, ch3 mid 334 → 325, ch4 mid 384 → 372, ch5 mid 358 → 341, ch6 mid 369 → 358, ch7 mid 462 → 451, ch8 mid 212 → 196, ch8 end 351 → 332; menu 40 → 40 — **observed pass** (fewer in every frame with people). Several are still above Phase D's frames (ch1 205, ch4 357, ch7 430); the rest of that rise is the world Phase D2 added (rooms, trees, roofs), not the people.

Narrative frames, play-through, build

- True black stays true black (pixels above the subtitle band): `ch1-black`, `ch1-flicker`, `ch1-settle`, `ch8-flicker` max 0 before and after; `ch8-black` 4 and 4; `menu-out` 42 and 42 — **observed pass**.
- `birthLightReveal()` unchanged: `src/light.js` has no diff against `3cdac03`; `ch1-early` 31 → 32, `ch1-grow` 106 → 106, `ch1-revealed` 150 → 150 — **observed pass**. `MARKS` unchanged (`src/world/house.js` no diff).
- Autoplay of every chapter from its start (`tools/playall.sh`, chapter 4 with `steer: ['KeyD','KeyS']`): `crashes: none` for 1–8, each reaches the next chapter, chapter 8 the title; chapter lengths as Phase D2's — **observed pass** (after the final re-bake; the bun's shadow change came after it and was played only in chapter 8's draw probe, with no crash).
- `npm run build` — **observed pass**.

## Not done

- **Files are 4× larger** (people 1.9 MB → 7.6 MB together): positions, normals, tangents and UVs are plain floats per split vertex. Not compressed (Draco or quantised attributes would need the decoder or the quantisation extension in the loader).
- **The quiff and the bob are no denser** than Phase D2's (they were subdivided once more than the body before; they now match it). Not raised further.
- **Facets are faint on faces from the gameplay camera**; tuned at close range. Facet size and tilt live in `wood.py` (`FACET`, `TILT`) if the owner wants them bolder.
- **Hand facets look busy at hand-level zoom.**
- **The jagged painted sleeve cuffs** (the paint edge follows the carving's cuff in steps) — pre-existing, visible before and after; not addressed.
- **Chapter 7 per-person draws** not proven equal to Phase D (within the lamp-shadow noise of the probe; structure is the same).
- **The peg-doll fallback's hoodie pocket** stays a smooth primitive.
- Everything judged on SwiftShader at 1280×720; not checked on real GPUs, other resolutions or for frame time with the 4× denser skinned figures. No playtester or owner feedback gathered.
