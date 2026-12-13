# Their Whole World — Global Visual Overhaul

**Implementation handover for Claude / development team**  
**Scope:** All chapters, environments, characters, lighting, materials, camera, effects, animation and front-end presentation.  
**Creative target:** Warmth, hope, love, tenderness, nostalgia and the quiet beauty of ordinary life.  
**Reference:** The supplied Chapter 4 screenshot (school-age exterior scene) and `Their_Whole_World_Game_Design_v3.md`.  
**Priority:** Correct the shared visual pipeline before polishing individual scenes.

---

## 0. Owner decisions (13 Dec 2026) — these override anything below that disagrees

- **Style is a blend.** People and furniture stay carved, varnished wood (see `CLAUDE.md`, `docs/reference/carved-wood.jpg`), but the people are *painted*: distinct natural skin tones, hair, and clothing colours over the wood, as section 9.2 asks. Everything else follows this brief's palette, light and cleaner materials. Warmth, never grunge.
- **All characters derive from the owner's two wooden figures**, `public/models/people/wood-male.glb` and `wood-female.glb` (rigged by `tools/people/wood.py`). Babies, children, teens, adults and the elderly are all built from these two with age-specific proportions, never by uniformly shrinking an adult. Nothing MakeHuman-derived remains when Phase D is done.
- **Background:** keep the floating chunk, with tidy rounded edges, a grass lip and soil bands. Daytime and ordinary chapters sit against a soft, lit warm-to-cool gradient. True black only for the menu blow-out, the birth reveal, the hospital fade and the ending.
- **Branching:** all work lands on the epic branch `claude/visual-overhaul`. Each phase is done on its own branch and merged into the epic. The epic merges into `claude/festive-fermat-jnpfkk` (which deploys to itch.io) only when every phase is 100% complete, nothing skipped.
- **Owner note, 13 Dec:** "I think you need to scale the big headed dolls down to about 67%". The grown-up wooden figures are too big against the world and the other people. Phase D scales them to about 67% overall, and every age is sized consistently from that new adult height. Holds, reaches, carries, props attached to hands, MARKS spacing and framing must all still work.
- **Owner note, 13 Dec, hand-painted texture pass:** "add a hand-painted texture pass after geometry. And make sure to keep that warm feel. Right now, the textures are too grungy (maybe go for a cute candy kind of look I think that helps explain where to go)", then: "But like, not too candy. More toy than Candy". After Phase C comes **Phase P: painted textures**. Every photo/scan texture is replaced with clean, hand-painted ones that read like a lovingly made **toy set**: painted wooden toys and toy-town scenery, smooth surfaces, soft rounded shapes, gentle painted highlights, simple friendly colour and a little honest wear such as soft scuffs on edges. No grit, cracks, noise or dirt. Not sugary, not candy, not neon: colours stay warm, cosy and slightly muted, as in section 4's palette, just cleaner and cuter.
- **Owner note, 13 Dec, faceted people:** "Can you not shade smooth for the characters so that we get that faceted carved look." Every person is flat-shaded, so each carved facet reads as its own plane, like tool-marked carved wood. Facets should read from the gameplay camera without looking low-poly or broken. (Done in Phase D2.)
- **Owner note, 13 Dec, geometry density:** "You need to increase the polygon count for everything. Stop holding back". Every mesh gets the density its form deserves: round things are round at every zoom (lathe and cylinder segment counts, sphere detail), bevels have enough segments to catch light, and plants, fabrics, hair, hands and props are modelled rather than suggested. People keep the faceted *shading* (many small carved facets on dense meshes), never low-poly silhouettes. Performance is protected by measurement (batching, instancing, LOD), not by cutting detail. This is **Phase G: geometry density**, after Phase D2 and before Phase E.
- **Owner note, 13 Dec, rendering and geometry audit (part of Phase G), verbatim:**
  > Perform a global rendering and geometry quality audit across the entire game. Do not simply increase bloom or add more lighting.
  > - Increase tessellation on all prominent curved procedural meshes.
  > - Verify smooth vertex normals and remove unintended hard shading seams.
  > - Implement effective antialiasing across the complete rendering pipeline, including post-processing.
  > - Verify native render resolution and device pixel ratio handling.
  > - Audit all PBR materials for excessive specular highlights, incorrect roughness and metalness.
  > - Preserve colour and surface detail in emissive materials.
  > - Reduce excessive bloom and correct exposure and tone mapping.
  > - Implement subtle ambient occlusion and contact shadows.
  > - Replace overly simplistic stretched primitives with organically shaped geometry.
  > - Ensure distant geometry uses appropriate LOD without visibly degrading nearby objects.
  > - Apply these fixes through shared geometry factories, material definitions and rendering systems rather than individual object overrides.
  > The target is polished, smooth, tactile, stylised 3D artwork with believable lighting, clean silhouettes, rich colours and clearly distinguishable materials. It must not look like a collection of shiny procedural primitives. Investigate the actual rendering pipeline before implementing fixes. Validate each change independently to identify the underlying cause.

  How this fits with the earlier note on faceted people: the people's faceted shading is deliberate. "Smooth vertex normals" applies to everything else, and to any *unintended* seam on the people.
- `docs/reference/ch4-before.png` is the Chapter 4 screenshot this brief audits.

