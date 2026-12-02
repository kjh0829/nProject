"""Photograph the wire frames around the posed face in the studio camera."""
from math import cos, pi, sin

import bpy
from mathutils import Vector

from render import material, strand


def photograph_glasses(scene, head, output):
    camera = scene.camera
    frame = camera.data.view_frame(scene=scene)
    unit = (max(v.x for v in frame)-min(v.x for v in frame))/680

    def world(x, y, depth):
        return camera.matrix_world @ Vector(((x-340)*unit, (530-y)*unit, depth))

    face = next(obj for obj in head if obj.name.startswith("Sculpted brow"))
    surface = face.evaluated_get(bpy.context.evaluated_depsgraph_get())
    inv = surface.matrix_world.inverted()
    direction = camera.matrix_world.to_quaternion() @ Vector((0,0,-1))
    hit, point, _, _ = surface.ray_cast(inv @ world(350,178,0), inv.to_3x3() @ direction)
    if not hit:
        raise ValueError("Expected the nasal bridge beneath the glasses")
    bridge = (camera.matrix_world.inverted() @ (surface.matrix_world @ point)).z + .050

    plum = material("Plum enamel wire", "62414f", .39, metal=.16)
    brass = material("Champagne bridge and hinges", "ba8d5c", .36, metal=.25)
    glint = material("Polished upper edge", "edcbab", .34)
    jewel = material("Rose hinge enamel", "a55476", .43)
    pieces = set()

    def wire(name, coords, radius, mat, closed=False, radii=None):
        obj = strand(name,[world(x,y,bridge+dz) for x,y,dz in coords],
                     radius*unit,mat,radii=radii)
        obj.data.splines[0].use_cyclic_u = closed
        pieces.add(obj)

    # The near and far pupils in the fixed three-quarter portrait are at
    # (327,171) and (367,176). The far round lens foreshortens in this view.
    for name, cx, cy, rx, ry, pitch in (
            ("Near",327,172.5,19.5,14.8,.075),
            ("Far",366.3,176.2,12.0,13.2,-.22)):
        def rim(t):
            dx=rx*cos(t)
            return (cx+dx,cy+ry*sin(t)+pitch*dx,-.036-(cx+dx-349)*.0012)
        wire(name+" plum eyewire",[rim(i*pi/8) for i in range(16)],.92,plum,True)
        edge=[(x,y-.18,z+.005) for x,y,z in (rim((1.12+i*.06)*pi) for i in range(5))]
        wire(name+" rim glint",edge,.32,glint,radii=[.2,.8,1,.75,.15])

    wire("Raised saddle bridge",[(346,171.8,-.026),(348.9,170.8,-.005),
         (351.8,170.8,0),(354.6,174.1,-.032)],.86,brass)
    # Both arms turn back towards the ears. The face is a holdout during
    # photography and the selected fringe covers the hinges in the wardrobe.
    wire("Near temple",[(308,169,-.010),(304.8,168,-.036),(299,165,-.113),
         (294,164,-.217),(292.7,169,-.294)],.89,plum,radii=[1,1,.9,.8,.55])
    wire("Far temple",[(378,173,-.067),(379.7,171.5,-.100),(378,168,-.195),
         (373,166,-.34)],.78,plum,radii=[1,1,.75,.4])
    for side,x,y,z in [(-1,308,169,-.004),(1,378,173,-.057)]:
        wire("Gold hinge",[(x-side,y+.4,z),(x+side*.9,y-.3,z),
             (x+side*3,y-1,z-.014)],.87,brass)
        wire("Petal pin",[(x,y-.1,z+.002),(x+side*.8,y-2.9,z+.004),
             (x+side*1.8,y-1.3,z+.003),(x,y-.1,z+.002)],.46,jewel)

    visible = pieces | head
    props = [obj for obj in scene.objects if obj.type in {"CURVE","MESH"}]
    original = [(obj,obj.hide_render,obj.is_holdout) for obj in props]
    render = scene.render
    samples, compositing = scene.eevee.taa_render_samples, render.use_compositing
    try:
        for obj in props:
            obj.hide_render = obj not in visible
            obj.is_holdout = obj in head
        # Thin metal has its own dark enamel edge. A second 2px body outline
        # would close the bridge and obscure the eye at wardrobe scale.
        render.use_compositing = False
        scene.eevee.taa_render_samples = 48
        render.border_min_x, render.border_max_x = 282/680, 390/680
        render.border_min_y, render.border_max_y = 1-202/1060, 1-144/1060
        render.filepath = str((output/"acc-glasses.png").resolve())
        bpy.ops.render.render(write_still=True)
    finally:
        for obj, hidden, holdout in original:
            obj.hide_render, obj.is_holdout = hidden, holdout
        for obj in pieces:
            bpy.data.objects.remove(obj,do_unlink=True)
        scene.eevee.taa_render_samples, render.use_compositing = samples, compositing
