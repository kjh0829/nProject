"""Blender -b -t 4 -P scripts/avatar-studio/long_hair.py
Render five independent back sections in studio pixel coordinates.
Each lock is a tapered tube with a cel ramp across its ridges.
"""
import bpy, math, os, random
from math import sin, cos, pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
scene.render.resolution_percentage=100
scene.render.resolution_x,scene.render.resolution_y=1600,410
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=os.path.abspath('docs/assets/studio-wardrobe/locks-v1.png')
bpy.ops.object.camera_add(location=(800,-205,900))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=1600
palettes=[
 ['352032','52313b','6c3e3b','895144','a66d53','dfa976'],
 ['111325','1d1d32','282942','373853','4c5071','9399c3'],
 ['694350','926050','bb8c67','d8ae81','edd09d','fff3ce'],
 ['702b52','a1486a','cc6183','e27e97','faabb4','ffddd6'],
 ['493360','60467d','8263a6','a889c3','d3b7df','fff1fc']]
def material(code):
    mat=bpy.data.materials.new(code)
    mat.use_nodes=True
    tree=mat.node_tree
    ink=tree.nodes.new('ShaderNodeEmission')
    ink.inputs[0].default_value=[(int(code[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
    tree.links.new(ink.outputs[0],tree.nodes['Material Output'].inputs[0])
    return mat
rng=random.Random(53)
for style,pal in enumerate(palettes):
    mats=[material(x) for x in pal]
    for side in [-1,1]:
        for k in range(11):
            f=k/10
            length=[299,323,282,233,302][style]+rng.uniform(-22,21)-f*24
            start=157 if style!=3 else 168
            phase=side*.52+f*.9
            verts=[];faces=[];shades=[]
            N=112; M=22
            for i in range(N+1):
                t=i/N
                y=start+length*t
                flare=1-math.exp(-3.6*t)
                swell=sin(pi*t)
                x=side*((6+45*f)*(1-flare)+(6+80*f)*flare)
                x-=t*13
                if style in (0,2):
                    x+=side*(sin(t*(12 if style==0 else 15)+phase)*16+sin(t*5-1)*7)*flare
                    x+=12*sin(5*t)*t
                elif style==1:
                    x+=side*(9*swell-7*t*t)+5*t*t*sin(6*t+phase)
                elif style==3:
                    x=side*(36+f*9+(36+38*f)*flare+12*sin(8*t+f)*swell+12*sin(14*t)*t)
                else:
                    x+=side*flare*(12*sin(9*t+phase)+9*swell)-27*swell
                radius=(12+5*swell)*(1-t**3.3)**.72+.09
                if k==10:radius*=.19
                if style==3:radius*=.73
                radius*=min(1,.28+8*t)
                for j in range(M):
                    a=j*2*pi/M
                    verts.append((160+style*320+x+cos(a)*radius,120-y,10*cos(k*2)+sin(a)*radius*.73+7*sin(8*t+phase)))
                    if not i:continue
                    n=(i-1)*M+j;q=(i-1)*M+(j+1)%M
                    faces.append((n,q,q+M,n+M))
                    ramp=sin(a+.25)+.12*sin(10*t+phase)+.08*sin(k*4)-.22*(1-f)
                    shade=0 if ramp<.12 else 1 if ramp<.32 else 2 if ramp<.65 else 3
                    if j in [3,8] and shade>=2:shade-=1
                    if ramp>.68 and sin(16*t+phase)>.7:shade+=1
                    if j in [4,5] and k%2 and sin(16*t+phase)>.97:shade=5
                    shades.append(shade)
            mesh=bpy.data.meshes.new('Ribbon')
            mesh.from_pydata(verts,[],faces)
            for mat in mats:mesh.materials.append(mat)
            mesh.polygons.foreach_set('material_index',shades)
            scene.collection.objects.link(bpy.data.objects.new('Locks %d'%style,mesh))
bpy.ops.render.render(write_still=True)
