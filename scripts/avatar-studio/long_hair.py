"""Studio hair collection. Run in the posed render.py scene with Blender 4.3."""
import argparse
from math import sin, cos, pi, exp
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import hair_lock, linear, PORTRAIT_FRONT, PORTRAIT_RIGHT
from wardrobe_collar import seat_neck
from wardrobe_native import setup_photographs

# Paths in the fitted camera, from root to tip. Each pair is the centre of
# one half of the back volume. Break up symmetric tips at the shoulders.
FALLS = {
    'chocolate': (
        [(309,139),(294,181),(260,221),(289,270),(231,312),(264,356),(231,394),(267,438),(259,477)],
        [(359,136),(385,184),(375,219),(418,253),(381,301),(436,341),(397,389),(420,424),(398,456)]),
    'milktea': (
        [(311,136),(280,182),(289,233),(239,266),(254,317),(270,362),(225,407),(258,444),(247,488)],
        [(356,133),(389,172),(375,207),(416,256),(381,283),(416,327),(399,367),(424,403),(398,436)]),
    'ebony': (
        [(314,132),(291,175),(281,212),(270,261),(262,310),(251,360),(252,409),(257,452),(269,496)],
        [(351,129),(376,165),(383,211),(385,260),(393,312),(400,362),(405,410),(398,460),(386,487)]),
    'twins': (
        [(292,157),(257,163),(237,198),(263,250),(222,305),(248,354),(217,391),(222,422),(254,449)],
        [(376,155),(410,160),(431,191),(408,237),(452,283),(422,324),(451,357),(437,402),(411,421)]),
    'moon': (
        [(307,132),(294,175),(266,209),(280,248),(245,303),(242,343),(268,386),(243,427),(253,463)],
        [(354,140),(371,178),(386,198),(400,234),(380,273),(419,310),(414,362),(391,403),(396,449)])
}
# Temple strands stay in front of the ear on the near side. The far curtain
# is behind the cheek, with the face acting as holdout during exposure.
SIDES = {
    'chocolate':[(304,121),(283,161),(304,197),(274,228),(279,260),(300,280),(291,307)],
    'milktea':[(306,116),(296,155),(275,178),(277,210),(301,233),(281,265),(286,287)],
    'ebony':[(303,121),(289,150),(291,181),(293,219),(287,252),(284,288),(294,318)],
    'twins':[(305,120),(288,151),(299,178),(295,199),(282,214),(286,228),(297,232)],
    'moon':[(305,119),(291,145),(287,168),(308,199),(281,225),(294,259),(285,272)]
}
PAINT = [linear(c) for c in ('49344e','907194','a886ac','bb97b9','edcde4')]


