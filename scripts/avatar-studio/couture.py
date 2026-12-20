"""Render individually sculpted fringes and lengths on the wardrobe camera (Blender)."""
from pathlib import Path
from math import sin, pi
import sys
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from long_hair import make_cut, FALLS, seat_neck, setup_photographs

# Base volume, centre of the part, sweep, fringe length, near lock.
CUTS={
 'chocolate':('chocolate',350,'veil',161,232),
 'peach':('bob',340,'curtain',157,217),
 'ebony':('ebony',350,'sweep',156,264),
 'milktea':('milktea',323,'curtain',156,232),
 'moon':('moon',360,'sweep',160,208),
 'twins':('twins',342,'veil',157,207),
 'cocoa':('short',354,'sweep',160,185),
 'lilac':('wave',329,'curtain',156,238),
 'blossom':('bob',349,'veil',158,213),
 'forest':('bob',336,'blunt',154,205),
 'starlit':('bob',360,'sweep',162,226),
 'coast':('bob',319,'curtain',158,218),
 'cafe':('bob',337,'veil',153,194),
 'mist':('chocolate',338,'veil',164,241),
 'princess':('ebony',340,'blunt',160,224),
 'hush':('wave',356,'sweep',163,251),
 'low':('ebony',320,'curtain',156,213),
 'ribbon':('moon',334,'veil',158,237),
 'plait':('twins',341,'curtain',157,191),
 'bob':('bob',345,'blunt',153,193),
 'aurora':('milktea',354,'sweep',163,261),
 'part':('crop',338,'curtain',153,179),
 'shadow':('crop',345,'veil',160,177),
 'dandy':('crop',358,'sweep',158,180),
 'comma':('crop',326,'curtain',160,181),
 'frost':('crop',340,'veil',161,181),
 'ronin':('ebony',355,'sweep',163,218)
}

def tailor(style,lock,front,back):
    base,part,kind,end,length=CUTS[style]
    def sculpt(name,path,widths,i,pigment=2,level=0,group=None):
        lock(front if group is None else group,name,path,widths,-20.86+.013*i+level,pigment,1.73*i+.37)
    # A hand-combed part. The broad sweeps below belong to the actual crown.
    # Reserve a secondary curl for a change of direction, not a row of tips.
    def sweep(path,widths,i,shade=2):
        sculpt("Silk %s"%i,path,widths,i,shade,-.14+i*.012)
    if kind=='blunt':
        # Flow over the brow in a single narrowing arc, ending just above the
        # far eyebrow. Avoid a circular endcap on a nearly vertical lock.
        sweep([(351,114),(359,127),(361,140),(356,152),(345,159),(337,158)],
              [.18,4.5,6,4.8,1.6,.04],4)
    if style=='princess':
        sweep([(308,126),(294,150),(291,172),(290,201),(291,214),(302,216)],
              [3,13,12,12,11,.6],4)
    if style in ('chocolate','mist','twins','frost','ribbon','cafe'):
        x={'chocolate':349,'mist':342,'twins':337,'frost':351,'ribbon':346,'cafe':354}[style]
        sweep([(351,114),(x+8,130),(x+7,147),(x+3,156),(x-5,end+1)],
              [.3,4.6 if style!='mist' else 6,4.3,2.5,.1],4)
        if style in ('mist','frost','twins'):
            sweep([(351,119),(357,132),(358,145),(360,155),(365,161)],
                  [.18,1.7,2.1,1,.09],5,2)
    if base in ('crop','short'):
        side={'part':181,'dandy':186,'shadow':193,'frost':185,'comma':176,'cocoa':197}[style]
        sweep([(299,138),(296,149),(298,161),(301,170),(303,side)],
              [.1,6,8,6,.1],6)
    if style=='shadow':
        sweep([(347,117),(331,126),(322,141),(326,153),(326,156),(319,160)],
              [.1,3,5,4,1.5,.1],3)
    if style=='comma':
        sweep([(344,112),(361,126),(366,141),(361,156),(349,158)],
              [.2,9,11,6,.1],3)
    if style=='hush':
        sweep([(320,128),(302,150),(307,181),(313,199),(299,216),(293,220)],
              [.2,7,8,5,2,.1],5)
    if base not in ('crop','short'):
        sweep([(303,140),(295,166),(306,188),(305,197),(298,min(207,length))],
              [.24,1.65,1.24,.72,.07],6)
    if style in ('low','ronin','plait'):
        for o in list(back.objects):back.objects.unlink(o)
        for sign in ([-1,1] if style=='plait' else [-1]):
            for i in range(9):
                points=[]
                for j in range(22):
                    t=j/21
                    wave=sin(5*pi*t+i*2*pi/3)*9 if style=='plait' else 13*sin(8*t+i*.15)
                    points.append((335+sign*(36+44*min(1,t*4)+(i-4)*2+wave),161+287*t+sin(i)*8*t))
                sculpt('tail %s.%s'%(sign,i),points,[12*(1-j/23)**.4 for j in range(21)]+[.1],i,1+i%3,-1,back)
    if style in ('ribbon','aurora','hush'):
        for side in [-1,1]:
            for i in range(6):
                path=[(334+side*(42+24*sin(t*.51)+i*2+10*sin(t+i*.21)),133+t*(19 if style=='hush' else 35)+i*3) for t in range(10)]
                sculpt('feather %s.%s'%(side,i),path,[2,5,6,7,6,6,5,3,2,.05],i,1+i%3,-1,back)

