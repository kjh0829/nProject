"""Photograph both fitted hands at 3x with a soft cuff occlusion pass."""
from math import exp
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wardrobe_native import setup_photographs
from gent_hands import pose


def expose(folder, male):
    scene = bpy.context.scene
    objects = setup_photographs()
    unit = scene.camera.data.ortho_scale / 1060
    if male:
        pose(scene, objects)
    for part, prefix in [('hands', 'Hand from cuff |'), ('arms', 'Bare arm |')]:
        if male and part == 'arms':
            continue
        visible = [o for o in objects if o.name.startswith(prefix)]
        assert len(visible) == 2
        for obj in objects:
            obj.hide_render = obj not in visible
        for obj in visible:
            near = obj.name.endswith('near')
            # Position the sleeve shadow on the wrist plane. Bare forearms
            # share the same material but have no artificial band at the wrist.
            attr = obj.data.attributes.new('Cuff shade', 'FLOAT', 'POINT')
            for v in obj.data.vertices:
                x,y = 340+v.co.x/unit,530-v.co.y/unit
                distance = y - (492 + .39*(x-193) if near else 488 - .43*(x-452))
                attr.data[v.index].value = 0 if part=='arms' else .30*exp(-((distance+2)/6)**2)
            material = obj.data.materials[0].copy()
            obj.data.materials[0] = material
            tree = material.node_tree
            cel = next(n for n in tree.nodes if n.type=='GROUP' and n.inputs.get('Pigment'))
            cel.inputs['Shadows'].default_value = .24
            cel.inputs['Highlights'].default_value = .026
            pigment = cel.inputs['Pigment']
            ink = pigment.links[0].from_socket
            shade = tree.nodes.new('ShaderNodeAttribute')
            shade.attribute_name = 'Cuff shade'
            mix = tree.nodes.new('ShaderNodeMixRGB')
            mix.blend_type = 'MULTIPLY'
            mix.inputs[2].default_value = (.56,.27,.35,1)
            tree.links.new(shade.outputs['Fac'],mix.inputs[0])
            tree.links.new(ink,mix.inputs[1])
            tree.links.new(mix.outputs[0],pigment)
        r = scene.render
        r.resolution_x,r.resolution_y,r.resolution_percentage = 2040,3180,100
        r.border_min_x,r.border_max_x = 132/680,520/680
        r.border_min_y,r.border_max_y = 1-600/1060,1-(275 if part=='arms' else 440)/1060
        r.filepath = str(folder / (('mens-' if male else '')+part+'.png'))
        bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    dest = Path(sys.argv[-1]).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    source = bpy.data.filepath
    expose(dest,False)
    bpy.ops.wm.open_mainfile(filepath=source)
    expose(dest,True)
