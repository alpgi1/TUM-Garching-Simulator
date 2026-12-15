# SPDX-License-Identifier: GPL-3.0-or-later
"""Run blender -b --factory-startup --python-exit-code 1 -P tools/blender/court_light.py from the repo root.
A first diffuse bounce in MW's entrance court, in simulator coordinates (+Y up).
The script uses Blender's mesh BVH. Only the resulting light samples ship.
"""
import gzip
import json
import math
import struct
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

raw = gzip.decompress(Path('data/pack/models.bin.gz').read_bytes())
length = struct.unpack_from('<I', raw, 4)[0]
header = json.loads(raw[8:8+length])
origin = (15 + length) // 8 * 8
meta = header['meta']
mw = next(m for m in meta['models'] if m['id'] == 'mw')


def read(key):
    a = next(a for a in header['arrays'] if a['name'] == 'mw.'+key)
    code = {'i16':'h', 'u16':'H', 'u32':'I', 'f32':'f'}[a['type']]
    return struct.unpack_from('<' + str(a['count']) + code, raw, origin+a['offset'])


xyz, idx, kit = read('pos'), read('idx'), read('kit')
vertices = [tuple(xyz[i+k]/meta['posQ'] + mw['origin'][k] for k in range(3)) for i in range(0,len(xyz),3)]
faces, colours = [], []
for i in range(0,len(idx),3):
    f = idx[i:i+3]
    if not any(vertices[v][0]>169 and vertices[v][2]<-222 for v in f):
        continue
    surface = kit[f[0]*4+2]
    faces.append(f)
    colours.append((.13,.21,.26) if 16 <= surface <= 21 else (.58,.51,.42) if surface in (0,1,7,8,25) else (.27,.25,.23))

# A ground receiver slightly below the inclined court. The opening is surrounded by pale masonry.
start = len(vertices)
vertices.extend([(160,5.48,-328),(300,5.48,-328),(300,5.48,-210),(160,5.48,-210)])
faces.extend([(start,start+2,start+1),(start,start+3,start+2)])
colours.extend([(.39,.30,.23)]*2)
bvh = BVHTree.FromPolygons(vertices, faces, all_triangles=True)
sun = Vector((1,.66,-.39)).normalized()
rays = []
for i in range(96):
    y = (i+.5)/48-1
    r = math.sqrt(1-y*y)
    rays.append(Vector((math.sin(i*2.399963)*r, y, math.cos(i*2.399963)*r)))

def sample(point):
    energy = [0.,0.,0.]
    sky = 0
    for ray in rays:
        hit, normal, face, dist = bvh.ray_cast(point,ray,32.)
        if hit is None:
            sky += ray.y>0
            continue
        if normal.dot(ray)>0:
            normal.negate()
        direct = max(0,normal.dot(sun))
        if direct and bvh.ray_cast(hit+normal*.025,sun,55.)[0] is not None:
            direct=0
        weight = (.11+direct)/(1+.003*dist*dist)
        for i,k in enumerate(colours[face]):
            energy[i]+=k*weight
    return bytes([min(255,round(x*640/len(rays))) for x in energy]+[round(sky*510/len(rays))])

buf = bytearray()
for y in range(12):
    for z in range(28):
        for x in range(52):
            buf.extend(sample(Vector((197+x,5.7+y,-287+z))))
assert len(buf)==52*28*12*4 and max(buf[::4])>80
Path('assets/autumn/court-light.bin.gz').write_bytes(gzip.compress(buf,mtime=0))
print('MW light atlas', len(faces),'triangles',len(buf)//4,'probes', min(buf[::4]), max(buf[::4]))
