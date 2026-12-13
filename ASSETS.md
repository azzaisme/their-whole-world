# Asset list

Every file the game ships that we did not write ourselves, with what it is for, its licence and the credit line for the itch.io page.
Confirm each licence before it goes in, and check that the jam's rules allow assets made before the jam.

The world is carved in code (`src/world/carve.js`, `diorama.js`, `furniture.js`, `yard.js`): every floor, wall, piece of furniture, toy, tree and house is generated geometry, worn and uneven on purpose (art targets in `docs/reference/`). Its surfaces are hand-painted in code by `tools/paint/paint.py` (seeded numpy, a toy set rather than a photograph: grass dabs, soft-mortar brick, rounded roof tiles, painted plank grain, woven rugs, a patchwork quilt), grey detail maps that a colour is multiplied over. The only scan left is `fine`, the carved figures' grain, made by `tools/env/surfaces.py` from a Poly Haven scan that `tools/env/fetch_ph.py` fetches (with md5 checks); the original is not kept in the repo.

| File path | What it is for | Source | Licence | Credit line |
|---|---|---|---|---|
| `public/audio/piano/*.mp3` (A, C, D#, F# from C2 to C7) | Every note of the lullaby | Salamander Grand Piano V3, via the npm package `@audio-samples/piano-mp3-velocity8` | CC-BY 3.0 | Piano: Salamander Grand Piano V3 by Alexander Holm (CC-BY 3.0) |
| `public/models/people/wood-male.glb`, `wood-female.glb` | The grown-ups (each parent, the grown child, the partner) | The author's own wooden figures (`tools/people/wood/`, made with the Tripo image-to-3D tool), rigged, rounded and split into clothes by `tools/people/wood.py` | The author's own (check the Tripo plan's terms allow use in a published game) | None needed |
| `public/models/people/` (`p<n>-<age>.glb` below adult, `p<n>-baby.glb`, `friend-<n>.glb`, `tex/`) | The children at every age, the newborn, the park friends (their skeletons; the carved figures stand on them) | Baked by `tools/people/bake.py` from the MakeHuman data in the npm package `ara3d-data` 1.3.0 (base mesh, morph targets, skins, eyes, brows, lashes, hair, clothes, shoes). Not used: the package's CMU motion capture | CC0 1.0 (MakeHuman assets released by Data Collection AB, Joel Palmius and Jonas Hauquier; community packs by Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront and wdg) | People: MakeHuman (makehumancommunity.org), CC0 (optional) |
| `public/textures/` (wood, weave) | Fine detail on the people's heads and clothes | Painted with [klad](https://github.com/klad-app/klad) by `tools/textures/paint.py` (fixed seeds) | Ours | None needed |
| `public/textures/painted/<name>_{diff,nor,arm}.png` | Every surface of the world: lawn, asphalt, paving, gravel, rock, brick, roof, plaster, lino, grain, worn, satin, bark, leaves, weave, rug, rug2, quilt | Painted by `tools/paint/paint.py` (fixed seeds) | Ours | None needed |
| `public/textures/surface/fine_{diff,nor,arm}.jpg` | The carved figures' fine grain (and the menu candle's brass, wick and match) | Poly Haven oak_wood_planks, greyed by `tools/env/surfaces.py` | CC0 | Textures: Poly Haven (polyhaven.com), CC0 (optional) |
| Sound effects | Footsteps, cloth, creaks, blocks, crayon, door, bike wheels, birds, giggles, room tone | Synthesised in code (`src/sfx.js`) | Ours | None needed |
| `public/audio/narration/<id>.mp3` | Narrator lines | Not recorded yet. `node tools/export-script.mjs` lists the files and lines | Check the TTS tool's licence | Depends on the tool |

## Planned

| Need | Source | Notes |
|---|---|---|
| Narrator voice | One warm, dry AI text-to-speech voice, pre-rendered | Check the tool's licence allows use in a published game |

## Custom models with Sculta

[Sculta](https://github.com/wrong-nebula/sculta) is a command-line 3D modeller (GPL-3.0) for making props that no kit has. Only its output `.glb` files go in the repo, never the tool itself, so the GPL doesn't reach the game. Put them in `public/models/custom/` with the `.sculta` script next to them, and add a row above.

Put downloaded models in `public/models/<kit>/`, samples in `public/audio/`, and add a row above for each file you use.