def make_cut(scene, style, material, design=None, base=True):
    # Invert the studio's portrait basis. Fitted guides keep true depth,
    # cross-sectional twist, strand UVs, pigment and the three cel passes.
    camera=scene.camera
    scale=camera.data.ortho_scale/1060
    basis=Matrix((PORTRAIT_RIGHT,PORTRAIT_FRONT,Vector((0,0,1)))).transposed()
    basis=Matrix(((1,0,0),(0,0,1),(0,1,0))) @ basis.inverted()
    transform=(camera.matrix_world @ Matrix.Translation((0,(530-107)*scale,0))
               @ Matrix.Scale(120*scale,4) @ basis.to_4x4()
               @ Matrix.Translation((0,.019,-5.50)))
    parent=bpy.data.collections.new('Long hair | '+style)
    scene.collection.children.link(parent)
    def layer(name):
        col=bpy.data.collections.new(style+' | '+name)
        parent.children.link(col)
        return col
    front,back=layer('front'),layer('back')

    def lock(group, name, path, widths, depth, pigment, phase):
        if design and (name.startswith("ear ") or name=="loose wisp"):
            # Tuck the root into the scalp. A full-width first ring leaves a step.
            path=[(path[0][0]+12,path[0][1]-6),*path[1:]]
            widths=[.08,*widths[1:]]
        rows=[]
        for j,((x,y),w) in enumerate(zip(path,widths,strict=True)):
            t=j/(len(path)-1)
            distance=depth+.026*sin(phase+6*t)
            rows.append(((x-340)/120,distance/(120*scale),5.50-(y-107)/120,w/120,w/245))
        label=style+' | '+name
        bends = ((3.82,.48),(3.07,.29)) if group==back else ()
        hair_lock(label,rows,material,(PAINT[0],PAINT[pigment],PAINT[-1]),phase,
                  lower_bends=bends,facets=16 if design else 48,
                  steps=10 if group==back and design else 4)
        obj=bpy.data.objects[label]
        obj.matrix_world=transform
        for owner in list(obj.users_collection):
            owner.objects.unlink(obj)
        group.objects.link(obj)

    if not base:
        design(lock,front,back)
        return front,back
    # Keep the original fitted crown and part. Use the actual meshes and
    # their material attributes; no earlier haircut image is sampled.
    for obj in bpy.data.collections['Hair | Lilac waves'].objects:
        if obj.name.startswith(('Combed crown','Fine side-swept','Forelock','Brow-skimming','Far temple')):
            front.objects.link(obj)
    for side,base in enumerate(FALLS[style]):
        sign=side*2-1
        straight=style=='ebony'
        twin=style=='twins'
        spread=.53 if twin else .72 if straight else .81
        # The occipital section is tucked close until it clears the ear.
        # Keep the silhouette inside the sleeves except for the loose wisps.
        def fit(x,y):
            tight=.19 if twin else .09 if straight else .12
            near_root=0 if twin else .17*exp(-((y-181)/49)**2)
            return 334+(x-334)*(1-tight-near_root)
        for i in range(11):
            phase=i*2.36+side*.93
            offset=(i-5)*5.8*spread
            strand=[]
            for j,(x,y) in enumerate(base):
                t=j/8
                drift=(3 if straight else 12)*sin(t*6.9+phase)*t
                shift=offset*(.18+min(1,t*3)) + drift*(.62 if twin else .94)
                lift=(8 if straight else 16)*sin(phase)*sin(pi*t)+t**3*(25*cos(phase)-abs(offset)*.68)
                strand.append((fit(x,y)+sign*shift,y+lift))
            width=(.86+.23*sin(phase))*spread
            sizes=[v*width for v in (6,15,16,14,16,14,11,7,.13)]
            lock(back,f'fall {side}.{i}',strand,sizes,-21.96+.033*cos(phase)+i*.009,
                 1+(i in (3,5,7,9))+(i==7),phase)
        # Fine outer locks follow the major curl before peeling away at the end.
        for i in range(4):
            strand=[]
            for j,(x,y) in enumerate(base):
                u=j/8
                # Follow the last full ribbon around the ear and shoulder.
                # Separate only the tapered tip, below the widest bend.
                phase=10*2.36+side*.93
                rim=29*spread*(.18+min(1,u*3))
                rim+=(3 if straight else 12)*sin(u*6.9+phase)*u*(.62 if twin else .94)
                offset=rim+(-9,1,5,-15)[i]*spread+3*sin(8*u+i)
                lift=(8 if straight else 16)*sin(phase)*sin(pi*u)+u**3*(25*cos(phase)-29*spread*.68)
                strand.append((fit(x,y)+sign*(offset+u**3*(i*6-3)),y+lift-(7+i*3)*u*u))
            lock(back,f'accent {side}.{i}',strand,[1,3,4,4.6,3.4,2.5,1.25,.65,.07],
                 -21.81,2+i%2,side+.43+i)
        # A loose pair of locks crosses the outer wave towards the tip.
        for i in range(2):
            strand=[(fit(x,y)+sign*spread*(22+13*cos(j*1.89+side+i)),y-5*i*j)
                    for j,(x,y) in enumerate(base)]
            lock(back,f'ribbon {side}.{i}',strand,[3,6,5,6,5,4,4,2,.14],
                 -21.77-.02*i,3-i,side+2.34*i)
        # Fill the nape, underneath the jaw and behind the neck.
        if not twin:
            lock(back,f'nape {side}',[(336+sign*18,152),(334+sign*26,185),
                 (333+sign*33,224),(329+sign*44,277),(330+sign*51,354)],
                 [16,28,32,32,4],-22.1,1,side+.82)

    if style=='twins':
        # Gather the two tails into small wrapped knots behind the temples.
        for side,x in enumerate((286,386)):
            for j in range(3):
                path=[(x+5,142+j*3),(x-3,145+j*3),(x-9,156+j*3),
                      (x-7,168+j*3),(x-2,175+j*3)]
                lock(back,f'wrap {side}.{j}',path,[1.1,3.2,4,3.5,.3],-21.68+.015*j,3-j%2,j+.37)
    if style=='moon':
        # Shorter tied layer floats above the loose length.
        for i in range(6):
            path=[(302,126),(259+i*5,113),(245+i*4,169),(277+i*4,227),
                  (226+i*6,274),(245+i*5,315),(238+i*4,350+15*sin(i))]
            lock(back,f'gather {i}',path,[4,9,11,10,9,7,.1],-21.74+.014*i,1+i%2,2.1*i)
    for i in range(6):
        near=[(x-(i-2)*4*min(1,.5+j/2)+sin(i*2+j)*j*1.15,
               y+sin(i*1.5)*j*2.2) for j,(x,y) in enumerate(SIDES[style])]
        lock(front,f'ear {i}',near,[5,10,9,8,8,5,.15],-21.11-i*.028,
             (2,2,1,2,1,1)[i],i*1.6)
    for i in range(4):
        far=[(378+(297-x)*.58+i*3, y*(.91+.01*i)+7) for x,y in SIDES[style]]
        far[0]=(357+i,123)
        far[1]=(375+i*2,151)
        lock(front,f'far {i}',far,[7,9,9,8,7,4,.13],-21.75+i*.013,1+i%2,i*1.8)
    guide=[(x-13-8*sin(j*1.9),y+3*j) for j,(x,y) in enumerate(SIDES[style])]
    lock(front,'loose wisp',guide,[2,3,1.5,1.6,1.35,.9,.1],-21.06,2,.68)
    if design: design(lock,front,back)
    return front,back


