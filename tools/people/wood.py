"""Rig the carved wooden adults (tools/people/wood/*.glb) to the game's sixteen joints.

    python3 -I tools/people/wood.py [--levels N] [--sheet out.png]

Each source file is one figure from an image-to-3D tool, laid out five times at different
turns, with no rig, UVs or textures. This takes the copy that faces front, welds it, rounds it
off (Loop subdivision, so it reads as smooth carving rather than facets), splits it into the
parts a figure is dressed in (skin, hair, top, bottom, shoes), and skins it to the same joints
as every other person (hips, chest, neck, head; shoulder, elbow, hand, leg, knee, ankle per
side). Weights come from the body's own parts: each arm and leg is found by flooding the
surface from the hand or foot up to a cut at the shoulder or hip, and blended across each
joint over a short band. Each bend has a hidden half-joint (MIDS) the game turns halfway, which
carries the skin both bones share, so shoulders, elbows, hips and knees keep their thickness;
where the carving touches itself (an inner arm on the ribs) the surface is parted and capped.
Check the result with tools/people/jointaudit.py. UVs are a planar projection per facet direction (as the game's
carved pieces are), so the game's wood textures sit on them.

Writes public/models/people/<figure>.glb and that figure's entry in people.json (its joints in
figure units: feet on y = 0, facing +z, the figure's left at +x, one unit tall). Every person in
the game, newborn to grandparent, is one of these two figures: src/characters/people.js gives
each age its proportions and src/look.js (LOOK.people.cast) says who is carved from which.
"""
import json, os, struct, sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'models', 'people')

# The game's sixteen joints (src/characters/people.js), each with its parent.
JOINTS = ['hips', 'chest', 'neck', 'head',
          'shoulder-left', 'elbow-left', 'hand-left', 'shoulder-right', 'elbow-right', 'hand-right',
          'leg-left', 'knee-left', 'ankle-left', 'leg-right', 'knee-right', 'ankle-right']
JI = {n: i for i, n in enumerate(JOINTS)}
PARENT = {'hips': None, 'chest': 'hips', 'neck': 'chest', 'head': 'neck',
          'shoulder-left': 'chest', 'elbow-left': 'shoulder-left', 'hand-left': 'elbow-left',
          'shoulder-right': 'chest', 'elbow-right': 'shoulder-right', 'hand-right': 'elbow-right',
          'leg-left': 'hips', 'knee-left': 'leg-left', 'ankle-left': 'knee-left',
          'leg-right': 'hips', 'knee-right': 'leg-right', 'ankle-right': 'knee-right'}


class GLB:
    def __init__(self):
        self.bin = bytearray()
        self.j = {'asset': {'version': '2.0', 'generator': 'their-whole-world wood.py'},
                  'buffers': [], 'bufferViews': [], 'accessors': [], 'meshes': [], 'nodes': [],
                  'skins': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
                  'scenes': [{'nodes': []}], 'scene': 0}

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




# Half-joints: one hidden bone per bend that the game turns halfway between the two bones it joins
# (src/characters/people.js). The skin both bones share rides it, so a bent elbow, knee, hip or
# shoulder keeps its thickness instead of collapsing as a plain blend of the two bones does.
# Name, the bone it bends from, the bone it moves; the order is the game's (after the 16 joints).
MIDS = [('mid-waist', 'hips', 'chest'), ('mid-neck', 'chest', 'neck'),
        ('mid-shoulder-left', 'chest', 'shoulder-left'), ('mid-elbow-left', 'shoulder-left', 'elbow-left'),
        ('mid-wrist-left', 'elbow-left', 'hand-left'),
        ('mid-shoulder-right', 'chest', 'shoulder-right'), ('mid-elbow-right', 'shoulder-right', 'elbow-right'),
        ('mid-wrist-right', 'elbow-right', 'hand-right'),
        ('mid-hip-left', 'hips', 'leg-left'), ('mid-knee-left', 'leg-left', 'knee-left'),
        ('mid-ankle-left', 'knee-left', 'ankle-left'),
        ('mid-hip-right', 'hips', 'leg-right'), ('mid-knee-right', 'leg-right', 'knee-right'),
        ('mid-ankle-right', 'knee-right', 'ankle-right'), ('mid-head', 'neck', 'head')]
SKIN = JOINTS + [m[0] for m in MIDS]

HERE = os.path.dirname(os.path.abspath(__file__))

# Per figure: the source, which copy faces front, the joint heights (read off a front and side
# view of that copy normalised to one unit tall), and where the cuts between parts fall.
FIGURES = {
    'wood-male': dict(src='wood/wooden-male.glb', copy=1,
                      y=dict(hips=0.33, chest=0.52, neck=0.705, head=0.75, shoulder=0.625, elbow=0.455, wrist=0.355, palm=0.315,
                             leg=0.29, knee=0.155, ankle=0.045, toe=0.02, eye=0.82, crown=1.0),
                      sleeve=0.505, hem=0.335, collar=0.70, shoe=0.06, hairline=0.885, hairBack=0.745, armJoin=0.06, legsJoin=0.03, foldSmooth=(60, 140)),
    'wood-female': dict(src='wood/wooden-female.glb', copy=0,
                        y=dict(hips=0.33, chest=0.52, neck=0.70, head=0.745, shoulder=0.62, elbow=0.455, wrist=0.35, palm=0.31,
                               leg=0.29, knee=0.155, ankle=0.045, toe=0.02, eye=0.82, crown=1.0),
                        sleeve=0.50, hem=0.335, collar=0.69, faceCrease=40, shoe=0.06, hairline=0.87, hairBack=0.73),
}


