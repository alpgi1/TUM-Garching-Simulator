# SPDX-License-Identifier: GPL-3.0-or-later
"""One diffuse bounce and sky visibility in simulator coordinates (+Y up).
Run blender -b --factory-startup --python-exit-code 1 -P tools/blender/court_light.py
from the repository root. Add -- --target halls to update only the MI and Mensa pair.
"""
import argparse
import gzip
import json
import math
from pathlib import Path
import struct
import subprocess
import sys

from mathutils import Vector
from mathutils.bvhtree import BVHTree

RAW = gzip.decompress(Path('data/pack/models.bin.gz').read_bytes())
length = struct.unpack_from('<I', RAW, 4)[0]
HEADER = json.loads(RAW[8:8+length])
START = (15 + length) // 8 * 8
META = HEADER['meta']
SUN = Vector((1, .66, -.39)).normalized()
RAYS = []
for i in range(96):
    y = (i + .5) / 48 - 1
    r = math.sqrt(1 - y * y)
    RAYS.append(Vector((math.sin(i * 2.399963) * r, y, math.cos(i * 2.399963) * r)))


def read(key):
    a = next(a for a in HEADER['arrays'] if a['name'] == key)
    code = {'i16': 'h', 'u16': 'H', 'u32': 'I', 'f32': 'f'}[a['type']]
    return struct.unpack_from('<' + str(a['count']) + code, RAW, START + a['offset'])


def materials():
    # Resolve the current baked indices from the same list the shader uses.
    script = 'import {KIT} from "./src/look/kitmaterials.js"; console.log(JSON.stringify(KIT))'
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script]))


def paint(surface, kit):
    if kit is None:  # Existing MW colour calibration
        if 16 <= surface <= 21:
            return (.13, .21, .26)
        return (.58, .51, .42) if surface in (0, 1, 7, 8, 25) else (.27, .25, .23)
    mat = kit[surface]
    # The glass atrium and glazed dining room admit direct light.
    # Omit collision-only surfaces. The steel bars still cast shadows.
    if mat['name'] in ('magiHidden', 'miHallGlass', 'miRoofGlass', 'railGlass',
                        'mensaGlass', 'mensaGlassLow', 'glassDoor'):
        return None
    rgb = bytes.fromhex(mat['color'].lstrip('#'))
    return tuple(.025 + .69 * (c / 255) ** 2.2 for c in rgb)


def scene(names, ground, kit):
    vertices, faces, colours = [], [], []
    for name in names:
        model = next(m for m in META['models'] if m['id'] == name)
        xyz, idx, tags = (read(name + '.' + attr) for attr in ('pos', 'idx', 'kit'))
        start = len(vertices)
        vertices.extend(tuple(xyz[i+k] / META['posQ'] + model['origin'][k] for k in range(3))
                        for i in range(0, len(xyz), 3))
        for i in range(0, len(idx), 3):
            f = tuple(start + v for v in idx[i:i+3])
            if name == 'mw' and not any(vertices[v][0] > 169 and vertices[v][2] < -222 for v in f):
                continue
            colour = paint(tags[idx[i] * 4 + 2], kit)
            if colour is not None:
                faces.append(f)
                colours.append(colour)
    # A receiver slightly below the ground. Interior floors remain in the BVH.
    x0, x1, z0, z1, h = ground
    start = len(vertices)
    vertices.extend([(x0, h, z0), (x1, h, z0), (x1, h, z1), (x0, h, z1)])
    faces.extend([(start, start+2, start+1), (start, start+3, start+2)])
    colours.extend([(.39, .30, .23)] * 2)
    return BVHTree.FromPolygons(vertices, faces, all_triangles=True), colours


def sample(point, bvh, colours):
    energy = [0., 0., 0.]
    sky = 0
    for ray in RAYS:
        hit, normal, face, dist = bvh.ray_cast(point, ray, 32.)
        if hit is None:
            sky += ray.y > 0
            continue
        if normal.dot(ray) > 0:
            normal.negate()
        direct = max(0, normal.dot(SUN))
        if direct and bvh.ray_cast(hit + normal * .025, SUN, 55.)[0] is not None:
            direct = 0
        weight = (.11 + direct) / (1 + .003 * dist * dist)
        for i, k in enumerate(colours[face]):
            energy[i] += k * weight
    return bytes([min(255, round(x * 640 / len(RAYS))) for x in energy] + [round(sky * 510 / len(RAYS))])


def bake(names, ground, origin, step, kit=None):
    bvh, colours = scene(names, ground, kit)
    buf = bytearray()
    for y in range(12):
        for z in range(28):
            for x in range(52):
                p = Vector((origin[0] + x * step[0], origin[1] + y * step[1], origin[2] + z * step[2]))
                buf.extend(sample(p, bvh, colours))
    assert len(buf) == 52 * 28 * 12 * 4 and max(buf[::4]) > 80
    print(names[0], len(colours), 'triangles', len(buf)//4, 'probes', min(buf[::4]), max(buf[::4]), flush=True)
    return buf


def halls():
    kit = materials()
    # TGP1, as in tools/bake/pack.mjs. The two grids use identical dimensions
    # to MW, so they can be sampled from one texture with two bilinear reads.
    data = bytearray()
    header = {'meta': {}, 'arrays': []}
    for names, ground, origin, step in [
        (['mi', 'mi-hall', 'mi-magistrale'], (-96, 96, 12, 144, 6.4), (-51, 6.7, 50), (2, 1.6, 2)),
        (['mensa'], (185, 344, -635, -476, 4.25), (233, 4.55, -584), (1.55, 1, 2.1)),
    ]:
        name = names[0]
        buf = bake(names, ground, origin, step, kit)
        header['meta'][name] = {'origin': origin, 'step': step}
        header['arrays'].append({'name': name, 'type': 'u8', 'offset': len(data), 'count': len(buf)})
        data.extend(buf)
    info = json.dumps(header, separators=(',', ':')).encode()
    return b'TGP1' + struct.pack('<I', len(info)) + info + bytes(-len(info) % 8) + data


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--target', choices=['all', 'mw', 'halls'], default='all')
    parser.add_argument('--out', type=Path, default=Path('assets/autumn'))
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    args.out.mkdir(exist_ok=True, parents=True)
    if args.target in ('all', 'mw'):
        mw = bake(['mw'], (160, 300, -328, -210, 5.48), (197, 5.7, -287), (1, 1, 1))
        (args.out / 'court-light.bin.gz').write_bytes(gzip.compress(mw, mtime=0))
    if args.target in ('all', 'halls'):
        (args.out / 'hall-light.bin.gz').write_bytes(gzip.compress(halls(), mtime=0))


if __name__ == '__main__':
    main()
