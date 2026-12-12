"""Bake the family into skinned glTF figures from MakeHuman data (CC0).

    python3 -I tools/people/bake.py <ara3d-data assets dir> [id ...]

Reads the base body, its macro targets (age, gender), and the proxies (body, eyes, brows,
lashes, hair, outfit, shoes) from the ara3d-data npm package, and writes one GLB per person to
public/models/people/, plus people.json with each figure's joints. Every figure is skinned to
the same sixteen joints as the peg doll's pivots (hips, chest, neck, head, and
shoulder, elbow, hand, leg, knee, ankle per side), so the game poses it exactly as before.

The glTF is in metres with the feet on y = 0, facing +z, the figure's left at +x.
"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhpack import load, Targets  # noqa: E402
from people import PEOPLE  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'models', 'people')

JOINTS = ['hips', 'chest', 'neck', 'head',
          'shoulder-left', 'elbow-left', 'hand-left', 'shoulder-right', 'elbow-right', 'hand-right',
          'leg-left', 'knee-left', 'ankle-left', 'leg-right', 'knee-right', 'ankle-right']
JI = {n: i for i, n in enumerate(JOINTS)}
PARENT = {'hips': None, 'chest': 'hips', 'neck': 'chest', 'head': 'neck',
          'shoulder-left': 'chest', 'elbow-left': 'shoulder-left', 'hand-left': 'elbow-left',
          'shoulder-right': 'chest', 'elbow-right': 'shoulder-right', 'hand-right': 'elbow-right',
          'leg-left': 'hips', 'knee-left': 'leg-left', 'ankle-left': 'knee-left',
          'leg-right': 'hips', 'knee-right': 'leg-right', 'ankle-right': 'knee-right'}

# MakeHuman bones onto the figure's joints. A bone not listed takes its parent's mapping.
# A list splits a bone's weight between joints (the deltoid moves half with the arm).
BONE_MAP = {'root': 'hips', 'spine05': 'hips', 'pelvis.L': 'hips', 'pelvis.R': 'hips',
            'spine04': 'chest', 'neck01': 'neck', 'head': 'head'}
for side, s in (('L', 'left'), ('R', 'right')):
    BONE_MAP.update({
        f'clavicle.{side}': 'chest',
        f'shoulder01.{side}': [('chest', 0.45), (f'shoulder-{s}', 0.55)],
        f'upperarm01.{side}': f'shoulder-{s}', f'lowerarm01.{side}': f'elbow-{s}',
        f'wrist.{side}': f'hand-{s}', f'upperleg01.{side}': f'leg-{s}',
        f'lowerleg01.{side}': f'knee-{s}', f'foot.{side}': f'ankle-{s}'})

DM = 0.1  # MakeHuman units are decimetres


def age_value(years):
    """MakeHuman's age slider: 0 is one year old, 0.1875 eleven, 0.5 twenty-five, 1 ninety."""
    if years < 11:
        return max(0.0, (years - 1) / 10 * 0.1875)
    if years < 25:
        return 0.1875 + (years - 11) / 14 * 0.3125
    return min(1.0, 0.5 + (years - 25) / 65 * 0.5)


def macro_weights(gender, age, muscle=0.5, weight=0.5, height=0.5, proportions=0.5, ethnic=(1 / 3, 1 / 3, 1 / 3), modifiers=None):
    """The target mix MakeHuman's macro sliders make, as {target: weight}."""
    out = {}

    def add(k, w):
        if abs(w) > 1e-5:
            out[k] = out.get(k, 0) + w

    genders = [('female', 1 - gender), ('male', gender)]
    if age < 0.5:
        young = max(0, (age - 0.1875) * 3.2)
        # The pack has no baby targets: a small child is the child shape, made younger by
        # warp() (shorter legs, a bigger head) rather than by blending toward nothing.
        ages = [('child', 1 - young), ('young', young)]
    else:
        old = max(0, age * 2 - 1)
        ages = [('young', 1 - old), ('old', old)]

    def tri(v, a, b, c):
        return [(a, 1 - v * 2), (b, v * 2)] if v < 0.5 else [(b, 2 - v * 2), (c, v * 2 - 1)]

    muscles = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle')
    weights = tri(weight, 'minweight', 'averageweight', 'maxweight')
    tot = sum(ethnic)
    races = list(zip(('african', 'asian', 'caucasian'), (e / tot for e in ethnic)))
    d, f = height * 2 - 1, proportions * 2 - 1
    for g, gw in genders:
        for a, aw in ages:
            if gw * aw < 1e-5:
                continue
            for r, rw in races:
                add(f'macrodetails/{r}-{g}-{a}', rw * gw * aw)
            for m, mw in muscles:
                for w, ww in weights:
                    c = gw * aw * mw * ww
                    if c < 1e-5:
                        continue
                    add(f'macrodetails/universal-{g}-{a}-{m}-{w}', c)
                    if d:
                        add(f'macrodetails/height/{g}-{a}-{m}-{w}-{"minheight" if d < 0 else "maxheight"}', c * abs(d))
                    if f:
                        add(f'macrodetails/proportions/{g}-{a}-{m}-{w}-{"uncommonproportions" if f < 0 else "idealproportions"}', c * abs(f))
    for k, v in (modifiers or {}).items():
        add(k, v)
    return out


