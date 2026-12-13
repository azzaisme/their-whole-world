# Phase D2 — the world sized to the people, hair, ageing, joints, gait, pedals, newborn, fallback

Brief: `docs/visual-overhaul.md` section 0 (owner decisions), sections 6 ("Scale"), 7 and 9; the Not-done list of `docs/overhaul/phase-d.md`. Branch `claude/overhaul-d2-scale`, from `claude/visual-overhaul` at `4f12f71` (Phase D).

Every claim is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels or the game's own numbers. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`. Before frames come from an untouched checkout of `4f12f71` (`git worktree`, its own dev server) running this phase's capture tools; after frames from this branch. The same scripts at the same story beats: `tools/moments.sh` pauses N seconds after a moment is first held or let go (`autoplay({ pauseOn })`), so a frame lands on the same beat even where a chapter's timing moved.

## What changed

### 1. Interior scale (`src/look.js` `LOOK.interior`, `src/world/furniture.js` `fit`, `house.js`, `hospital.js`, `yard.js`)

Sized from the 1.05 m grown-ups as measured in the game by `tools/body.js` (`docs/overhaul/phase-d2/body-measures.json`): knee 0.16 m, hip pivot 0.35, chest pivot 0.55, shoulder 0.65, standing hand 0.31, arm 0.35. The figures are big-headed (legs a third of their height), so real proportions put seats very low; the targets: seat at about knee height, table and desk at a seated elbow, worktop at the waist, reach to the shelf and fridge door.

| Piece | Before (m) | After (m) |
|---|---|---|
| Sofa seat top / back top / width | 0.47 / 0.77 / 1.94 | 0.18 / 0.29 / 1.20 |
| Dining and desk chairs, hospital stool: seat | 0.42 | 0.18 |
| Rocking chair seat, armchair seat, park bench seat | 0.47, 0.44, 0.43 | 0.20, 0.18, 0.19 |
| Dining table / teen's desk top | 0.62 / 0.65 | 0.32 / 0.33 |
| Kitchen worktop / fridge | 0.88 / 1.40 | 0.46 / 0.84 |
| Chest of drawers top (table lamp on it), hospital cabinet top | 0.76, 0.64 | 0.42, 0.38 |
| Wall shelf | 1.15 | 0.76 |
| Cot rail / mattress, length | 0.85 / 0.39, 1.10 | 0.51 / 0.23, 0.68 |
| Child's bed, teen's bed (length; mattress top ~) | 1.5, 1.9 (0.35) | 0.99, 1.25 (0.19) |
| Hospital bed mattress / length | 0.53 / 1.9 | 0.31 / 1.18 |
| Floor lamp, table lamp | 1.50, 0.34 | 0.93, 0.21 |
| Nursery door, garden door (h × w) | 1.86 × 0.82, 1.9 × 0.9 | 1.30 × 0.62, 1.30 × 0.64 |
| Home front door (outside) | 1.45 | 1.30 (neighbours 1.25 and school 1.40 kept) |
| Room walls (house, hospital) | 2.30 | 1.70 |
| Windows: nursery, living, hospital (centre, w × h) | 1.35, 1.0 × 0.8; 1.4, 1.2 × 0.9; 1.35, 1.3 × 0.95 | 1.0, 0.85 × 0.62; 1.04, 1.0 × 0.7; 1.0, 1.05 × 0.74 |
| Photos, posters, boxes, guitar, comic stacks | — | photos and posters lowered to the smaller walls; boxes, guitar, stacks, posters ×0.65–0.8 |