## 1. Assignment and non-negotiables

The current game is visually too dark, brown, dirty and oppressive. Chapter 4 is meant to depict a child's growing independence, not a sinister or abandoned neighbourhood. The visual problem is systemic: the palette, lighting, material treatment, shadows, world boundary, character presentation and composition all reinforce the wrong emotional reading.

Transform the **existing game**, not just one screenshot. Build a coherent visual language that can be applied to every chapter and every future asset. Preserve the existing game mechanics, chapter progression, isometric 3D identity, narrative, wordless storytelling and the opening/ending light motif. Do not rewrite working gameplay or add new narrative text, voice audio, HUD elements or progression systems to accomplish a visual change.

The target is a handcrafted, gently stylised, painterly miniature world: believable enough to feel lived in, simplified enough to read at isometric scale, and beautiful enough to make the player want to inhabit it. Think illustrated children's-book warmth with cinematic animated-film lighting, not photorealistic grime, a sepia photograph, a plastic toy set or a horror game.

**Warmth is a relationship between colours, materials, light and composition. It is not an orange filter.** Hope is conveyed by light, openness, colour and life. Love is conveyed by human scale, care in environmental detail and affectionate character behaviour. Nostalgia is not dirt or permanent darkness.

The screenshot is direct evidence of the visible result, not of the implementation. Inspect the actual project before diagnosing shader, texture, renderer or engine-specific causes. The values and technical methods below are suggested starting points, not claims about the current configuration. No engine-specific setting should be changed blindly.

## 2. Reference audit: everything visibly wrong in Chapter 4

| Visible issue in supplied screenshot | Intended correction | Shared system to fix |
|---|---|---|
| Strong yellow-brown cast across skin, road, grass, brick and pavement | Natural local colours, warm sunlight against neutral/cool fill | Lighting, white balance, grade |
| Dark upper corners and black exterior surround | Open, welcoming space with deliberate miniature framing | Camera, background, world boundary |
| Heavy shadows beneath and beside characters, fence and buildings | Softer penumbrae, grounded feet, readable shadow detail | Shadow setup, AO, ambient fill |
| Grass is flat, olive and uniformly noisy | Soft fresh greens, layered tonal variation, sparse readable plant shapes | Terrain materials and vegetation |
| Road is cracked, dark and heavily textured | Maintained muted blue-grey asphalt with simplified texture | Surface material library |
| Dashed road markings are worn and fragmented | Clean but gently softened, consistent scale | Decals and geometry |
| Sidewalk is uniformly tan and highly grid-like | Pale warm-grey paving, subtle variation, quieter seams | Paving material and geometry |
| Exposed terrain edge shows coarse dark brown rock and abrupt black drop | Crafted edge with rounded bevel, grass lip and understated soil bands | Diorama boundary prefab |
| Bricks are saturated orange with individually pronounced dark seams | Soft terracotta or cream masonry, lower contrast mortar and relief | Building material library |
| Roof is dominated by narrow repeating lines | Simplified roof tile rhythm, softer contrast and coherent colour | Roofing geometry/material |
| Windows appear as almost black holes with stark frames | Readable sky/ambient reflection and subtle interior depth | Window shader/prefab |
| Door is dark, flat and visually heavy | Friendly timber or painted colour, clear handle and threshold | Door prefab/material |
| Building edges and trim lack pleasant highlights | Small bevels, painted trim, subtle highlights | Mesh modelling and materials |
| Fence reads as an ominous dark serrated barrier | Lower visual weight, lighter timber or painted finish, rounded pickets | Fence/gate prefab |
| Gate is dark and difficult to distinguish | Readable entry and inviting path, consistent hinge/handle | Gate geometry and staging |
| Bush is an isolated dark irregular lump | Clusters of rounded foliage volumes, natural colour variation | Plant kit |
| Fire hydrant blends into the orange cast | Recognisable restrained coral/red accent, matte painted metal | Prop palette |
| Large adult figure has exaggerated head/body scale compared with the two smaller human figures | Consistent age-aware stylisation and proportions; inspect rig scale before changing | Character pipeline |
| Adult's hands/pose near the face are hard to interpret at this angle | Clear silhouette and readable emotional gesture | Animation and staging |
| Figures face different directions without a clear shared focal moment | Stage them for intentional relationship and readable gaze | Cinematic/gameplay staging |
| Skin, hair and clothing are all brown/murky | Natural diverse skin tones, soft hair highlights, distinct clothing colours | Character material library |
| Character feet and pavement/grass contacts are visually unclear in places | Grounded foot IK or authored alignment, soft local contact shadows | Animation and grounding |
| Uniform density of high-frequency detail across all surfaces | Large clean shapes first, texture second; focus detail where it matters | Global asset standards |
| No strong colour or lighting hierarchy | Clear focal characters, welcoming destination, subdued supporting scenery | Composition and lighting |
| Small dark floating specks near lower edge | Remove unintended particles, dirty lens effects or stray geometry after identifying cause | VFX/post processing |

Do not conclude the large character is definitively a broken rig from the screenshot alone: stylisation may be intentional. The inconsistent apparent scale and emotional readability are the problems to verify in-game.

## 3. The desired result

