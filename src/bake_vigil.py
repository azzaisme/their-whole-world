"""Bake the supplied sleeping baby into a single, tinted bind mesh.

Run python bake_vigil.py path/to/baby.glb from src. This export has one
untextured material. The connected surfaces identify the swaddle, cheeks,
closed lids and curl. The game only needs vigil-infant.json.
"""
from pathlib import Path
import sys, base64, json, hashlib, struct
import numpy as np

source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != '50f88e882e4b4f5eb1a3636fc4aa4e077b97c9fa42aa3cf90d1ed3c9f40c105b':
    raise ValueError('The colour assignments are specific to the original baby.glb')
end = 20 + struct.unpack_from('<I',source,12)[0]
model = json.loads(source[20:end])
def read(index, dtype):
    view = model['bufferViews'][index]
    start = end + 8 + view.get('byteOffset',0)
    return np.frombuffer(source[start:start+view['byteLength']],dtype=dtype).reshape(-1,3)
p, triangles = read(0,'<f4'), read(2,'<u4')
adj = [set() for _ in p]
for tri in triangles:
    for j in tri:
        adj[j].update(tri)
def surface(start):
    todo, seen = [start], set()
    while todo:
        k = todo.pop()
        if k not in seen:
            todo.extend(adj[k]-seen)
            seen.add(k)
    return list(seen)
colors=np.full((len(p),3),[77,41,34],dtype=np.uint8)
colors[surface(0)] = [174,204,191]
colors[surface(102)] = [245,176,129]
colors[surface(627)] = [120,67,43]
colors[surface(3148)] = [120,67,43]
def pack(a):
    return base64.b64encode(a.tobytes()).decode()
Path('vigil-infant.json').write_text(json.dumps(dict(
    positions=pack(np.rint(p*32768).astype('<i2')),
    faces=pack(triangles.astype('<u2')), colors=pack(colors)
),separators=(',',':'))+'\n')