- Each carving is built at its old size and its node scaled per piece (`LOOK.interior.scale`, `[across, up, deep]`), so shapes and part names are unchanged; tops and seat heights the chapters use are in `LOOK.interior.top` and `.sit`, never literals.
- **The rooms came in a little**: the far wall from z −2.5 to −2.0 and the nursery's side wall from x −2.5 to −2.15 (`LOOK.interior.back`, `.side`), the floor chunk, joists, earth and garden with them. The near edges, the garden door at x 8.5, `MARKS` and the camera are unchanged. Every piece that stands against a wall is placed from those lines.
- **Feet reach the floor when seated** (`pegdoll.js` sit pose): on a seat a little above the knee the thighs tip down (up to 40°) and the knees open as much, so the soles reach the floor; a small child on a grown-up seat still dangles or sits legs-out, as children do.
- **Everything placed on or against furniture refitted**: sofa seats and the nap and sofa hand meeting (`SPOTS.sofaSeat*`, `LOOK.sofa.meet`, `LOOK.nap`), the teen's desk seat, hands on the desk and where you stand (`LOOK.teenDesk`), the cot's bed, where you stand behind it, the ring, route and walkable strips (`LOOK.newborn.cot*`, `chapter1.js`), the crayons and paper on the table, the child's chair, the fridge spot (`chapter3.js`), the mural at the small child's reach (`SPOTS.scribbleWall`), the memory photo on the drawers, the drawing on the fridge door, the toy on the bed, the box pile, the carried box and the echo spots (`chapter7.js`), the hospital bed, stool, cabinet, keepsake, plant, curtain, rail, the recline and the walk areas (`HOSP`, `LOOK.hospital`), the grandparent's armchair seat, armrests and reach (`LOOK.ending`), the park bench seat and the child beside you (`LOOK.bench`), height marks at each age's real height (`setEra`, chapter 2's first mark), obstacles.
- `MARKS` and `LightDirector.birthLightReveal()` are untouched (`src/light.js` has no diff).

### 2. Hair (`tools/people/wood.py` `HAIR`, `woodperson.js`, `LOOK.people.hair`, `cast.js`)

Carved from each figure's own hair, so the language is the same: the woman's gathered hair cut to a **bob** (everything past a shell just outside the skull drawn in to it, the hem rolled under at the jaw), the man's crop with a **quiff** lifted at the front of the crown (tuft), and the crop worked all over into round **curls**; a **bun** is a carved knot at the nape over the bob. Written as extra hair parts in the GLBs; one shows per person. Person 0 (parent) keeps the carved updo, person 1 the quiff, person 2 the bob, person 3 the curls; partner the bun; school friends bob, curls, crop.

### 3. Ageing (`LOOK.people.ages.midlife` / `.elder`, `people.js`, `cast.js` `ageParent`, `Actor.rebuild`, `wood.py` `older_face`)

- A **mid-life** stage (chapters 4–7) and **old age** (chapter 8, the ending): the parent is rebuilt at a chapter's start as that age. Mid-life: waist softer (pelvis ×1.05), shoulders ×0.98, neck shorter so the head settles, carved brows in the hair's paint (they grey with it). Old age: shoulders narrower (measured 0.346 → 0.322 m), waist wider (0.151 → 0.165), shorter neck, body and legs (1.05 → 1.01 m), the carving's **older face** (jaw line and cheeks fuller and settled, chin softened; a second face part in the GLB), white brows, round **spectacles**, the stoop as before.
- **Slower gait**: old age walks with 72% of the stride (more, shorter steps), half the bob, 60% of the arm swing, at the slower speed it already had.
- `people.json` held no stages, so these are new ages of the same two figures.

### 4. Joints (`tools/people/jointaudit.py`, `tools/posesample.js`, `people.js`, `pegdoll.js`)

- The audit now measures **each figure against its own rest pose** (`root.restPalette`), per age, instead of the adult carving's bind: children's proportions no longer read as pinches.
- Fixed: the head's look-turn is shared with the base of the neck (40%, `LOOK.people.neckTurn`), which halves the tearing at the male nape; a reaching upper arm may roll at most 100° about its own length (`LOOK.people.armTwist`): the school-gate hand-hold wrung the child's shoulder through 180°; waves lift to −148° (was −165).

### 5. Walking and the bike (`actor.js`, `pegdoll.js`, `chapter5.js`)

- **The walk is new**: each leg sweeps back evenly while its foot is down, then swings through with the knee lifted; the cadence comes from the leg's measured arc (radius and the carving's slight knee bend, found once per figure) and the stride, so a step covers exactly what the body moves; the hips dip as the planted leg leans so the foot stays on the floor. The old cycle was a damped sine at a fixed rate.
- **Pedals**: the leg IK also rolls the leg sideways to the pedal (it solved only in the swing plane), and the ankle sits its own height above each tread.

