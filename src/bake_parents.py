"""Optional rebuild of parents.json from the seven original Tripo GLBs.

Pass the original exports in order (mother, dress, flats, jumper, trousers,
shoes, father). The component IDs, joint landmarks and colour grades are
specific to those meshes. The game itself only needs the baked JSON.
Requires Python with NumPy, SciPy and Pillow.
"""

import argparse
import base64
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import csgraph, csr_matrix


def mesh(i):
    blob = files[i].read_bytes()
    if blob[:4] != b"glTF":
        raise ValueError(f"Expected a GLB in {files[i]}")
    size = struct.unpack_from("<I", blob, 12)[0]
    doc = json.loads(blob[20 : 20 + size])
    binary = blob[size + 28 :]
    primitive = doc["meshes"][0]["primitives"][0]

    def data(index):
        view = doc["bufferViews"][index]
        offset = view.get("byteOffset", 0)
        return binary[offset : offset + view["byteLength"]]

    def field(index):
        accessor = doc["accessors"][index]
        dtype = {5126: "<f4", 5123: "<u2", 5125: "<u4"}[accessor["componentType"]]
        return np.frombuffer(data(accessor["bufferView"]), dtype=dtype).reshape(
            accessor["count"], -1
        )

    p, uv = (field(primitive["attributes"][key]) for key in ["POSITION", "TEXCOORD_0"])
    faces = field(primitive["indices"]).reshape(-1, 3)
    image = Image.open(io.BytesIO(data(doc["images"][0]["bufferView"]))).convert("RGB")
    # The Tripo actors face along X. Orient them towards the game's +Z.
    return np.c_[-p[:, 2], p[:, 1], p[:, 0]], uv, faces, image


def components(p, f):
    points, idx = np.unique(np.round(p, 5), axis=0, return_inverse=True)
    idx = idx.ravel()
    g = idx[f]
    a, b = g[:, [0, 1, 2]].ravel(), g[:, [1, 2, 0]].ravel()
    ns = len(points)
    _cnt, l = csgraph.connected_components(
        csr_matrix((np.ones(a.size), (a, b)), (ns, ns)), directed=False
    )
    return l[idx]


# Neutral bind-space landmarks. The scene graph supplies the joint rotations.
def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def collect(p, f, color, b, d, w, style=0):
    active, rev = np.unique(f, return_inverse=True)
    attrs = []
    for a in [p, color, b, d, w, style]:
        if np.ndim(a) == 0:
            a = np.full(len(p), a)
        attrs.append(a[active].reshape(len(active), -1))
    out.append((np.column_stack(attrs), rev.reshape(-1, 3)))


def raw(i):
    p, uv, f, im = mesh(i)
    part = components(p, f)
    colors = np.array(im)[
        (uv[:, 1] * im.height).astype(int) % im.height,
        (uv[:, 0] * im.width).astype(int) % im.width,
    ].astype(float)
    # Tripo splits UV islands. Close the sub-millimetre gaps along
    # matching boundary edges before fitting anything to the skeleton.
    from scipy.spatial import cKDTree

    xyz, lookup = np.unique(p, axis=0, return_inverse=True)
    lookup = lookup.ravel()
    tri = lookup[f]
    edges, n = np.unique(
        np.sort(np.c_[tri.ravel(), tri[:, [1, 2, 0]].ravel()], axis=1),
        axis=0,
        return_counts=True,
    )
    boundary = np.unique(edges[n == 1])
    if len(boundary):
        pairs = cKDTree(xyz[boundary]).query_pairs(0.00115, output_type="ndarray")
        for left, right in boundary[pairs]:
            xyz[left] = xyz[right] = (xyz[left] + xyz[right]) * 0.5
        p = xyz[lookup]
    return p, part, f, colors


