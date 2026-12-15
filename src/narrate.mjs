// Optional production tool. The web game only imports the finished MP3s.
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const lines = JSON.parse(await readFile('candle.json', 'utf8'))
const [selection, ...extra] = process.argv.slice(2)
if (extra.length || !(selection === '--all' || Object.hasOwn(lines, selection))) {
  console.error('Use npm run voice -- <line ID> for an audition, or --all for a complete audio bank.')
  console.error('Line IDs', Object.keys(lines).join(', '))
  process.exit(1)
}
if (!process.env.ELEVENLABS_API_KEY) {
  console.error(
    'Set ELEVENLABS_API_KEY in the local src/.env file or environment before generating narration.',
  )
  process.exit(1)
}
const eleven = new ElevenLabsClient()
const voiceId = process.env.ELEVENLABS_VOICE_ID || 'auq43ws1oslv0tO4BDa7'
const modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2'
const bank = JSON.parse(await readFile('sounds.json', 'utf8'))
const folder = '.narration'
await mkdir(folder, { recursive: true })
const reflective = new Set([
  'idle', 'guide', 'spread', 'sweep',
  'wick', 'littleHand', 'teaCold', 'stillThere', 'stayed', 'humming', 'passedOn',
  'night',
  'stars',
  'sleep',
  'hug',
  'art',
  'gate',
  'run',
  'ride',
  'sofa',
  'noHurry',
  'boxes',
  'door',
  'tidy',
  'last',
])
const ids = selection === '--all' ? Object.keys(lines) : [selection]
for (const id of ids) {
  const quiet = reflective.has(id)
  const directed = id === 'out' || id === 'hug'
  const releaseLine = id === 'letGo'
  const options = {
    text: releaseLine
      ? `[sad] ${lines[id].replace('…', ', [short pause]')} [long pause]`
      : id === 'out' ? 'Oh, [warmly] charming.'
      : id === 'hug' ? lines[id] + ' [chuckles softly]'
      : lines[id],
    modelId: releaseLine || directed ? 'eleven_v3' : modelId,
    outputFormat: 'mp3_44100_128',
    voiceSettings: directed ? { stability: 0.5, similarityBoost: 0.78, speed: 0.95 } : releaseLine
      ? { stability: 0.5, similarityBoost: 0.78, speed: 0.85 }
      : { stability: quiet ? 0.51 : 0.42, similarityBoost: 0.78, speed: quiet ? 0.94 : 1.02 },
  }
  // Reuse a paid audition in the full pass and resume interrupted sessions.
  const hash = createHash('sha256')
    .update(JSON.stringify([voiceId, options]))
    .digest('hex')
    .slice(0, 16)
  const path = folder + '/' + id + '-' + hash + '.mp3'
  if (!existsSync(path)) {
    try {
      const stream = await eleven.textToSpeech.convert(voiceId, options, { maxRetries: 0 })
      const bytes = Buffer.from(await new Response(stream).arrayBuffer())
      if (bytes.length < 1000) throw Error('Empty audio')
      await writeFile(path + '.tmp', bytes)
      await rename(path + '.tmp', path)
    } catch (err) {
      // Do not print SDK request headers or credential-bearing diagnostics.
      console.error('Could not generate', id, err.statusCode ?? 'Check connection and voice settings.')
      process.exit(1)
    }
  }
  bank[id] = (await readFile(path)).toString('base64')
  console.log(path)
}
if (selection === '--all') {
  await writeFile(folder + '/sounds.json', JSON.stringify(bank))
  console.log('Staged .narration/sounds.json for review. No game file was overwritten.')
}
