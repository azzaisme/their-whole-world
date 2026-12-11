# Asset list

Every file the game ships that we did not write ourselves, with what it is for, its licence and the credit line for the itch.io page.
Confirm each licence before it goes in, and check that the jam's rules allow assets made before the jam.

Pick one family of kits and use it everywhere: Kenney, KayKit or Quaternius. Choose before finalising the house, street and school gate props.

Right now every prop is built from primitives in `src/world/` (house, outdoors, hospital, candle, props). Kit downloads are blocked from the build environment, so any swap for kit models happens one prop at a time with the same positions, because the house layout must stay the same across eras.

| File path | What it is for | Source | Licence | Credit line |
|---|---|---|---|---|
| `public/audio/piano/*.mp3` (A, C, D#, F# from C2 to C7) | Every note of the lullaby | Salamander Grand Piano V3, via the npm package `@audio-samples/piano-mp3-velocity8` | CC-BY 3.0 | Piano: Salamander Grand Piano V3 by Alexander Holm (CC-BY 3.0) |
| Sound effects | Footsteps, cloth, creaks, blocks, crayon, door, bike wheels, birds, giggles, room tone | Synthesised in code (`src/sfx.js`) | Ours | None needed |
| `public/audio/narration/<id>.mp3` | Narrator lines | Not recorded yet. `node tools/export-script.mjs` lists the files and lines | Check the TTS tool's licence | Depends on the tool |

## Planned

| Need | Source | Notes |
|---|---|---|
| Furniture, cot, bed, rocking chair, toys, sofa, boxes | Kenney Furniture Kit, or KayKit or Quaternius furniture packs | One family everywhere |
| House, garden tree, street, school gate | Kenney City Kit, or the matching KayKit or Quaternius packs | |
| Hospital room | Same family, or simple shapes | No signs or readable equipment |
| Bicycle | Kit model if one fits, otherwise simple shapes | Must match character scale |
| Parent, child, partner, newborn | Built in code (`src/characters/pegdoll.js`) | No asset needed |
| Piano and instruments | Salamander Grand Piano samples (CC-BY, needs credit) plus free instrument samples | The melody is note data in code |
| Sound effects | Kenney audio packs, Freesound (CC0 filter) | Soft laughter and giggles fine; no speech |
| Narrator voice | One warm, dry AI text-to-speech voice, pre-rendered | Check the tool's licence allows use in a published game |

Put downloaded models in `public/models/<kit>/`, samples in `public/audio/`, and add a row above for each file you use.