def load(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    bin_ = b[20 + n + 8:]

    def acc(i):
        a = j['accessors'][i]
        bv = j['bufferViews'][a['bufferView']]
        k = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        out = np.frombuffer(bin_, dtype=dt, count=a['count'] * k, offset=off)
        return out.reshape(-1, k) if k > 1 else out

    p = j['meshes'][0]['primitives'][0]
    return acc(p['attributes']['POSITION']).astype(np.float64), acc(p['indices']).astype(np.int64).reshape(-1, 3)


def weld(V, F, tol=1e-5):
    key = np.round(V / tol).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    F2 = inv[F]
    F2 = F2[(F2[:, 0] != F2[:, 1]) & (F2[:, 1] != F2[:, 2]) & (F2[:, 0] != F2[:, 2])]
    return V[first], F2


def components(n, F):
    par = np.arange(n)

    def find(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    for a, b, c in F:
        ra, rb, rc = find(a), find(b), find(c)
        par[rb] = ra
        par[find(rc)] = ra
    roots = np.array([find(x) for x in range(n)])
    out = {}
    for i, r in enumerate(roots):
        out.setdefault(r, []).append(i)
    return sorted(out.values(), key=lambda c: -len(c))


def extract(V, F, comp):
    """One component and the small pieces inside its bounds (eyes), as its own mesh."""
    keep = np.zeros(len(V), bool)
    keep[comp] = True
    vi = np.nonzero(keep)[0]
    remap = -np.ones(len(V), np.int64)
    remap[vi] = np.arange(len(vi))
    Fk = F[keep[F].all(1)]
    return V[vi], remap[Fk]


def edges_of(F):
    E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1)
    uniq, inv = np.unique(E, axis=0, return_inverse=True)
    return uniq, inv.ravel()


def loop(V, F):
    """One step of Loop subdivision (boundaries and non-manifold edges kept as creases)."""
    nF = len(F)
    E, inv = edges_of(F)
    nE = len(E)
    fe = inv.reshape(3, nF).T  # edge ids of each face: (01, 12, 20)
    opp = np.concatenate([F[:, 2], F[:, 0], F[:, 1]])
    count = np.bincount(inv, minlength=nE)
    osum = np.zeros((nE, 3))
    np.add.at(osum, inv, V[opp])
    mid = (V[E[:, 0]] + V[E[:, 1]])
    inner = count == 2
    ev = mid / 2
    ev[inner] = 3 / 8 * mid[inner] + 1 / 8 * osum[inner]
    # Vertex rule.
    n = len(V)
    bnd_e = ~inner
    nb = np.zeros((n, 3))
    val = np.zeros(n)
    np.add.at(nb, E[:, 0], V[E[:, 1]])
    np.add.at(nb, E[:, 1], V[E[:, 0]])
    np.add.at(val, E[:, 0], 1)
    np.add.at(val, E[:, 1], 1)
    bsum = np.zeros((n, 3))
    bcnt = np.zeros(n)
    be = E[bnd_e]
    np.add.at(bsum, be[:, 0], V[be[:, 1]])
    np.add.at(bsum, be[:, 1], V[be[:, 0]])
    np.add.at(bcnt, be[:, 0], 1)
    np.add.at(bcnt, be[:, 1], 1)
    beta = np.where(val > 3, 3 / (8 * np.maximum(val, 1)), 3 / 16)
    vv = (1 - val[:, None] * beta[:, None]) * V + beta[:, None] * nb
    crease = bcnt == 2
    vv[crease] = 0.75 * V[crease] + 0.125 * bsum[crease]
    corner = (bcnt > 0) & ~crease
    vv[corner] = V[corner]
    NV = np.concatenate([vv, ev])
    a, b, c = F[:, 0], F[:, 1], F[:, 2]
    ab, bc, ca = fe[:, 0] + n, fe[:, 1] + n, fe[:, 2] + n
    NF = np.concatenate([np.stack([a, ab, ca], 1), np.stack([ab, b, bc], 1), np.stack([ca, bc, c], 1), np.stack([ab, bc, ca], 1)])
    return NV, NF


def flood(n, E, seed, allow, cut):
    """Vertices reached from seed over edges that are not cut, staying on allowed vertices."""
    adj = [[] for _ in range(n)]
    for (a, b), c in zip(E, cut):
        if not c and allow[a] and allow[b]:
            adj[a].append(b)
            adj[b].append(a)
    seen = np.zeros(n, bool)
    seen[seed] = True
    stack = [seed]
    while stack:
        v = stack.pop()
        for w in adj[v]:
            if not seen[w]:
                seen[w] = True
                stack.append(w)
    return seen


def front_z(V, F, px, py):
    """The frontmost z of the surface on the line x = px, y = py (a ray cast along z)."""
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    den = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1])
    ok = np.abs(den) > 1e-12
    den = np.where(ok, den, 1)
    u = ((b[:, 1] - c[:, 1]) * (px - c[:, 0]) + (c[:, 0] - b[:, 0]) * (py - c[:, 1])) / den
    v = ((c[:, 1] - a[:, 1]) * (px - c[:, 0]) + (a[:, 0] - c[:, 0]) * (py - c[:, 1])) / den
    w = 1 - u - v
    hit = ok & (u >= 0) & (v >= 0) & (w >= 0)
    return float((u * a[:, 2] + v * b[:, 2] + w * c[:, 2])[hit].max())


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def vertex_normals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


# Carved facets (owner, 13 Dec: "not shade smooth ... that faceted carved look"). The surface stays
# dense and round (its outline never shows a corner); only the shading is cut into facets: small
# patches of the surface, each lit as one flat plane, like the knife cuts on a carved figure. Facet
# size (figure units, about metres on a grown-up) by where it is: fine on the face and hands, a
# little larger on the hair and the body. TILT: each facet's plane is turned up to this many
# degrees off the surface it sits on (seeded), so even a flat back or belly shows its cuts.
FACET = {'face': 0.02, 'hand': 0.013, 'hair': 0.024, 'body': 0.032, 'shoe': 0.024}
TILT = 3
# The share of the trunk under each arm that lifts with it (the armpit).
ARMPIT = 0.8


def facet_patches(V, F, size, seed=1):
    """Each face's facet: a geodesic Voronoi of the surface from seeds about `size` apart (per
    face), grown over the faces and kept from running round a sharp crease. Returns the facet of
    each face and its number of facets."""
    import heapq
    nF = len(F)
    C = V[F].mean(1)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    # Neighbouring faces (across each shared edge) and the step between them.
    E, inv = edges_of(F)
    fid = np.tile(np.arange(nF), 3)
    order = np.argsort(inv, kind='stable')
    si, sf = inv[order], fid[order]
    same = si[1:] == si[:-1]
    a, b = sf[:-1][same], sf[1:][same]
    step = np.linalg.norm(C[a] - C[b], axis=1) * (1 + 6 * (1 - np.clip((fn[a] * fn[b]).sum(1), -1, 1)))
    adj = [[] for _ in range(nF)]
    for x, y, w in zip(a.tolist(), b.tolist(), step.tolist()):
        adj[x].append((y, w))
        adj[y].append((x, w))
    # Seeds: one face per cell of a grid the facet size across (per size), nearest a point
    # jittered inside the cell.
    rng = np.random.default_rng(seed)
    seeds = []
    for s in np.unique(size):
        m = np.nonzero(size == s)[0]
        off = rng.uniform(0, s, 3)
        cell = np.floor((C[m] + off) / s).astype(np.int64)
        h = (cell * np.array([73856093, 19349663, 83492791])).sum(1)
        jit = np.stack([np.modf(np.abs(np.sin(h * (1.3 + k)) * 43758.5453))[0] for k in range(3)], 1) - 0.5
        target = (cell + 0.5 + 0.6 * jit) * s - off
        d = np.linalg.norm(C[m] - target, axis=1)
        _, key = np.unique(cell, axis=0, return_inverse=True)
        key = key.ravel()
        o = np.lexsort((d, key))
        first = np.r_[True, key[o][1:] != key[o][:-1]]
        seeds += m[o[first]].tolist()
    patch = -np.ones(nF, np.int64)
    dist = np.full(nF, np.inf)

    def grow(new):
        heap = []
        for f in new:
            dist[f] = 0
            patch[f] = f
            heap.append((0.0, f))
        heapq.heapify(heap)
        while heap:
            d0, f = heapq.heappop(heap)
            if d0 > dist[f]:
                continue
            for g, w in adj[f]:
                nd = d0 + w
                if nd < dist[g]:
                    dist[g] = nd
                    patch[g] = patch[f]
                    heapq.heappush(heap, (nd, g))
    grow(seeds)
    # Faces left far from any seed (the far side of a thin part, a piece of its own) seed again.
    for _ in range(4):
        far = np.nonzero((patch < 0) | (dist > 0.75 * size))[0]
        if not len(far):
            break
        pick, taken = [], np.zeros(nF, bool)
        for f in far[np.argsort(-np.where(patch[far] < 0, np.inf, dist[far]))]:
            if taken[f]:
                continue
            pick.append(f)
            # Faces near it this round are covered by it.
            near = np.linalg.norm(C[far] - C[f], axis=1) < 0.6 * size[f]
            taken[far[near]] = True
        grow(pick)
    # Even the facets out (Lloyd): each grows again from the face nearest its middle.
    for _ in range(2):
        _, pid = np.unique(patch, return_inverse=True)
        n = int(pid.max()) + 1
        cen = np.zeros((n, 3))
        np.add.at(cen, pid, C)
        cen /= np.bincount(pid, minlength=n)[:, None]
        d = np.linalg.norm(C - cen[pid], axis=1)
        o = np.lexsort((d, pid))
        first = np.r_[True, pid[o][1:] != pid[o][:-1]]
        patch[:] = -1
        dist[:] = np.inf
        grow(o[first].tolist())
    # Straighten the borders: a face most of whose neighbours are in another facet joins it, so
    # facets meet along clean cuts rather than the zigzag of the triangles.
    nb = [[g for g, _ in adj[f]] for f in range(nF)]
    for _ in range(3):
        new = patch.copy()
        for f in range(nF):
            ns = [patch[g] for g in nb[f]]
            if len(ns) >= 2:
                for q in set(ns):
                    if q != patch[f] and ns.count(q) >= 2:
                        new[f] = q
                        break
        patch = new
    _, pid = np.unique(patch, return_inverse=True)
    return pid.ravel(), int(pid.max()) + 1


