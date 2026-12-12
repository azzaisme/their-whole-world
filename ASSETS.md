# Asset list

Every file the game ships that we did not write ourselves, with what it is for, its licence and the credit line for the itch.io page.
Confirm each licence before it goes in, and check that the jam's rules allow assets made before the jam.

The kit family is **KayKit** (Kay Lousberg), CC0. Kit models live in `public/models/kaykit/<pack>/`, are listed by short name in `src/world/models.js`, and are fitted to size on load. Every prop that uses one keeps its primitive version as a fallback.

The house structure, sofa, beds, rugs, the era-growing garden tree, the bike, the hospital and the candle are still built from primitives. Swap more props one at a time and keep the same positions, because the house layout must stay the same across eras.

| File path | What it is for | Source | Licence | Credit line |
|---|---|---|---|---|
| `public/audio/piano/*.mp3` (A, C, D#, F# from C2 to C7) | Every note of the lullaby | Salamander Grand Piano V3, via the npm package `@audio-samples/piano-mp3-velocity8` | CC-BY 3.0 | Piano: Salamander Grand Piano V3 by Alexander Holm (CC-BY 3.0) |
| `public/models/kaykit/restaurant/` (fridge, counters, chair, round table) | Kitchen | KayKit Restaurant Bits 1.0 (free) | CC0 | Kay Lousberg, www.kaylousberg.com (optional) |
| `public/models/kaykit/holiday/` (armchair, footstool, lantern) | The grandparent's armchair at the end | KayKit Holiday Bits 1.0 (free) | CC0 | Kay Lousberg, www.kaylousberg.com (optional) |
| `public/models/kaykit/mixed1/` (plushie, boxes, guitar, camera, hydrant, skates, comics) | Soft toy, moving boxes, teen room, street | KayKit Mixed Bag 1 (free) | CC0 | Kay Lousberg, www.kaylousberg.com (optional) |
| `public/models/kaykit/mixed2/` (gamer chair, handheld console, bike helmet, frames) | Teen room, garden | KayKit Mixed Bag 2 (free) | CC0 | Kay Lousberg, www.kaylousberg.com (optional) |
| `public/models/kaykit/forest/` (trees, bushes, rocks, grass) | Park, street and garden scenery. `forest_texture.png` is regraded by us (orange bark to brown, lime to a muted green) | KayKit Forest Nature Pack 1.0 (free) | CC0 | Kay Lousberg, www.kaylousberg.com (optional) |
| `public/models/people/` (`p<n>-<age>.glb`, `p<n>-baby.glb`, `partner.glb`, `friend-<n>.glb`, `tex/`) | Every person: the parents and children at every age, the newborn, the partner, the park friends | Baked by `tools/people/bake.py` from the MakeHuman data in the npm package `ara3d-data` 1.3.0 (base mesh, morph targets, skins, eyes, brows, lashes, hair, clothes, shoes). Not used: the package's CMU motion capture | CC0 1.0 (MakeHuman assets released by Data Collection AB, Joel Palmius and Jonas Hauquier; community packs by Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront and wdg) | People: MakeHuman (makehumancommunity.org), CC0 (optional) |
| `public/textures/` (wood, wallpaper, weave, grass, stone) | Fine surface detail, multiplied over the base colours | Painted with [klad](https://github.com/klad-app/klad) by `tools/textures/paint.py` (fixed seeds) | Ours | None needed |
| Sound effects | Footsteps, cloth, creaks, blocks, crayon, door, bike wheels, birds, giggles, room tone | Synthesised in code (`src/sfx.js`) | Ours | None needed |
| `public/audio/narration/<id>.mp3` | Narrator lines | Not recorded yet. `node tools/export-script.mjs` lists the files and lines | Check the TTS tool's licence | Depends on the tool |

## Planned

| Need | Source | Notes |
|---|---|---|
| Sofa, beds, cot, rocking chair, rugs, bicycle | More KayKit packs if they fit, otherwise custom models made with Sculta (below) | Keep one look |
| Hospital room | KayKit or Sculta, or simple shapes | No signs or readable equipment |
| Narrator voice | One warm, dry AI text-to-speech voice, pre-rendered | Check the tool's licence allows use in a published game |

## Custom models with Sculta

[Sculta](https://github.com/wrong-nebula/sculta) is a command-line 3D modeller (GPL-3.0) for making props that no kit has. Only its output `.glb` files go in the repo, never the tool itself, so the GPL doesn't reach the game. Put them in `public/models/custom/` with the `.sculta` script next to them, and add a row above.

Put downloaded models in `public/models/<kit>/`, samples in `public/audio/`, and add a row above for each file you use.