def shoot(output,style):
    scene=bpy.context.scene
    parts=setup_photographs()
    scene.render.use_simplify=True
    scene.render.simplify_subdivision_render=0
    blockers=set(bpy.data.collections['Peach complexion and facial features'].objects)|{seat_neck(scene)}
    base=CUTS[style][0]
    short=base not in FALLS
    def design(lock,front,back):
        if short:
            for col in (front,back):
                for obj in list(col.objects):col.objects.unlink(obj)
            for obj in bpy.data.collections['Hair | Lilac waves'].objects:front.objects.link(obj)
            scale=scene.camera.data.ortho_scale/1060
            length,taper={'wave':(.93,.05),'bob':(.58,.13),'short':(.29,.24),'crop':(.20,.26)}[base]
            if style=='bob':length=.445
            for obj in list(front.objects):
                cropped=base in ('crop','short')
                if cropped and obj.name.startswith(('Off-silhouette','Near shoulder | loose','Far temple | returning')):
                    front.objects.unlink(obj)
                    continue
                mat=scene.camera.matrix_world.inverted()@obj.matrix_world
                inv=mat.inverted()
                points=obj.data.vertices if obj.type=='MESH' else [p for spline in obj.data.splines for p in spline.bezier_points]
                for p in points:
                    x,y,z=mat@p.co
                    d=max(0,530-y/scale-157)
                    if cropped and d:
                        # A curled bob compressed vertically leaves loops beside the ears.
                        # Guide the cut ends back into the jaw and separate the sideburns.
                        drift=min(1,d/105)
                        side=1 if x>0 else -1
                        extent={'shadow':.24,'comma':.15,'dandy':.19,'part':.17,'frost':.23,'cocoa':.32}[style]
                        tip=({'shadow':47,'dandy':39,'part':40,'frost':43,'comma':40,'cocoa':44}[style] if side<0 else 38)
                        x=x*(1-drift*.89)+(.89*drift*(side*tip-3))*scale
                        y+=(1-extent)*d*scale
                        p.co=inv@Vector((x,y,z))
                    else:
                        p.co=inv@Vector((x-(x+4*scale)*min(1,d/80)*taper,y+(1-length)*d*scale,z))
        part,kind=CUTS[style][1:3]
        scale=scene.camera.data.ortho_scale/1060
        for obj in list(front.objects):
            if not obj.name.startswith(('Brow-skimming','Fine side-swept','Forelock','Far temple')):
                continue
            if obj.name.startswith('Brow-skimming') and kind in ('blunt','curtain'):
                front.objects.unlink(obj)
                continue
            mat=scene.camera.matrix_world.inverted()@obj.matrix_world
            inv=mat.inverted()
            for p in obj.data.vertices:
                x,y,z=mat@p.co
                px,py=340+x/scale,530-y/scale
                t=max(0,min(1,(py-105)/55))
                d=part-351
                # Keep the root buried inside the scalp and the tips above the lashes.
                dx=d*(1-t)*min(1,max(0,(py-101)/24))*.50
                dy=0
                if kind=='curtain':
                    dx-=t*max(0,1-abs(px-332)/35)*9
                    dy=-max(0,1-abs(px-343)/34)*t*9
                if kind=='sweep':
                    dy=t*(3 if style in ('dandy','hush') else -1)
                if kind=='blunt': dy=-t*1.5
                p.co=inv@Vector((x+dx*scale,y-dy*scale,z))
        tailor(style,lock,front,back)
    pair=make_cut(scene,'ebony' if short else base,bpy.data.materials['Painted lilac waves'],design,not short)
    parts.update(o for group in pair for o in group.objects)
    scene.eevee.taa_render_samples=5
    r=scene.render
    r.resolution_percentage=200
    for side,col in enumerate(pair):
        if not len(col.objects):continue
        for obj in parts:
            obj.is_holdout=side==0 and obj in blockers
            obj.hide_render=obj.name not in col.objects and not obj.is_holdout
        r.border_min_x,r.border_max_x=140/680,530/680
        r.border_min_y,r.border_max_y=1-(551 if side else 360)/1060,1-52/1060
        r.filepath=str((output/(style+('-back' if side else '')+'.png')).resolve())
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    out,*styles=sys.argv[sys.argv.index('--')+1:]
    folder=Path(out).resolve()
    folder.mkdir(parents=True,exist_ok=True)
    model=bpy.data.filepath
    for i,style in enumerate(styles or CUTS):
        if i:
            bpy.ops.wm.open_mainfile(filepath=model)
        shoot(folder,style)
