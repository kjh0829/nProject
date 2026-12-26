"""Run on the registered master.blend. Keep the ear, nose bridge and collar anchors."""
import sys
from math import exp
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wardrobe_native import setup_photographs
from wardrobe_collar import seat_neck


def ramp(a, b, y):
    t = min(1, max(0, (y-a)/(b-a)))
    return t*t*(3-2*t)


def sculpt(face, camera):
    # The new features have their own ink pass. Leave the cel shader and
    # vertex normals active, without projecting the old eyes onto the head.
    for p in face.data.color_attributes["Paint coverage"].data:
        p.color = (0, 0, 0, 1)
    face.name = 'Runway | brow plane, bridge, jaw and chin'
    scale = camera.data.ortho_scale/1060
    mat = camera.matrix_world.inverted() @ face.matrix_world
    inv = mat.inverted()
    for p in face.data.vertices:
        v = mat @ p.co
        x, y = 340+v.x/scale, 530-v.y/scale
        jaw = ramp(178, 207, y)
        # In this three-quarter view the lip and chin lie to the right of
        # the neck centre. Carry the jaw forward below the ears and turn
        # under the mouth, keeping the nose bridge and the hairline seated.
        chin = ramp(202, 228, y)
        near = 1-ramp(311, 351, x)
        v.x += scale*(5.55*chin + .55*jaw - 2.3*chin*ramp(349, 370, x)
                      - 2.8*jaw*near)
        v.y -= scale*(2.2*chin - 2.5*jaw*near + 1.7*jaw)
        # Shorten the lower face progressively, keeping the eye and ear
        # anchors fixed and preserving the forward projection of the chin.
        v.y += scale*4.4*ramp(177, 229, y)
        def bulge(u, h, w, d):
            return exp(-((x-u)/w)**2-((y-h)/d)**2)
        v.z += (.026*jaw + .046*chin + .018*bulge(345,220,13,7) + .010*bulge(354,180,5,14)
                + .012*bulge(335,159,22,6) + .009*bulge(367,163,11,5)
                - .010*bulge(325,172,12,6))
        p.co = inv @ v


def photograph(out):
    scene = bpy.context.scene
    parts = setup_photographs()
    head = set(bpy.data.collections['Peach complexion and facial features'].objects)
    visible = head | {seat_neck(scene)}
    for obj in parts:
        obj.hide_render = obj not in visible
    face = next(o for o in head if o.name.startswith('Sculpted brow'))
    r = scene.render
    r.resolution_x, r.resolution_y = 2040, 3180
    r.resolution_percentage = 100
    r.border_min_x, r.border_max_x = 272/680, 400/680
    r.border_min_y, r.border_max_y = 1-294/1060, 1-87/1060
    for node in scene.node_tree.nodes:
        if node.type == 'DILATEERODE':
            node.distance = 4
    uv = face.data.uv_layers.active.data
    orig = [v.uv.copy() for v in uv]
    w, h = bpy.data.images['faces.png'].size
    for name, dx, dy in [('smile', 0, 0), ('sparkle', 627, 0), ('calm', 0, 627), ('male', 0, 0)]:
        if "--male-only" in sys.argv and name != "male":
            continue
        for cell, base in zip(uv, orig):
            cell.uv = (base.x+dx/w, base.y-dy/h)
        if name == 'male':
            sculpt(face, scene.camera)
            bpy.ops.wm.save_as_mainfile(filepath=str(out/'portrait.blend'), copy=True)
        r.filepath = str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)
        if name == 'male':
            # A second exposure gives the true contact edge even where
            # the neck would otherwise hide the contour of the jaw.
            for obj in visible-head:
                obj.hide_render = True
            r.filepath = str(out/'jaw.png')
            bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    directory = Path(sys.argv[-1]).resolve()
    directory.mkdir(parents=True, exist_ok=True)
    photograph(directory)
