# Phase D — characters

Brief: `docs/visual-overhaul.md` section 0 (owner decisions) and section 9, plus 6 ("Scale") and 14.3 Phase D. Branch `claude/overhaul-d-characters`, from `claude/visual-overhaul` (Phases A, B, C and P merged, base `9c2baae`).

Owner's words this phase follows: "I already gave you a male and female. Use those as the basis for all characters"; style "Blend" (carved, varnished wood, *painted* in distinct natural skin, hair and clothing colours, toy-like and warm); "I think you need to scale the big headed dolls down to about 67%".

Every claim below is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels or the game's own numbers, not read from code. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`. The before frames come from an untouched checkout of the base (`git worktree`, second dev server on port 5174) with this phase's capture tools copied in; the after frames from this branch. Same scripts, same game times.

## What changed

- **One family of carvings.** Every person — newborn, toddler, small child, school child, bike-age child, teen, adult, ageing parent, grandparent, the partner, the three school friends — is now one of the owner's two wooden figures (`public/models/people/wood-female.glb`, `wood-male.glb`). `LOOK.people.cast` says who is carved from which (person 0 and 2 female, 1 and 3 male; friends female, male, male; partner female).
- **Ages are proportions, never a shrunk adult** (`src/characters/people.js`, `ageSkeleton`). Each bone of the skin carries its part of the carving scaled in that bone's own frame (head, body length, neck, legs, arms, body girth, limb girth, hands, feet: `LOOK.people.ages`), each joint is carried by its parent bone's scale so it stays where the carving puts it, the soles are put back on the floor, and only then is the figure scaled to its age's height. The skin's inverse bind matrices fold this in, so the same skinned mesh, half-joints and wrist handling as before pose every age. Children: bigger heads, shorter body and limbs, a touch more girth; the teen slimmer and long-legged.
- **Heights** (`LOOK.people.height`): grown-ups 1.05 m, 67% of the first carving's 1.56 m; the partner 1.02; teen 1.00; bike age 0.84; school age and friends 0.78; small 0.68; toddler 0.58. The newborn and its swaddle are 67% too (`LOOK.newborn.scale`).
- **Painted toy finish** (`src/characters/woodperson.js`). The `fine` oak scan is gone from the people; a new painted surface `toy` (`tools/paint/paint.py`: a whisper of grain under matte paint, seeded) carries opaque paint: skin at 90% of each person's natural tone over the warm wood, clothes 92%, hair 94%. Matte (cloth roughness 0.88, skin 0.7, hair 0.8, specular 0.28), no waxy shine. Natural, distinct skin tones per person (`PALETTE.skin`: fair, fair-warm, light tan, golden, deep brown for the partner, and three more for the friends). Painted eye dots (soft dark brown, a little gloss, they blink and close in sleep) — the carvings had no eyes, so faces were blank; no sockets.
- **Identity across ages**: each person keeps their carving's hair shape (ponytail or short crop), hair colour, skin, top and trouser colours, and the child's signature scarf at every age from toddler to grandparent (yellow, mint, pink; on the newborn it is the swaddle colour). The parent's palette (sage cardigan, no scarf) complements the child's.
- **Everything that depends on scale** (all values in `src/look.js` unless noted):
  - newborn carry: the cradle in the parent's chest space and both supporting hands ×0.67 (`LOOK.cradle`); the finger offered to the newborn and laying them in the cot (`LOOK.newborn.finger`, `chestAlong`, and the hand offsets in `chapter1.js`).
  - chapter 2 lift: lift height 0.92 → 0.58 m, reach 0.3 → 0.22 m; the hands under the toddler's arms (`chapter2.js`).
  - chapter 3 nap and chapter 6 sofa: how close they sit (`LOOK.nap.close` 0.21 → 0.18, `LOOK.sofa.meet`, `close` 0.27 → 0.22).
  - chapter 4 pickup and chapter 5 scrape: where the child stops for the hug (0.36 → 0.27 and 0.29 m); chapter 7 goodbye hug: chest to chest 0.36 → 0.27 m (`chapter7.js`).
  - chapter 5 bike: the bicycle at 70% (`LOOK.bike.scale`), the child's hips on the saddle 0.42 → 0.30 m, the parent's hold on the seat 0.74 → 0.56 m behind, the fallen bike's lift.
  - chapter 1 and the ending: the opening frame and the reveal's focus sized to the smaller people (`LOOK.camera.orthoHeightOpening` 1.25, `orthoHeightOpeningHold` 1.1, `CHEST_HEIGHT` 0.52; chapter 1 only, so other chapters' framing and the depth of field are untouched). MARKS positions are unchanged.
  - Hand holds, hugs and reaches already derive from each figure's own arms and scale (`holdHands`/`clasp`, `hugAround`), so they follow the new sizes.
