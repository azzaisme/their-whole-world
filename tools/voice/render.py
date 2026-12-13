"""Render the candle narrator's lines with Kokoro-82M (kokoro-onnx, Apache-2.0), on the CPU.

    python3 -I tools/voice/render.py                 every line in src/narration.js SCRIPT -> src/voice/<id>.mp3
    python3 -I tools/voice/render.py c1_finger c7_quiet   just these lines
    python3 -I tools/voice/render.py --audition      the audition set -> docs/narrator/audition/
    python3 -I tools/voice/render.py --phonemes "Eight pounds" doorframe   print what Kokoro will say
    python3 -I tools/voice/render.py --check         measure every src/voice/*.mp3 (duration, loudness, peak)

Needs: pip install kokoro-onnx soundfile, ffmpeg on the PATH, node (to read the script), and the
two model files from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
(kokoro-v1.0.onnx, voices-v1.0.bin) in $KOKORO_DIR (default ~/.cache/kokoro-onnx). The model files
are not committed.

To try another voice, change VOICE / SPEED / LANG below (or POST for the processing) and re-run.
"""

import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

# ---------------------------------------------------------------- the chosen voice
# A voice is a Kokoro voice name, or a blend {name: weight, ...} (weights are normalised).
VOICE = {'bm_george': 0.7, 'am_onyx': 0.3}   # audition 'blend_george70_onyx30'
SPEED = 0.9          # Kokoro's speed (1 = its default pace); a little slower reads older
LANG = 'en-gb'       # phonemizer language: en-gb for the bm_* voices, en-us for am_*

# ---------------------------------------------------------------- post-processing (ffmpeg)
POST = {
    'pitch': 0.97,       # pitch factor (0.97 = about half a semitone down). 1 = untouched
    'low_shelf_db': 2.5, # warmth: gentle low shelf at 160 Hz
    'high_cut_hz': 11000, # takes the synthetic fizz off the top
    'room': 0.07,        # a touch of room (two short reflections); 0 = dry
}
TARGET_LUFS = -18.0
PEAK_DBTP = -1.5         # ceiling for the true peak (the brief: under -1 dBTP)
HEAD_MS, TAIL_MS = 60, 150
SAMPLE_RATE = 44100
BITRATE = '80k'

# Lines whose words Kokoro mispronounces can be given phonemes here: {id: 'phoneme string'}.
PHONEME_OVERRIDES = {}

# ---------------------------------------------------------------- the audition set
AUDITION_LINES = ['menu_idle', 'c1_finger', 'c7_quiet']
CANDIDATES = {
    # name: (voice, speed, lang, post overrides)
    'bm_george':  ('bm_george', 0.92, 'en-gb', {}),
    'bm_lewis':   ('bm_lewis', 0.92, 'en-gb', {}),
    'bm_fable':   ('bm_fable', 0.92, 'en-gb', {}),
    'bm_daniel':  ('bm_daniel', 0.92, 'en-gb', {}),
    'am_michael': ('am_michael', 0.92, 'en-us', {}),
    'am_onyx':    ('am_onyx', 0.92, 'en-us', {}),
    'am_eric':    ('am_eric', 0.92, 'en-us', {}),
    'blend_george70_lewis30':  ({'bm_george': 0.7, 'bm_lewis': 0.3}, 0.9, 'en-gb', {}),
    'blend_george50_fable50':  ({'bm_george': 0.5, 'bm_fable': 0.5}, 0.9, 'en-gb', {}),
    'blend_michael60_onyx40':  ({'am_michael': 0.6, 'am_onyx': 0.4}, 0.88, 'en-us', {}),
    'blend_george70_lewis30_low': ({'bm_george': 0.7, 'bm_lewis': 0.3}, 0.88, 'en-gb', {'pitch': 0.97}),
    'blend_george60_lewis40_lower': ({'bm_george': 0.6, 'bm_lewis': 0.4}, 0.88, 'en-gb', {'pitch': 0.95}),
    'blend_george70_onyx30':  ({'bm_george': 0.7, 'am_onyx': 0.3}, 0.9, 'en-gb', {'pitch': 0.97}),
}

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT_DIR = os.path.join(ROOT, 'src', 'voice')
AUDITION_DIR = os.path.join(ROOT, 'docs', 'narrator', 'audition')
MODEL_DIR = os.environ.get('KOKORO_DIR', os.path.expanduser('~/.cache/kokoro-onnx'))


def load_script():
    """The SCRIPT from src/narration.js, via tools/export-script.mjs (id -> line)."""
    tsv = subprocess.run(['node', os.path.join(ROOT, 'tools', 'export-script.mjs')],
                         check=True, capture_output=True, text=True).stdout
    script = {}
    for row in tsv.strip().split('\n')[1:]:
        name, line = row.split('\t', 1)
        script[name[:-len('.mp3')]] = line
    return script


_kokoro = None


def kokoro():
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        _kokoro = Kokoro(os.path.join(MODEL_DIR, 'kokoro-v1.0.onnx'), os.path.join(MODEL_DIR, 'voices-v1.0.bin'))
    return _kokoro


def style(voice):
    """A voice name, or a weighted blend of voice style vectors."""
    if isinstance(voice, str):
        return voice
    total = sum(voice.values())
    return sum(kokoro().get_voice_style(n) * (w / total) for n, w in voice.items())


def speakable(text):
    # The ellipsis character reads as nothing; a short pause reads better.
    return text.replace('\u2026', '... ').strip()


def phonemes(text, lang=LANG):
    return kokoro().tokenizer.phonemize(speakable(text), lang)


