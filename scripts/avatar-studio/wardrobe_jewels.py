"""Small enamel pins in the orthographic studio, in shoulder seam coordinates."""
import sys
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
import render as rig
from wardrobe_collar import camera_pixel_size


def photograph(folder):
    scene = bpy.context.scene
    camera = scene.camera.matrix_world
    sx,sy = camera_pixel_size(scene)
    for obj in list(scene.objects):
        if obj.type in ("MESH","CURVE"):
            bpy.data.objects.remove(obj,do_unlink=True)
    scene.render.use_border = False
    scene.eevee.taa_render_samples = 10

    def bead(x,y,z,w,h,material,angle=0):
        point = camera @ Vector(((x-340)*sx,(530-y)*sy,-10+z*sx))
        obj = rig.sphere("Pin",point,(sx*w,sy*h,sx*min(w,h)*.8),material)
        obj.rotation_euler = camera.to_euler()
        obj.rotation_euler.rotate_axis("Z",angle)

    def capture(key):
        scene.render.filepath = str((folder/(key+".png")).resolve())
        bpy.ops.render.render(write_still=True)
        for o in scene.objects:
            if o.type=="MESH":
                o.hide_render = True

    cream = rig.material("Opal","ffefdb",.25)
    pink = rig.material("Rose enamel","db4979",.38)
    gold = rig.material("Champagne","fcc366",.32,metal=.25)
    indigo = rig.material("Ribbon","3d315f",.51)
    # A two-tier rosette and a short pearl drop.
    for i in range(5):
        bead(304+i*.8,291+4*i,1,1.6,2.4,gold)
    bead(308,310,2,3.7,5,cream)
    for ring in (0,1):
        for i in range(6):
            theta=(i+ring*.5)*pi/3
            radius=9-4*ring
            bead(303+radius*cos(theta),282-radius*sin(theta),4*ring,
                 7.6-ring*2,5.1-ring,pink if not ring else cream,theta)
    bead(303,282,8,4,4,gold)
    capture("acc-camellia")
    for side in (-1,1):
        angle=.23*side
        bead(304+side*9,298,0,4.5,15,indigo,.38*side)
        bead(304+side*11,281,3,11,8.5,indigo,angle)
        bead(304+side*12,283,6,8,3.4,gold,angle)
        bead(304+side*12,284,7,7,2.4,indigo,angle)
    bead(304,283,9,6.4,7.3,gold)
    bead(304,283,12,4,5,cream)
    capture("acc-satin")


if __name__ == "__main__":
    photograph(Path(sys.argv[-1]))