- **Chapter 4, "a different child at pickup"**: the cause was staging, not the child. At home time a friend in a green top stood on the pavement outside the gate exactly where the parent waits, and the real child ran up from behind the parent and was hidden by them in the hug, so the parent appeared to greet the green child. That friend now waits inside the fence (`LOOK.pickup.friends`), the parent waits beside the gate side-on to the camera (`LOOK.pickup.wait`, facing 114°), so the child (teal top, yellow scarf, blue backpack, the same figure as the morning) runs into view and the hug reads side-on. Friends' colours and skins live in `cast.js` (`friend(i)`).
- **Removed** (nothing MakeHuman-derived remains): the 27 MakeHuman bakes (`p<n>-<age>.glb` below adult, `p<n>-baby.glb`, `friend-<n>.glb`), `public/models/people/tex/` (skins, eyes, eyebrows, eyelashes, hair, outfits, shoes), `tools/people/bake.py`, `mhpack.py`, `people.py` and their `__pycache__` files, `src/characters/carvedperson.js` (the carved children on MakeHuman skeletons), the knitted-snood and age-morph/old-skin paths. `people.json` now holds only the two figures. `tools/people/wood.py` is self-contained (its glTF writer and joint table moved in from `bake.py`); rerunning it writes the same geometry, byte for byte, as the committed GLBs (checked; only the generator string differs, so the GLBs were rewritten from it). `public/models/people/` went from 28 MB to 0.85 MB. `ASSETS.md` and `README.md` drop the MakeHuman row and credit; `fine` stays only for the menu candle.
- **Tools**: `tools/lineup.js` (`lineup()` every generation at every age plus partner, friends and newborns, front or turned, returns heights and heads-tall; `canon(n)` one person at every age); `tools/closeup.js` (frame the closest pair of hands for a capture).

## Evidence (in `docs/overhaul/phase-d/`)

| File | What it shows |
|---|---|
| `lineup-before-front.jpg`, `lineup-after-front.jpg` | Every generation (rows p0–p3) at toddler, small, school, bike, teen, adult, grandparent; last row partner, friends 0–2, newborns. Facing the camera |
| `lineup-before-34.jpg`, `lineup-after-34.jpg` | The same turned 45° (three-quarter) |
| `lineup-before.json`, `lineup-after.json` | The measurements in the table below, for every figure |
| `canon-p0.jpg` … `canon-p3.jpg`, `canon-p1-34.jpg` | One person at every age, newborn to grandparent, before (top) and after (bottom) |
| `moments-menu.jpg`, `moments-ch1.jpg` … `moments-ch8.jpg` | Key moments before (top row) and after (bottom row) at the same game times: newborn carry, finger hold, cot; first steps, lift; tower, crayons, nap on the sofa; walk to school hand in hand, the gate, pickup hug, walk home; bike seat hold, bench, scrape hug; teen at the desk, waiting up, sofa; memory box, goodbye hug, echo; hospital hand-hold, the hold, the ending reveal, the title |
| `hands-1.jpg`, `hands-2.jpg` | Close crops of hands in holds, before (top) and after (bottom): finger hold, lift, first steps, school walk, pickup hug, bike, scrape, goodbye hug, memory box, hospital hand-hold |
| `motion-ch4-hand-in-hand.jpg` | Ten consecutive frames 0.1 s apart while walking hand in hand to school |
| `reveal-before-after.jpg` | Birth reveal (early, grow, revealed) and the ending (reveal, title), before and after |
| `before-all.jpg`, `after-all.jpg` | The standard 28 lookshots frames (`tools/lookshots.sh`) |
| `autoplay.txt` | Autoplay of every chapter after the change |

## Lineup measurements

Height is crown to sole; heads tall is height over head length (crown to the neck pivot, the same definition before and after); hips is the hip pivot's height. Measured by `tools/lineup.js` in the running game. Person 1 at every age, then a sample of the others (all figures are in the JSON files).

