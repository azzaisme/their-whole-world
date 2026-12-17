# Their Whole World · Credits

Created by Azza. [ElevenLabs](https://elevenlabs.io/) generated all 70 audio recordings. The game includes the finished performances and plays them locally.

| Path | Use and attribution | Rights and changes |
|---|---|---|
| src/game.js, src/shell.html, src/skin.js | Characters, sets, rigs, lights, mist, shaders, animation, interface, interactive music arrangement and Web Audio mixing | Project work. |
| src/parents.json, src/parents.js, src/bake_parents.py | Seven Tripo model exports supplied by the creator. Two figures, a dress, jumper, trousers and two pairs of shoes. | Adapted the original meshes, sampled and graded the colours, fitted the clothes and rigged both characters for the game. The hands and expressions use the game’s animation controls. |
| src/vigil-infant.json, src/bake_vigil.py, src/vigil.js | Sleeping baby from the creator’s baby.glb and a nursing chair modelled for the opening using the creator’s reference | Preserved the baby’s mesh, added colours for the face, hair and swaddle, and animated the parent and glider in soft focus. |
| src/title.webp, src/still-life.js, nursery.png, family-album.jpg | Candle backdrop, reference render and example photographs | The game supplied the original still life and photographs. OpenAI image generation adapted the supplied reference for the candlelit table, star china and plush bear. The game animates steam, reflected light and the speaking flame. |
| src/candle.json and the matching 39 keys in src/sounds.json | Original candle dialogue performed with ElevenLabs Adam Stone, Eleven v3 for the first release, the extinguished candle and the toddler catch and Eleven Multilingual v2 for the remaining lines | Loudness matched and peak limited before MP3 encoding. Captions use the same script. |
| src/sounds.json, cradle, playroom, avenue, home, theme | Five instrumental pieces generated with Eleven Music | Levelled and faded for scene changes, with brightness and volume following the hold. The closing piece follows the player's own tune. |
| src/sounds.json, low, mid, high, bells | Isolated keys generated with ElevenLabs Sound Effects | Trimmed, tuned by measured pitch and transposed live for the score, gestures and lullaby. Crossfaded tails of two keys supply the sustained ensemble. |
| src/sounds.json, remaining 22 keys | ElevenLabs Sound Effects for the family, candle wick, newborn, toys, weather, household, steps, heartbeat and bicycle | Edited, looped where needed, levelled and compressed. |
| src/package-lock.json → three | [Three.js](https://github.com/mrdoob/three.js) contributors, rendering and rounded geometry | MIT. Full notice in index.html. |
| src/package-lock.json → cannon-es | [cannon-es](https://github.com/pmndrs/cannon-es) and cannon.js contributors, rigid body simulation for the wooden blocks | MIT. Full notice in index.html. |
| src/package-lock.json → @fontsource/cormorant-garamond | [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant) by Christian Thalmann and contributors, Latin medium | SIL Open Font License 1.1. Full notice in index.html. |
| src/package-lock.json → esbuild | [esbuild](https://github.com/evanw/esbuild) by Evan Wallace, build tool | MIT. Build time only. |

## Credit text for a game page

Their Whole World by Azza. Candle voice by Adam Stone via ElevenLabs. Music, instruments, ambience and effects generated with ElevenLabs. Made with Three.js and Cormorant Garamond.
