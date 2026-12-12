"""Fetch Poly Haven (CC0) models and textures at a given resolution, with md5 checks.

usage: python3 -I tools/env/fetch_ph.py <out_dir> <res> model:<id> ... tex:<id> ...
Models land in <out>/<id>/ as the glTF Poly Haven serves (gltf, bin, jpg textures);
textures as <out>/tex/<id>/<id>_{diff,nor_gl,arm}_<res>.jpg.
"""
import hashlib, json, os, sys, urllib.request

API = 'https://api.polyhaven.com/files/'


def get(url):
    # Poly Haven's API asks every client to send a User-Agent.
    req = urllib.request.Request(url, headers={'User-Agent': 'asset-fetch-script/1.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def save(path, url, md5=None):
    if os.path.exists(path) and md5 and hashlib.md5(open(path, 'rb').read()).hexdigest() == md5:
        return
    data = get(url)
    if md5 and hashlib.md5(data).hexdigest() != md5:
        raise RuntimeError(f'md5 mismatch for {url}')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'wb').write(data)


def model(out, res, aid):
    files = json.loads(get(API + aid))
    g = files['gltf'].get(res) or files['gltf']['1k']
    g = g['gltf']
    d = os.path.join(out, aid)
    save(os.path.join(d, os.path.basename(g['url'])), g['url'], g.get('md5'))
    for rel, f in g['include'].items():
        save(os.path.join(d, rel), f['url'], f.get('md5'))


def texture(out, res, aid):
    files = json.loads(get(API + aid))
    d = os.path.join(out, 'tex', aid)
    for key in ('Diffuse', 'nor_gl', 'arm'):
        if key not in files:
            continue
        r = files[key].get(res) or files[key]['1k']
        f = r.get('jpg') or r.get('png')
        save(os.path.join(d, os.path.basename(f['url'])), f['url'], f.get('md5'))


if __name__ == '__main__':
    out, res = sys.argv[1], sys.argv[2]
    for spec in sys.argv[3:]:
        kind, aid = spec.split(':', 1)
        try:
            (model if kind == 'model' else texture)(out, res, aid)
            print('ok', spec, flush=True)
        except Exception as e:
            print('FAIL', spec, e, flush=True)
