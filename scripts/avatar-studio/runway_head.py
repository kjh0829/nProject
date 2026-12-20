"""New jaw, brow, UVs and expression exposures in the original camera."""
import sys
from pathlib import Path
from math import exp
import bpy
sys.path.insert(0,str(Path(__file__).parent))
from wardrobe_native import setup_photographs
from wardrobe_collar import seat_neck

scene=bpy.context.scene
parts=setup_photographs()
head=set(bpy.data.collections['Peach complexion and facial features'].objects)
neck=seat_neck(scene)
visible=head|{neck}
for obj in parts:
    obj.hide_render=obj not in visible
face=next(o for o in head if o.name.startswith('Sculpted brow'))
scale=scene.camera.data.ortho_scale/1060
mat=scene.camera.matrix_world.inverted()@face.matrix_world
inv=mat.inverted()
for p in face.data.vertices:
    v=mat@p.co
    y=530-v.y/scale
    # Keep the hinges, temples, bridge and lobe on the glasses' registration.
    t=min(1,max(0,(y-181)/36))
    v.x+=(v.x-6*scale)*.16*t
    v.y-=4.0*t*scale
    v.z+=.021*t
    p.co=inv@v
uv=face.data.uv_layers.active.data
w,h=bpy.data.images['faces.png'].size
orig=[v.uv.copy() for v in uv]
scene.eevee.taa_render_samples=8
r=scene.render
r.border_min_x,r.border_max_x=225/680,422/680
r.border_min_y,r.border_max_y=1-292/1060,1-70/1060
for expression,dx,dy in (('smile',0,0),('sparkle',627,0),('calm',0,627)):
    for i,(cell,base) in enumerate(zip(uv,orig)):
        x,y=base.x*w,(1-base.y)*h
        pt=mat@face.data.vertices[face.data.loops[i].vertex_index].co
        u,v=340+pt.x/scale,530-pt.y/scale
        centre=171 if u<348 else 176.7
        d=v-centre
        # Longer, narrower eyes, lower straight brow and a less glossy lip.
        y+=d*2.1*exp(-(d/9)**2)-11*exp(-((d+15)/5)**2)
        y+=(v-207)*1.1*exp(-((v-207)/6)**2)
        cell.uv=((x+dx)/w,1-(y+dy)/h)
    r.filepath=str(Path(sys.argv[-1]).resolve()/('male-'+expression+'.png'))
    bpy.ops.render.render(write_still=True)
