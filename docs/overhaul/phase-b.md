# Phase B — shared surface library

Brief: `docs/visual-overhaul.md` sections 4, 6 and the material parts of 7, and 14.3 Phase B. Branch `claude/overhaul-b-surfaces`, from `claude/visual-overhaul` (Phase A merged).

Every claim below is marked **observed pass**, **observed fail** or **unverified**. "Observed" means seen in a captured frame or measured from its pixels, not read from code. All captures are headless Chromium (SwiftShader), 1280×720, `manualTime`, made with `tools/lookshots.sh` at the same frames before and after (the before frames come from an untouched checkout of the branch's base, served on a second port), tiled with `tools/contact.py`.

## Evidence (in `docs/overhaul/phase-b/`)

| File | What it shows |
|---|---|
| `before-all.jpg`, `after-all.jpg` | The same 28 frames before and after, in the order of Phase A's sheets: menu, Start blow-out, birth reveal, chapters 2–7 at start and mid-play, chapter 8 through the fade to the title |
| `ch4-before-after.jpg` | Chapter 4 at the state of `docs/reference/ch4-before.png`: `moment: null, set: outdoors`, autoplay 28 s with `steer: ['KeyD','KeyS']`, `school-hand` released at 24.5 s |
| `ch4-reference-vs-after.jpg` | The reference screenshot beside the new frame |
| `crop-grass`, `crop-asphalt`, `crop-paving`, `crop-brick`, `crop-roof`, `crop-window`, `crop-door-home`, `crop-door-school`, `crop-door-neighbour`, `crop-soil`, `crop-fence`, `crop-hydrant` (`.jpg`) | 1:1 crops, before left, after right, from `ch4-mid` or `ch4-start` |
| `interior-ch3.jpg`, `hospital-ch8.jpg` | Full frames before and after: the house interior and the hospital |

## How it works (one place, every use)

- **`src/world/surfaces.js`** (new) — the library. At load every surface scan with a recipe in `LOOK.surfaces.scan` is normalised once: its photographic colour cast divided out (balance), its own hue variation scaled (`chroma`), its broad tone and its fine detail scaled separately (`low`, `high`, split at `radius` px, with a tile-wrapping blur so the scans still tile), dark detail (cracks, seams, grime) softly limited to `dark` levels below its surroundings, and its mean brightness set to one shared `LOOK.surfaces.level` (0.72), so a colour in LOOK reads the same over any scan. A normal map can be laid partly flat (`flatten`, used only for asphalt, whose relief was the cracks). It also generates the **broad variation** maps and the **soil** texture (below). Scans without a recipe keep the old `carve.grime` softening.
- **Broad variation** — a smooth tileable noise per surface (`LOOK.surfaces.broad`: tile size in metres, dark and light tints), applied as a multiply detail map on a second UV set that `toMesh` (`src/world/carve.js`) now writes in plain metres. `woodMat` divides the map's average tint back out, so the material keeps the colour LOOK gives it. Used on lawn (7 m), asphalt (9 m), paving (6 m), brick (3 m) and roof (4 m).
- **Per-surface relief and AO** — `LOOK.carve.bump` now lists lawn, asphalt, paving, brick, roof and soil (they defaulted to full strength before); `LOOK.surfaces.ao` sets how much each scan's own crevice map darkens it.
- **Colour spaces** — scan colour maps sRGB, normal and ARM maps linear (unchanged, `src/world/models.js`); the generated soil map is `PIXELFORMAT_SRGBA8`; the broad maps are linear data (`PIXELFORMAT_RGBA8`), written already linearised — observed in code only (unverified on screen beyond the frames looking right).
- **Colours** — all in `src/look.js`: `LOOK.yard` (ground, buildings, doors, glass, fence, hydrant, bench), `LOOK.yard.seasons.grass` (the garden through the eras, now full colours instead of a lifted palette green), `LOOK.diorama.floor.tones`, `LOOK.diorama.earth`, `LOOK.furniture.door`, `LOOK.furniture.hospital.wall`.
- Nothing that a chapter re-skins was added: the garden lawn swaps material per era as before and is already in the house's `dynamic` list. Static batching keeps working with the extra UV set (meshes from `cloth()` have no second UV set and are batched separately by vertex format; none of their materials use broad variation).

## Surfaces

Pixel means below are measured on `ch4-mid` (lit, sRGB 0–255), before → after; the brief's swatch is the albedo target, and lit faces render somewhat brighter than albedo under Phase A's daylight.

- **Grass** — observed pass. Olive `#5D622C` → fresh green `#79A065` (swatch `#83A96C`), with sunlit-yellower and deeper-cooler patches over several metres; the scan's fine noise kept at about half. Same lawn in the house garden (era colours re-set as full colours). Chapter 5's park reads fresh, not lime (`after-all.jpg`). `crop-grass.jpg`.
- **Soil** — observed pass for colour, partial for form. The rock scan on the chunk's sides is replaced by generated warm soil bands (dark topsoil, then alternating warm browns and paler sandy layers, gently wavy, soft speckle), laid from the chunk's top down and repeating every 0.7 m so the bands show in the shallow strip the camera sees. Used by every chunk (house, outdoors, hospital). The bands read in `crop-soil.jpg` and every chapter frame; the chunk's jittered, faceted geometry still dominates the edge's look — that is Phase C's reshaping.
- **Asphalt** — observed pass. Dark mauve `#544C47` with a long crack → quiet cool grey `#808384` (swatch `#81898E`). Cracks limited to faint lines, dark patches and the scan's crack relief flattened; a little fine grain kept so it does not read as plastic. The later tar patches are now nearly the same tone (faint and rare). `crop-asphalt.jpg`.
- **Road markings** — observed pass. The flaked, fragmented dashes are replaced by clean dashes of one length (0.9 m), width (0.06 m) and spacing (2 m) with softened ends, in muted off-white (`LOOK.yard.dash`, `linePaint`). This touches the dash geometry in `road()` (`src/world/yard.js`), not the road's alignment or any walkable area.
- **Paving** — observed pass. Tan `#B3A28B` with a dark grid → pale warm grey `#D8CFBF` (swatch `#D5D0C5`); the scan's own seams limited to a few levels so there is no dark grid; the gaps between slabs now show the lawn beneath as thin green lines rather than dark seams. Kerb, step and school yard paving use the same surface in their own muted tones. `crop-paving.jpg`.
- **Brick** — observed pass. Saturated orange with every brick alternating → soft terracotta (home), buff (neighbour) and pale warm brick (school); per-brick tone swings at 30%, mortar contrast at 55%, chroma at 20%, broad tonal variation across each wall. `crop-brick.jpg`. Note: the wall now reads quite flat at gameplay zoom — the courses are faint; if Phase C/E want more brick character, raise `surfaces.scan.brick.high`.
- **Roof** — observed pass, with a note. The orange scan's colour is removed and the roof is one muted clay (`LOOK.yard.roof`); its high-frequency tile lines are at 42%. The school's flat roof is a soft slate. In `crop-roof.jpg` the clay roof and the terracotta wall are close in hue and are told apart mostly by value; a cooler or deeper roof is a one-value change if Phase E wants more separation.
- **Window glass** — observed pass. Near-black panes → a soft blue-grey with a little gloss, readable as glass, no mirror and no glow (outdoor windows; `LOOK.yard.glass`). `crop-window.jpg`. The house's own windows (seen from inside) keep their chapter-driven sky colour and are unchanged.
- **Doors** — observed pass. Near-black brown → home in painted sage, neighbour in dusty blue, school in warm honey timber (`LOOK.yard.doors`), and the house's inside door in lighter honey timber (`LOOK.furniture.door`). `crop-door-*.jpg`. The sage door reads a little minty and its painted grain is streaky; acceptable, worth a glance in Phase E.
- **Fences** — observed pass. The chapter 4 school railing and gate, dark green, are now a soft sage paint (`LOOK.yard.schoolFence`) and no longer read as a prison (`crop-fence.jpg`, `ch4-before-after.jpg`). Picket shape is unchanged (Phase C).
- **Painted metal** — observed pass. The hydrant is a restrained coral-red with a satin finish (`hydrant`, `hydrantGloss`), the park bench's iron a lighter satin green. `crop-hydrant.jpg`.
- **Pond water** — observed pass: lifted from near-black to a deep blue-green.
- **Interior** — observed pass. Floor planks lifted from heavy brown to warm honey timber, grain contrast calmed (`grime` grain and worn 0.4); plaster unchanged (already soft); rugs and quilts keep their woven patterns with a little less contrast (0.88–0.92). Furniture keeps its colours; its grain is calmed with the same `grain` setting. `interior-ch3.jpg`; ch2 (evening) and ch6/ch7 in `after-all.jpg`.
- **Hospital** — observed pass. Walls a cleaner cream, the lino's octagon pattern calmed (`grime.lino` 0.45), bed, blanket and curtains unchanged. The building slab under the floor still uses the (now calmer) rock scan. `hospital-ch8.jpg`.
- **Carved people** — unchanged (Phase D): their `fine` scan has no recipe and keeps its old softening — observed: figures look the same in every before/after pair.
- **Roughness / metallic** — metallic 0 throughout (code; nothing set otherwise). Glass gloss 0.62, painted metal 0.5 with reduced specular, other surfaces keep `carve.gloss` 0.18 (roughness ≈ 0.8) — within section 6's ranges in code; on screen, observed: no plastic shine on any surface in the frames.

## Narrative frames (must not change)

- Reveal and fades still black — observed pass: `ch1-black`, `ch1-flicker`, `ch1-settle` and `ch8-flicker` are 0 on every pixel above the subtitle band, before and after; `ch8-black` (mid-fade) max 5 both; `menu-out` identical (4 ember pixels). `LightDirector.birthLightReveal()` and `src/light.js` untouched.
- Menu — observed pass: the candle frame looks the same before and after (its table uses the `grain` scan, whose softening moved from 0.45 to 0.4; no difference is visible at this size).
- Ch1/ending floor matches: both use the same lighter floor, so the ending still mirrors the opening — observed in `ch1-revealed` and `ch8-reveal`/`ch8-end`.

## Build and play-through

- `npm run build` — observed pass.
- Autoplay of every chapter from its start (`?chapter=N`, chapter 4 with `steer: ['KeyD','KeyS']`) — observed pass: `crashes: none` for all of 1–8; each reached the next chapter (8 reached the title).
- No page errors or console errors in any capture log.

## Found and fixed on the way

- An inline comment I added to `LOOK.diorama.earth` swallowed the rest of its line and removed the chunk's roots; caught in the full after-run (roots missing in every frame), fixed, re-captured: roots back in `after-all.jpg`.

## Not done

- No geometry beyond the road dashes: picket shape and gate, the chunk's edge shape, grass lip and its faceting, kerb rounding, bevels on doors and window surrounds, tufts and plant kit (Phase C).
- Vegetation materials (leaves, bushes, bark, tufts) unchanged; trees still carry the old leaf scan look (Phase C's plant kit).
- No curtains or interior depth in outdoor windows; the glass is a flat tint with gloss (no environment reflection exists in the renderer).
- Door handles, thresholds and trim colours unchanged apart from the door leaf and the trim tone.
- No character material work (Phase D).
- Roof and brick hue separation, the slightly minty sage door and the flat-reading brick courses are left as noted above for Phase E's eye.
- The hospital slab still uses the rock scan (calmer now); the hospital floor is still the octagon lino pattern.
- All tuning was on SwiftShader captures only; not checked on real GPU hardware, in motion, or at other resolutions.
- No playtester feedback gathered.