At first glance the player should see a small, lovingly made neighbourhood in soft daylight: healthy grass, pale paths, a welcoming building, gentle colour accents, a clear entrance and two or more people whose relationship is readable. The scene should feel safe and ordinary, not fantastical or excessively cheerful. Preserve the bittersweet school-separation beat; do not imply sadness by making the world itself hostile.

The same principle applies indoors: a nursery with soft fabrics, warm timber, cream walls and natural light; a lived-in family room with recognisable toys; a teenager's room with individuality; a quiet adult home that remains beautiful even when empty; a hospital that feels gentle, clean and human.

### Visual hierarchy

1. Primary: the parent/child relationship and their gestures.
2. Secondary: the object or location involved in the interaction (school gate, toy, bicycle, bed, hospital chair).
3. Tertiary: the surrounding world and environmental memories.
4. Background: low-detail, calm framing and miniature boundaries.

Never make a brick wall, grass texture or post-processing effect more visually prominent than the characters.

## 4. Global palette and colour management

Use a shared palette with controlled scene-specific variations. These are representative **sRGB art reference swatches**, not literal linear shader values or a requirement that every object use these exact colours. Convert correctly for the project's colour-management workflow.

| Role | Suggested swatch | Use |
|---|---|---|
| Warm cream | `#F4E9D5` | Interior walls, soft fabrics, painted trim |
| Oat / sand | `#D9C8AE` | Timber highlights, pale stone, neutral objects |
| Honey oak | `#B98B61` | Furniture, door details, fence accents |
| Muted terracotta | `#C9836C` | Brick, pottery, small architectural accents |
| Soft sage | `#8CA789` | Clothing, painted wood, foliage |
| Fresh grass | `#83A96C` | Main lawn colour |
| Grass highlight | `#B4C98A` | Sunlit patches and leaf tips |
| Leaf shadow | `#55785C` | Vegetation depth without black |
| Powder blue | `#A7C1CF` | Windows, clothing, sky influence |
| Dusty blue | `#7897A9` | Shaded exterior accents |
| Asphalt grey | `#81898E` | Quiet road surface |
| Paving grey | `#D5D0C5` | Path and sidewalk |
| Coral | `#D47E72` | Playful accent or painted prop |
| Soft gold | `#E6B86F` | Selected accents and symbolic warm light |
| Ink / deep neutral | `#414B52` | Small dark details, never a global shadow tint |

Rules:

- Preserve the independent identity of green grass, blue-grey roads, cream concrete, timber, skin, fabric and terracotta brick. Do not let one light colour turn everything brown.
- Use warm highlights and gently cooler neutral shadows. Cool does not mean saturated blue or teal-orange grading.
- Use cream and warm white rather than dirty beige for bright architectural surfaces.
- Keep saturation moderate overall with small, deliberate accents. Avoid both washed-out desaturation and candy-coloured oversaturation.
- Let the child have a consistent recognisable colour or accessory across ages, and give the parent a complementary palette. Preserve established character identities and skin tones.
- Use dark values deliberately for contrast; avoid pure black in ordinary geometry, materials and shadows. Absolute black is reserved for the authored narrative transitions.
- Never apply a universal sepia LUT or a multiply layer to simulate nostalgia.

### Colour pipeline audit

Check texture import colour-space flags (base colour/emissive colour usually sRGB; normal, roughness, metallic and AO maps linear/data), render target colour-space conversion, tone mapping, exposure, LUTs and fog. Avoid double gamma correction or applying an sRGB conversion twice. Check whether baked textures already contain shadows or colour casts that are being multiplied by runtime lighting. Test with a neutral grey sphere and a white/grey/colour swatch card under the shared daylight rig. Neutral swatches must remain recognisably neutral in fill light.

## 5. Lighting: rebuild the shared rig

### 5.1 Default lighting

Use a simple, physically plausible or well-controlled stylised lighting setup, appropriate to the renderer:

- One broad directional/key light, with warm-neutral daylight colour; suggested reference 5000–5800 K outdoors. Use neutral white with a mild warm tint if the engine does not offer Kelvin controls.
- A soft sky/ambient contribution with a slight cool-neutral tint; include enough fill to read faces and materials on the shaded side.
- Indirect/bounce contribution (baked GI, light probes, environment map or artist-authored equivalent). Avoid scenes illuminated only by a direct key.
- Optional subtle local practical lighting indoors where motivated by a lamp or window. Do not use unnecessary visible point-light blobs.
- Directional shadows should feel like a broad light source, with contact detail near objects and softer edges at distance. Tune bias, normal bias, cascade/resolution and filtering to prevent acne, floating shadows and aliasing.
- Ambient occlusion is a small-scale contact cue, not a second shadow layer. Restrict radius and strength to useful contacts and creases. Remove thick black halos around characters, fences, windows and walls. Check whether baked AO and screen-space AO are multiplying each other.

A useful art target is a shaded surface that remains clearly coloured and detailed, roughly 1–2 stops below comparable lit surfaces in normal daytime scenes; verify with the actual output, not raw light numbers. Adjust for indoor/night scenes. Avoid hard universal intensity values because renderer units, exposure and material response differ.

### 5.2 Lighting presets per narrative context

