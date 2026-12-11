// Export the narrator's script for recording or text-to-speech.
// Writes one line per voice file: the file name the game expects, then the line.
//   node tools/export-script.mjs > narration.tsv
// Save each recording as public/audio/narration/<id>.mp3. A missing file falls back to a subtitle.

import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/narration.js', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('export const SCRIPT = {'), src.indexOf('};', src.indexOf('export const SCRIPT = {')));
const SCRIPT = Function(`return ${block.replace('export const SCRIPT = ', '')}}`)();
console.log('file\tline');
for (const [id, line] of Object.entries(SCRIPT)) console.log(`${id}.mp3\t${line}`);