### 6. Newborn face (`pegdoll.js` `createNewborn`, `LOOK.newborn`)

The newborn's hair is a wisp most of the way to the skin (the head reads as a face in the hood, not a brown ball), eye dots 1.4× for the head, the baby rolled 24° toward the onlooker, the hood's opening wider.

### 7. Peg-doll fallback (`pegdoll.js`, `woodhead.js`, `cast.js`)

Painted like the wooden people: matte toy paint over the wood (the painted `toy` surface) for clothes, skin, shoes and the hair knot, the same painted eye dots, a matte painted head (softer cheeks, the toy surface's grain instead of the old wood scan and lathe rings, the new `updo` and `curls` hairlines), and sized from `LOOK.people.height`, so a stand-in is the same size as the person. `public/textures/wood.png`, `weave.png` and their generator `tools/textures/paint.py` are gone (nothing uses them); `ASSETS.md` updated.

### Also

- **Trees matched to the owner's reference picture** (owner, 13 Dec; supersedes the sculpted canopy below): the crown is six overlapping felted clumps in tiers (a big mass on top, others round and below it), each a smooth shell with soft scalloped bulges round its lower edge, on the cotton felt surface with a fabric sheen; yellow-green where it faces the sky and high up, deeper green beneath, a soft shade where clumps press together and where branches go in. A few small three-leaf sprigs sit on the clumps' camera-facing upper fronts (placed in the tree's own space, so the rotated street and park trees get them too; `yard.js` `sprigMesh`). The trunk is warm orange-brown painted wood with an S-twist, a soft flare at the foot, and branches curving out into the lower clumps; grass tufts, cream flowers and pebbles at its foot. Values in `LOOK.yard.canopy` — **observed pass** (`trees-reference.jpg`: the reference, eight trees in a lineup, and the street in chapter 5; `trees-reference-lineup.png`). Chapters 4 and 5 autoplay with no crashes and `npm run build` passes — **observed pass**. Differences from the reference that remain: our greens are brighter and more lime than its muted olive, and the sprigs are subtler at game distance — **observed**, not tuned further. Bushes keep the cotton puffs (not asked). The autumn garden tree was last viewed before the sprig change — **unverified** since.
- **Trees redesigned as sculpted storybook miniatures** (owner, 13 Dec; this replaces the cotton-puff crowns for trees): each crown is one continuous canopy (`yard.js` `canopy`), a dense smooth shell whose radius swells into nine uneven lobes (four reaching up) and small soft swellings, the underside tucked in; no separate spheres, no seams. Colour is painted broad in the vertices: cool olive below, sage in the middle, warm highlight where it faces the sky, a soft darkening in the creases between lobes and round where the branches go in; matte, no texture noise. The trunk curves gently and tapers from a soft root flare to a fork of four or five branches (and a leader) that curve up and out into the canopy's underside, visible beneath it, in smooth warm painted wood. All values in `LOOK.yard.canopy`; seasons still colour the canopy — **observed pass** (`trees-sculpted-lineup.png`: eight trees at four growths, two seeds; `trees-sculpted.jpg`: park and street, cotton crowns left, sculpted right; the garden tree checked in chapter 3 summer and chapter 7 autumn). Bushes keep the cotton puffs (not asked); the autumn garden tree reads a little bright and smooth-lobed at that seed — **observed**, not tuned further.
- **Trees and bushes read as soft green cotton** (owner, 13 Dec): crowns are more, rounder, smaller puffs (`LOOK.yard.plant`), on a new painted fluff surface (`cotton` in `tools/paint/paint.py`: soft tufts and short curling fibres, no leaf dabs), fully matte with a soft fabric sheen at the puffs' edges (`plant.cotton`), the light and shade steps between them softened. Seasons still tint them — **observed pass** (`trees-cotton.jpg`, before left / after right, park and street; autumn tree in chapter 6 checked). Grass tufts and flower stems keep the leaf surface.
- **Black shingle roofs** (owner, 13 Dec): the pitched roofs of the home and the neighbours are now flat, staggered shingles (a new painted surface, `shingle` in `tools/paint/paint.py`: square-cut tabs, slots, each row shading the one below, a faint granular stipple) in a soft charcoal black (`LOOK.yard.roof`, never pure black, which stays for the narrative blackouts); ridges match. The school's flat roof keeps its slate — **observed pass** (`roof-shingles.png`, chapter 4).
- **Brick courses lay on their ends** on every brick wall (house fronts and sides, gables, plinths, chimneys, the school, the cut core of the room walls): the painted brick's courses stack along the texture's v, and those pieces projected v along the ground. They now project v up the wall — **observed pass** (`brick-courses.png`, before top / after bottom; the school and room walls checked in chapter 3 and 4 frames).
- The opening's black: with the far wall forward, the nursery window is inside the opening frame, and its faintly emissive night glass showed through the black (max 19). The narrative presets now light that glass only by the warm light (`windowGlow: 0`, `stage.js`).
- Tools: `tools/moments.sh`, `body.js`, `feet.js`, `crank.js`, `playall.sh`; `autoplay({ pauseOn })`; `closeup.people()`; `lineup.js` with mid-life and elder columns and `pegs()`.

## Evidence (`docs/overhaul/phase-d2/`)

| File | What |
|---|---|
| `interior-ch1.jpg`, `-ch2`, `-ch3`, `-ch6`, `-ch7`, `-ch8` | Before (top) / after (bottom) at the same beats: carry, finger hold, cot; first steps, lift; tower, crayons, nap; teen at the desk, waiting up, sofa; memory box, goodbye hug, echo; hospital hand-hold, the hold, the ending reveal, the title. Phase D's sheets were made by uncommitted scripts, so these beats follow its list, not its exact times |
| `crops-1.jpg`, `crops-2.jpg` | Close crops of every seat, bed and cot moment, before/after: cot, lift by the rocking chair, child at the table, nap on the sofa; park bench, teen at the desk, sofa, hospital bed and stool, the grandparent's armchair |
| `canon-p0.jpg` … `canon-p3.jpg` | Each person newborn → toddler → small → school → bike → teen → adult → mid-life → old age |
| `hair-lineup34.jpg`, `hair-lineup-back.jpg` | Every person at every age, three-quarter and from behind (silhouettes), partner, friends, newborns |
| `lineup-after.json`, `body-measures.json` | Heights, heads tall; knee, hip, shoulder, widths per age |
| `jointaudit-before.txt`, `jointaudit-after.txt` | Audit of a full play-through (10.9k samples each). Before used the old method (adult bind, all ages per body); after is per age against each figure's rest |
| `feet-slip.json` | Foot slip per age at walking and hand-in-hand pace, before and after |
| `bike-crank.jpg`, `bike-crank-before.json`, `bike-crank-after.json` | The bike at eight crank angles, before/after; ankle-to-pedal gaps at 16 angles |
| `pegdoll-fallback.jpg` | The fallback, before (top) / after |
| `before-all.jpg`, `after-all.jpg` | The 28 standard lookshots frames |

## Results

Interior scale

- Every seat (sofa, dining chair, desk chair, stool, rocking chair, armchair, park bench) comes to about knee height and seated grown-ups' feet are on the floor — **observed pass** (`crops-1.jpg`, `crops-2.jpg`: nap, sofa, bench, desk, stool, armchair). Before, feet hung clear on every seat.
- Teen at the desk: seated, knees under a desk their size, hands on it — **observed pass** (`crops-2.jpg`).
- Child at the dining table with the crayons and paper on its top, you reaching across from in front — **observed pass** (`crops-1.jpg`).
- Cot: rail below the parent's hips, the baby laid on the mattress from behind the cot — **observed pass** (`crops-1.jpg`, `interior-ch1.jpg`). Before the cot reached the parent's shoulders.
- Beds, drawers, shelf, lamp, worktop, fridge, doors read at the people's scale; the nursery door and garden door at 1.24× a grown-up — **observed pass** (`interior-ch3.jpg`, `-ch6.jpg`, `-ch7.jpg`).
- Keepsakes: the photo on the drawers, the drawing on the fridge, the toy on the bed, the box pile and carried box, the keepsake on the hospital cabinet — **observed pass** for the photo, pile and carried box (`interior-ch7.jpg`); the hospital keepsake was not framed close — **unverified**.
- Hospital: bed, stool, hand-hold and the grandparent's hand on the shoulder all meet — **observed pass** (`crops-2.jpg`, `interior-ch8.jpg`). The room itself kept its plan and now reads roomy around the smaller bed (see Not done).
- The rooms no longer feel like a barn round the people, the house layout reads the same in every era — **observed** (`interior-*.jpg`): with the far wall 0.5 m closer and walls at 1.7 m the nursery still shows a lot of bare floor at the room's camera height; better than with the furniture alone, not as snug as before. Judged acceptable, not measured.
- Front doors: the home door was 1.38× a grown-up and now 1.24×; neighbours 1.19×, school 1.33× — **observed pass** (chapter 4 frame in `after-all.jpg`).
- Nothing floats, sinks or clips at furniture in the captured beats — **observed pass for those frames**; the hospital duvet's leg ridges were laid out for the old bed and sit a little beyond the partner's feet — **observed**, minor.

Hair and age

- The two women and the two men differ in silhouette (updo / bob; quiff / curls), the partner has a bun, the friends bob / curls / crop — **observed pass** (`hair-lineup34.jpg`, `hair-lineup-back.jpg`, `canon-*.jpg`). The bob keeps the carving's side-swept fringe at the front, so it reads as a bob from behind and the sides, a fringe from the front.
- Mid-life and old age differ from the young parent in body, face and gait: narrower shoulders, softer waist, settled head, older face, spectacles, white hair, stoop, shorter steps — **observed pass** in stills (`canon-*.jpg`) and numbers (`body-measures.json`, `feet-slip.json`: old age 0.146 m steps against 0.211). The older face's softer jaw is subtle at play zoom; the spectacles carry the age there.
- One of the mid-life brows is hidden under the curls' and quiff's fringe on that side — **observed**, as real hair would.

Joints (`jointaudit-*.txt`)

- Women, every age (adult, mid-life, old age, every child age): every joint in band — **observed pass**.
- Fixed: the child's shoulder wrung through 180° at the school gate (now 130°), male nape tearing 10.1% → 3.4–4.5% — **observed pass**.
- Still out of band, all on the male carving: the armpit when an arm is raised past ~145° (toddler holding hands up, a wave): 5.7–6.7% of edges past 3× (6.3% before); the neck 3.5–5.7% (it now takes part of the head's turn; 4.1% before); a child's hip at a deep sitting bend (123° on the bench, 3.5–4.0%); the grown son's elbow at the hospital hold 3.4% — **observed fail**. The torn edges are in the armpit and under the jaw, mostly hidden from the camera in the frames checked; not seen in any captured frame. A shoulder half-joint that follows the arm more was tried (0.62) and gave no clear gain, so it was reverted.
- The newborn's legs and other arm are folded to nothing inside the swaddle by design; the audit flags them and they are not faults.

Walking and the bike

- Foot slip while planted, at the walk and the hand-in-hand pace, every age p0 and p1 toddler → old age: before 0.94–0.99 of the walking speed (feet skating along), after 0.002–0.019 — **observed pass** (`feet-slip.json`). Before was measured on the lower foot (the old cycle has no stance), after on the foot the walk has down; on the lower-foot measure after reads 0.06–0.47, because near each step's ends the swinging foot is the lower one.
- The walk in motion: checked as numbers and in the canon and moments stills only; no frame-by-frame motion sheet was made this phase — **unverified** visually.
- Feet on the pedals through a full crank turn: the ankle-to-pedal gap was 17–21 mm at every angle, now 1.3–8.6 mm — **observed pass** (`bike-crank-*.json`, `bike-crank.jpg`).
- The far hand rides a few centimetres above its grip on the bike, before and after — **observed fail** (pre-existing; `bike-crank.jpg`).

Newborn and fallback

- The newborn's face reads in the hood at play zoom in the carry, the finger hold and the cot — **observed pass** (`interior-ch1.jpg`, `crops-1.jpg`).
- The peg-doll fallback is painted like the wooden people and at their sizes — **observed pass** (`pegdoll-fallback.jpg`); it stays a different shape (lathed peg doll), as intended for a load failure.

Narrative frames, play-through, build, cost

- True black (pixels above the subtitle band): `ch1-black`, `ch1-flicker`, `ch1-settle`, `ch8-flicker` max 0 before and after; `ch8-black` (mid-fade) 5 and 5; `menu-out` 100 and 100 (the candle's last ember) — **observed pass**, after one fix (the window glass, above).
- `birthLightReveal()` unchanged (`src/light.js` no diff); `ch1-early`, `-grow`, `-revealed` at the same brightness before and after (max 52 / 146–147 / 198) — **observed pass**.
- Autoplay of every chapter from its start (`tools/playall.sh`, chapter 4 with `steer: ['KeyD','KeyS']`): `crashes: none` for 1–8; each reaches the next chapter, chapter 8 the title — **observed pass**. Chapter lengths within 2 s of Phase D's.
- `npm run build` — **observed pass**.
- Draw calls (`game.state().draws`, lookshots frames, before → after): menu 40 → 40; ch1 revealed 205 → 240; ch2 mid 303 → 306; ch3 mid 331 → 335; ch4 mid 357 → 369; ch5 mid 350 → 367; ch6 mid 353 → 370; ch7 mid 430 → 463; ch8 mid 190 → 212; ch8 end 317 → 351. Up 1–35 per frame. Likely the face now being its own part on every grown-up (each also drawn into the lamp and sun shadow passes) and the carved brows, spectacles and bun — cause **unverified**. People files 0.85 → 1.9 MB (the hair styles and older face).

## Not done

- **Male carving's armpit, neck and deep-sit hip** stay out of band in the joint audit (numbers above). A real fix means re-weighting the male figure's armpit and neck in `tools/people/wood.py`; not attempted.
- **The far hand on the bike** sits a few centimetres above its grip (pre-existing).
- **The hospital room** keeps its plan; with the bed at 1.18 m it reads roomy. The house's rooms came in by 0.5 m and 0.35 m; the living room's length (garden door at x 8.5, used by chapters 6 and 7) was not shortened.
- **Hospital duvet** leg ridges not refitted to the partner's legs at the new scale.
- **Walk in motion** not checked frame by frame (numbers only); the hospital keepsake not framed close.
- **Draw-call rise** (up to 35 per frame indoors) not traced.
- Everything judged on SwiftShader at 1280×720; not checked on real GPUs or other resolutions. No playtester or owner feedback gathered.
