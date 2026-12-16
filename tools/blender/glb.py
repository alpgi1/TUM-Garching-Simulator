# SPDX-License-Identifier: GPL-3.0-or-later
"""Shared export path for the headless Blender tools."""
from pathlib import Path
import argparse
import sys

import bpy


def output_folder():
    if not bpy.app.background:
        raise RuntimeError('Run with blender -b --factory-startup')
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=Path('data/cache/blender'))
    folder = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []).out.resolve()
    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return folder


def strip_unused(mesh):
    """Prune unused data-linked slots. Blender remaps polygon indices on pop."""
    used = {face.material_index for face in mesh.polygons}
    before = len(mesh.materials)
    for index in reversed(range(before)):
        if index not in used:
            mesh.materials.pop(index=index)
    return before - len(mesh.materials)


def export(path, objects):
    bpy.ops.object.select_all(action='DESELECT')
    removed = 0
    for obj in objects:
        if any(slot.link != 'DATA' for slot in obj.material_slots):
            raise ValueError(f'{obj.name}: object-linked materials need an independent mesh')
        removed += strip_unused(obj.data)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    result = bpy.ops.export_scene.gltf(
        filepath=str(path), export_format='GLB', use_selection=True,
        export_animations=False, export_extras=True, export_yup=True,
        export_texcoords=True, export_vertex_color='ACTIVE', export_image_format='AUTO')
    if 'FINISHED' not in result:
        raise RuntimeError(f'Could not export {path}')
    return removed