def split(p, c, f, limit=0.060):
    # Bisect shared edges on long trouser, sleeve and skirt panels before bending.
    for _ in range(10):
        a = f[:, [0, 1, 2]]
        b = f[:, [1, 2, 0]]
        length = np.linalg.norm(p[a] - p[b], axis=2)
        active = length.max(1) > limit
        if not active.any():
            break
        j = length.argmax(1)[active]
        i = np.arange(len(f))[active]
        x, y, z = [f[i, (j + k) % 3] for k in range(3)]
        edge, m = np.unique(np.sort(np.c_[x, y], axis=1), axis=0, return_inverse=True)
        m = m.ravel() + len(p)
        p = np.vstack((p, p[edge].mean(1)))
        c = np.vstack((c, c[edge].mean(1)))
        f = np.vstack((f[~active], np.c_[x, m, z], np.c_[m, y, z]))
    return p, c, f


def resurface(p, triangles, mother):
    """Re-sample the head from inside, leaving the external hair and ears intact.

    The source eye sockets contain open edges and overlapping fragments.
    Use the intact cheek for both sides. Intersect all the way to the outer
    skin, close small holes, then smooth only the sampling noise.
    """
    from scipy.ndimage import distance_transform_edt, gaussian_filter

    rows, cols = 58, 96
    center = np.array([0, 0.896, 0.021] if mother else [0, 0.888, -0.014])
    az = np.arange(cols) * 2 * np.pi / cols
    el = np.linspace(-np.pi / 2, np.pi / 2, rows)[:, None]
    directions = np.stack(
        [np.cos(el) * np.sin(az), np.sin(el) * np.ones(cols), np.cos(el) * np.cos(az)],
        axis=2,
    )
    queries = directions.copy()
    if mother:
        queries[:, :, 0] = -np.abs(queries[:, :, 0])
    triangles = triangles[(p[triangles, 1] > 0.794).all(1)]
    a, b, c = (p[triangles] - center).transpose(1, 0, 2)
    e, f = b - a, c - a
    normal = np.cross(e, f)
    plane = (a * normal).sum(1)
    d0, d1, d2 = np.cross(b, c), np.cross(c, a), np.cross(a, b)
    distances = []
    for row in queries:
        # Ray-plane depth and three homogeneous barycentric coordinates.
        den = np.einsum("ij,kj->ik", row, normal)
        den[np.abs(den) < 1e-12] = np.nan
        hit = np.logical_and.reduce(
            [np.einsum("ij,kj->ik", row, edge) / den >= -1e-6 for edge in (d0, d1, d2)]
        )
        distance = plane / den
        valid = hit & (distance > 0.026) & (distance < 0.131)
        distances.append(np.max(np.where(valid, distance, 0), axis=1))
    radii = np.array(distances)
    # The neck is a separate moving joint. Close its opening under the jaw.
    floor = (0.082 if mother else 0.087) / np.maximum(0.01, -directions[:, :, 1])
    radii = np.where(
        floor < 0.098, np.minimum(np.where(radii > 0, radii, floor), floor), radii
    )
    holes = radii == 0
    if holes.mean() > 0.15:
        raise ValueError("Incomplete source face")
    radii = radii[
        tuple(
            distance_transform_edt(holes, return_distances=False, return_indices=True)
        )
    ]
    radii = gaussian_filter(radii, 0.96, mode=("nearest", "wrap"))
    points = (center + directions * radii[:, :, None]).reshape(-1, 3)
    # Triangles share a single ring across the back of the head.
    grid = np.arange(rows * cols).reshape(rows, cols)
    grid[0, :] = 0
    grid[-1, :] = grid[-1, 0]
    a, b = grid[:-1].ravel(), np.roll(grid, -1, axis=1)[:-1].ravel()
    c, d = grid[1:].ravel(), np.roll(grid, -1, axis=1)[1:].ravel()
    faces = np.vstack([np.c_[a, b, c], np.c_[b, d, c]])
    faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2])]
    return points, faces


