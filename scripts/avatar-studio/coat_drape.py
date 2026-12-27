"""Photograph two open fronts from the tailored night.blend, over unaltered skirts."""
from pathlib import Path
import sys
from math import exp

import bpy
import bmesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
from coat_study import opening


def fit_skirt(coat, camera, full):
    shell = next(o for o in coat if o.name.startswith('Tailored night coat'))
    mesh = shell.data
    view = camera.matrix_world.inverted() @ shell.matrix_world
    inverse = view.inverted()
    unit = camera.data.ortho_scale / 1060
    if len(mesh.vertices) % 64 or len(mesh.polygons) != (len(mesh.vertices)//64-1)*63:
        raise ValueError('Expected 64 columns, far edge to near')
    # Keep the pockets, their hardware and the waist in place. Spread the
    # side seams most, turning the binding towards the viewer as it falls.
    for vertex in mesh.vertices:
        p = view @ vertex.co
        y = 530-p.y/unit
        if y <= 400:
            continue
        col = vertex.index % 64
        far = col < 30
        t = max(0, (y-519)/100)
        edge = col if far else 63-col
        seam = min(1, edge/(11 if far else 19))
        ease = t*t/(t+.19)*1.19
        if far:
            spread = (21 if full else 18) + (18 if full else 12)*seam**.85
            # Smooth the turn above the widest pleats without hitting the hand.
            p.x += unit*seam*(4.6 if full else 2.3)*exp(-((y-580)/34)**2)
        else:
            spread = -((11 if full else 8) + (5 if full else 3)*seam)
            # Round the side over the hip without moving the pocket.
            p.x -= unit*seam**3*(10 if full else 7.5)*exp(-((y-518)/43)**2)
        p.x += unit*spread*ease
        p.z += unit*ease*(8*(1-seam) + 3*exp(-((edge-4)/2.5)**2))
        if far:
            # The turned-up far corner wraps over the skirt instead of
            # ending in a point halfway up the thigh.
            p.y -= unit*6*seam*t**3
        vertex.co = inverse @ p
    opening(coat, camera)
    # Expose only the front, including thickness and the bound inside
    # edges. The back is behind the skirt and must never fill the slit.
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        hidden = [v for v in bm.verts if 15 <= v.index % 64 <= 39
                  and 530-(view @ v.co).y/unit > 390]
        bmesh.ops.delete(bm, geom=hidden, context='VERTS')
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()


def photograph(directory):
    scene = bpy.context.scene
    coat = set(bpy.data.collections['Night coat'].objects)
    shell = next(o for o in coat if o.name.startswith('Tailored night coat'))
    original = shell.data
    directory.mkdir(exist_ok=True, parents=True)
    scene.render.border_min_y = 1-660/1060
    scene.render.border_max_y = 1-420/1060
    for name in ('flare', 'bell'):
        shell.data = original.copy()
        fit_skirt(coat, scene.camera, name == 'bell')
        scene.render.filepath = str(directory/(name+'.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    photograph(Path(sys.argv[-1]).resolve())