def shoot(output,style,blend):
    scene=bpy.context.scene
    parts=setup_photographs()
    head=set(bpy.data.collections['Peach complexion and facial features'].objects)
    blockers=head|{seat_neck(scene)}
    material=bpy.data.materials['Painted lilac waves']
    pair=make_cut(scene,style,material)
    parts.update(o for col in pair for o in col.objects)
    output.mkdir(parents=True,exist_ok=True)
    if blend:
        # Leave an editable, dressed outfit in camera view for review.
        for group in ('Hair | Lilac waves','Hair | Cream beret waves','Night coat','Low canvas shoes'):
            bpy.data.collections[group].hide_viewport=True
            bpy.data.collections[group].hide_render=True
        scene.render.use_border=False
        bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()))
        scene.render.use_border=True
    for side,col in enumerate(pair):
        for obj in parts:
            obj.is_holdout=side==0 and obj in blockers
            obj.hide_render=obj.name not in col.objects and not obj.is_holdout
        r=scene.render
        r.border_min_x,r.border_max_x=130/680,520/680
        r.border_min_y,r.border_max_y=1-(545 if side else 345)/1060,1-47/1060
        r.filepath=str((output/('hair-'+style+('-back' if side else '')+'.png')).resolve())
        bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output',type=Path)
    cli.add_argument('--blend',type=Path)
    cli.add_argument('--style',choices=FALLS,required=True)
    args=cli.parse_args(sys.argv[sys.argv.index('--')+1:])
    shoot(args.output,args.style,args.blend)