| Preset | Key/fill intention | Emotional result |
|---|---|---|
| `DaylightHopeful` | Warm-neutral sun, soft sky fill, clear shadows | School, outdoor play, independence |
| `HomeSoftDay` | Broad window illumination, cream bounce, soft local contrast | Everyday safety and intimacy |
| `HomeEvening` | Gentle amber practicals plus neutral/cool fill | Rest, familiarity, connection |
| `QuietHome` | Beautiful restrained daylight, less movement, room still readable | Nostalgia and absence without desolation |
| `HospitalSoft` | Clean neutral indirect lighting and restrained warmth | Vulnerability, dignity, reassurance |
| `BirthReveal` | Absolute black to one tiny warm flicker and expanding pool | Beginning of a tiny world |
| `GenerationalTransfer` | Same reveal followed by gradual relocation of warm focus | Continuity of care |
| `CandleMenu` | Candle as warm focal source; controlled subtle bounce on wood | Intimacy and anticipation |

All use the same overall art language. Do not apply daylight brightness to scenes designed to be dark. The beginning must still start pitch black, the candle must still extinguish on Start, and the hospital must still fade completely to black before the recurring flicker. Preserve the authored transfer of warmth to the new parent while keeping the grandparent included.

### 5.3 Exposure and post-processing

Disable the existing heavy grade/vignette provisionally, then rebuild and compare. Use fixed or deliberately controlled exposure per preset. Auto-exposure may fight the candle and black-to-light reveal; disable it for those authored sequences or lock it to a tested curve. Select a neutral/soft filmic tone mapper with gentle highlight rolloff; avoid crushing shadows and avoid chalky clipping. Do not use contrast enhancement that makes every material dirty.

- Bloom: tiny and limited to genuine bright sources, especially the symbolic light and candle. No haze over every wall or character.
- Vignette: off by default in daytime; very subtle when intentionally used. Use authored masking for the birth motif instead of a permanent black vignette.
- Film grain, dirty lens, heavy chromatic aberration, scanlines, excessive sharpening: off.
- Fog: subtle atmospheric depth only where scale warrants it; no murky brown blanket.
- Depth of field: optional, restrained and never obscuring an interactable or character expression. Prefer staging and value separation to blanket blur.
- Anti-aliasing: choose a stable method supported by the renderer; test moving fence pickets, roofs, grass and small character silhouettes. Avoid flicker, moire, ghost trails and excessive blur.

## 6. Shared material and texture standards

Rebuild or normalise materials centrally. Do not individually tune every scene's copy of the same brick or grass shader. Use a master material or common authoring conventions with parameterised colour, roughness, normal strength, texture scale, optional variation and emissive only when needed.

- Base colour: broad, quiet colour variation, no baked directional highlights, deep crevice shadows, stains or grunge unless specifically story-relevant.
- Roughness: mostly matte/satin dielectric surfaces; avoid glossy plastic everywhere. Suggested roughness start range 0.6–0.9 for plaster/fabric/stone, 0.45–0.75 for finished timber and painted props. Tune in the actual shader convention.
- Metallic: zero for nonmetals. Use it only on genuine exposed metal where appropriate.
- Normals/height: restrained. At normal gameplay zoom the silhouette and large form should read before surface noise. Reduce brick/roof/soil relief and texture contrast rather than simply blurring everything.
- Texture resolution: consistent texel density appropriate to projected size. Use mipmaps and filtering on repeating surfaces; avoid both pixelated noise and smeared detail.
- Add broad hand-painted tonal variation or low-frequency world-space variation to avoid perfect flatness. Avoid random per-tile saturated colour jumps.
- Mesh bevels: add a small, scale-aware bevel to important furniture, doors, window surrounds, kerbs, walls, steps, planters and cutaway edges. Use weighted normals or smooth shading with intentional hard edges. Do not bevel every tiny face or make houses look melted.
- Scale: define a shared scene unit and reference human dimensions. Verify props, furniture, fences and openings against actual character rigs.
- Ensure all meshes have correct normals, winding, UVs and appropriate shadows. Inspect for overlapping faces, seams, unintended holes and z-fighting.

The visual style is tactile and simplified, not featureless. Keep carefully placed seams, stitching, wood grain and painted detail on prominent objects; suppress high-frequency detail elsewhere.

## 7. Environment asset library: item-by-item rules

### Grass, soil and vegetation

Replace the dark olive noisy grass with a soft green foundation and broad colour variation over several metres. Introduce lighter sunlit patches and slightly deeper green near planted areas; variation must not look like patchy dead grass. Add sparse clumps of stylised grass blades or small tufts near paths, fences and trees; avoid filling every pixel with blades. Use soft-edged ground-cover patches, a few tiny flowers where appropriate, shrubs made from overlapping rounded foliage volumes and trees with readable trunks/canopies. Colours vary subtly between plants, not randomly within every polygon. Keep vegetation low enough that interactions and silhouettes remain visible. Wind movement, if implemented, is slow and gentle.

Use clean layered warm soil on exposed edges, and mulch only where intentional. No photographic rock/gravel cliff texture on the edge of ordinary lawn. Do not make every area a flower garden: a maintained but ordinary yard feels more authentic.

### Roads, pavement and kerbs

