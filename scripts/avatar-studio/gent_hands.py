"""Reseat both hand meshes in the men's cuffs. Preserve the painted nail UVs."""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from wardrobe_native import setup_photographs


def pose(scene, objects):
    scale=scene.camera.data.ortho_scale/1060
    for obj in objects:
        obj.hide_render=not obj.name.startswith('Hand from cuff |')
        if obj.hide_render:
            continue
        near=obj.name.endswith('near')
        for vertex in obj.data.vertices:
            v=vertex.co
            x,y=340+v.x/scale,530-v.y/scale
            wrist=194 if near else 451
            t=min(1,max(0,(y-483)/76))
            # Slight pronation on the near side and looser fingers at the back.
            axis=wrist+(-.39 if near else .39)*(y-484)
            v.x+=scale*((12 if near else -17)*t**1.65+(x-axis)*(.04-.17*t))
            v.y-=scale*((4 if near else 1)*t+(x-axis)*(.16 if near else -.18)*t)
            v.z+=scale*3*t


def hands(out):
    scene=bpy.context.scene
    pose(scene, setup_photographs())
    r=scene.render
    r.resolution_x,r.resolution_y=1360,2120
    r.resolution_percentage=100
    r.border_min_x,r.border_max_x=145/680,510/680
    r.border_min_y,r.border_max_y=1-590/1060,1-451/1060
    for node in scene.node_tree.nodes:
        if node.type=='DILATEERODE':
            node.distance=2
    r.filepath=str(out/'hands.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'hands.blend'),copy=True)
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    hands(Path(sys.argv[-1]).resolve())
