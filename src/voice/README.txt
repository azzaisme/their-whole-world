The narrator's recorded lines go here as <line id>.mp3 (ids in src/narration.js SCRIPT).
Only files present here are loaded; a line without a file falls back to its subtitle.

They are rendered by tools/voice/render.py with Kokoro-82M (kokoro-onnx, Apache-2.0), on the CPU,
no account and no paid service. The voice, blend, speed and post-processing are constants at the
top of that file (VOICE, SPEED, LANG, POST).

Setup, once:
  pip install kokoro-onnx soundfile        (ffmpeg and node must be on the PATH)
  mkdir -p ~/.cache/kokoro-onnx && cd ~/.cache/kokoro-onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
  (or put them anywhere and set KOKORO_DIR). The model files are not committed.

Render:
  python3 -I tools/voice/render.py                    every line
  python3 -I tools/voice/render.py c1_finger          one line (or several ids)
  python3 -I tools/voice/render.py --audition         the audition set -> docs/narrator/audition/
  python3 -I tools/voice/render.py --phonemes doorframe "Eight pounds"
  python3 -I tools/voice/render.py --check            duration, loudness and peak of every file here

Each file: mono, 44.1 kHz, 80 kbps mp3, about 60 ms of silence before the voice and 150 ms after,
loudness-matched to -18 LUFS with true peaks under -1.5 dBTP.
To change a voice, edit VOICE (a name such as 'bm_george', or a blend {'bm_george': 0.7,
'bm_lewis': 0.3}) and re-run. A word Kokoro says wrongly can be given phonemes in
PHONEME_OVERRIDES. Changing a line's text in narration.js means re-rendering that line.