def fit_proxy(meta, arr, base):
    """Place a proxy's vertices on the (morphed) base body: three reference vertices each,
    plus an offset scaled by the body's size along each axis."""
    refs = arr['refs'].reshape(-1, 3).astype(np.int64)
    w = arr['weights'].reshape(-1, 3).astype(np.float64)
    off = arr['offsets'].reshape(-1, 3).astype(np.float64)
    scale = np.ones(3)
    for i, s in enumerate(meta['scale']):
        if s:
            scale[i] = abs(base[s[0], i] - base[s[1], i]) / s[2]
    return (base[refs] * w[:, :, None]).sum(1) + off * scale


def faces_of(arr, n_faces=None):
    """Faces as (vertex lists, uv-index lists); proxies carry faceSizes, the base is all quads."""
    fv, fu = arr['faceVerts'], arr['faceUVs']
    sizes = arr['faceSizes'] if 'faceSizes' in arr else np.full(len(fv) // 4, 4)
    out, o = [], 0
    fv, fu = fv.astype(np.int64), fu.astype(np.int64)
    for s in sizes.astype(np.int64):
        out.append((fv[o:o + s], fu[o:o + s]))
        o += s
    return out


def rotation(axis, ang):
    x, y, z = axis
    c, s, t = np.cos(ang), np.sin(ang), 1 - np.cos(ang)
    return np.array([[t * x * x + c, t * x * y - s * z, t * x * z + s * y],
                     [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
                     [t * x * z - s * y, t * y * z + s * x, t * z * z + c]])


def rot_from_to(a, b):
    a = a / np.linalg.norm(a)
    b = b / np.linalg.norm(b)
    v = np.cross(a, b)
    c = np.dot(a, b)
    if np.linalg.norm(v) < 1e-9:
        return np.eye(3)
    return rotation(v / np.linalg.norm(v), np.arctan2(np.linalg.norm(v), c))


def components(n, faces):
    """Connected pieces of a mesh: a label per vertex."""
    par = np.arange(n)

    def find(a):
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a
    for fv, _ in faces:
        r = find(fv[0])
        for v in fv[1:]:
            q = find(v)
            if q != r:
                par[q] = r
    return np.array([find(i) for i in range(n)])


class Body:
    def __init__(self, assets, spec, targets):
        self.assets = assets
        meta, arr = load(os.path.join(assets, 'base.pack'))
        self.meta, self.arr = meta, arr
        self.base_rest = arr['positions'].reshape(-1, 3).astype(np.float64)
        pos = self.base_rest.copy()
        mix = macro_weights(spec['gender'], age_value(spec['age']), muscle=spec.get('muscle', 0.5), weight=spec.get('weight', 0.5),
                            height=spec.get('height', 0.5), proportions=spec.get('proportions', 0.5),
                            ethnic=spec.get('ethnic', (1 / 3, 1 / 3, 1 / 3)), modifiers=spec.get('modifiers'))
        missing = [k for k in mix if not targets.has(k)]
        if missing:
            raise KeyError(f'targets not in the packs: {missing[:5]}')
        for k, w in mix.items():
            idx, d = targets.delta(k)
            pos[idx] += d * w
        self.pos = pos
        self.targets = targets
        self.mix = mix
        self.bones = meta['bones']
        self._weights()
        self.warp(spec.get('warp') or {})
        self.pronate()
        self.close = spec.get('closeFingers', 0.6)
        self.curl_fingers(spec.get('curl', (4, 8, 6)), spec.get('thumbCurl', 4))

    def warp(self, w):
        """Younger proportions than the targets give: legs shortened toward the ground, the
        head grown about the top of the neck. Proxies are fitted afterwards, so clothes and
        hair follow."""
        p = self.pos
        if w.get('legs', 1) != 1:
            ground = p[:, 1][self.arr['regions'] == 9].min()
            hip = (self.head_of('upperleg01.L')[1] + self.head_of('upperleg01.R')[1]) / 2
            k = w['legs']
            below = p[:, 1] < hip
            p[below, 1] = ground + (p[below, 1] - ground) * k
            p[~below, 1] -= (hip - ground) * (1 - k)
        if w.get('head', 1) != 1:
            pivot = self.head_of('neck02')
            # Weight to the head (and half of the neck), so the neck blends rather than steps.
            f = self.W[:, JI['head']] + 0.5 * self.W[:, JI['neck']]
            f = np.clip(f, 0, 1)[:, None]
            p[:] = p + (pivot + (p - pivot) * w['head'] - p) * f
        if w.get('width', 1) != 1:
            p[:, 0] *= w['width']

    def bone_weight(self, names):
        """Per base vertex: summed raw MakeHuman weight on the named bones."""
        ids = {b['name']: i for i, b in enumerate(self.bones)}
        want = np.zeros(len(self.bones), bool)
        for n in names:
            if n in ids:
                want[ids[n]] = True
        off, bone, val = self.arr['wOff'], self.arr['wBone'], self.arr['wVal']
        rows = np.repeat(np.arange(len(off) - 1), np.diff(off))
        sel = want[bone]
        out = np.zeros(len(off) - 1)
        np.add.at(out, rows[sel], val[sel])
        return np.clip(out, 0, 1)

    def curl_fingers(self, angles, thumb):
        """A relaxed hand: the modelled hands are flat and open, and hanging at the sides they
        read as claws. Each finger bends toward the palm at its three joints, distal joints
        riding on the proximal ones."""
        p = self.pos
        for side in ('L', 'R'):
            knuckles = (self.head_of(f'finger2-1.{side}'), self.head_of(f'finger5-1.{side}'))
            across = knuckles[0] - knuckles[1]
            # The modelled fingers fan wide apart; a resting hand keeps them close. Each finger
            # turns about the palm's normal, at its knuckle, part of the way toward the middle one.
            mid = self.tail_of(f'finger3-3.{side}') - self.head_of(f'finger3-1.{side}')
            for f in (2, 4, 5):
                c = self.head_of(f'finger{f}-1.{side}')
                d = self.tail_of(f'finger{f}-3.{side}') - c
                axis = np.cross(d, mid)
                if np.linalg.norm(axis) < 1e-9:
                    continue
                ang = np.arctan2(np.linalg.norm(axis), np.dot(d, mid)) * self.close
                w = self.bone_weight([f'finger{f}-{k}.{side}' for k in range(1, 4)])
                q = (p - c) @ rotation(axis / np.linalg.norm(axis), ang).T + c
                p += (q - p) * w[:, None]
            for f in range(1, 6):
                d = self.tail_of(f'finger{f}-3.{side}') - self.head_of(f'finger{f}-1.{side}')
                d /= np.linalg.norm(d)
                n = np.cross(d, across)
                n /= np.linalg.norm(n)
                if np.dot(n, self.palm[side]) < 0:
                    n = -n
                axis = np.cross(d, n)
                axis /= np.linalg.norm(axis)
                for j in range(1, 4):
                    ang = np.radians(thumb if f == 1 else angles[j - 1])
                    w = self.bone_weight([f'finger{f}-{k}.{side}' for k in range(j, 4)])
                    if not w.any():
                        continue
                    c = self.head_of(f'finger{f}-{j}.{side}')
                    R = rotation(axis, ang)
                    q = (p - c) @ R.T + c
                    p += (q - p) * w[:, None]

    def pronate(self):
        """Turn each forearm so that, hanging at the side, the palm faces the thigh (the
        modelled palms face forward once the arm comes down). The twist grows along the
        forearm and is whole at the wrist, as a real forearm turns."""
        p = self.pos
        self.palm = {}
        for side, sx in (('L', 1), ('R', -1)):
            e, w = self.head_of(f'lowerarm01.{side}'), self.head_of(f'wrist.{side}')
            d = (w - e) / np.linalg.norm(w - e)
            knuckles = (self.head_of(f'finger2-1.{side}'), self.head_of(f'finger5-1.{side}'))
            across = knuckles[0] - knuckles[1]
            fd = self.head_of(f'finger3-1.{side}') - self.head_of(f'wrist.{side}')
            n = np.cross(fd, across)
            n /= np.linalg.norm(n)
            if np.dot(n, self.tail_of(f'finger1-3.{side}') - (knuckles[0] + knuckles[1]) / 2) < 0:
                n = -n
            # Where the palm should face, in the modelled pose: bring the arm down, face it
            # in toward the thigh and a little back, and take that back up.
            R = rot_from_to(d, np.array([0, -1, 0]))
            want = R.T @ np.array([-sx, 0, -0.35])
            nperp = n - d * np.dot(n, d)
            wperp = want - d * np.dot(want, d)
            ang = np.arctan2(np.dot(np.cross(nperp, wperp), d), np.dot(nperp, wperp))
            hand = self.bone_weight([b['name'] for b in self.bones if b['name'].endswith(f'.{side}') and
                                     (b['name'].startswith(('wrist', 'finger', 'metacarpal')))])
            f = 0.3 * self.bone_weight([f'lowerarm01.{side}']) + 0.75 * self.bone_weight([f'lowerarm02.{side}']) + hand
            f = np.clip(f, 0, 1)
            Rt = rotation(d, ang)
            q = (p - e) @ Rt.T + e
            p += (q - p) * f[:, None]
            self.palm[side] = wperp / np.linalg.norm(wperp)  # where the palm now faces

    def joint(self, key):
        g = self.meta['joints'].get(key) or self.meta['joints'][f'{key}____head']
        return self.pos[np.array(g)].mean(0)

    def head_of(self, bone):
        return self.joint(f'{bone}____head')

    def tail_of(self, bone):
        return self.joint(f'{bone}____tail')

    def _weights(self):
        """Each base vertex's weights over the figure's joints (dense n x J)."""
        parent = {b['name']: b['parent'] for b in self.bones}
        names = [b['name'] for b in self.bones]

        def resolve(n):
            while n and n not in BONE_MAP:
                n = parent.get(n)
            m = BONE_MAP.get(n, 'hips')
            return [(m, 1.0)] if isinstance(m, str) else m

        bone_to = [resolve(n) for n in names]
        off, bone, val = self.arr['wOff'], self.arr['wBone'], self.arr['wVal']
        n = len(off) - 1
        W = np.zeros((n, len(JOINTS)))
        for v in range(n):
            for k in range(off[v], off[v + 1]):
                for j, f in bone_to[bone[k]]:
                    W[v, JI[j]] += val[k] * f
        s = W.sum(1)
        W[s == 0, JI['hips']] = 1
        self.W = W / W.sum(1, keepdims=True)

    def proxy(self, name, pos=None):
        meta, arr = load(os.path.join(self.assets, 'proxies', name + '.pack'))
        p = fit_proxy(meta, arr, self.pos if pos is None else pos)
        refs = arr['refs'].reshape(-1, 3).astype(np.int64)
        w = np.abs(arr['weights'].reshape(-1, 3).astype(np.float64))
        W = (self.W[refs] * w[:, :, None]).sum(1)
        W /= np.maximum(1e-9, W.sum(1, keepdims=True))
        return meta, arr, p, W, refs, w


def top4(W):
    idx = np.argsort(-W, 1)[:, :4]
    val = np.take_along_axis(W, idx, 1)
    val /= np.maximum(1e-9, val.sum(1, keepdims=True))
    return idx.astype(np.uint8), val.astype(np.float32)


def vertex_normals(pos, tris):
    n = np.zeros_like(pos)
    a, b, c = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    fn = np.cross(b - a, c - a)
    for k in range(3):
        np.add.at(n, tris[:, k], fn)
    l = np.linalg.norm(n, axis=1, keepdims=True)
    l[l == 0] = 1
    return n / l


class Part:
    """One drawable piece: triangles with split (vertex, uv) corners, one material."""

    def __init__(self, name, pos, W, faces, uvs, material, keep=None, morphs=None):
        corners = {}
        verts, uv, tri = [], [], []
        poly_tris = []
        for fv, fu in faces:
            if keep is not None and not all(keep[v] for v in fv):
                continue
            ids = []
            for v, u in zip(fv, fu):
                key = (int(v), int(u))
                if key not in corners:
                    corners[key] = len(verts)
                    verts.append(int(v))
                    uv.append(int(u))
                ids.append(corners[key])
            for i in range(1, len(ids) - 1):
                tri.append((ids[0], ids[i], ids[i + 1]))
                poly_tris.append((fv[0], fv[i], fv[i + 1]))
        self.name = name
        self.src = np.array(verts, np.int64)
        self.position = pos[self.src]
        # Smooth normals over the source vertices, so UV seams do not show as creases.
        nrm = vertex_normals(pos, np.array(poly_tris, np.int64)) if poly_tris else np.zeros_like(pos)
        self.normal = nrm[self.src]
        uvs = uvs.reshape(-1, 2)
        self.uv = np.stack([uvs[uv, 0], 1 - uvs[uv, 1]], 1)
        self.indices = np.array(tri, np.uint32).reshape(-1)
        self.joints, self.weights = top4(W[self.src])
        self.material = material
        self.morphs = {k: v[self.src] for k, v in (morphs or {}).items()}


def eye_morph(body, unit_names):
    """Base-vertex offsets for an expression (both eyes closed), fitted like a target."""
    d = np.zeros_like(body.pos)
    for k in unit_names:
        idx, off = body.targets.delta(k)
        d[idx] += off
    return d


# --- materials and textures ---------------------------------------------------------------

def texture(assets, fname, size, mode='RGB'):
    path = os.path.join(assets, 'textures', fname)
    im = Image.open(path)
    im = im.convert('RGBA' if mode == 'RGBA' else 'RGB')
    if size and im.size[0] > size:
        im = im.resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    if mode == 'RGBA':
        im.save(buf, 'PNG', optimize=True)
        return buf.getvalue(), 'image/png'
    im.save(buf, 'JPEG', quality=88)
    return buf.getvalue(), 'image/jpeg'


def hexc(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


# --- glTF ----------------------------------------------------------------------------------

class GLB:
    def __init__(self):
        self.bin = bytearray()
        self.j = {'asset': {'version': '2.0', 'generator': 'their-whole-world people bake'},
                  'buffers': [], 'bufferViews': [], 'accessors': [], 'meshes': [], 'nodes': [],
                  'skins': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
                  'scenes': [{'nodes': []}], 'scene': 0}
        self.tex_cache = {}

    def view(self, data, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(data)}
        if target:
            v['target'] = target
        self.bin += data
        self.j['bufferViews'].append(v)
        return len(self.j['bufferViews']) - 1

    def accessor(self, arr, kind, ctype, target=34962, minmax=False, normalized=False):
        a = {'bufferView': self.view(arr.tobytes(), target), 'componentType': ctype, 'count': len(arr), 'type': kind}
        if minmax:
            a['min'] = arr.min(0).tolist()
            a['max'] = arr.max(0).tolist()
        if normalized:
            a['normalized'] = True
        self.j['accessors'].append(a)
        return len(self.j['accessors']) - 1

    def image(self, key, make):
        """A texture as a shared file beside the figures (tex/), so a person's skin, clothes
        and hair download once for every age."""
        if key in self.tex_cache:
            return self.tex_cache[key]
        fname, size = key
        stem = os.path.splitext(fname)[0]
        os.makedirs(os.path.join(OUT, 'tex'), exist_ok=True)
        data, mime = make()
        ext = '.png' if mime == 'image/png' else '.jpg'
        rel = f'tex/{stem}-{size}{ext}'
        path = os.path.join(OUT, rel)
        if not os.path.exists(path):
            with open(path, 'wb') as f:
                f.write(data)
        self.j['images'].append({'uri': rel})
        self.j['textures'].append({'source': len(self.j['images']) - 1, 'sampler': 0})
        self.tex_cache[key] = len(self.j['textures']) - 1
        return self.tex_cache[key]

    def write(self, path):
        self.j['buffers'] = [{'byteLength': len(self.bin)}]
        js = json.dumps(self.j, separators=(',', ':')).encode()
        js += b' ' * ((4 - len(js) % 4) % 4)
        while len(self.bin) % 4:
            self.bin.append(0)
        total = 12 + 8 + len(js) + 8 + len(self.bin)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, total))
            f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
            f.write(struct.pack('<II', len(self.bin), 0x004E4942) + bytes(self.bin))


def make_parts(assets, body, spec):
    """Every drawable piece of one person, fitted to this body."""
    cat = json.load(open(os.path.join(assets, 'catalog.json')))
    find = lambda k, i: next(e for e in cat[k] if e['id'] == i)

    # Blink: both eyes closed, as a morph on every piece round the eyes.
    units = [f"expression/units/{spec.get('race', 'caucasian')}/eye-{s}-closure" for s in ('left', 'right')]
    closed_base = body.pos + eye_morph(body, units)

    parts = []
    deleted = np.zeros(len(body.pos), bool)
    pieces = []  # (kind, file, material spec)
    if spec.get('outfit'):
        o = find('outfits', spec['outfit'])
        pieces.append(('outfit', o['file'], o['material']))
    if spec.get('shoes'):
        s = find('shoes', spec['shoes'])
        pieces.append(('shoes', s['file'], s['material']))
    if spec.get('hair'):
        h = find('hair', spec['hair'])
        pieces.append(('hair', h['file'], h['material']))
    for kind in ('eyebrows', 'eyelashes'):
        if spec.get(kind):
            e = find(kind, spec[kind])
            pieces.append((kind, e['file'], e['material']))
    eyes = find('eyes', spec.get('eyes', 'brown'))
    pieces.append(('eyes', 'proxies/eyes_low-poly.pack', eyes['material']))

    fitted = []
    for kind, fname, mat in pieces:
        name = os.path.basename(fname)[:-5]
        meta, arr, p, W, refs, w = body.proxy(name)
        if len(arr['deleteVerts']):
            deleted[arr['deleteVerts'].astype(np.int64)] = True
        closed = None
        if kind in ('eyelashes', 'eyebrows'):
            closed = fit_proxy(meta, arr, closed_base) - p
        fitted.append((kind, meta, arr, p, W, refs, w, mat, closed))

    # The body, with the skin under the clothes taken away (it would poke through).
    bmeta, barr, bp, bW, brefs, bw = body.proxy(f"body_{spec.get('body', 'female_generic')}")
    hidden = (deleted[brefs] * bw).sum(1) >= 0.5
    closed_body = fit_proxy(bmeta, barr, closed_base) - bp
    skin = find('skins', spec['skin'])
    parts.append(Part('body', bp, bW, faces_of(barr), barr['uvs'], {'kind': 'skin', 'tex': skin['material']['diffuse']},
                      keep=~hidden, morphs={'blink': closed_body}))
    for kind, meta, arr, p, W, refs, w, mat, closed in fitted:
        morphs = {'blink': closed} if closed is not None else None
        if kind == 'outfit':
            # Top and trousers coloured apart. Clothes are fitted to helper geometry, not body
            # regions, so split by pieces: each connected piece (shirt, trousers, a pocket)
            # goes with the top if most of its weight is on the torso and arms.
            fs = faces_of(arr)
            comp = components(len(p), fs)
            upperW = W[:, [JI[j] for j in JOINTS if j.split('-')[0] in ('chest', 'neck', 'shoulder', 'elbow', 'hand')]].sum(1)
            is_top = {c: upperW[comp == c].mean() >= 0.5 for c in np.unique(comp)}
            top = [f for f in fs if is_top[comp[f[0][0]]]]
            bot = [f for f in fs if not is_top[comp[f[0][0]]]]
            dye = mat.get('dye') or mat['diffuse']
            parts.append(Part('top', p, W, top, arr['uvs'], {'kind': 'cloth', 'tex': dye, 'color': spec['top']}))
            parts.append(Part('bottom', p, W, bot, arr['uvs'], {'kind': 'cloth', 'tex': dye, 'color': spec['bottom']}))
        elif kind == 'hair':
            dye = mat['diffuse'].replace('.png', '_dye.png').replace('.jpg', '_dye.jpg')
            if not os.path.exists(os.path.join(assets, 'textures', dye)):
                dye = mat['diffuse']
            parts.append(Part('hair', p, W, faces_of(arr), arr['uvs'], {'kind': 'hair', 'tex': dye, 'color': spec['hairColor']}))
        else:
            parts.append(Part(kind, p, W, faces_of(arr), arr['uvs'], {'kind': kind, 'tex': mat['diffuse'], 'color': spec.get(f'{kind}Color')}, morphs=morphs))
    return parts


MORPHS = ['blink', 'age', 'grip', 'pregnant']


def bake(assets, targets, pid, spec):
    body = Body(assets, spec, targets)
    ground = body.pos[:, 1][body.arr['regions'] == 9].min()  # the soles
    origin = np.array([0, ground, 0])

    def m(p):
        return (np.asarray(p) - origin) * DM

    parts = make_parts(assets, body, spec)
    if spec.get('old'):
        # Growing old as a morph: the same person at spec['old'] years, as offsets, feet kept
        # on the ground.
        old = Body(assets, {**spec, 'age': spec['old']}, targets)
        old_ground = old.pos[:, 1][old.arr['regions'] == 9].min()
        for p, q in zip(parts, make_parts(assets, old, spec)):
            d = q.position - p.position
            d[:, 1] -= old_ground - ground
            p.morphs['age'] = d
    if spec.get('pregnant'):
        # Late pregnancy as a morph, for the hospital: the clothes are refitted over it.
        mods = {**(spec.get('modifiers') or {}), 'stomach/stomach-pregnant-incr': spec['pregnant']}
        big = Body(assets, {**spec, 'modifiers': mods}, targets)
        for p, q in zip(parts, make_parts(assets, big, spec)):
            d = q.position - p.position
            if np.abs(d).max() > 1e-6:
                p.morphs['pregnant'] = d
    if spec.get('grip'):
        # A newborn's grasp as a morph: the same body with the fingers closed round a finger.
        fist = Body(assets, {**spec, 'curl': spec['grip'][:3], 'thumbCurl': spec['grip'][3]}, targets)
        for p, q in zip(parts, make_parts(assets, fist, spec)):
            d = q.position - p.position
            if np.abs(d).max() > 1e-6:
                p.morphs['grip'] = d

    # Joints, in metres.
    J = {}
    J['hips'] = (body.head_of('upperleg01.L') + body.head_of('upperleg01.R')) / 2
    J['chest'] = body.head_of('spine04')
    J['neck'] = body.head_of('neck01')
    J['head'] = body.head_of('head')
    for side, s in (('L', 'left'), ('R', 'right')):
        J[f'shoulder-{s}'] = body.head_of(f'upperarm01.{side}')
        J[f'elbow-{s}'] = body.head_of(f'lowerarm01.{side}')
        J[f'hand-{s}'] = body.head_of(f'wrist.{side}')
        J[f'leg-{s}'] = body.head_of(f'upperleg01.{side}')
        J[f'knee-{s}'] = body.head_of(f'lowerleg01.{side}')
        J[f'ankle-{s}'] = body.head_of(f'foot.{side}')
    for k in ('hips', 'chest', 'neck', 'head'):
        J[k][0] = 0
    joints = {k: m(v).round(5).tolist() for k, v in J.items()}
    extra = {
        'palm-left': m((body.head_of('wrist.L') + body.head_of('finger3-1.L')) / 2).round(5).tolist(),
        'palm-right': m((body.head_of('wrist.R') + body.head_of('finger3-1.R')) / 2).round(5).tolist(),
        'eye-left': m(body.head_of('eye.L')).round(5).tolist(),
        'eye-right': m(body.head_of('eye.R')).round(5).tolist(),
        'toe-left': m(body.head_of('toe3-1.L')).round(5).tolist(),
        'toe-right': m(body.head_of('toe3-1.R')).round(5).tolist(),
    }
    stature = float((body.pos[:, 1][body.arr['regions'] != 255].max() - ground) * DM)
    crown = stature

    g = GLB()
    nodes = g.j['nodes']
    # Joint nodes first (flat, translation only: the game builds its own pivots by name).
    for n in JOINTS:
        par = PARENT[n]
        t = np.array(joints[n]) - (np.array(joints[par]) if par else 0)
        nodes.append({'name': n, 'translation': t.tolist(), 'children': []})
    for n in JOINTS:
        if PARENT[n]:
            nodes[JI[PARENT[n]]]['children'].append(JI[n])
    for nd in nodes:
        if not nd['children']:
            del nd['children']
    ibm = np.zeros((len(JOINTS), 16), np.float32)
    for i, n in enumerate(JOINTS):
        mtx = np.eye(4, dtype=np.float32)
        mtx[3, :3] = -np.array(joints[n])  # column-major: translation in the last column
        ibm[i] = mtx.reshape(-1)
    g.j['skins'].append({'joints': list(range(len(JOINTS))), 'skeleton': 0,
                         'inverseBindMatrices': g.accessor(ibm, 'MAT4', 5126, target=None)})

    tris = 0
    for p in parts:
        if not len(p.indices):
            continue
        mt = p.material
        kind = mt['kind']
        size = {'skin': 1024, 'cloth': 512, 'hair': 512, 'eyes': 128, 'eyebrows': 256, 'eyelashes': 256, 'shoes': 256}.get(kind, 512)
        alpha = kind in ('hair', 'eyebrows', 'eyelashes')
        ti = g.image((mt['tex'], size), lambda: texture(assets, mt['tex'], size, 'RGBA' if alpha else 'RGB'))
        pbr = {'baseColorTexture': {'index': ti}, 'metallicFactor': 0, 'roughnessFactor': 0.85}
        color = mt.get('color')
        if color:
            pbr['baseColorFactor'] = list(color) + [1]
        mat = {'name': f'{p.name}', 'pbrMetallicRoughness': pbr}
        if alpha:
            mat['alphaMode'] = 'MASK'
            mat['alphaCutoff'] = 0.35 if kind == 'hair' else 0.5
            mat['doubleSided'] = True
        g.j['materials'].append(mat)
        # Compact where the core format allows: UVs and weights as normalized integers.
        uv = np.clip(np.round(p.uv * 65535), 0, 65535).astype(np.uint16)
        uv_acc = (lambda: g.accessor(uv, 'VEC2', 5123, normalized=True)) if (np.abs(p.uv - uv / 65535) < 1e-4).all() \
            else (lambda: g.accessor(p.uv.astype(np.float32), 'VEC2', 5126))  # tiling UVs stay float
        wq = np.round(p.weights * 255).astype(np.int32)
        wq[np.arange(len(wq)), np.argmax(wq, 1)] += 255 - wq.sum(1)  # sums stay exactly 255
        attrs = {
            'POSITION': g.accessor(m(p.position).astype(np.float32), 'VEC3', 5126, minmax=True),
            'NORMAL': g.accessor(p.normal.astype(np.float32), 'VEC3', 5126),
            'TEXCOORD_0': uv_acc(),
            'JOINTS_0': g.accessor(p.joints, 'VEC4', 5121),
            'WEIGHTS_0': g.accessor(wq.astype(np.uint8), 'VEC4', 5121, normalized=True),
        }
        idx = p.indices.astype(np.uint16) if len(p.position) < 65536 else p.indices
        prim = {'attributes': attrs, 'indices': g.accessor(idx, 'SCALAR', 5123 if idx.dtype == np.uint16 else 5125, target=34963),
                'material': len(g.j['materials']) - 1}
        # One mesh per piece, each with only the morphs that move it (the blink round the eyes,
        # the years on an adult).
        names = [k for k in MORPHS if k in p.morphs and np.abs(p.morphs[k]).max() > 1e-6]
        mesh = {'name': f'{pid}-{p.name}', 'primitives': [prim]}
        if names:
            prim['targets'] = [{'POSITION': g.accessor((p.morphs[k] * DM).astype(np.float32), 'VEC3', 5126, minmax=True)} for k in names]
            mesh['weights'] = [0] * len(names)
            mesh['extras'] = {'targetNames': names}
        g.j['meshes'].append(mesh)
        nodes.append({'name': f'{pid}-{p.name}', 'mesh': len(g.j['meshes']) - 1, 'skin': 0})
        tris += len(p.indices) // 3
    first = len(JOINTS)
    nodes.append({'name': pid, 'children': [0] + list(range(first, len(nodes)))})
    g.j['scenes'][0]['nodes'] = [len(nodes) - 1]
    os.makedirs(OUT, exist_ok=True)
    g.write(os.path.join(OUT, f'{pid}.glb'))
    out_extra = {}
    if spec.get('old'):
        cat = json.load(open(os.path.join(assets, 'catalog.json')))
        old_skin = spec['skin'].replace('young_', 'old_').rstrip('0123456789')
        sk = next((e for e in cat['skins'] if e['id'] == old_skin), None)
        if sk:
            fname = sk['material']['diffuse']
            g2 = GLB()
            g2.image((fname, 1024), lambda: texture(assets, fname, 1024, 'RGB'))
            out_extra['oldSkin'] = g2.j['images'][0]['uri']
    return {**out_extra, 'joints': joints, 'extra': extra, 'stature': round(stature, 4), 'crown': round(crown, 4), 'triangles': tris}


def main():
    assets = sys.argv[1]
    only = sys.argv[2:]
    targets = Targets([os.path.join(assets, 'targets.pack'), os.path.join(assets, 'web', 'targets', 'expression-units.pack')])
    index_path = os.path.join(OUT, 'people.json')
    index = json.load(open(index_path)) if os.path.exists(index_path) else {}
    for pid, spec in PEOPLE.items():
        if only and pid not in only:
            continue
        info = bake(assets, targets, pid, spec)
        index[pid] = info
        print(pid, info['stature'], 'm', info['triangles'], 'triangles')
    with open(index_path, 'w') as f:
        json.dump(index, f, indent=1, sort_keys=True)


if __name__ == '__main__':
    main()