def planes(points, mother):
    """Keep broad planes on the cheeks and a separate ridge down the nose.

    Lay out the features on the scanned surface. Additional rings close the
    temples and nape. Triangulate on the unit sphere to retain concavities.
    """
    from scipy.spatial import ConvexHull, cKDTree

    center = np.array([0, 1.70, 0])
    coords = points - center
    lengths = np.linalg.norm(coords, axis=1)
    dirs = coords / lengths[:, None]
    angles = []
    # Avoid sampling the shoulder geometry behind the jaw.
    for elevation, count in [
        (-89, 1),
        (-65, 10),
        (-37, 14),
        (-14, 16),
        (11, 16),
        (34, 12),
        (59, 10),
        (90, 1),
    ]:
        for i in range(count):
            yaw = 2 * np.pi * (i + (count % 3) * 0.25) / count
            if -75 < elevation < 28 and np.cos(yaw) > 0.65:
                continue
            el = np.deg2rad(elevation)
            angles.append(
                [np.cos(el) * np.sin(yaw), np.sin(el), np.cos(el) * np.cos(yaw)]
            )
    samples = []
    # Width and depth of the two faces differ. Trace the intact side
    # across the forehead, bridge, nose tip, cheekbones and chin.
    tree = cKDTree(coords[(coords[:, 2] > 0.075) & (coords[:, 0] <= 0.0005), :2])
    front = coords[(coords[:, 2] > 0.075) & (coords[:, 0] <= 0.0005)]
    for h, xs in [
        (93, [0, 99]),
        (35, [0, 41, 119]),
        (-12, [17, 62, 135]),
        (-64, [21, 83, 155]),
        (-104, [0, 22, 49, 116]),
        (-123, [0, 28]),
        (-147, [61, 127]),
        (-190, [0, 68, 93]),
        (-212, [0, 61]),
    ]:
        for x in xs:
            _, nearest = tree.query([-0.001 * x, 0.001 * h], k=3)
            z = front[nearest, 2].mean()
            if h == -104:
                if x == 0:
                    z = 0.231 if mother else 0.247
                if x == 22:
                    z = 0.215 if mother else 0.226
                if x == 49:
                    z = min(0.192, z)
            if h == -123:
                z = min(z, 0.195)
            if h == -64 and x == 21:
                z = 0.202 if mother else 0.208
            if h <= -190:
                z = max(z, 0.148 if mother else 0.132)
            for sign in [-1, 1] if x else [1]:
                samples.append([sign * x * 0.001, 0.001 * h, z])
    radial = cKDTree(dirs)
    for normal in angles:
        _, idx = radial.query(normal, k=4)
        x, y, z = np.array(normal) * np.median(lengths[idx])
        if z < 0:
            z = max(z, -0.18 - 0.42 * min(0.0, y + 0.073))
            y = max(y, -0.205 - 0.54 * z)
        samples.append([x, y, z])
    skin = np.array(samples)
    # A regular jaw and a little space between chin and collar.
    skin[:, 1] = np.maximum(skin[:, 1], -0.214)
    unit = skin / np.linalg.norm(skin, axis=1)[:, None]
    faces = ConvexHull(unit).simplices.copy()
    a, b, c = unit[faces].transpose(1, 0, 2)
    flip = (np.cross(b - a, c - a) * a).sum(1) < 0
    faces[flip] = faces[flip, ::-1]
    return skin + center, faces


