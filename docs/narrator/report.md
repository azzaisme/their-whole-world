# Narrator voice report

**Provisional render. The final recording is waiting for the approved script.** The owner is reviewing every line, so every file in `src/voice/` was rendered from the current SCRIPT and is provisional. Once the texts in `src/narration.js` are final, one command re-renders everything:

    python3 -I tools/voice/render.py

Setup (model files, pip) is in `src/voice/README.txt`.

## The voice

The chosen voice is **Kokoro-82M, blend `bm_george` 70% + `am_onyx` 30%**, British English phonemes, speed 0.9 and pitch 0.97 (about half a semitone down).

Post-processing:
- a +2.5 dB low shelf at 160 Hz for warmth
- a low-pass at 11 kHz to take the synthetic fizz off the top
- a touch of room (two reflections at 19 and 31 ms, very quiet)
- loudness set to -18 LUFS, with a limiter holding true peaks under -1.5 dBTP

Each file is mono, 44.1 kHz, 80 kbps mp3, with about 60 ms of silence before the voice and 150 ms after.

### Why this one

There were no ears in this session, so the choice is by measurement plus what Kokoro's voices are known for (see the table below).
- **George leads.** He is the best-rated British male voice in Kokoro, and British delivery suits a dry, wry grandfather.
- **Onyx adds depth.** At 30% it lowers and darkens George.
- **It measured the warmest** of the British candidates: lowest spectral centroid, 1508 Hz.
- **Its pitch range is steady but not flat**, 2.9 semitones: dry, not sing-song, not monotone.
- **It has the highest share of clean voiced speech** of the British blends, 60%. Lewis-heavy and Fable candidates measured breathier or rougher.

The owner can switch voice by changing `VOICE` (and `SPEED`, `LANG`, `POST`) at the top of `tools/voice/render.py`.

## Auditions

Every candidate says menu_idle, c1_finger and c7_quiet. The files are in `docs/narrator/audition/<candidate>__<id>.mp3`, made with `python3 -I tools/voice/render.py --audition`. All candidates get the same post-processing and loudness.

Column meanings:
- **F0**: median pitch.
- **Range**: pitch spread in semitones; lower is drier.
- **Centroid**: spectral brightness; lower is warmer.
- **Voiced**: share of frames with clean pitch; low means breathy or creaky.

| Candidate | Voice | Speed | Pitch | F0 Hz | Range st | Centroid Hz | Voiced % |
|---|---|---|---|---|---|---|---|
| bm_george | bm_george | 0.92 | 1 | 145 | 3.19 | 1689 | 62 |
| bm_lewis | bm_lewis | 0.92 | 1 | 117 | 3.67 | 1573 | 27 |
| bm_fable | bm_fable | 0.92 | 1 | 127 | 4.50 | 2311 | 38 |
| bm_daniel | bm_daniel | 0.92 | 1 | 128 | 2.37 | 1517 | 56 |
| am_michael | am_michael | 0.92 | 1 | 115 | 3.09 | 1977 | 50 |
| am_onyx | am_onyx | 0.92 | 1 | 90 | 2.25 | 1070 | 38 |
| am_eric | am_eric | 0.92 | 1 | 155 | 3.79 | 1529 | 72 |
| blend_george70_lewis30 | george .7 + lewis .3 | 0.90 | 1 | 132 | 3.17 | 1667 | 56 |
| blend_george50_fable50 | george .5 + fable .5 | 0.90 | 1 | 133 | 3.59 | 1964 | 52 |
| blend_michael60_onyx40 | michael .6 + onyx .4 (en-us) | 0.88 | 1 | 104 | 2.50 | 1627 | 50 |
| blend_george70_lewis30_low | george .7 + lewis .3 | 0.88 | 0.97 | 128 | 3.11 | 1660 | 56 |
| blend_george60_lewis40_lower | george .6 + lewis .4 | 0.88 | 0.95 | 123 | 2.76 | 1634 | 52 |
| **blend_george70_onyx30** (chosen) | george .7 + onyx .3 | 0.90 | 0.97 | 123 | 2.93 | 1508 | 60 |

**Runner-up:** `blend_michael60_onyx40`. It is lower (104 Hz) and drier, but has an American accent. Use it if the owner prefers an American grandfather.

## Every line

