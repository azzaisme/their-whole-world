# Their Whole World · Credits

Created by Azza. The project uses original procedural art and animation, a score written as notes, generated voice performances and effects, and sampled piano. This register covers the distributed assets.

| Path | Use and attribution | Rights and changes |
|---|---|---|
| src/game.js, src/shell.html | Characters, sets, rigs, lights, mist, shaders, animation, interface, score, live Web Audio effects | Project work. No external environment or character models. |
| src/title.webp, src/still-life.js, nursery.png, family-album.jpg | Candle backdrop, reference render and example photographs | Rendered from the game. |
| src/candle.json, matching keys in src/sounds.json | Candle script and 27 English performances generated offline using [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), bm_george, via [ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) | Apache 2.0 model. Only the rendered audio is bundled. Filtered, levelled and compressed to MP3. |
| src/sounds.json, C3 A3 C4 A4 C5 A5 | [Salamander Grand Piano](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#SalamanderGrandPiano) by Alexander Holm, via the [Tone.js sample library](https://tonejs.github.io/audio/salamander/C4.mp3) | [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Trimmed, faded, downmixed, resampled and compressed. Transposed at playback. |
| src/sounds.json, remaining keys | Synthesised laughter, fabric, rocking chair, door, rain, room tone, kettle, wheels and blocks | Original generated effects. No third-party sound pack. |
| src/package-lock.json → three | [Three.js](https://github.com/mrdoob/three.js) contributors, rendering and rounded geometry | MIT. Full notice in index.html. |
| src/package-lock.json → @fontsource/cormorant-garamond | [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant) by Christian Thalmann and contributors, Latin medium | SIL Open Font License 1.1. Full notice in index.html. |
| src/package-lock.json → esbuild | [esbuild](https://github.com/evanw/esbuild) by Evan Wallace, build tool | MIT. Build time only. |

## Credit text for a game page

Their Whole World by Azza. Candle performances generated with Kokoro-82M, bm_george. Original score performed with [Salamander Grand Piano](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#SalamanderGrandPiano) by Alexander Holm ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), edited, compressed and transposed. Made with Three.js and Cormorant Garamond.