def head(mother):
    p, part, f, col = raw(0 if mother else 6)
    x, y, z = p.T
    hair = part == (3 if mother else 1)
    body = part == (5 if mother else 0)
    # The original heads have different proportions. Put the origin at
    # the bridge of each nose and leave room below it for the chin.
    origin = 0.907 if mother else 0.890
    width = 2.87 if mother else 2.92
    height = 2.61 if mother else 2.53
    depth = 0.021 if mother else -0.014

    def mapped(coords):
        return (coords - [0, origin, depth]) * [width, height, 2.68] + [0, 1.708, 0]

    base = f
    surface, triangles = resurface(p, f[body[f].all(1)], mother)
    points, triangles = planes(mapped(surface), mother)
    X, Y, Z = points.T
    skin = np.array([225, 182, 148])
    blush = np.exp(
        -(((abs(X) - 0.118) / 0.061) ** 2)
        - ((Y - 1.624) / 0.047) ** 2
        - ((Z - 0.158) / 0.085) ** 2
    )
    color = skin + blush[:, None] * [6, -16, -9]
    collect(points, triangles, color, 1, 1, 0, 4)

    keep = hair.copy()
    if not mother:
        keep |= np.isin(part, [2, 9])
    f = f[keep[f].all(1)]
    points = mapped(p)
    X, Y, Z = points.T
    if mother:
        lo = hair & (y < 0.853)
        Y[lo] = 1.567 + (y[lo] - 0.853) * 1.93
        Z[lo] -= 0.051 * smooth((0.854 - y[lo]) / 0.089)
        # Lift the front edge clear of the brow during expressions.
        Y[hair] += (
            0.029 * smooth((Z[hair] - 0.041) / 0.13) * smooth((1.91 - Y[hair]) / 0.13)
        )
    else:
        # Shorten the pointed fringe while leaving its side part intact.
        Z[hair] -= 0.101 * smooth((Z[hair] - 0.154) / 0.183)
        Y[hair] += 0.009 * smooth((Z[hair] - 0.154) / 0.092)
    base_tint = [138, 71, 43] if mother else [76, 54, 42]
    variations = (col - [120, 63, 43] if mother else col - [77, 56, 38]).clip(
        -22, 25
    ) * 0.55
    color = np.where(hair[:, None], base_tint + variations, skin - [3, 10, 8])
    collect(points, f, color, 0, 1, smooth((Y - 1.18) / 0.44), hair * 1)
    if mother:
        a = np.abs(x)
        arm = np.isin(part, [1, 2, 12, 13])
        side = (x > 0).astype(int) * 5
        X = np.sign(x) * np.interp(a, [0.077, 0.207, 0.336], [0.178, 0.48, 0.734])
        Y = 1.358 + 2.28 * (
            y - np.interp(a, [0.078, 0.205, 0.336], [0.751, 0.739, 0.735])
        )
        Z = (z - 0.021) * 2.38
        collect(
            np.c_[X, Y, Z],
            base[arm[base].all(1)],
            np.full_like(p, skin),
            2 + side,
            3 + side,
            smooth((abs(X) - 0.418) / 0.124),
        )
        leg = (np.isin(part, [4, 11]) | body) & (y < 0.448) & (y > 0.026)
        X = x * 1.43
        Y = np.interp(y, [0, 0.033, 0.252, 0.449], [0, 0.044, 0.454, 0.753])
        Z = (
            z - np.interp(y, [0.01, 0.128, 0.26, 0.447], [0.019, 0.01, 0.016, 0.023])
        ) * 1.88
        tri = base
        collect(
            np.c_[X, Y, Z],
            tri[leg[tri].all(1)],
            np.full_like(p, skin),
            4 + side,
            5 + side,
            smooth((0.54 - Y) / 0.17),
            2,
        )