def synth(text, voice, speed, lang, line_id=None):
    k = kokoro()
    if line_id in PHONEME_OVERRIDES:
        samples, sr = k.create(PHONEME_OVERRIDES[line_id], voice=style(voice), speed=speed, lang=lang, is_phonemes=True)
    else:
        samples, sr = k.create(speakable(text), voice=style(voice), speed=speed, lang=lang)
    return np.asarray(samples, dtype=np.float32), sr


def trim(samples, sr, floor_db=-50.0):
    """Cut leading and trailing silence, leaving HEAD_MS before and TAIL_MS after the voice."""
    win = max(1, int(sr * 0.005))
    env = np.sqrt(np.convolve(samples ** 2, np.ones(win) / win, mode='same'))
    loud = np.nonzero(env > 10 ** (floor_db / 20) * max(1e-9, np.abs(samples).max()))[0]
    if len(loud) == 0:
        return samples
    a = max(0, loud[0] - int(sr * 0.01))
    b = min(len(samples), loud[-1] + int(sr * 0.03))
    return np.concatenate([np.zeros(int(sr * HEAD_MS / 1000), np.float32), samples[a:b],
                           np.zeros(int(sr * TAIL_MS / 1000), np.float32)])


def ffmpeg(*args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *args], check=True, capture_output=True, text=True)


def chain(post, sr):
    f = []
    if post['pitch'] != 1.0:
        # Lower the pitch and keep the length: play slower, then time-stretch back.
        f += [f"asetrate={sr * post['pitch']:.0f}", f"aresample={sr}", f"atempo={1 / post['pitch']:.4f}"]
    f += [f'aresample={SAMPLE_RATE}']
    if post['low_shelf_db']:
        f += [f"lowshelf=f=160:g={post['low_shelf_db']}:t=s:w=0.7"]
    if post['high_cut_hz']:
        f += [f"lowpass=f={post['high_cut_hz']}:p=1"]
    if post['room']:
        r = post['room']
        f += [f'aecho=1:1:19|31:{r:.3f}|{r * 0.6:.3f}']
    return f


def measure(path):
    """Integrated loudness (LUFS) and true peak (dBTP) by ffmpeg's ebur128."""
    err = ffmpeg('-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr
    summary = err[err.rfind('Summary:'):]
    lufs = float(re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', summary).group(1))
    peak = float(re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', summary).group(1))
    return lufs, peak


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         check=True, capture_output=True, text=True).stdout
    return float(out)


def render(text, out_path, voice=VOICE, speed=SPEED, lang=LANG, post=None, line_id=None):
    post = {**POST, **(post or {})}
    samples, sr = synth(text, voice, speed, lang, line_id)
    samples = trim(samples, sr)
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, 'raw.wav')
        shaped = os.path.join(tmp, 'shaped.wav')
        sf.write(raw, samples, sr, subtype='FLOAT')
        ffmpeg('-i', raw, '-af', ','.join(chain(post, sr)), '-ac', '1', '-c:a', 'pcm_f32le', shaped)
        # Loudness: one gain to the target, then a limiter for the peak ceiling, then measure again
        # and correct once (the limiter takes a little off).
        gain = 0.0
        for _ in range(3):
            lufs, _peak = measure(shaped) if gain == 0.0 else measure(out_path)
            gain += TARGET_LUFS - lufs
            limit = 10 ** ((PEAK_DBTP - 0.3) / 20)
            ffmpeg('-i', shaped, '-af',
                   f'volume={gain:.2f}dB,alimiter=limit={limit:.4f}:attack=2:release=40:level=disabled,'
                   f'aresample={SAMPLE_RATE}',
                   '-ac', '1', '-ar', str(SAMPLE_RATE), '-c:a', 'libmp3lame', '-b:a', BITRATE, out_path)
            lufs, peak = measure(out_path)
            if abs(lufs - TARGET_LUFS) < 0.5:
                break
    return {'file': os.path.relpath(out_path, ROOT), 'dur': round(duration(out_path), 3),
            'lufs': lufs, 'peak': peak, 'words': len(text.split())}


def main(argv):
    script = load_script()
    if argv[:1] == ['--phonemes']:
        for word in argv[1:] or [script[i] for i in script]:
            print(f'{word!r:50} {phonemes(script.get(word, word))}')
        return
    if argv[:1] == ['--check']:
        rows = []
        for i, text in script.items():
            p = os.path.join(OUT_DIR, f'{i}.mp3')
            if not os.path.exists(p):
                print(f'{i:14} MISSING')
                continue
            lufs, peak = measure(p)
            rows.append({'id': i, 'dur': round(duration(p), 3), 'lufs': lufs, 'peak': peak, 'words': len(text.split())})
            print(json.dumps(rows[-1]))
        return
    if argv[:1] == ['--audition']:
        os.makedirs(AUDITION_DIR, exist_ok=True)
        only = argv[1:]
        for name, (voice, speed, lang, post) in CANDIDATES.items():
            if only and name not in only:
                continue
            for i in AUDITION_LINES:
                r = render(script[i], os.path.join(AUDITION_DIR, f'{name}__{i}.mp3'), voice, speed, lang, post)
                print(json.dumps({'candidate': name, 'id': i, **r}))
        return
    os.makedirs(OUT_DIR, exist_ok=True)
    ids = argv or list(script)
    for i in ids:
        if i not in script:
            sys.exit(f'no line {i!r} in src/narration.js')
        r = render(script[i], os.path.join(OUT_DIR, f'{i}.mp3'), line_id=i)
        print(json.dumps({'id': i, **r}))


if __name__ == '__main__':
    main(sys.argv[1:])
