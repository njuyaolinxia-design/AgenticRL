"""Build an editable Blender scene and the compressed glTF bundle for the river."""
import gzip
import sys
from pathlib import Path
import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from workshop import Model
import architecture
import bridge
import ferry
import grove


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.view_settings.view_transform = 'Standard'
    ink = bpy.data.materials.new('青绿 · 设色')
    ink.use_nodes = True
    tree = ink.node_tree
    color = tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name = 'Ink'
    color.location = (-450, 280)
    tree.links.new(color.outputs['Color'], tree.nodes.get('Principled BSDF').inputs['Base Color'])
    items = []
    for name, design, args in [
        ('Ferry', ferry.build, ()), ('Kiosk', architecture.build, (1,)),
        ('Terrace', architecture.build, (2,)), ('Library', architecture.build, (3,)),
        ('Bridge', bridge.build, ()),
        ('Pine', grove.pine, ()), ('Peach', grove.peach, ()),
        ('Crag', grove.crag, ()), ('Rock', grove.rock, ()),
    ]:
        m = Model()
        design(m, *args)
        obj = m.finish(name, ink)
        # Sub-millimetre grid. Repeated low mantissa bits compress well in
        # glTF without a custom quantization decoder in the web renderer.
        for vertex in obj.data.vertices:
            vertex.co = tuple(round(x*8192)/8192 for x in vertex.co)
        if obj.data.validate(verbose=True):
            raise ValueError(f'Invalid geometry in {name}')
        items.append(obj)

    # Export at local origins. The app places objects, including two instances
    # of the same pavilion, in the coordinate frame of each bend in the river.
    out = HERE/'build'
    out.mkdir(exist_ok=True)
    glb = out/'academy.glb'
    bpy.ops.export_scene.gltf(
        filepath=str(glb), export_format='GLB', export_yup=True,
        export_normals=False, export_texcoords=False, export_materials='NONE',
        export_vertex_color='ACTIVE', export_animations=False, export_cameras=False)
    web = HERE.parents[1]/'src'/'academy'/'academy.glb.gz'
    web.write_bytes(gzip.compress(glb.read_bytes(), compresslevel=9, mtime=0))
    print('Compressed model bytes', web.stat().st_size)

    positions = [(0,-8,0), (-5,-3,0), (5,-3,0), (0,4,0), (0,11,0),
                 (-10,-7,0), (8,-8,0), (-10,3,0), (10,4,0)]
    for obj, pos in zip(items, positions):
        obj.location = pos
        obj.scale = {'Pine': (4,4,4), 'Peach': (4,4,4),
                     'Crag': (4,4,9), 'Rock': (3,3,2)}.get(obj.name, (1,1,1))
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active
                view.shading.color_type = 'VERTEX'
                view.shading.light = 'FLAT'
                view.overlay.show_overlays = False
                view.region_3d.view_distance = 25
    bpy.context.view_layer.objects.active = items[0]
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'academy.blend'), compress=True)


if __name__ == '__main__':
    build()