Roads should read as slightly cool, muted asphalt. Remove the dominant cracks, damage and harsh noise from ordinary streets. If wear is retained, make it broad, faint and rare. Give road markings clean geometry or properly filtered decals with muted off-white colour, consistent width and spacing, slight softening, and no excessive chipping. Maintain actual road alignment and collision.

Pavement is pale warm-grey concrete; lower seam contrast and soften slab edges. Do not create a black grid. Keep gentle slab variations; add a readable raised kerb where appropriate, with a rounded top edge and a muted stone tone. Ensure paths connect naturally to gates and steps, and remove gaps or unintended grass strips that interrupt the route. Use material variation rather than cracks as the default source of visual interest.

### Buildings, walls and roofs

Make buildings inviting and architecturally coherent. Introduce broad painted/plastered surfaces or softer terracotta brick depending on the established architecture. If retaining the brick wall, reduce orange saturation, normal depth, mortar darkness and per-brick contrast. Use larger-scale tonal variation instead of strongly alternating every brick. Keep brick scale consistent with people and doors. Add restrained cream, warm-white or muted timber trim around openings. Use bevels to catch light naturally.

Simplify roof tile/rib repetition so the roof reads first as a coherent silhouette. Remove excessive high-frequency contrast, use muted clay or slate tones, retain subtle tile rhythm, add eaves and believable roof thickness where visible. Do not introduce architectural details that interfere with camera visibility. Preserve the intended cutaway scheme for interiors.

### Doors, windows and thresholds

Make doors recognisable by shape, trim, subtle panels, a simple handle and a clear threshold. Use warm timber or painted sage/blue/cream; do not use near-black brown by default. Steps should have clear edges, consistent rise and a soft grounding shadow. Make windows visually readable: subdued sky/ambient reflections, soft interior colours or curtains where appropriate, slight tint and believable depth. Avoid flat black rectangles, overbright mirror reflections or fake emissive glow at midday. At night a few softly lit windows can convey life, without turning every building into a lantern.

### Fences and gates

Replace harsh dark serrated silhouettes with softly rounded picket tops or understated simple fence geometry. Use warm natural timber, cream-painted wood or muted sage depending on the chapter palette. Keep pickets sufficiently thick to avoid flicker at the isometric zoom. Use realistic, consistent spacing, readable posts, capped ends and a coherent top line. Ensure gate opening direction and hinge placement make sense. The gate is a narrative threshold, not a prison barrier: distinguish it with a readable opening and a welcoming route beyond. Preserve collision and interactive behaviour.

### Small props and street furniture

Hydrants, bins, benches, mailboxes, planters and street lights should be recognisable through simplified silhouette and a few meaningful details. Give painted metal a restrained satin finish. Use a small amount of muted accent colour. Do not distribute arbitrary noisy props everywhere. Each prop must support the setting or lived-in feeling. No readable signs or labels during narrative scenes; school context can be indicated through architecture, school bags, other children and visual symbols.

### Indoor architecture and furniture

Use soft creams, warm timber, muted blue/sage and small fabric accents. Use curved/bevelled furniture edges, gentle timber grain, stitched fabric and soft woven rugs. Give nurseries and bedrooms recognisable personal objects. Avoid heavy brown furniture everywhere; distinguish surfaces with value and hue. Fabric should be matte, with broad folds and soft normal detail. Interior walls should not be stained or excessively textured. Create clean floor-wall joins, soft shadows under furniture and inviting window light. Maintain the same home layout across eras so memories remain recognisable.

### Toys and memory objects

Prioritise readable silhouettes, colour, safe-looking rounded edges and subtle signs of use. Toys may look worn over years, but not filthy. Make the same drawing, favourite toy, blocks, height marks and family photographs identifiable across chapters. Use images or unlabelled marks rather than written text. Avoid visual clutter that makes these callbacks difficult to recognise.

### Hospital

Use clean cream/off-white walls, soft pastel or muted blue fabrics, restrained wood accents where plausible, broad indirect lighting and readable seating/bed placement. Avoid horror lighting, grimy tiles, aggressive saturated green, bloody imagery or ominous equipment. Keep background equipment simplified and unobtrusive. The hand-hold and the family's body language are the visual focal point.

## 8. Miniature world boundaries and background

The current exterior has a harsh exposed earth/rock edge over black. Keep the miniature-world idea, but change its presentation. Create a shared boundary system: soft rounded/bevelled edge, a coherent grass lip, understated soil layers, consistent thickness, and a clean silhouette. Roads and paths must terminate intentionally (fade, crop, connect or end cleanly). Avoid visible torn terrain, raw mesh edges, stretched ground textures and abrupt cracks. Do not cut through the characters or their immediate play area.

For ordinary scenes choose either a continuous environment that extends beyond the frame or a deliberately composed miniature island against a quiet, softly lit neutral background. A subtle cool-warm gradient or muted background can help the silhouette; it must not resemble a void of danger. Keep the actual narrative blackness exclusive to intentional birth/ending/menu transitions. The visible world should grow from intimate to spacious as the child ages.

Avoid overdecorating edges or surrounding every chapter with floating particles. The diorama is a framing device, not a magical floating-world mechanic.

## 9. Character art, scale and animation

### 9.1 Consistent style and age progression