| Figure | Height before (m) | Height after (m) | Heads tall before | Heads tall after | Hips before | Hips after |
|---|---|---|---|---|---|---|
| p1-toddler | 0.86 | 0.58 | 4.61 | 2.68 | 0.362 | 0.163 |
| p1-small | 1.02 | 0.68 | 5.07 | 2.85 | 0.461 | 0.199 |
| p1-school | 1.16 | 0.78 | 5.49 | 3.03 | 0.554 | 0.24 |
| p1-bike | 1.26 | 0.84 | 5.81 | 3.16 | 0.623 | 0.266 |
| p1-teen | 1.5 | 1 | 6.52 | 3.55 | 0.785 | 0.342 |
| p1-adult | 1.56 | 1.05 | 3.39 | 3.39 | 0.515 | 0.346 |
| p1-elder | 1.56 | 1.05 | 3.28 | 3.28 | 0.515 | 0.346 |
| p0-adult | 1.56 | 1.05 | 3.33 | 3.33 | 0.515 | 0.346 |
| p2-adult | 1.56 | 1.05 | 3.33 | 3.33 | 0.515 | 0.346 |
| p3-adult | 1.56 | 1.05 | 3.39 | 3.39 | 0.515 | 0.346 |
| partner | 1.52 | 1.02 | 3.33 | 3.33 | 0.502 | 0.337 |
| friend-0 | 1.16 | 0.78 | 5.24 | 2.98 | 0.55 | 0.239 |
| p0-toddler | 0.86 | 0.58 | 4.43 | 2.64 | 0.359 | 0.163 |
| p2-school | 1.16 | 0.78 | 5.26 | 2.98 | 0.548 | 0.239 |
| p3-teen | 1.5 | 1 | 6.44 | 3.55 | 0.782 | 0.342 |

