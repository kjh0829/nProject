"""Dress each men's upper and trouser block together in the studio camera.

The coloured light passes of each piece also serve the single-item cards.
Keep the joint exposure as material IDs and surface depth so both pieces
can be dyed independently. Only the intersection needs a paired photo.
"""
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
import menswear as m
import collection
import station

# Leave a guard outside the photographed band for triangles across its edge.
X,Y,W,H = 228,392,228,200
SCALE = 2


def block(key, make, upper):
    m.begin(key,0,0,680,1060,0,0)
    make()
    m.finish(key)
    source=bpy.data.objects[key]
    # The same fitted meshes and stance used by the individual colour passes.
    # Keep their original coordinates; bound only the atlas tiles, not the hem.
    ids={}
    points=[]
    colors=[]
    for v in source.data.vertices:
        x,y,z=v.co
        if not (X+2 < x < X+W-2 and Y+2 < -y < Y+H-2):
            continue
        if not upper:
            # Seat the waistband inside the turned coat. Raised pocket trim
            # stays on the trousers, behind the facing, even on the far hip.
            z=.43*z-14-(x-330)*.24
        ids[v.index]=len(points)
        points.append((x,y,z))
        colors.extend((float(upper),float(not upper),max(0,min(1,(z+64)/176)),1))
    faces=[tuple(ids[i] for i in f.vertices) for f in source.data.polygons
           if all(i in ids for i in f.vertices)]
    mesh=bpy.data.meshes.new(key+' | waist')
    mesh.from_pydata(points,[],faces)
    mesh.update()
    attr=mesh.color_attributes.new(name='Cloth',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',colors)
    mesh.materials.append(m.material)
    bpy.data.objects.remove(source,do_unlink=True)
    return mesh


def shoot(city=False):
    uppers={}
    for style in range(5):
        for prefix in ('jacket','look-jacket-'):
            key=prefix+str(style)
            uppers['mens-'+key if prefix=='jacket' else key]=block(
                key,lambda:collection.jacket(str(style)),True)
    key='mantle-starlight-station'
    uppers[key]=block(key,station.conductor,True)
    legs={}
    for style in range(0 if city else 4):
        key='pants'+str(style)
        legs['mens-'+key]=block(key,lambda:m.trousers(style),False)
    make=collection.city_trousers if city else collection.trousers
    for kind in collection.CITY if city else collection.TROUSERS:
        key='look-trouser-'+kind
        legs[key]=block(key,lambda:make(kind),False)
    m.layout.clear()
    # Linked meshes share a single orthographic camera and depth buffer.
    for j,(top,shirt) in enumerate(uppers.items()):
        for i,(bottom,pants) in enumerate(legs.items()):
            pair='wear-'+top+'_'+bottom
            u,v=i*W,j*H
            for mesh in (shirt,pants):
                o=bpy.data.objects.new(pair,mesh)
                o.location=(u-X,Y-v,0)
                m.scene.collection.objects.link(o)
            m.layout[pair]=[X,Y,u,v,W,H]
    m.W,m.H=len(legs)*W,len(uppers)*H
    m.eye.location=(m.W/2,-m.H/2,490)
    m.cam.ortho_scale=max(m.W,m.H)
    m.photograph('dressed',SCALE)


if __name__=='__main__':
    shoot('--city' in sys.argv)
