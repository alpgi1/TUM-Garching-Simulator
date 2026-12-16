# SPDX-License-Identifier: GPL-3.0-or-later
"""Build a Y-up GLB library. Each prop and LOD has a local ground-level origin."""
from math import cos, sin, sqrt, tau
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from glb import export, output_folder

# Index into the 4 × 4 swatch atlas. Colours are sRGB.
WOOD, STEEL, IRON, GLASS, TEAL, BLUE, YELLOW, RED, WHITE, RUBBER, SILVER, OAK = range(12)
PALETTE = ('bc814e', '70828c', '394149', '465f71', '236461', '125796',
           'f6ad37', 'b53737', 'f7f4df', '25292e', 'afb7bb', '986039')


def material():
    # Keep a generous border within each swatch. No external images or network.
    rng = np.random.default_rng(42)
    pixels = np.ones((512, 512, 4), dtype=np.float32)
    y, x = np.mgrid[:128, :128] / 128
    for i, colour in enumerate(PALETTE):
        noise = rng.normal(0, .018, x.shape)
        if i in (WOOD, OAK):
            rings = y * 74 + 1.7 * np.sin(y * 10 + x * 4) + .36 * np.sin(x * 12 - y * 7)
            noise += .07 * np.sin(rings) + .04 * np.sin(2.6 * rings) + rng.normal(0, .032, (128, 1))
        elif i == GLASS:
            noise = .32 * (y - .5) + .12 * ((x + y * .48) % 1 < .10)
        elif i in (STEEL, SILVER):
            noise += rng.normal(0, .032, (128, 1)) + .05 * np.cos(y * 8)
        rgb = np.array(list(bytes.fromhex(colour))) / 255
        srgb = np.clip(rgb * (1 + noise[:, :, None]), 0, 1)
        row, col = (i // 4) * 128, (i % 4) * 128
        pixels[row:row+128, col:col+128, :3] = srgb
    image = bpy.data.images.new('Patina', 512, 512, alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    image.pack()
    mat = bpy.data.materials.new('Campus')
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .64
    tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    return mat


def occlusion(mesh):
    """Cosine-weighted visibility at each corner using the local prop BVH."""
    bvh = BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])
    rays = []
    for i in range(24):
        r = (i + .5) / 24
        rays.append(Vector((sqrt(r) * cos(i * 2.399963), sqrt(r) * sin(i * 2.399963), sqrt(1 - r))))
    layer = mesh.color_attributes.new(name='AO', type='BYTE_COLOR', domain='CORNER')
    for face in mesh.polygons:
        n = face.normal
        orient = n.to_track_quat('Z', 'Y')
        directions = [orient @ ray for ray in rays]
        for j in face.loop_indices:
            p = mesh.vertices[mesh.loops[j].vertex_index].co
            p = p.lerp(face.center, .035) + n * .001
            blocked = 0
            for ray in directions:
                distance = bvh.ray_cast(p, ray, .6)[3]
                if distance is not None:
                    blocked += 1 - distance / .6
            shade = 1 - .64 * blocked / len(rays)
            layer.data[j].color = (shade, shade, shade, 1)


