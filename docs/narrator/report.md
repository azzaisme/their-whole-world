# Narrator voice: status report

**The final recording is waiting for the approved script.** The owner is reviewing every narrator line, so any full render made before that is provisional. `python3 -I tools/voice/render.py` re-renders every line in one command once the texts in `src/narration.js` SCRIPT are final.

**Nothing is recorded yet: the speech tool could not be installed here.** Installing `kokoro-onnx` and `soundfile` with pip was refused by this session's permission check, so no audition or line has been rendered.

## Done
- `tools/voice/render.py`: renders the whole SCRIPT, chosen ids, or the audition set. It also has `--phonemes` and `--check`. Voice, blend, speed, language and post-processing are constants at the top.
- Post-processing: trims silence to about 60 ms before and 150 ms after, adds a gentle bass boost at 160 Hz for warmth, cuts the top at 11 kHz, adds a touch of room, and has an optional pitch drop. It levels each file to -18 LUFS with a limiter at -1.5 dBTP and saves mono 44.1 kHz 80 kbps mp3. This chain was tested on a test tone and came out at -18.0 to -18.4 LUFS. The speech-model calls have never run.
- `src/voice/README.txt` covers setup and use. The stale `public/audio/narration` paths are fixed. `ASSETS.md` has the Kokoro-82M (Apache-2.0) row and credit line.

## Audition set (defined, not yet rendered)
Every candidate says menu_idle, c1_finger and c7_quiet. They are written to `docs/narrator/audition/<candidate>__<id>.mp3`.

| Candidate | Voice | Speed | Post-processing |
|---|---|---|---|
| bm_george, bm_lewis, bm_fable, bm_daniel | British male, single voice | 0.92 | standard |
| am_michael, am_onyx, am_eric | American male, single voice | 0.92 | standard |
| blend_george70_lewis30 | george 70%, lewis 30% | 0.90 | standard |
| blend_george50_fable50 | george 50%, fable 50% | 0.90 | standard |
| blend_michael60_onyx40 | michael 60%, onyx 40% | 0.88 | standard |
| blend_george70_lewis30_low | george 70%, lewis 30% | 0.88 | pitch 0.97 |

Provisional `VOICE`: george 70% + lewis 30%, speed 0.9, British English. It is not yet chosen by audition.

## Not yet done
- Auditions, choosing the voice, and rendering every line.
- Measuring each file (duration, loudness, peak) and checking pronunciation.
- In-game checks for chapters 1–8 and the menu and ending.
- Turning subtitles off by default once the voice exists (`src/settings.js`).

No trigger timing was changed.

## For the owner
- `c5_seat` plays during the hold on purpose (`duringHold: true`), against the rule that the narrator never talks over a held moment. Please confirm that's intended.
- To unblock: run `pip install kokoro-onnx soundfile` and download the two model files (see `src/voice/README.txt`). Then run `python3 -I tools/voice/render.py --audition`.
