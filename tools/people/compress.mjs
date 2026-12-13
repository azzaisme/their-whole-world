// Compress the people's figures after tools/people/wood.py has written them (Phase G2):
//   node tools/people/compress.mjs            # in place, public/models/people/wood-*.glb
// EXT_meshopt_compression, decoded at load by the bundled decoder (src/engine.js). Normals and
// tangents are quantised to 12 bits (the carved facets stay crisp: a facet's normal moves less
// than 0.05 degrees), UVs to 14, skin weights to 16. Positions stay floats: the game skins the
// figures with its own inverse bind matrices (src/characters/people.js), which a quantised
// position's dequantising transform would not pass through.
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const dir = new URL('../../public/models/people/', import.meta.url);
for (const name of fs.readdirSync(dir).filter(f => /^wood-.*\.glb$/.test(f))) {
    const path = new URL(name, dir).pathname;
    const before = fs.statSync(path).size;
    const doc = await io.read(path);
    await doc.transform(
        reorder({ encoder: MeshoptEncoder, target: 'size' }),
        quantize({ pattern: /^(NORMAL|TANGENT|TEXCOORD_\d|WEIGHTS_\d)$/, quantizeNormal: 12, quantizeTexcoord: 14, quantizeWeight: 16 })
    );
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
    await io.write(path, doc);
    console.log(`${name}: ${(before / 1e6).toFixed(2)} MB -> ${(fs.statSync(path).size / 1e6).toFixed(2)} MB`);
}