Inspect every character prefab/model in a shared lineup under neutral light: newborn, toddler, school-age child, teenager, adult child, young parent, ageing parent, elderly grandparent and supporting characters. Normalize import units, root scale, animation retargeting, bind poses, feet-to-ground offsets and relative heights. Use one style guide for proportions: moderately enlarged heads and expressive hands, softened silhouettes, simplified facial forms. As a starting concept, stylised adult proportions may be around 5–6 heads tall and younger children proportionately larger-headed, but preserve established character design and choose the final ratio by lineup review. A parent must not look like an unrelated giant mascot next to realistic humans. Do not simply resize an adult mesh to create a child; use age-specific proportions. The same person should retain recognisable hair, facial traits, silhouette or accessory as they age.

### 9.2 Surface quality

Use distinct skin, hair and clothing palettes; preserve diverse natural skin tones. Skin should have warm-neutral local colour and soft shading, not orange/brown ambient contamination or waxy shine. Hair should have readable masses and soft directional highlights rather than harsh strand noise. Clothing should be matte, with broad folds, simple seams and gentle colour contrasts. Shoes should be distinct from the ground, with grounded contact. Avoid hard black eye sockets, overly realistic pores, grime, excessive specular and muddy clothing textures.

### 9.3 Readability and affection

The player must understand relationships without dialogue. At isometric scale, prioritise pose, silhouette, gaze and hand placement over tiny facial detail. Use warm, believable expressions, natural eye direction, subtle head tilts, reaching, leaning, anticipation and relaxed body language. Hands should connect convincingly in hand-holding; avoid floating hands, clipping, awkward wrist bends or visibly offset grips. Use authored paired animations or IK with smooth alignment and safe fallbacks. Check character scale and interaction reach across all ages.

- Idle: subtle breathing, weight shifts and gaze changes; no constant exaggerated bobbing.
- Walking: believable speed, gentle easing, no foot skating; match step cadence to movement.
- Parent/child movement: child takes shorter steps; parent adjusts pace when holding hands.
- Transitions: smooth turns and blends; no abrupt snapping into interaction poses.
- Emotion: delight expressed through posture and playful action; uncertainty through hesitation; reassurance through closeness. No need for exaggerated crying animations or melodramatic gestures.
- Grounding: feet follow terrain/steps appropriately; use IK or authored placement; do not let long skirts, shoes or feet intersect ground.

For Chapter 4 specifically, stage the child clearly oriented toward the school entrance or inviting social space. The parent should be visibly available and then release support. Use an affectionate glance, brief pause or reaching gesture appropriate to the existing narrative. Do not force a new interaction if the chapter already has a working sequence; improve the staging of that sequence.

## 10. Camera, framing and composition

Preserve orthographic isometric presentation and the established camera identity. A 35° downward angle and 45° yaw are plausible starting references only; do not globally change working camera angles without checking interaction readability and the opening/ending match.

- Set composition per scene using a reusable camera framing system. Include all relevant characters and the current interaction target. Give space in the direction of movement, especially beyond the gate or door.
- Use focal grouping: parent and child should be close enough to read as a pair when the story requires it; separate them intentionally as independence grows.
- Avoid framing characters against busy brick seams, dark fences or similarly coloured backgrounds. Use value contrast, simpler surfaces, clear silhouettes and subtle motivated lighting.
- Avoid foreground walls, trees and roofs covering faces or hands; use existing cutaways, occlusion fading or a carefully staged camera. Do not introduce sudden camera rotations during play.
- Keep the visible world increasingly expansive without making characters too small to read. The opening and closing compositions must match intentionally.
- Use orthographic zoom, smooth camera damping and optional reduced-motion behaviour. Test common viewport aspect ratios, including narrow layouts if supported by the game. No cropping important interactions.
- Keep focal detail at a comfortable visual scale; do not rely on depth of field or giant heads to compensate for a camera that is too distant.

## 11. VFX and life in the world

Use effects sparingly and for a reason. The world should feel alive through subtle environmental motion: leaves swaying, curtains moving, candle flame, soft shifting sunlight, distant ambience where appropriate. Add occasional small butterflies or drifting petals only if they support the setting and do not distract from the characters. Do not introduce generic floating gold dust, smoky haze, excessive particles or magical trails throughout ordinary life.

The warm light motif is special. Preserve its carefully authored flicker, growth and generational transfer. Use soft local lighting, controlled masks and restrained bloom; never show love as a finite health/resource meter, a beam, an explosion or a power-up effect. Ensure reduced-flashing mode is supported consistently in the first and final birth reveal. Test that true black is black even with emissive objects, particles, skybox, reflections and interface layers.

## 12. Chapter-specific visual application

These are applications of the shared presets and material library, not separate art styles. Adapt to the scenes actually implemented. Preserve gameplay and story ordering.