def facet_normals(V, F, pid, n, seed=1):
    """One normal per facet: the facet's mean surface direction, turned a little (seeded)."""
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])  # area-weighted
    N = np.zeros((n, 3))
    np.add.at(N, pid, fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    rng = np.random.default_rng(seed + 17)
    t = rng.normal(size=(n, 3))
    t -= N * (t * N).sum(1, keepdims=True)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
    ang = np.radians(TILT) * np.sqrt(rng.uniform(0, 1, n))
    N = N + t * np.tan(ang)[:, None]
    return N / np.linalg.norm(N, axis=1, keepdims=True)


def joints_of(V, F, body, Y):
    """Joint centres at the named heights, each in the middle of its part's cross-section."""
    E, _ = edges_of(F)
    x = V[:, 0]

    def mid(keep, yy):
        # Where the surface crosses the plane at this height (low-poly faces span a long way, so
        # vertices near the height are too few): the middle of the crossing points kept.
        a, b = V[E[:, 0]], V[E[:, 1]]
        dy = b[:, 1] - a[:, 1]
        t = (yy - a[:, 1]) / np.where(np.abs(dy) < 1e-12, 1e-12, dy)
        p = (a + t[:, None] * (b - a))[(t >= 0) & (t <= 1) & body[E[:, 0]]]
        q = p[keep(p[:, 0], p[:, 2])]
        return np.array([(q[:, 0].min() + q[:, 0].max()) / 2, yy, (q[:, 2].min() + q[:, 2].max()) / 2])

    J = {}
    for k in ('hips', 'chest', 'neck'):
        J[k] = mid(lambda px, pz: (np.abs(px) < 0.1) & (pz > -0.115), Y[k])
    # The head turns on the top of the neck (a slice there would catch a chin hanging over it).
    J['head'] = np.array([0, Y['head'], J['neck'][2] + 0.01])
    for k in ('hips', 'chest', 'neck', 'head'):
        J[k][0] = 0
    extra = {}
    for side, s in (('left', 1), ('right', -1)):
        out = lambda px, pz, s=s: s * px > 0.15
        J[f'elbow-{side}'] = mid(out, Y['elbow'])
        J[f'hand-{side}'] = mid(out, Y['wrist'])
        extra[f'palm-{side}'] = mid(out, Y['palm']).tolist()
        J[f'shoulder-{side}'] = np.array([s * 0.165, Y['shoulder'], J['chest'][2]])
        half = lambda px, pz, s=s: (s * px > 0.005) & (s * px < 0.15) & (pz > -0.115)
        J[f'leg-{side}'] = mid(half, Y['leg'])
        J[f'knee-{side}'] = mid(half, Y['knee'])
        J[f'ankle-{side}'] = mid(half, Y['ankle'])
        foot = V[(s * x > 0.005) & body & (V[:, 1] < 0.04)]
        extra[f'toe-{side}'] = [float(J[f'ankle-{side}'][0]), Y['toe'], float(foot[:, 2].max() - 0.03)]
        extra[f'eye-{side}'] = [s * 0.05, Y['eye'], front_z(V, F, s * 0.05, Y['eye'])]
    return J, extra


def limbs(P, Nv, J, extra, spec, eye):
    """Which part each point is on (trunk, neck, head, arm-<side>, leg-<side>): the nearest bone
    whose side the point faces (the arms and legs touch the body here and there, so the surface
    cannot simply be cut; a point on the inside of an arm faces away from the trunk)."""
    Y = spec['y']
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    ax = np.abs(x)
    V = P
    def seg(p, a, b, rx, rz=None):
        a, b = np.asarray(a, float), np.asarray(b, float)
        ab = b - a
        t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
        r = p - (a + t[:, None] * ab)
        d = np.sqrt((r[:, 0] / rx) ** 2 + (r[:, 1] / rx) ** 2 + (r[:, 2] / (rz or rx)) ** 2)
        face = (Nv * r).sum(1) / (np.linalg.norm(r, axis=1) + 1e-9)
        return np.where(face > 0.2, d, d + 1.5)

    hc = np.array([0, (Y['eye'] + Y['crown']) / 2 - 0.02, J['head'][2] + 0.01])
    bones = [('trunk', seg(V, [0, Y['leg'] - 0.02, J['hips'][2]], [0, spec['collar'] - 0.03, J['neck'][2]], 0.13, 0.1)),
             ('neck', seg(V, J['neck'] - [0, 0.03, 0], J['head'], 0.05)),
             ('head', seg(V, hc - [0, 0.05, 0], hc + [0, 0.05, 0], 0.14))]
    for side in ('left', 'right'):
        sh, el, wr, pm = J[f'shoulder-{side}'], J[f'elbow-{side}'], J[f'hand-{side}'], np.array(extra[f'palm-{side}'])
        arm = np.minimum.reduce([seg(V, sh, el, 0.05), seg(V, el, wr, 0.04), seg(V, wr, pm + (pm - wr) * 1.5, 0.035)])
        lg, kn, an, to = J[f'leg-{side}'], J[f'knee-{side}'], J[f'ankle-{side}'], np.array(extra[f'toe-{side}'])
        leg = np.minimum.reduce([seg(V, lg, kn, 0.065), seg(V, kn, an, 0.06), seg(V, an, to, 0.05)])
        s = 1 if side == 'left' else -1
        # Each limb stays on its own side, the arms below the collar, the legs below the hem.
        arm = np.where((s * x > 0.1) & (y < spec['collar'] - 0.02), arm, np.inf)
        # (and inside the thigh's own width: the palms resting on the thighs face them, but are hand)
        leg = np.where((s * x > -0.015) & (s * x < 0.16) & (y < spec['hem'] + 0.02), leg, np.inf)
        bones += [(f'arm-{side}', arm), (f'leg-{side}', leg)]
    # Below the hip joint only the crotch seam is the trunk's.
    low = (y < Y['leg']) & (ax > 0.015)
    bones[0] = ('trunk', np.where(low | (ax > 0.17), np.inf, bones[0][1]))
    bones[1] = ('neck', np.where(y < Y['shoulder'], np.inf, bones[1][1]))
    bones[2] = ('head', np.where(y < Y['shoulder'] - 0.08, np.inf, bones[2][1]))
    names = [b[0] for b in bones]
    label = np.array(names, dtype=object)[np.argmin(np.stack([b[1] for b in bones], 1), 1)]
    # Hair behind the neck (a ponytail, a long back) is the head's.
    label[(z < -0.115) & (y > Y['shoulder'] - 0.06)] = 'head'
    label[eye] = 'head'
    # The jaw and ears round the neck turn with the head.
    label[(label == 'neck') & (y > Y['head'] - 0.02) & (np.hypot(x, z - J['neck'][2]) > 0.07)] = 'head'
    label[(label == 'neck') & (y > spec['collar']) & (z > J['neck'][2] + 0.045)] = 'head'  # the chin
    return label


def crease_edges(V, F):
    """Each edge's two faces and the angle between them (180 on a border)."""
    nF = len(F)
    E, inv = edges_of(F)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    fid = np.tile(np.arange(nF), 3)
    order = np.argsort(inv, kind='stable')
    si, sf = inv[order], fid[order]
    first = np.full(len(E), -1)
    second = np.full(len(E), -1)
    starts = np.r_[0, np.nonzero(np.diff(si))[0] + 1]
    first[si[starts]] = sf[starts]
    nxt = starts + 1
    ok = (nxt < len(si)) & (si[np.minimum(nxt, len(si) - 1)] == si[starts])
    second[si[starts[ok]]] = sf[nxt[ok]]
    ang = np.full(len(E), 180.0)
    both = second >= 0
    ang[both] = np.degrees(np.arccos(np.clip((fn[first[both]] * fn[second[both]]).sum(1), -1, 1)))
    return E, first, second, ang, fn


def dress(V, F, eyeV, J, extra, spec):
    """What each face is dressed in (skin, hair, top, bottom, shoes, eyes), with every boundary on
    an edge the model itself carves there (the fringe, the cuffs, the hem, the welt of a shoe),
    so the paint follows the carving rather than a straight cut through the facets."""
    Y = spec['y']
    E, f1, f2, ang, fn = crease_edges(V, F)
    C = V[F].mean(1)
    feye = eyeV[F].all(1)
    lab = limbs(C, fn, J, extra, spec, feye)
    cx, cy, cz = C[:, 0], C[:, 1], C[:, 2]
    em = (V[E[:, 0]] + V[E[:, 1]]) / 2
    crease = ang > 30
    soft = ang > spec.get('faceCrease', 30)
    both = (f2 >= 0)

    def on(edge_ok, parts):
        a = np.isin(lab[f1], parts)
        b = np.isin(lab[np.where(both, f2, f1)], parts)
        return edge_ok & crease & both & a & b

    def line(mask, vals, pct, fallback):
        return float(np.percentile(vals[mask], pct)) if mask.sum() >= 4 else fallback

    part = np.full(len(F), 'top', dtype=object)
    # The shirt's hem and the shoes' welt: rings of edges at about the expected heights.
    hem = line(on(np.abs(em[:, 1] - spec['hem']) < 0.03, ['trunk']), em[:, 1], 50, spec['hem'])
    shoe = line(on((em[:, 1] > 0.03) & (em[:, 1] < 0.1), ['leg-left', 'leg-right']), em[:, 1], 50, spec['shoe'])
    legs = np.isin(lab, ['leg-left', 'leg-right'])
    part[(lab == 'trunk') & (cy < hem)] = 'bottom'
    part[legs] = 'bottom'
    part[legs & (cy < shoe)] = 'shoes'
    # The sleeves end at the lowest edge of the cuff, measured down each arm.
    rims = {}
    for side in ('left', 'right'):
        sh, wr = J[f'shoulder-{side}'], J[f'hand-{side}']
        axis = (wr - sh) / np.linalg.norm(wr - sh)
        d_e = (em - sh) @ axis
        d_f = (C - sh) @ axis
        arm = f'arm-{side}'
        guess = (np.array([0, spec['sleeve'], 0]) - sh) @ axis
        rim = line(on(np.abs(em[:, 1] - spec['sleeve']) < 0.045, [arm]), d_e, 85, guess)
        rims[side] = rim
        part[(lab == arm) & (d_f > rim)] = 'skin'
        # A clean cuff (Phase G2): faces are cut by their centres, so the paint's edge stepped
        # round the arm face by face. Slide the vertices on that edge along the arm onto the cut,
        # so the cuff is one even ring before the figure is subdivided.
        # Faces the limb split gave the body but that lie in the arm's tube beyond the cuff (a
        # tooth of sleeve paint hanging at the back of the cuff) are the arm's skin too.
        radial = np.linalg.norm((C - sh) - np.outer(d_f, axis), axis=1)
        tube = (lab == 'trunk') & (d_f > rim) & (radial < spec.get('cuffTube', 0.045)) & (cy < spec['sleeve'] + 0.02)
        print(f'    {side} cuff: {int(tube.sum())} body faces in the arm beyond the cuff')
        part[tube] = 'skin'
        sleeve_f = np.nonzero(((lab == arm) | (lab == 'trunk')) & (part == 'top'))[0]
        skin_f = np.nonzero(((lab == arm) | tube) & (part == 'skin'))[0]
        ring = np.intersect1d(np.unique(F[sleeve_f]), np.unique(F[skin_f]))
        V[ring] += np.outer(rim - (V[ring] - sh) @ axis, axis)
    # The neck above the collar's top edge.
    collar = line(on((np.abs(em[:, 1] - spec['collar']) < 0.03) & (np.abs(em[:, 0]) < 0.1), ['trunk', 'neck']), em[:, 1], 85, spec['collar'])
    part[np.isin(lab, ['trunk', 'neck']) & (cy > collar)] = 'skin'
    # The head: hair, then the face flooded out from the nose to the carved hairline.
    head = lab == 'head'
    part[head] = 'hair'
    hz = J['head'][2]
    radial = np.hypot(cx, cz - J['neck'][2])
    allowed = (head | (lab == 'neck')) & ~feye & (cy > collar - 0.01) & (cy < spec['hairline'] + 0.05) & \
        ((cz > hz - 0.03) | ((cz > hz - 0.08) & (cy < Y['eye'] - 0.03)) | ((radial < 0.075) & (cy < Y['head'] + 0.03)))
    cand = np.nonzero(allowed & (np.abs(cx) < 0.04) & (np.abs(cy - Y['eye'] + 0.05) < 0.03))[0]  # the cheeks, below any fringe
    seed = cand[np.argmax(cz[cand])]
    adj = [[] for _ in range(len(F))]
    for e in np.nonzero(both & ~soft)[0]:
        a, b = f1[e], f2[e]
        if allowed[a] and allowed[b]:
            adj[a].append(b)
            adj[b].append(a)
    face = np.zeros(len(F), bool)
    face[seed] = True
    stack = [seed]
    while stack:
        f = stack.pop()
        for g in adj[f]:
            if not face[g]:
                face[g] = True
                stack.append(g)
    part[face] = 'skin'
    part[(lab == 'neck') & (cy > collar)] = 'skin'
    # Under the jaw (facing down, in front of the hair at the back) and the neck under the hair.
    part[head & ~feye & (fn[:, 1] < -0.5) & (cy < Y['eye'] - 0.03) & (cz > hz - 0.08)] = 'skin'
    part[(head | (lab == 'neck')) & ~feye & (cy < Y['head'] + 0.01) & (radial < 0.08) & (cy > collar)] = 'skin'
    part[feye] = 'skin'  # the loose pieces: the insides of the ears
    print(f'    hem {hem:.3f} shoe {shoe:.3f} collar {collar:.3f} cuffs {rims["left"]:.3f}/{rims["right"]:.3f} face {int(face.sum())} faces')
    return part


def build(name, spec, levels):
    V0, F0 = load(os.path.join(HERE, spec['src']))
    V0, F0 = weld(V0, F0)
    comps = components(len(V0), F0)
    big = [c for c in comps if len(c) > 300]
    comp = big[spec['copy']]
    mn, mx = V0[comp].min(0), V0[comp].max(0)
    keep = list(comp)
    eyes_idx = []
    for c in comps:
        if len(c) <= 300:
            cc = V0[c].mean(0)
            # Loose pieces inside the figure's bounds are kept (the insides of the ears); those on
            # the head ride it rigidly.
            inside = (cc > mn).all() and (cc < mx).all()
            if inside:
                keep += c
                if (cc[1] - mn[1]) / (mx[1] - mn[1]) > 0.7:
                    eyes_idx += c
    V, F = extract(V0, F0, np.array(keep))
    eyeV = np.isin(np.sort(keep), np.array(eyes_idx)) if eyes_idx else np.zeros(len(keep), bool)
    # One unit tall, feet on the floor, centred.
    Y = spec['y']
    V = (V - [0, mn[1], 0]) / (mx[1] - mn[1])
    V[:, 0] -= (V[:, 0].min() + V[:, 0].max()) / 2
    torso = V[(V[:, 1] > Y['hips'] + 0.04) & (V[:, 1] < Y['chest'] + 0.08) & ~eyeV]
    tx = torso[np.abs(torso[:, 0]) < 0.12]
    V[:, 2] -= (tx[:, 2].min() + tx[:, 2].max()) / 2
    # Faces front (+z): the toes are ahead of the heels.
    if V[V[:, 1] < 0.03][:, 2].mean() < 0:
        V[:, [0, 2]] *= -1
    J, extra = joints_of(V, F, ~eyeV, Y)
    # A copy turned a little on its feet is turned back to face straight ahead: the turn read
    # from the hands, elbows and hips, left against right.
    pairs = [('hand-left', 'hand-right'), ('elbow-left', 'elbow-right'), ('leg-left', 'leg-right')]
    yaw = float(np.mean([np.arctan2(J[l][2] - J[r][2], J[l][0] - J[r][0]) for l, r in pairs]))
    if abs(yaw) > np.radians(2):
        c, sn = np.cos(yaw), np.sin(yaw)
        V[:, [0, 2]] = np.stack([c * V[:, 0] + sn * V[:, 2], -sn * V[:, 0] + c * V[:, 2]], 1)
        J, extra = joints_of(V, F, ~eyeV, Y)
        V[:, 0] -= (J['hand-left'][0] + J['hand-right'][0]) / 2
        J, extra = joints_of(V, F, ~eyeV, Y)
        print(f'  {name}: turned {np.degrees(yaw):.1f} degrees to face front')
    # Dressed on the model's own faces, then rounded off: each face's four children keep its part.
    fpart = dress(V, F, eyeV, J, extra, spec)
    for _ in range(levels):
        n0 = len(V)
        V, F = loop(V, F)
        fpart = np.tile(fpart, 4)
        eyeV = np.concatenate([eyeV, np.zeros(len(V) - n0, bool)])
    eye_mask = np.zeros(len(V), bool)
    eye_mask[np.unique(F[fpart == 'eyes'])] = True
    n = len(V)
    E, _ = edges_of(F)
    x, y, z = V[:, 0], V[:, 1], V[:, 2]
    body = ~eye_mask
    Nv = vertex_normals(V, F)
    J, extra = joints_of(V, F, body, Y)
    # The front of the belly, for the bump the chapters grow there.
    extra['front'] = [[round(float(yy), 3), round(front_z(V, F, 0.0, yy), 4)] for yy in np.arange(spec['hem'], Y['shoulder'], 0.02)]

    label = limbs(V, Nv, J, extra, spec, eye_mask)
    names = ['trunk', 'neck', 'head', 'arm-left', 'leg-left', 'arm-right', 'leg-right']
    arms = {sd: label == f'arm-{sd}' for sd in ('left', 'right')}
    legs = {sd: label == f'leg-{sd}' for sd in ('left', 'right')}
    headm = label == 'head'
    if os.environ.get('WOOD_DEBUG'):
        return dict(V=V, F=F, arms=arms, legs=legs, head=headm, J=J, fpart=fpart)
    print(f'  {name}: {n} vertices, {len(F)} triangles; parts', {k: int((label == k).sum()) for k in names})

    # ---- Weights ------------------------------------------------------------------------------
    W = np.zeros((n, len(JOINTS)))
    yy = y
    trunk = (label == 'trunk') | (label == 'neck')
    w_chest = smoothstep(Y['hips'] + 0.02, Y['chest'] - 0.02, yy)
    w_neck = smoothstep(spec['collar'] - 0.04, spec['collar'] + 0.025, yy)
    w_head = smoothstep(Y['head'] - 0.03, Y['head'] + 0.03, yy)
    W[trunk, JI['hips']] = (1 - w_chest)[trunk]
    W[trunk, JI['chest']] = (w_chest * (1 - w_neck))[trunk]
    W[trunk, JI['neck']] = (w_neck * (1 - w_head))[trunk]
    W[trunk, JI['head']] = (w_neck * w_head)[trunk]
    W[headm, JI['head']] = 1
    for side, s in (('left', 1), ('right', -1)):
        sh, el, wr = J[f'shoulder-{side}'], J[f'elbow-{side}'], J[f'hand-{side}']
        a = arms[side]
        d_sh = (V - sh) @ ((el - sh) / np.linalg.norm(el - sh))  # down the upper arm from the shoulder
        d_up = (V - el) @ ((sh - el) / np.linalg.norm(sh - el))  # >0 above the elbow
        d_lo = (V - wr) @ ((el - wr) / np.linalg.norm(el - wr))  # >0 above the wrist
        w_el = 1 - smoothstep(-0.025, 0.025, d_up)
        w_hand = 1 - smoothstep(-0.012, 0.015, d_lo)
        w_tr = 0.5 * (1 - smoothstep(-0.02, 0.08, d_sh))
        W[a, JI['chest']] = w_tr[a]
        W[a, JI[f'shoulder-{side}']] = ((1 - w_tr) * (1 - w_el))[a]
        W[a, JI[f'elbow-{side}']] = ((1 - w_tr) * w_el * (1 - w_hand))[a]
        W[a, JI[f'hand-{side}']] = ((1 - w_tr) * w_el * w_hand)[a]
        # The trunk's shoulder cap turns partly with the arm.
        cap = trunk & (s * x > 0) & ~(w_neck > 0.5)
        share = (ARMPIT * smoothstep(0.06, 0.15, s * x) * (1 - smoothstep(-0.02, 0.09, d_sh)) * smoothstep(Y['elbow'] - 0.03, Y['shoulder'] - 0.04, yy))
        W[cap] *= (1 - share[cap])[:, None]
        W[cap, JI[f'shoulder-{side}']] += share[cap]
        lgm = legs[side]
        kn, an = J[f'knee-{side}'], J[f'ankle-{side}']
        w_knee = 1 - smoothstep(kn[1] - 0.025, kn[1] + 0.025, yy)
        w_ank = 1 - smoothstep(an[1] - 0.012, an[1] + 0.02, yy)
        w_hip = smoothstep(Y['leg'] - 0.05, Y['hips'] + 0.04, yy) * (1 - smoothstep(0.0, 0.05, s * x) * 0.5)
        W[lgm, JI['hips']] = w_hip[lgm]
        W[lgm, JI[f'leg-{side}']] = ((1 - w_hip) * (1 - w_knee))[lgm]
        W[lgm, JI[f'knee-{side}']] = ((1 - w_hip) * w_knee * (1 - w_ank))[lgm]
        W[lgm, JI[f'ankle-{side}']] = ((1 - w_hip) * w_knee * w_ank)[lgm]
        # The seat below the hip joint goes with the thigh on its side.
        seat = trunk & (s * x > 0)
        share = (1 - smoothstep(Y['leg'] - 0.05, Y['hips'] + 0.04, yy)) * smoothstep(-0.035, 0.06, s * x)
        W[seat] *= (1 - share[seat])[:, None]
        W[seat, JI[f'leg-{side}']] += share[seat]
    W[eye_mask] = 0
    W[eye_mask, JI['head']] = 1
    # Smooth the seams where parts meet: averaging over the surface (the eyes and hair stay rigid),
    # but only across the joints themselves. The carving fuses the hands to the thighs and the
    # inner arms to the ribs; weight that crossed there would leave a sliver of hand behind on the
    # leg when the arm lifts, drawn out into a spike.
    grp = np.array([{'trunk': 'body', 'neck': 'body', 'head': 'body'}.get(l, l) for l in label]).astype(str)

    def joined(i, j):
        """Whether the surface between points i and j is one piece in play (not a carved contact)."""
        ga, gb = grp[i], grp[j]
        ylo, yhi = np.minimum(yy[i], yy[j]), np.maximum(yy[i], yy[j])
        arm_e = ((ga == 'body') & np.char.startswith(gb, 'arm')) | ((gb == 'body') & np.char.startswith(ga, 'arm'))
        leg_e = ((ga == 'body') & np.char.startswith(gb, 'leg')) | ((gb == 'body') & np.char.startswith(ga, 'leg'))
        legs_e = np.char.startswith(ga, 'leg') & np.char.startswith(gb, 'leg') & (ga != gb)
        return ((ga == gb) | (arm_e & (ylo > Y['shoulder'] - spec.get('armJoin', 0.16)) & (label[i] != 'head') & (label[j] != 'head'))
                | (leg_e & (yhi < Y['hips'] + 0.04)) | (legs_e & (ylo > Y['leg'] - spec.get('legsJoin', 0.05))))

    ok = joined(E[:, 0], E[:, 1])
    cut = {}
    for a_, b_ in zip(grp[E[~ok, 0]], grp[E[~ok, 1]]):
        k_ = '/'.join(sorted((a_, b_)))
        cut[k_] = cut.get(k_, 0) + 1
    print('    carved contacts cut', cut)
    E = E[ok]
    adjw = np.zeros((n, len(JOINTS)))
    cnt = np.zeros(n)
    free = ~eye_mask & ~(headm & (yy > Y['head'] + 0.03))
    for _ in range(10 * 4 ** (levels - 1)):
        adjw[:] = 0
        cnt[:] = 0
        np.add.at(adjw, E[:, 0], W[E[:, 1]])
        np.add.at(adjw, E[:, 1], W[E[:, 0]])
        np.add.at(cnt, E[:, 0], 1)
        np.add.at(cnt, E[:, 1], 1)
        Ws = 0.5 * W + 0.5 * adjw / np.maximum(cnt, 1)[:, None]
        W[free] = Ws[free]
    # Where the carving folds over itself (the collar over the neck, the hair over the nape) the
    # skin on either side of the fold is a hair's breadth apart: smooth longer there, so both sides
    # turn together and the fold never tears open when the head moves. Per figure (foldSmooth,
    # iterations at the collar, at the nape): the male carving's collar and hair fold over; the female's do not need it.
    radial = np.hypot(x, z - J['neck'][2])
    collar_fold = free & (radial < 0.13) & (np.abs(yy - spec['collar']) < 0.05)
    nape_fold = free & (radial < 0.13) & (yy > Y['head'] - 0.05) & (yy < Y['head'] + 0.06) & (z < J['neck'][2] + 0.02)
    n_collar, n_nape = spec.get('foldSmooth', (0, 0))
    for it in range(max(n_collar, n_nape)):
        fold = (collar_fold if it < n_collar else False) | (nape_fold if it < n_nape else False)
        adjw[:] = 0
        cnt[:] = 0
        np.add.at(adjw, E[:, 0], W[E[:, 1]])
        np.add.at(adjw, E[:, 1], W[E[:, 0]])
        np.add.at(cnt, E[:, 0], 1)
        np.add.at(cnt, E[:, 1], 1)
        Ws = 0.5 * W + 0.5 * adjw / np.maximum(cnt, 1)[:, None]
        W[fold] = Ws[fold]
    # Smoothing also carries a little of each limb's upper bone down past the next joint (the
    # forearm and shin are short), which bows the forearm when only the elbow bends: fade it out.
    for side in ('left', 'right'):
        sh, el, wr = J[f'shoulder-{side}'], J[f'elbow-{side}'], J[f'hand-{side}']
        below_el = (V - el) @ ((sh - el) / np.linalg.norm(sh - el))  # >0 above the elbow
        below_wr = (V - wr) @ ((el - wr) / np.linalg.norm(el - wr))  # >0 above the wrist
        a = arms[side]
        W[a, JI[f'shoulder-{side}']] *= smoothstep(-0.06, -0.02, below_el[a])
        W[a, JI['chest']] *= smoothstep(-0.06, -0.02, below_el[a])
        W[a, JI[f'elbow-{side}']] *= smoothstep(-0.05, -0.015, below_wr[a])
        kn, an = J[f'knee-{side}'], J[f'ankle-{side}']
        lg = legs[side]
        W[lg, JI[f'leg-{side}']] *= smoothstep(kn[1] - 0.07, kn[1] - 0.03, yy[lg])
        W[lg, JI['hips']] *= smoothstep(kn[1] - 0.07, kn[1] - 0.03, yy[lg])
        W[lg, JI[f'knee-{side}']] *= smoothstep(an[1] - 0.04, an[1] - 0.01, yy[lg])
    W /= W.sum(1, keepdims=True)
    # What two bones share goes to the half-joint between them: a point split evenly rides it
    # alone, one split 3 to 1 is half on it and half on the nearer bone.
    W = np.concatenate([W, np.zeros((n, len(MIDS)))], 1)
    for i, (_, a, b) in enumerate(MIDS):
        m = np.minimum(W[:, JI[a]], W[:, JI[b]])
        W[:, JI[a]] -= m
        W[:, JI[b]] -= m
        W[:, len(JOINTS) + i] += 2 * m

    V, F, W, fpart, added = part_contacts(V, F, W, fpart, grp, joined)
    pad = np.zeros(added, bool)
    arms = {k_: np.r_[v_, pad] for k_, v_ in arms.items()}
    legs = {k_: np.r_[v_, pad] for k_, v_ in legs.items()}
    headm = np.r_[headm, pad]
    return dict(V=V, F=F, W=W, J=J, extra=extra, fpart=fpart, arms=arms, legs=legs, head=headm)


def part_contacts(V, F, W, fpart, grp, joined):
    """Take away the faces that join parts only where the carving touches (a hand on a thigh, an
    inner arm on the ribs) and close each side's opening with a fan, so the parts come apart
    whole when the figure moves instead of drawing out a web of skin."""
    bridge = ~(joined(F[:, 0], F[:, 1]) & joined(F[:, 1], F[:, 2]) & joined(F[:, 2], F[:, 0]))
    keepF, keepP = F[~bridge], fpart[~bridge]
    cutV = set(F[bridge].ravel().tolist())
    # Open edges, each in the direction its face runs; the cap runs the other way.
    he = np.concatenate([keepF[:, [0, 1]], keepF[:, [1, 2]], keepF[:, [2, 0]]])
    hp = np.concatenate([keepP, keepP, keepP])
    key = {(a, b) for a, b in he.tolist()}
    open_ = [(a, b, p) for (a, b), p in zip(he.tolist(), hp) if (b, a) not in key]
    nxt = {}
    for a, b, p in open_:
        nxt.setdefault(a, []).append((b, p))
    newV, newW, newF, newP = [], [], [], []
    seen = set()
    n = len(V)
    loops = 0
    for a0, b0, _ in open_:
        if (a0, b0) in seen:
            continue
        loop, a = [], a0
        b, p = b0, None
        while (a, b) not in seen:
            seen.add((a, b))
            p = next(pp for bb, pp in nxt[a] if bb == b)
            loop.append((a, p))
            if b not in nxt:
                break
            a, b = b, next((bb for bb, _ in nxt[b] if (b, bb) not in seen), nxt[b][0][0])
        # Only the openings the cut made (the carving's own open edges stay as they are).
        if len(loop) < 3 or not any(v in cutV for v, _ in loop):
            continue
        # A loop that held a bridge runs along both parts: cap each part's run on its own.
        g = [grp[v] for v, _ in loop]
        k = next((i for i in range(len(loop)) if g[i] != g[i - 1]), 0)
        loop, g = loop[k:] + loop[:k], g[k:] + g[:k]
        runs, cur = [], [loop[0]]
        for i in range(1, len(loop)):
            if g[i] == g[i - 1]:
                cur.append(loop[i])
            else:
                runs.append(cur)
                cur = [loop[i]]
        runs.append(cur)
        for run in runs:
            if len(run) < 3:
                continue
            vs = [v for v, _ in run]
            c = n + len(newV)
            newV.append(V[vs].mean(0))
            newW.append(W[vs].mean(0))
            loops += 1
            for i in range(len(vs) - 1 + (len(runs) == 1)):
                a, b = vs[i], vs[(i + 1) % len(vs)]
                newF.append([b, a, c])
                newP.append(run[i][1])
    print(f'    {int(bridge.sum())} contact faces taken away, {loops} openings closed')
    if not newV:
        return V, keepF, W, keepP, 0
    return (np.r_[V, np.array(newV)], np.r_[keepF, np.array(newF)], np.r_[W, np.array(newW)],
            np.r_[keepP, np.array(newP)], len(newV))


# Hair styles carved from each figure's own hair, so the two women and the two men differ in
# silhouette (owner: every person recognisable): the woman's long gathered hair cut to a bob; the
# man's crop with a quiff at the front of the crown (tuft), or worked all over into round curls.
HAIR = {'wood-female': ['bob'], 'wood-male': ['tuft', 'curls']}
# The skull the hair sits on (figure units): centre and radii, per figure.
SKULL = {'wood-female': ((0.0, 0.84, 0.005), (0.152, 0.158, 0.152)), 'wood-male': ((0.0, 0.84, 0.01), (0.152, 0.158, 0.152))}


def subdivide(V, F, W):
    """Split every triangle in four at its edge midpoints (shared midpoints), weights averaged."""
    E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1)
    uE, inv = np.unique(E, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    mid = len(V) + np.arange(len(uE))
    V2 = np.r_[V, (V[uE[:, 0]] + V[uE[:, 1]]) / 2]
    W2 = np.r_[W, (W[uE[:, 0]] + W[uE[:, 1]]) / 2]
    n = len(F)
    a, b, c = F[:, 0], F[:, 1], F[:, 2]
    ab, bc, ca = mid[inv[:n]], mid[inv[n:2 * n]], mid[inv[2 * n:]]
    F2 = np.concatenate([np.stack([a, ab, ca], 1), np.stack([ab, b, bc], 1), np.stack([ca, bc, c], 1), np.stack([ab, bc, ca], 1)])
    return V2, F2, W2


def hair_variant(V, Fh, W, style, J):
    """A hair part of a new style, from the figure's hair faces: (vertices, faces, weights)."""
    name = 'wood-female' if style == 'bob' else 'wood-male'
    used = np.unique(Fh)
    remap = -np.ones(len(V), int)
    remap[used] = np.arange(len(used))
    Vh, Fs, Wh = V[used].copy(), remap[Fh], W[used].copy()
    # The figure is dense enough for a bob or a quiff; curls get finer still for their bumps.
    if style == 'curls':
        Vh, Fs, Wh = subdivide(Vh, Fs, Wh)
    c, rad = (np.array(v) for v in SKULL[name])
    rel = Vh - c
    e = np.sqrt(((rel / rad) ** 2).sum(1))
    y = Vh[:, 1]
    if style == 'bob':
        # A rounded bob: everything past a shell a little outside the skull is drawn in to it, the
        # shell flaring a touch toward the jaw; hair below the jaw line turns up into the hem.
        hem = 0.705
        yy = np.where(y < hem, hem + (hem - y) * 0.12, y)
        rel[:, 1] = yy - c[1]
        e = np.sqrt(((rel / rad) ** 2).sum(1))
        flare = 1.13 + 0.07 * smoothstep(0.86, 0.72, yy)
        # Only behind and beside the face: the fringe and the hair framing the face stay as carved.
        behind = smoothstep(0.06, -0.04, Vh[:, 2]) * 1.0
        k = np.where(e > flare, flare / e, 1.0)
        k = 1 + (k - 1) * np.maximum(behind, (y < hem).astype(float))
        Vh = c + rel * k[:, None]
        # The hem rolls under a little, as a cut bob does.
        low = smoothstep(0.75, 0.705, Vh[:, 1])
        Vh[:, 0] *= 1 - 0.05 * low
        Vh[:, 2] = c[2] + (Vh[:, 2] - c[2]) * (1 - 0.05 * low)
    elif style == 'tuft':
        # A quiff: the hair at the front of the crown lifts and sweeps forward and a little across.
        q = np.array([0.025, 0.965, 0.07])
        g = np.exp(-(((Vh - q) / np.array([0.075, 0.06, 0.07])) ** 2).sum(1))
        out = smoothstep(0.93, 1.0, e)  # eased in, so the lift never steps
        Vh = Vh + (g * out)[:, None] * np.array([0.012, 0.04, 0.03])
    elif style == 'curls':
        # Round curls all over the crop: soft bumps on a scatter of points over the hair, each
        # pushing the surface out along its normal.
        Nn = vertex_normals(Vh, Fs)
        rng = np.random.default_rng(7)
        k = 140
        pts = []
        while len(pts) < k:
            d = rng.normal(size=3)
            d /= np.linalg.norm(d)
            p = c + d * rad * 1.05
            if p[1] > 0.74 and not (p[2] > 0.06 and p[1] < 0.9):
                pts.append(p)
        pts = np.array(pts)
        d2 = ((Vh[:, None, :] - pts[None, :, :]) ** 2).sum(2)
        bump = np.exp(-d2 / (0.022 ** 2)).max(1)
        top = smoothstep(0.76, 0.8, Vh[:, 1])
        Vh = Vh + Nn * (0.016 * bump * top)[:, None] + Nn * (0.006 * top)[:, None]
    return Vh, Fs, Wh


def older_face(V, fp, F, name, J):
    """The face, older: below the eyes the cheeks and jaw fill out and settle a little (a softer
    jaw line, a fuller lower face) and the chin softens back; the brow is untouched."""
    c, rad = (np.array(v) for v in SKULL[name])
    on = np.zeros(len(V), bool)
    on[np.unique(F[fp == 'face'])] = True
    Vo = V.copy()
    y, x, z = V[:, 1], V[:, 0], V[:, 2]
    band = np.exp(-((y - 0.745) / 0.04) ** 2) * on  # the jaw line
    lower = smoothstep(0.81, 0.73, y) * smoothstep(0.66, 0.7, y) * on  # cheeks to chin
    Vo[:, 0] = x * (1 + 0.07 * band + 0.02 * lower)
    Vo[:, 1] = y - 0.008 * lower
    front = smoothstep(0.0, 0.1, z - c[2])
    Vo[:, 2] = z - 0.012 * band * front * smoothstep(0.03, 0.0, np.abs(x)) + 0.006 * lower * (1 - front)
    return Vo


def write(name, r):
    V, F, W, J = r['V'], r['F'], r['W'], r['J']
    g = GLB()
    nodes = g.j['nodes']
    for jn in JOINTS:
        par = PARENT[jn]
        t = np.array(J[jn]) - (np.array(J[par]) if par else 0)
        nodes.append({'name': jn, 'translation': t.tolist(), 'children': []})
    for jn in JOINTS:
        if PARENT[jn]:
            nodes[JI[PARENT[jn]]]['children'].append(JI[jn])
    for mn, a, b in MIDS:
        nodes[JI[a]]['children'].append(len(nodes))
        nodes.append({'name': mn, 'translation': (np.array(J[b]) - np.array(J[a])).tolist()})
    for nd in nodes:
        if not nd.get('children', 1):
            del nd['children']
    ibm = np.zeros((len(SKIN), 16), np.float32)
    for i, jn in enumerate(SKIN):
        mtx = np.eye(4, dtype=np.float32)
        mtx[3, :3] = -np.array(J[jn if i < len(JOINTS) else MIDS[i - len(JOINTS)][2]])
        ibm[i] = mtx.reshape(-1)
    g.j['skins'].append({'joints': list(range(len(SKIN))), 'skeleton': 0, 'inverseBindMatrices': g.accessor(ibm, 'MAT4', 5126, target=None)})
    # A face's part is the part most of its corners are in.
    fp = r['fpart'].copy()
    tris = 0
    head = r['head']
    fcen_head = head[F].sum(1) >= 2
    C = V[F].mean(1)
    # The face (skin on the head): its own facets, and an older face as a morph of it.
    face = (fp == 'skin') & fcen_head & (C[:, 1] > r['J']['neck'][1] - 0.02)
    fp[face] = 'face'
    Vo = older_face(V, fp, F, name, J)
    # Facet sizes by where each face is (FACET): the hands past the wrist, the face, the hair.
    size = np.full(len(F), FACET['body'])
    for side in ('left', 'right'):
        el, wr = np.array(J[f'elbow-{side}']), np.array(J[f'hand-{side}'])
        ax = (wr - el) / np.linalg.norm(wr - el)
        hand = (r['arms'][side][F].sum(1) >= 2) & ((C - wr) @ ax > -0.012)
        size[hand] = FACET['hand']
    size[fp == 'face'] = FACET['face']
    size[fp == 'hair'] = FACET['hair']
    size[fp == 'shoes'] = FACET['shoe']
    pid, npatch = facet_patches(V, F, size, seed=3)
    Nf = facet_normals(V, F, pid, npatch, seed=3)
    Nfo = facet_normals(Vo, F, pid, npatch, seed=3)
    print(f'    {npatch} facets on {len(F)} triangles')
    fp[fp == 'face'] = 'skin'
    parts = [(pn, V, F[fp == pn], pid[fp == pn], Nf, W, None) for pn in ['skin', 'hair', 'top', 'bottom', 'shoes']]
    # The skin carries the older face as a morph (one draw however old): positions and facet
    # normals of the face grown old (older_face), weight 1 in old age (woodperson.js).
    parts[0] = parts[0][:6] + ((Vo, Nfo),)
    # Hair variants carved from this figure's own hair (HAIR): written as extra parts named
    # hair-<style>; the game shows one hair part per person. Each gets its own facets.
    for style in HAIR.get(name, []):
        Vh, Fh, Wh = hair_variant(V, F[fp == 'hair'], W, style, J)
        hp, hn = facet_patches(Vh, Fh, np.full(len(Fh), FACET['hair']), seed=5)
        parts.append((f'hair-{style}', Vh, Fh, hp, facet_normals(Vh, Fh, hp, hn, seed=5), Wh, None))
    for pn, V, Fs, ps, Np, W, old in parts:
        if not len(Fs):
            continue
        # One vertex per corner and facet: every facet is lit as one plane. Corners split between
        # facets keep one position and one set of weights, so a bend never opens a seam. UVs are
        # planar on the plane each facet most nearly faces (as the game's carved pieces).
        key = Fs.astype(np.int64) * len(Np) + ps[:, None]
        uk, inv = np.unique(key.ravel(), return_inverse=True)
        src = uk // len(Np)
        fpid = uk % len(Np)
        P = V[src]
        Nn = Np[fpid]
        ax = np.argmax(np.abs(Nn), 1)
        # Grain runs up the figure (v along y) wherever the facet allows it.
        uaxis = np.where(ax == 0, 2, 0)
        vaxis = np.where(ax == 1, 2, 1)
        # About one repeat of the game's fine wood every 0.6 m on a 1.56 m figure (as carved figures).
        UV = np.stack([P[np.arange(len(P)), uaxis], P[np.arange(len(P)), vaxis]], 1) * 2.6
        # Tangent: the u axis laid onto the facet.
        eu = np.zeros_like(P)
        eu[np.arange(len(P)), uaxis] = 1
        T = eu - Nn * (Nn * eu).sum(1, keepdims=True)
        T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
        ev = np.zeros_like(P)
        ev[np.arange(len(P)), vaxis] = 1
        wsign = np.sign((np.cross(Nn, T) * ev).sum(1))
        wsign[wsign == 0] = 1
        T4 = np.concatenate([T, wsign[:, None]], 1)
        Wp = W[src]
        order = np.argsort(-Wp, 1)[:, :4]
        wj = np.take_along_axis(Wp, order, 1)
        wj /= wj.sum(1, keepdims=True)
        wq = np.round(wj * 255).astype(np.int32)
        wq[np.arange(len(wq)), np.argmax(wq, 1)] += 255 - wq.sum(1)
        idx = inv.reshape(-1, 3)
        idx = idx.astype(np.uint16) if len(P) < 65536 else idx.astype(np.uint32)
        attrs = {
            'POSITION': g.accessor(P.astype(np.float32), 'VEC3', 5126, minmax=True),
            'NORMAL': g.accessor(Nn.astype(np.float32), 'VEC3', 5126),
            'TANGENT': g.accessor(T4.astype(np.float32), 'VEC4', 5126),
            'TEXCOORD_0': g.accessor(UV.astype(np.float32), 'VEC2', 5126),
            'JOINTS_0': g.accessor(order.astype(np.uint8), 'VEC4', 5121),
            'WEIGHTS_0': g.accessor(wq.astype(np.uint8), 'VEC4', 5121, normalized=True),
        }
        g.j['materials'].append({'name': pn, 'pbrMetallicRoughness': {'baseColorFactor': [0.8, 0.6, 0.4, 1], 'metallicFactor': 0, 'roughnessFactor': 0.6}})
        prim = {'attributes': attrs, 'indices': g.accessor(idx.ravel(), 'SCALAR', 5123 if idx.dtype == np.uint16 else 5125, target=34963),
                'material': len(g.j['materials']) - 1}
        mesh = {'name': f'{name}-{pn}', 'primitives': [prim]}
        if old is not None:
            Vo_, No_ = old
            dP = (Vo_[src] - P).astype(np.float32)
            dN = (No_[fpid] - Nn).astype(np.float32)
            prim['targets'] = [{'POSITION': g.accessor(dP, 'VEC3', 5126, minmax=True), 'NORMAL': g.accessor(dN, 'VEC3', 5126)}]
            mesh['weights'] = [0]
            mesh['extras'] = {'targetNames': ['old']}
        g.j['meshes'].append(mesh)
        nodes.append({'name': f'{name}-{pn}', 'mesh': len(g.j['meshes']) - 1, 'skin': 0})
        tris += len(Fs)
        print(f'    {pn}: {len(Fs)} triangles, {len(P)} vertices')
    first = len(SKIN)
    nodes.append({'name': name, 'children': [0] + list(range(first, len(nodes)))})
    g.j['scenes'][0]['nodes'] = [len(nodes) - 1]
    g.write(os.path.join(OUT, f'{name}.glb'))
    joints = {k: np.round(v, 5).tolist() for k, v in J.items()}
    extra = {k: (v if k == 'front' else np.round(v, 5).tolist()) for k, v in r['extra'].items()}
    return {'kind': 'wood', 'file': f'{name}.glb', 'body': name.split('-')[1], 'joints': joints, 'extra': extra, 'stature': 1.0, 'crown': 1.0, 'triangles': int(tris)}


def main():
    args = sys.argv[1:]
    levels = int(args[args.index('--levels') + 1]) if '--levels' in args else 2
    global OUT
    if '--out' in args:  # write somewhere else (to audit a change first: jointaudit.py --dir)
        OUT = os.path.abspath(args[args.index('--out') + 1])
        os.makedirs(OUT, exist_ok=True)
    index_path = os.path.join(OUT, 'people.json')
    index = json.load(open(index_path)) if os.path.exists(index_path) else {}
    results = {}
    for name, spec in FIGURES.items():
        r = build(name, spec, levels)
        results[name] = r
        index[name] = write(name, r)
        print(name, index[name]['triangles'], 'triangles')
    with open(index_path, 'w') as f:
        json.dump(index, f, indent=1, sort_keys=True)
    if '--dump' in args:
        out = args[args.index('--dump') + 1]
        np.savez(out, **{f'{k}_{f}': v for k, r in results.items() for f, v in
                         (('V', r['V']), ('F', r['F']), ('W', r['W']), ('fpart', r['fpart'].astype(str)),
                          ('arms', r['arms']['left'] | r['arms']['right']), ('legs', r['legs']['left'] | r['legs']['right']), ('head', r['head']))})


if __name__ == '__main__':
    main()