There are 30 lines, 100.6 s in total, 1.1 MB.
- **Loudness:** -17.9 to -18.4 LUFS.
- **True peaks:** -2.1 dBTP at most.
- **Format:** every file is mono 44.1 kHz, 80 kbps.

Checks run on every file:
- **Not truncated:** each file ends in true silence after the voice decays.
- **Head and tail silence:** 50–80 ms before the voice and 180–290 ms after (150 ms plus the mp3 frame and the room tail).
- **No odd gaps:** the longest pause inside any line is 420 ms, in c7_boxes, between its two sentences.
- **Pronunciation, checked by phonemes:**
  - "Eight pounds": ˈeɪt pˈaʊndz
  - "doorframe": dˈɔːfɹeɪm
  - "mural": mjˈʊəɹəl
  - "tactful": tˈaktfəl
  - "Rule one": ɹˈuːl wˌɒn
- **The ellipsis:** "…Rude." is read as "... Rude." The ellipsis gives a short breath before the word.

| id | words | seconds | LUFS | dBTP |
|---|---|---|---|---|
| menu_idle | 11 | 4.91 | -18.4 | -2.2 |
| menu_blowout | 1 | 1.31 | -18.0 | -4.7 |
| dark_open | 5 | 2.22 | -18.4 | -2.2 |
| c1_reveal | 9 | 3.37 | -18.4 | -2.9 |
| c1_finger | 13 | 4.28 | -18.4 | -3.0 |
| c1_asleep | 9 | 3.50 | -18.4 | -2.5 |
| c1_cot | 11 | 4.31 | -18.1 | -2.1 |
| c2_crawl | 10 | 3.66 | -18.0 | -2.2 |
| c2_sitdown | 4 | 2.59 | -18.4 | -2.8 |
| c2_steps | 6 | 3.08 | -17.9 | -3.8 |
| c2_mark | 11 | 4.08 | -18.3 | -2.5 |
| c2_up | 11 | 4.81 | -18.4 | -2.7 |
| c3_open | 8 | 3.00 | -18.4 | -2.2 |
| c3_tower | 11 | 4.65 | -18.0 | -2.4 |
| c3_wall | 3 | 1.72 | -18.0 | -4.4 |
| c3_fridge | 8 | 3.45 | -18.4 | -3.6 |
| c3_nap | 7 | 2.90 | -18.4 | -2.2 |
| c4_gate | 8 | 3.11 | -18.0 | -2.2 |
| c4_pickup | 7 | 3.58 | -18.4 | -2.5 |
| c4_runahead | 9 | 3.50 | -18.4 | -2.2 |
| c5_wobble | 4 | 2.82 | -18.0 | -2.1 |
| c5_seat | 9 | 3.89 | -18.3 | -3.7 |
| c5_ride | 9 | 3.55 | -18.4 | -2.2 |
| c5_scrape | 11 | 4.34 | -18.0 | -2.1 |
| c6_room | 7 | 3.32 | -18.0 | -2.3 |
| c6_sofa | 6 | 2.04 | -18.4 | -4.6 |
| c7_boxes | 13 | 4.73 | -18.4 | -3.1 |
| c7_choose | 6 | 2.22 | -18.4 | -3.7 |
| c7_quiet | 7 | 2.77 | -18.4 | -3.7 |
| end_final | 7 | 2.90 | -18.0 | -2.2 |

## In the game

### Changes made
- **`src/audio.js`: `NARRATOR_TRIM = 0.22` (about -13 dB) on the narrator bus.**
  - The master has +12 dB of make-up gain before a limiter at -2 dBFS. It was set for the quiet piano and effects.
  - Without the trim, voice alone measured -5.3 dBFS loudest RMS at the output, with peaks at the ceiling and 15 near-clip ticks. That is about 16 dB over the full music, and the limiter was squashing it.
  - With the trim, the voice peaks at -5.3 dBFS with no near-clip ticks, and its loudest RMS is -15.0 dBFS. That is about 6 dB over the full "grow" arrangement (-20.7 dBFS) and about 15 dB over the music when it is ducked under a line.
  - The narrator volume setting multiplies the trim.
- **`src/settings.js`: subtitles now default to off**, as the design asks once the narrator is voiced. They stay available in the settings.
- **Stale paths:** `public/audio/narration` is gone from the comments in `src/narration.js` and `tools/export-script.mjs`.
- **`tools/narrprobe.js` (new):** logs each narrator line on the game clock. For each line it records start and end, clip length, chapter, hold time during the line, how long the subtitle showed, and any line asked for but dropped.

