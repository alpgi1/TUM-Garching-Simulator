# SPDX-License-Identifier: GPL-3.0-or-later
"""Exercise the actual simulator → Blender → GLB → Blender path on the forecourt."""
from collections import Counter
import gzip
import json
from pathlib import Path
import struct
import sys

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from glb import export, output_folder, strip_unused


def source():
    raw = gzip.decompress(Path('data/pack/models.bin.gz').read_bytes())
    size = struct.unpack_from('<I', raw, 4)[0]
    header = json.loads(raw[8:8 + size])
    start = (15 + size) // 8 * 8
    meta = header['meta']
    model = next(m for m in meta['models'] if m['id'] == 'forecourt')

    def array(key, width):
        entry = next(a for a in header['arrays'] if a['name'] == model['id'] + '.' + key)
        dtype = {'i16': '<i2', 'u16': '<u2', 'u32': '<u4'}[entry['type']]
        return np.frombuffer(raw, dtype, entry['count'], start + entry['offset']).reshape((-1, width))

    return model, meta['posQ'], meta['uvQ'], array('pos', 3), array('kit', 4), array('idx', 3)


def triangles(corners):
    # The exporter can weld and reorder vertices or start with another corner.
    # Preserve winding, seam assignments and duplicate triangle counts.
    return Counter(min(row[i:] + row[:i] for i in range(3))
                   for j in range(0, len(corners), 3) for row in [tuple(corners[j:j + 3])])


def check_slots():
    probe = bpy.data.meshes.new('slot test')
    probe.from_pydata([(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0)], [], [(0, 1, 2), (1, 3, 2)])
    for name in ('unused start', 'A', 'unused middle', 'B', 'unused end'):
        probe.materials.append(bpy.data.materials.new(name))
    for face, index in zip(probe.polygons, [3, 1]):
        face.material_index = index
    assert strip_unused(probe) == 3
    assert [probe.materials[p.material_index].name for p in probe.polygons] == ['B', 'A']
    assert strip_unused(probe) == 0
    bpy.data.meshes.remove(probe)


def main():
    folder = output_folder()
    check_slots()
    model, pos_q, uv_q, pos, kit, idx = source()
    mesh = bpy.data.meshes.new(model['id'])
    mesh.from_pydata([(int(x) / pos_q, -int(z) / pos_q, int(y) / pos_q) for x, y, z in pos],
                     [], idx.tolist())
    obj = bpy.data.objects.new(mesh.name, mesh)
    obj['origin'] = model['origin']
    bpy.context.collection.objects.link(obj)
    # glTF uses top-down v. Set both layers on corners so seams survive import.
    for name, k, scale in [('Metres', 0, uv_q), ('SurfaceSpare', 2, 1)]:
        layer = mesh.uv_layers.new(name=name)
        for loop, uv in zip(mesh.loops, layer.uv):
            pair = kit[loop.vertex_index, k:k + 2]
            uv.vector = (int(pair[0]) / scale, 1 - int(pair[1]) / scale)
    mesh.materials.append(bpy.data.materials.new('kit'))
    mesh.materials.append(bpy.data.materials.new('discard'))
    path = folder / 'forecourt.glb'
    removed = export(path, [obj])
    assert removed == 1
    bpy.ops.wm.read_factory_settings(use_empty=True)
    status = bpy.ops.import_scene.gltf(filepath=str(path), merge_vertices=False)
    assert 'FINISHED' in status
    imported, = bpy.context.scene.objects
    assert list(imported['origin']) == model['origin']
    mesh = imported.data
    assert len(mesh.materials) == 1 and len(mesh.uv_layers) == 2
    assert all(len(face.vertices) == 3 for face in mesh.polygons)
    recovered = []
    for loop in mesh.loops:
        x, y, z = mesh.vertices[loop.vertex_index].co
        u, v = mesh.uv_layers[0].uv[loop.index].vector
        surface, spare = mesh.uv_layers[1].uv[loop.index].vector
        row = (x * pos_q, z * pos_q, -y * pos_q, u * uv_q, (1 - v) * uv_q, surface, 1 - spare)
        assert all(n == round(n) and -32768 <= n <= 32767 for n in row)
        recovered.append(tuple(map(round, row)))
    expected = [tuple(pos[v]) + tuple(kit[v]) for v in idx.flat]
    assert triangles(recovered) == triangles(expected)
    print(f'{model["id"]}: {len(idx)} triangles, {len(set(kit[:, 2]))} surfaces, both UV sets exact')


if __name__ == '__main__':
    main()