def clothes(mother):
    if mother:
        p, part, f, c = raw(1)
        # The bow faces -Z in this export. Turn it to the front.
        p[:, [0, 2]] *= -1
        x, y, z = p.T
        pos = np.c_[x * 1.39, 0.365 + 1.12 * y, z * 1.34 - 0.014]
        pos[part >= 2, 2] += 0.074
        pos[:, 0] *= 1 + 0.11 * smooth((0.8 - pos[:, 1]) / 0.36)
        pos[:, 2] *= 1 + 0.21 * smooth((0.8 - pos[:, 1]) / 0.36)
        pos[:, 1] += 0.044 * smooth((0.76 - pos[:, 1]) / 0.32)
        colors = np.where(
            (part == 0)[:, None],
            np.array([154, 94, 130]) + 0.32 * (c - [161, 122, 146]).clip(-26, 26),
            np.array([238, 161, 118]) + 0.29 * (c - [204, 150, 129]).clip(-34, 34),
        )
        pos, colors, f = split(pos, colors, f)
        x, y, z = pos.T
        side = (x > 0).astype(int) * 5
        # Above the waist follows the spine. The skirt is driven by
        # the two thighs and a shared central panel.
        collect(pos, f, colors, 0, 12 + side // 5, smooth((0.92 - y) / 0.37), 3)
    else:
        p, part, f, c = raw(3)
        p, c, f = split(p, c, f, 0.04)
        x, y, z = p.T
        a = abs(x)
        sleeve = smooth((a - 0.145) / 0.057) * smooth((y - 0.17) / 0.11)
        X = x * 1.38 + np.sign(x) * 0.035 * sleeve
        Y = (0.792 + y * 1.49) * (1 - sleeve) + (
            1.358
            + (y - np.interp(a, [0.164, 0.32, 0.50], [0.367, 0.354, 0.334])) * 1.51
        ) * sleeve
        # The nape seam is on -Z. The front of the crew neck scoops lower
        # and sits further forward to leave room for a bowed chin.
        collar = smooth((y - 0.31) / 0.13) * (1 - smooth((a - 0.058) / 0.087))
        front = smooth((z + 0.045) / 0.134)
        Y -= collar * (0.026 + 0.031 * front)
        Z = z * 1.36 + collar * (-0.016 + 0.015 * front)
        colors = np.array([199, 172, 138]) + 0.41 * (c - [201, 166, 123]).clip(-26, 23)
        side = (x > 0).astype(int) * 5
        base = 2 + side
        collect(
            np.c_[X, Y, Z],
            f,
            colors,
            np.where(a < 0.249, 0, base),
            np.where(a < 0.249, base, base + 1),
            np.where(
                a < 0.249,
                smooth((a - 0.099) / 0.132) * smooth((y - 0.14) / 0.144),
                smooth((abs(X) - 0.378) / 0.195),
            ),
        )
        p, part, f, c = raw(4)
        p, c, f = split(p, c, f, 0.062)
        x, y, z = p.T
        side = (x > 0).astype(int) * 5
        Y = 0.101 + 0.834 * y
        X = x * 1.04 * (1 - 0.25 * smooth((Y - 0.68) / 0.12))
        Z = (z * 1.06 + 0.019) * (1 - 0.24 * smooth((Y - 0.68) / 0.12))
        colors = np.array([71, 69, 64]) + 0.43 * (c - [81, 85, 77]).clip(-20, 24)
        collect(
            np.c_[X, Y, Z],
            f,
            colors,
            np.where(Y > 0.598, 0, 4 + side),
            np.where(Y > 0.598, 4 + side, 5 + side),
            np.where(
                Y > 0.598, smooth((0.902 - Y) / 0.232), smooth((0.567 - Y) / 0.211)
            ),
            2,
        )
    p, part, f, c = raw(2 if mother else 5)
    pos = p.copy()
    for k in range(2):
        mask = part == k
        a = p[mask]
        side = np.sign(a[:, 0].mean())
        mn = a.min(0)
        mx = a.max(0)
        q = (a - mn) / (mx - mn)
        pos[mask] = (q - [0.5, 0, 0]) * (
            [0.162, 0.135, 0.316] if mother else [0.177, 0.161, 0.329]
        ) + [side * 0.106, -0.016, -0.104]
    colors = np.array([150, 68, 92] if mother else [102, 70, 48]) + 0.5 * (
        c - [134, 80, 77]
    ).clip(-20, 24)
    collect(pos, f, colors, np.where(p[:, 0] < 0, 6, 11), 0, 0, 2)


def enc(a, dt):
    return base64.b64encode(a.astype(dt).tobytes()).decode()


def bake():
    data = {}
    global out
    for mother in [True, False]:
        out = []
        head(mother)
        clothes(mother)
        f = []
        p = []
        count = 0
        for v, idx in out:
            f.append(idx + count)
            p.append(v)
            count += len(v)
        verts = np.vstack(p)
        indices = np.vstack(f)
        if count >= 65536:
            raise ValueError("Bind mesh exceeds 16-bit index limit")
        attrs = verts[:, 3:].copy()
        attrs[:, 5] *= 255
        print(count, len(indices), verts[:, :3].min(0), verts[:, :3].max(0))
        data["Mother" if mother else "Father"] = {
            "position": enc(np.round(verts[:, :3] * 12500), "<i2"),
            "faces": enc(indices, "<u2"),
            "skin": enc(np.round(attrs).clip(0, 255), "u1"),
        }
    return json.dumps(data, separators=(",", ":"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("mother", "dress", "flats", "jumper", "trousers", "shoes", "father"):
        parser.add_argument(name, type=Path)
    parser.add_argument(
        "--output", type=Path, default=Path(__file__).with_name("parents.json")
    )
    args = parser.parse_args()
    files = [
        args.mother,
        args.dress,
        args.flats,
        args.jumper,
        args.trousers,
        args.shoes,
        args.father,
    ]
    args.output.write_text(bake())