class Prop:
    def __init__(self, detailed):
        self.near = detailed
        self.vertices, self.faces, self.uv = [], [], []

    def points(self, points):
        first = len(self.vertices)
        self.vertices.extend(points)
        return list(range(first, len(self.vertices)))

    def face(self, ids, paint):
        self.faces.append(ids)
        if len(ids) == 4:
            coords = ((0, 0), (1, 0), (1, 1), (0, 1))
        else:
            coords = ((.5 + .5 * cos(i * tau / len(ids)), .5 + .5 * sin(i * tau / len(ids)))
                      for i in range(len(ids)))
        self.uv.extend(((paint % 4 + .09 + .82 * u) / 4, (paint // 4 + .09 + .82 * v) / 4)
                       for u, v in coords)

    def extrusion(self, front, back, paint):
        self.face(front, paint)
        self.face(back[::-1], paint)
        for i in range(len(front)):
            self.face([front[i-1], back[i-1], back[i], front[i]], paint)

    def prism(self, profile, width, paint, y=0):
        self.extrusion(*(self.points((x, y + sign * width / 2, z) for x, z in profile)
                         for sign in (-1, 1)), paint)

    def box(self, center, size, paint):
        x, y, z = center
        a, b, c = size
        self.prism([(x + i * a / 2, z + k * c / 2) for i, k in [(-1, -1), (1, -1), (1, 1), (-1, 1)]],
                   b, paint, y)

    def rod(self, a, b, radius, paint, sides=None):
        a, b = Vector(a), Vector(b)
        count = sides or (10 if self.near else 5)
        orient = (b - a).to_track_quat('Z', 'Y')
        ring = [orient @ Vector((radius * cos(i * tau / count), radius * sin(i * tau / count), 0))
                for i in range(count)]
        self.extrusion(*(self.points(p + v for v in ring) for p in (b, a)), paint)

    def pole(self, z0, z1, radius, paint, **kwargs):
        self.rod((0, 0, z0), (0, 0, z1), radius, paint, **kwargs)

    def object(self, name, mat):
        label = f'{name}.L{0 if self.near else 1}'
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(self.vertices, [], self.faces)
        if mesh.validate():
            raise ValueError(f'Invalid geometry in {label}')
        mesh.update()
        layer = mesh.uv_layers.new(name='Atlas')
        for corner, uv in zip(layer.uv, self.uv, strict=True):
            corner.vector = uv
        mesh.materials.append(mat)
        occlusion(mesh)
        obj = bpy.data.objects.new(label, mesh)
        obj['prop'] = name
        obj['lod'] = int(not self.near)
        bpy.context.collection.objects.link(obj)
        return obj


def bench(p):
    for x in (-.72, .72):
        p.box((x, 0, .21), (.085, .42, .42), IRON)
        p.box((x, .235, .62), (.066, .04, .46), IRON)
        if p.near:
            p.box((x, 0, .022), (.14, .50, .044), STEEL)
    if p.near:
        for i in range(5):
            p.box((0, (i - 2) * .098, .445), (1.92, .088, .05), OAK if i == 1 else WOOD)
        for i in range(3):
            z = .584 + .102 * i
            p.box((0, .193, z), (1.92, .046, .087), WOOD)
            for x in (-.72, .72):
                p.rod((x, .163, z), (x, .171, z), .012, SILVER, 6)
    else:
        p.box((0, 0, .445), (1.92, .482, .05), WOOD)
        p.box((0, .193, .686), (1.92, .046, .291), WOOD)


def bin(p):
    p.pole(0, .12, .17, IRON)
    p.pole(.12, .81, .212, TEAL)
    p.pole(.81, .836, .22, IRON)
    p.pole(1, 1.04, .228, TEAL)
    for x in (-.175, .175):
        p.box((x, 0, .923), (.03, .088, .18), STEEL)
    if p.near:
        p.pole(.837, .852, .22, SILVER)
        p.pole(.851, .853, .17, RUBBER)
        for i in range(12):
            x, y = .206 * cos(tau * i / 12), .206 * sin(tau * i / 12)
            p.rod((x, y, .17), (x, y, .78), .012, IRON, 5)


def bollard(p):
    p.pole(0, .895, .058, IRON)
    p.pole(.73, .81, .061, YELLOW)
    if p.near:
        p.pole(0, .035, .102, STEEL)
        p.pole(.887, .905, .063, SILVER)
        p.pole(.695, .709, .060, WHITE)


def lamp(p):
    p.pole(0, 4.1, .049, STEEL)
    p.pole(0, .41, .085, IRON)
    p.pole(4.09, 4.26, .245, WHITE)
    p.pole(4.26, 4.31, .315, IRON)
    if p.near:
        p.pole(4.05, 4.09, .26, IRON)
        p.pole(4.31, 4.35, .151, STEEL)
        for i in range(4):
            x, y = .243 * cos(i * tau / 4), .243 * sin(i * tau / 4)
            p.rod((x, y, 4.08), (x, y, 4.27), .012, IRON, 5)


def sign(p):
    p.pole(0, 2.08, .036, STEEL)
    p.box((0, -.06, 1.89), (.86, .048, .36), BLUE)
    p.prism([(-.24, 1.855), (.11, 1.855), (.11, 1.77), (.27, 1.89),
             (.11, 2.01), (.11, 1.925), (-.24, 1.925)], .008, WHITE, -.087)
    if p.near:
        p.pole(0, .056, .076, IRON)
        for z in (1.756, 2.021):
            p.box((0, .024, z), (.6, .024, .034), SILVER)
            for x in (-.379, .379):
                p.rod((x, -.092, z), (x, .035, z), .013, SILVER, 6)


def bike(p):
    for x in (-.55, .55):
        arc, sides = (24, 6) if p.near else (12, 4)
        rims = []
        for i in range(arc):
            a = tau * i / arc
            points = []
            for j in range(sides):
                b = tau * j / sides
                r = .316 + .023 * cos(b)
                points.append((x + r * cos(a), .023 * sin(b), .339 + r * sin(a)))
            rims.append(p.points(points))
        for i, row in enumerate(rims):
            for j in range(sides):
                p.face([rims[i-1][j-1], rims[i-1][j], row[j], row[j-1]], RUBBER)
            if p.near and i % 2 == 0:
                p.rod((x, 0, .339), p.vertices[row[0]], .003, SILVER, 3)
    rear, crank, seat, stem, front = (-.55, 0, .339), (-.09, 0, .322), (-.21, 0, .846), (.402, 0, .814), (.55, 0, .339)
    for a, b in [(rear, crank), (rear, seat), (seat, crank), (seat, stem), (crank, stem), (stem, front)]:
        p.rod(a, b, .021, TEAL, 6 if p.near else 4)
    p.box((-.21, 0, .864), (.204, .129, .042), IRON)
    p.rod(stem, (.367, 0, 1.01), .019, SILVER)
    p.rod((.367, -.26, 1.01), (.367, .26, 1.01), .015, STEEL)
    if p.near:
        p.rod((-.09, -.035, .322), (-.09, .035, .322), .088, IRON)
        for s in (-1, 1):
            p.rod((.367, s * .16, 1.01), (.367, s * .26, 1.01), .021, RUBBER)
            p.box((-.09, .083 * s, .322 + .154 * s), (.092, .082, .026), IRON)
            p.rod((-.09, .045 * s, .322), (-.09, .045 * s, .322 + .154 * s), .011, STEEL)
        p.rod((-.23, 0, .33), (-.37, .16, .005), .009, IRON)


def car(p):
    p.prism([(-2.01, .248), (1.94, .248), (2.03, .726), (1.78, .93), (-1.88, .93), (-2.03, .72)], 1.72, BLUE)
    p.prism([(-1.69, .93), (1.25, .93), (.515, 1.46), (-1.285, 1.46)], 1.59, GLASS)
    p.box((-.385, 0, 1.482), (1.81, 1.58, .048), BLUE)
    for s in (-1, 1):
        for x in (-1.33, 1.33):
            p.rod((x, s * .716, .324), (x, s * .915, .324), .324, RUBBER, 16 if p.near else 8)
            if p.near:
                p.rod((x, s * .912, .324), (x, s * .925, .324), .205, SILVER)
                p.rod((x, s * .923, .324), (x, s * .93, .324), .082, STEEL)
        if p.near:
            p.box((-.405, s * .797, 1.19), (.09, .034, .541), IRON)
            p.box((.852, s * .889, .958), (.20, .204, .093), BLUE)
            p.box((1.986, s * .595, .706), (.13, .344, .115), WHITE)
            p.box((-1.99, s * .595, .694), (.122, .338, .138), RED)
            for x in (-1.015, -.111):
                p.box((x, s * .869, .802), (.149, .022, .028), SILVER)


def main():
    folder = output_folder()
    mat, objects = material(), []
    for build in [bench, bin, bollard, lamp, sign, bike, car]:
        for detailed in [True, False]:
            prop = Prop(detailed)
            build(prop)
            objects.append(prop.object(build.__name__, mat))
    export(folder / 'props.glb', objects)


if __name__ == '__main__':
    main()