| Chapter/context | Visual treatment | Avoid |
|---|---|---|
| 1 — A World Begins | Complete black, tiny warm flicker, gentle growth; intimate cream/wood nursery; focused soft lighting | Revealing the room before the flicker; horror darkness after the room is established |
| 2 — First Steps | Soft home daylight, clear floor, warm timber, safe rounded forms; child silhouette stands out | Cluttered walk path, harsh AO under child |
| 3 — The Little Things | Playful colour accents, warm familiar home, tactile toys, garden life | Candy-colour overload, distracting background decoration |
| 4 — Beyond the Door | Hopeful daylight, clean pavement, fresh greenery, inviting school entrance; clear parent/child staging | Brown grade, prison-like fence, decayed street, huge character scale mismatch |
| 5 — Finding Balance | Open, airy street/garden/park, gentle sunlight, bicycle path clearly readable | Harsh speed effects, dense obstacles, ominous shadows |
| 6 — Still Here | Slightly more mature palette, softer interior practicals, quiet companionship | Depicting teen independence as bleakness or abandonment |
| 7 — A World of Their Own | Familiar home with fewer objects, carefully framed empty space, subtle changed light; still a loved home | Making the home look abandoned, dirty or desaturated to force sadness |
| 8 — Another World Begins | Clean, gentle hospital; clear hand-holding; absolute black; familiar flicker; warmth transfers to adult child | Graphic medical detail, sombre horror grade, loss of grandparent into threatening darkness |
| Post-completion | Repeated Scene 1 composition, title on left, “Continue your journey” | Narrative text before the intended menu return, generic end card |
| Main menu | Beautiful candle on wooden table; tactile wood and controlled firelight; Start extinguishes candle into black | Cheap procedural fire look, excessive bloom, unrelated animated UI backdrop |

## 13. Menu-specific rendering standard

The candle should be the most carefully lit small object in the game. Use a gently irregular flame shape, subtle warm core and soft outer colour, a believable wick and restrained wax texture. The flame should move continuously at a calm rate, not strobe. Give the wooden table broad, warm grain, visible depth and a satin finish. Keep the background subdued and composed. Use a soft contact shadow, gradual light falloff and faint bounce on the tabletop. Avoid overexposed white flame blobs, noisy volumetrics or smoke while the flame is burning normally.

On Start, extinguish the flame with a short, believable deflection and diminishing light. A delicate wisp of smoke is optional, not required; if present, ensure it disappears into full black. Do not leave stray interface, reflections or ambient exposure lift. Then begin Scene 1's flicker as already specified. The post-completion presentation uses the Scene 1 composition, not an arbitrary return to the candle unless the established menu flow explicitly calls for it. The title is **Their Whole World** and the post-completion prompt is **Continue your journey**, on the left. These are menu text, not narrative dialogue.

## 14. Implementation approach for the coding agent

### 14.1 Inspect before editing

1. Identify the actual engine, renderer, scene hierarchy, shared environment/world settings, tone mapping, shadow settings, post-process chain, lighting scripts, material definitions, imported assets, character scale and camera systems.
2. Locate the existing game design spec and all chapters. Record baseline screenshots of each available scene at equivalent camera poses, plus the candle, birth reveal and hospital ending if implemented. Save them outside runtime asset loading where practical.
3. Determine whether the brown cast is primarily lighting/grade, baked textures, colour-space misconfiguration, or a combination. Disable or bypass suspected effects one at a time in a controlled comparison. Check neutral swatches.
4. Identify which assets are shared and which are duplicated. Use central changes where possible; maintain compatibility with scene overrides.
5. Run the existing game and relevant tests/build before changes to distinguish pre-existing defects from regressions.

### 14.2 Build shared visual systems

Implement using the project's existing patterns; names below are conceptual, not mandatory classes. Avoid adding an elaborate framework if a shared resource/configuration is sufficient.

```text
ArtDirection
  Palette / colour-space conventions
  MaterialLibrary / material instances
  LightingPresets / default daylight, interior, evening, hospital, narrative
  PostProcessingProfile / normal and authored transition variants
  WorldBoundaryStyle / coherent cutaway edges
  CharacterStyle / scale references and material defaults
  CameraFraming / scene focus and visibility rules
```

A chapter should select a preset and provide only necessary overrides (for example, window direction, warm focus anchor or background composition). It should not carry a separate arbitrary colour grade or copy-pasted lighting implementation. Keep narrative light control independent of ordinary lighting so the authored blackouts remain exact.

Recommended conceptual scene configuration:

```yaml
visualPreset: DaylightHopeful
palette: SharedWarmNatural
materialLibrary: SharedStylised
camera:
  projection: orthographic
  focus: parent_child_interaction
  keepInteractionVisible: true
postProcess: NeutralSoft
boundary: SoftMiniatureEdge
narrativeLightOverride: null
```

This is illustrative pseudoconfiguration, not an engine API. Translate to the actual project.

### 14.3 Ordered delivery

**Phase A — Highest leverage:** neutralise global grade/colour-space errors, rebuild default daylight and indoor lighting, tame shadows/AO, preserve narrative overrides. Validate the screenshot scene plus one indoor scene. Do not compensate for broken lighting by repainting all textures first.

**Phase B — Shared surface library:** grass, soil, asphalt, paving, brick, roof, wood, glass, painted metal, fabric. Fix normal strength, texture scale, roughness, variation and bevels. Replace all repeated uses through shared assets.

**Phase C — Environment geometry:** fix fence/gate, terrain boundary, kerbs, openings, props and vegetation. Add restrained environmental life and welcoming details. Preserve navmesh/collision/interaction locations; rebuild only where geometry actually changes gameplay geometry.

**Phase P — Painted textures (owner addition):** see section 0. Runs after Phase C and before Phase D.

