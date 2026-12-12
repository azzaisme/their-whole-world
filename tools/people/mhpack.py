"""Readers for the MakeHuman asset packs in the ara3d-data npm package (CC0).

A pack is gzip of: b'MHP1', uint32 JSON length, JSON {meta, arrays}, then the arrays' bytes.
Format-2 target packs store per-target delta-coded vertex indices and int16 offsets split
into low and high bytes, themselves delta-coded within each target.
"""
import gzip, json, struct
import numpy as np

TYPES = {'Float32Array': np.float32, 'Uint32Array': np.uint32, 'Uint16Array': np.uint16,
         'Int16Array': np.int16, 'Uint8Array': np.uint8}


def load(path):
    b = open(path, 'rb').read()
    if b[:2] == b'\x1f\x8b':
        b = gzip.decompress(b)
    if b[:4] != b'MHP1':
        raise ValueError(f'{path}: not an asset pack')
    n = struct.unpack('<I', b[4:8])[0]
    j = json.loads(b[8:8 + n])
    data = b[8 + n:]
    arrays = {}
    for a in j['arrays']:
        t = TYPES[a['type']]
        arrays[a['name']] = np.frombuffer(data, t, a['length'], a['offset']).copy()
    return j['meta'], arrays


class Targets:
    """Every morph target from one or more format-2 packs, decoded lazily."""

    def __init__(self, paths):
        self.packs = []
        self.index = {}
        for p in paths:
            meta, arr = load(p)
            k = len(self.packs)
            self.packs.append(arr)
            for name, (start, count, scale) in meta['targets'].items():
                self.index[name] = (k, start, count, scale)

    def delta(self, name):
        """(vertex indices, offsets n x 3) of one target, in base units."""
        k, start, count, scale = self.index[name]
        a = self.packs[k]
        sl = slice(start, start + count)
        idx = np.cumsum(a['idx'][sl].astype(np.int64))
        out = np.empty((count, 3), np.float64)
        for c, (lo, hi) in enumerate((('xlo', 'xhi'), ('ylo', 'yhi'), ('zlo', 'zhi'))):
            v = a[lo][sl].astype(np.int64) | (a[hi][sl].astype(np.int64) << 8)
            v = np.cumsum(v) & 0xFFFF
            v = np.where(v >= 0x8000, v - 0x10000, v)
            out[:, c] = v * scale
        return idx, out

    def has(self, name):
        return name in self.index