Before, the children (carved on MakeHuman skeletons) were 4.4–6.5 heads tall — *smaller* heads than the 3.3-head grown-ups — and the teen stood 1.5 m beside a 1.56 m parent with a head half the size: two unrelated styles. After, heads-tall rises steadily with age (2.6 toddler → 3.0 school → 3.5 teen; adults 3.3–3.4, the carving's own ratio), and every age reads as the same carved figure.

## Results

Lineup and identity

- All characters are built from the owner's two figures; children have larger heads, shorter limbs and softer forms; no figure is a uniformly shrunk adult — observed pass (`lineup-after-*.jpg`, `canon-*.jpg`, the table).
- Grown-ups at 67% of before (1.56 → 1.05 m) and every age sized from that — observed pass (table; `moments-*.jpg`: the parent no longer reaches the top of the front door, ch4).
- Each person recognisable at every age (hair shape and colour, skin, clothes, scarf) — observed pass (`canon-*.jpg`). The child's signature scarf at every age — observed pass.
- Distinct natural skin tones per person, partner and friends — observed pass (`lineup-after-34.jpg`). Person 0 and person 1 (parent and child) are close fair tones on purpose; that pair is told apart by hair, clothes and the scarf, not skin.
- Painted, matte, toy-like; no `fine` scan on any person; no waxy shine or dark eye sockets — observed pass in the stills (`canon-*.jpg`, `hands-*.jpg`). Hair reads as soft painted masses with the carving's own shapes — observed pass.
- Newborn from the same carving (baby proportions inside the swaddle) — observed pass (`canon-*.jpg`, `moments-ch1.jpg`). At gameplay zoom the newborn's face in its hood is small and mostly reads as a painted head and hood; the eye dots are just visible.
- Two women share the ponytail carving and two men the short crop: person 0 and person 2, and person 1 and person 3, share a hair silhouette and differ in hair colour, skin and clothes — observed (a limit of having two carvings; see Not done).

Scale-dependent moments (`moments-*.jpg`, `hands-*.jpg`)

- Newborn carry: the bundle rests across the arms at the chest, both hands under it — observed pass. Finger hold and cot: observed pass at gameplay zoom; the close-up of the finger hold is too dark to judge the grip (the scene is lit only by the relationship light) — unverified at the fingers.
- Chapter 2 first steps hand in hand: the parent bends to the toddler and their hands meet — observed pass, though from the camera the joined hands sit just behind the toddler's head (`hands-1.jpg`). Lift: the toddler is held at the parent's chest, hands under the arms — observed pass (before: held above the parent's head, out of the hands' reach).
- Chapter 3 nap and chapter 6 sofa: both seated on the cushion, side by side, touching — observed pass.
- Chapter 4 walk to school: hands joined between them, held through ten consecutive frames of walking, feet on the paving — observed pass (`motion-ch4-hand-in-hand.jpg`). The gate, the release, the walk home — observed pass.
- Chapter 4 pickup: the same child (teal, yellow scarf, blue backpack) runs out to the parent and the hug reads side-on — observed pass (`moments-ch4.jpg`, `hands-1.jpg`); no other child stands where the parent waits.
- Chapter 5 bike: the child on the 70% bike, hands on the grips, the parent's hand on the saddle — observed pass. Feet on the pedals: observed only at gameplay zoom (they look on the pedals); not checked through a full crank turn.
- Chapter 5 scrape hug, chapter 7 goodbye hug (frames 21–26 s), chapter 8 hospital hand-hold (the grown child's hand in the partner's, the grandparent's hand on the grown child's shoulder) — observed pass.
- Grounding: feet on the floor with no float or sink in every standing lineup and gameplay frame — observed pass at this resolution. Sitting: on the sofa, bench, stool and armchair the seat is above the figures' hip height, so their feet hang clear of the floor (a doll on a grown-up seat) — observed; see Scale below.
- No clipping seen in holds, carries, sits or hugs in the captured frames — observed pass for those frames only; joints were not re-audited with `tools/people/jointaudit.py` for the new proportions (unverified).
- In motion: one 1-second walking sequence checked frame by frame (above) — observed pass. Every other moment was checked in stills only.

Scale against the world (brief 6 "Scale", 9.1)

Measured against the 1.05 m grown-ups: front doors 1.25–1.45 m (1.2–1.4× adult height), the house's inside and garden doors 1.86–1.9 m (1.8×), school fence 0.75 m (0.7×), school gate arch 1.02 m (1.0×), seats 0.44–0.52 m (hips are at 0.35 m, knees at 0.16 m).

- The parent is no longer a giant against doors, fences and houses; outdoors the street, gate, fence and doors read right with the people — observed pass (`moments-ch4.jpg`, `moments-ch5.jpg`).
- Indoor furniture and the inside doors are still sized for the old 1.56 m people: seats come to the adults' hips and the kitchen worktop to their chests. In the frames this reads as a toy family in a slightly grown-up house rather than an error (sofa, bench and bedside sits look natural for dolls) — observed; by measurement it is oversized: **observed fail** against "furniture must read at the right scale". Not rescaled in this phase (see Not done).

Narrative frames, play-through and build

- Black frames stay true black (pixels above the subtitle band): `ch1-black`, `ch1-flicker`, `ch1-settle`, `ch8-flicker` max 0 before and after; `ch8-black` (mid-fade) max 5 before and after; `menu-out` the same 4 ember pixels (max 100) — observed pass.
- `LightDirector.birthLightReveal()` untouched (`src/light.js` and `src/stage.js` have no diff): same phases at the same game times (`reveal-before-after.jpg`) — observed pass for timing and determinism. The reveal's frames differ in content by design: smaller people and the opening framed closer to them.
- Autoplay of every chapter from its start (`?chapter=N`, chapter 4 with `steer: ['KeyD','KeyS']`) — observed pass: `crashes: none` for all of 1–8; each reaches the next chapter and chapter 8 reaches the title (`autoplay.txt`). Chapter 5's tumble now comes about 10 s later after the bench (the fall waits for the bike to come round the near side of the loop; the lap phase at release differs), so chapter 5 is 13 s longer.
- No page errors in any capture or autoplay log; the one engine warning ("Emissive map is set but emissive color is black") predates this phase.
- `npm run build` — observed pass.
- Draw calls fall (each child is one skinned figure instead of dozens of carved pieces): e.g. `ch1-finger` 276 → 210 — observed in `game.state()`.

## Not done

- **Furniture and inside doors are not rescaled** to the 67% people (measurements above). Doing it means scaling each seat, bed, table, worktop, cot and the inside doors in `house.js`, `furniture.js`, `hospital.js`, plus every seat height, cot bed, desk, shelf and keepsake position the chapters use — a world change across chapters 1–8 that needs its own pass (Phase E, or an owner decision on how big the house should feel against the dolls).
- Two hair carvings only: the two women share a ponytail and the two men a crop. No carved extra hair pieces (bun, bob, tuft) were added.
- The grandparent ages by grey hair and a stoop only; there is no older face or body (the MakeHuman age morph went with MakeHuman).
- Joint audit (`tools/people/jointaudit.py`) not re-run for the child proportions; no clipping was seen in the captured frames, but shoulders, elbows, hips and knees of children were not measured through every pose.
- Feet on the bike pedals through a full crank turn, foot sliding in walks other than chapter 4's hand-in-hand walk, and every hold in motion: unverified (stills and one 1 s sequence only).
- The newborn's face reads small inside the hood at gameplay zoom; not tuned further.
- The peg-doll fallback (`pegdoll.js` shapes, `woodhead.js`, `public/textures/wood.png`, `weave.png`) is kept for a figure that fails to load; it still has its old look.
- Everything judged on SwiftShader at 1280×720; not checked on real GPU hardware or at other resolutions. No playtester or owner feedback gathered.