### No trigger timing was changed
The parent asked to wait for the approved script before tuning per-line timing. The findings below are recommendations.

### Play-throughs
Run with `?skipMenu=1&manualTime=1&chapter=N`, the narrator probe and autoplay. Chapter 4 used `{steer:['KeyD','KeyS']}`; chapter 8 used `{through:true}` and ran to the title and the loop into chapter 1.

Observed in every chapter (1–8, the ending and the menu):
- no crashes
- each line plays once
- no two lines overlap
- the subtitle shows exactly as long as the clip
- no line runs past a chapter change, because the game waits on the narrator queue

| Chapter | Lines played | Notes |
|---|---|---|
| Menu (no skipMenu) | menu_idle | Plays 6 s after the first gesture on the menu. With the new default, no subtitle. |
| 1 (from the press) | menu_blowout, dark_open, c1_reveal, c1_finger, c1_asleep, c1_cot | c1_reveal is still speaking when a hold starts (2.7 s of overlap); see recommendation 1. |
| 2 | c2_crawl, c2_steps, c2_mark, c2_up | c2_crawl overlapped a hold by 1.9 s only because autoplay held at once on a direct jump into chapter 2. In a run from chapter 1 it plays after chapter 1. |
| 3 | c3_tower, c3_wall, c3_fridge, c3_nap | c3_open was **dropped** when autoplay held the tower 1.2 s into the chapter (the line waits up to 6 s for a hold to end). In the run from chapter 2 it played. See recommendation 2. |
| 4 | c4_gate, c4_pickup, c4_runahead | Clean. |
| 5 | c5_seat, c5_ride, c5_scrape | c5_seat plays during the bicycle hold **by design** (`duringHold: true`). See "For the owner". |
| 6 | c6_room | **c6_sofa was dropped.** It is asked for 1.5 s after the teen sits; autoplay held the sofa at once, the hold outlasted the 6 s patience, and the line was dropped. See recommendation 3. |
| 7 | c7_boxes, c7_choose, c7_quiet | c7_quiet started in the 0.1 s gap between two echo holds (autoplay re-holds at once), so it overlapped the next hold by 2.8 s. |
| 8 and ending | end_final | Silent through the whole hospital scene, as designed. end_final plays after the flicker; then the title, then the loop. |

### Real-time checks
Chapter 6, real clock.
- **Ducking:** music ducks to 0.35 under each line and recovers to 0.99 afterwards.
- **Narrator volume 0.5:** halves the voice (RMS 0.178 down to 0.094).
- **Subtitles off:** no subtitle shown.
- **Narration off:** nothing plays, no duck, no subtitle.

### Not verified
- **Listening.** Nothing here was heard; every judgement is by measurement.
- **Timing with real human players**, as opposed to autoplay, which holds the instant a moment opens.
- **Mobile Safari** decoding.
- **Old saved settings:** a player whose saved settings already hold `subtitles: true` keeps them on.

## Recommendations for after the script is approved
1. **c1_reveal**: the finger-hold moment opens 1.5 s into the chapter, while the line (3.4 s) is still playing (the code says this is deliberate). If the brief's "never over a held moment" is strict, open the moment after the line ends instead.
2. **c3_open**: a delay of 0 to 0.5 s instead of 1.2 s would let it start before the first hold.
3. **c6_sofa** ("I'll be quiet for this bit") must come before the sofa hold, or it says nothing at all. Say it as the teen sits (delay 0 to 0.3 s, 2.0 s line), or hold the sofa moment until the line has finished.
4. **c7_quiet**: if the echo holds can follow each other closely, a short settle (for example 1 s with no hold) before it starts would stop it overlapping the next one.
5. **Any changed line text** needs `python3 -I tools/voice/render.py <id>`, then `--check`.

## For the owner
- **The voice is chosen by measurement only.** Please listen to `docs/narrator/audition/` and keep or switch it (one constant).
- **c5_seat plays during a hold on purpose**, against the rule that the narrator never talks over a held moment. Please confirm that's intended.
- **Licence:** Kokoro-82M is Apache-2.0 (kokoro-onnx is MIT). The row and credit line are in `ASSETS.md`: "Narrator voice: Kokoro-82M by hexgrad (Apache-2.0)".