**Phase G — Geometry density and rendering audit (owner addition):** see section 0, both notes. Runs after Phase D2 and before Phase E.

**Phase D — Characters:** establish lineup and scale, harmonise materials, fix grounding, interaction alignment and emotional poses. Verify all age variants, not just Chapter 4.

**Phase E — Composition:** per-scene framing, visual hierarchy, unobstructed interactions, opening/ending symmetry, correct menu composition.

**Phase F — Polish and regression:** tune post effects, eliminate artifacts, profile target device/browser if applicable, run every chapter and complete a full playthrough. Fix discovered defects before declaring complete.

Do not leave placeholders or make a concept mock-up the final deliverable. If essential asset source files are unavailable, use the best compatible existing asset or create a coherent replacement within the project, and explicitly report any remaining constraint. Do not claim a visual change has been implemented until it is visible in the running game.

## 15. Performance and technical quality

Maintain the existing target platform and project performance expectations. Establish a baseline on representative hardware, then measure before and after. Prefer shared meshes/materials, instancing, sensible texture sizes, mipmaps, baked static lighting where appropriate and efficient shadow settings. Avoid expensive effects merely to imitate a film still. For a browser target, inspect actual GPU memory, frame time, shader compilation and loading; provide fallbacks for expensive post effects if needed. For another target, use its existing profiling tools. No universal hardware or FPS target is assumed without inspecting the project.

Keep visual state deterministic across chapter transitions. Avoid stale lights from unloaded scenes, duplicate post-processing, asset re-import changes that break references, and material overrides that leak into other chapters. Keep scene-specific effects bounded to their authored lifetime. Test reload, checkpoint and post-completion transitions. Ensure exposure does not suddenly jump between scenes unless explicitly intended.

## 16. Acceptance criteria and completion checklist

### Global rendering

- [ ] Ordinary scenes no longer have a pervasive yellow/brown or sepia cast.
- [ ] Grass, skin, brick, wood, concrete and asphalt retain clearly distinct local hues.
- [ ] Shadows are soft and readable; no thick black AO halos, shadow acne, obvious aliasing or floating contacts.
- [ ] There is no heavy permanent vignette, dirt, grain, haze or unintended floating debris.
- [ ] Shared palette, lighting presets and materials are reusable in new chapters.
- [ ] Day, evening, indoor and hospital scenes remain distinct without looking like different games.

### Assets and composition

- [ ] Grass and vegetation are healthy-looking with broad colour variation, no oppressive texture noise.
- [ ] Roads, paving, markings, kerbs, roofs, bricks, windows, doors, fence and gate meet the shared standards above.
- [ ] Exterior boundary looks deliberately crafted; no raw exposed rocky mesh edge over a black void in ordinary scenes.
- [ ] Characters share a coherent stylised scale and age progression; skin and clothing remain natural.
- [ ] Hands, feet and gestures are readable and grounded; character interactions do not visibly clip or teleport.
- [ ] In Chapter 4 the child, parent and school entry are immediately readable; the fence and architecture support rather than dominate the scene.
- [ ] Every chapter has a clear focal relationship or action and unobstructed interactables at its normal zoom.

### Story and transitions

- [ ] The opening and hospital sequences still reach absolute black with no UI or geometry leaking through.
- [ ] Warm birth flicker and growth are recognisably matched; the final light moves to the new parent without implying the grandparent has been extinguished.
- [ ] The candle menu looks tactile and beautiful; Start extinguishes the flame and transitions into Scene 1.
- [ ] After the mirrored return to Scene 1, the title and “Continue your journey” appear on the left as designed.
- [ ] No narrative text, dialogue, voices or new gameplay UI introduced.
- [ ] Existing interactions, chapter progression, saves and accessibility behaviour remain functional.

### Review and verification

- [ ] Capture before/after Chapter 4 at comparable camera, resolution and game state.
- [ ] Capture representative frames from every implemented chapter, plus menu and both birth reveals.
- [ ] Compare all frames as a contact sheet for consistent materials, exposure, colour, scale and composition; also inspect full-resolution images and movement in-game.
- [ ] Ask fresh playtesters for unprompted adjectives about the world before revealing the intended adjectives. Investigate repeated descriptions such as gloomy, dirty, sinister or abandoned. Do not coach their answers.
- [ ] Verify that players can identify the parent, child and interaction destination without text. Test whether they notice the emotional gestures at normal zoom.
- [ ] Complete a full playthrough and document performance/build results, changes made, and any remaining limitations. Do not claim tests were run if they were not.

## 17. Definition of done

The deliverable is the existing game with a corrected global visual pipeline, consistent art assets and refined chapter compositions, not merely a colour-graded screenshot or a list of suggestions. A single chapter should not be the only one that looks good. New scenes should inherit the visual identity by default.

The intended reaction to an ordinary scene is: *I want to spend time in this little world.* The intended reaction to a later, quieter scene is: *I remember when this place was full of those little moments.* That contrast is only possible if the early world is genuinely beautiful, inviting and alive.

The game's sadness comes from time passing, not from dirty streets, dark shadows or miserable colours. Its hope comes from seeing the child thrive. Its love comes from the relationship the player builds.

**Make the world worth missing.**
