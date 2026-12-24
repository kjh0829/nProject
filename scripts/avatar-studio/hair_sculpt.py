"""Build the portrait hair meshes in a fresh Blender scene, fitted to the studio head."""
from math import cos, sin, pi, exp
from pathlib import Path
import sys
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from wardrobe_collar import seat_neck
from hair_guides import lilac, part
from expansion_guides import SERIES
from gent_guides import CUTS
from male_guides import MENS


def studio(model):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    with bpy.data.libraries.load(str(model)) as (source,target):
        target.collections=['Peach complexion and facial features']
        target.objects=[n for n in source.objects if n.startswith(('Shared orthographic outfit camera','Taper from jaw to collar'))]
    scene.collection.children.link(target.collections[0])
    for ob in target.objects:
        scene.collection.objects.link(ob)
        if ob.type=='CAMERA':
            scene.camera=ob
    r=scene.render
    r.engine='CYCLES'
    scene.cycles.samples=5
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=0
    scene.view_settings.view_transform='Standard'
    r.film_transparent=True
    r.image_settings.color_mode='RGBA'
    r.resolution_x,r.resolution_y=680,1060
    r.resolution_percentage=400
    r.use_border=True
    r.border_min_x,r.border_max_x=208/680,460/680
    r.border_min_y,r.border_max_y=1-334/1060,1-60/1060
    r.use_crop_to_border=True
    bpy.context.view_layer.update()
    blockers=list(target.collections[0].objects)+[seat_neck(scene)]
    for ob in blockers:
        ob.hide_render=False
        ob.is_holdout=True
    return scene


def smooth(a,b,v):
    t=min(1,max(0,(v-a)/(b-a)))
    return t*t*(3-2*t)


def samples(path):
    """Hermite rails with tangent lengths limited at closely spaced control points."""
    p=[Vector(v) for v in path]
    def slope(i):
        before=p[max(0,i-1)]
        after=p[min(len(p)-1,i+1)]
        return (after-before)/(after.xy-before.xy).length
    for i,(a,b) in enumerate(zip(p,p[1:])):
        d=(b.xy-a.xy).length
        m,n=slope(i)*d,slope(i+1)*d
        steps=max(6,round(d*1.6))
        for j in range(steps+int(i==len(p)-2)):
            t=j/steps
            v=a+(b-a)*(3-2*t)*t*t+m*t*(1-t)**2+n*t*t*(t-1)
            dv=(b-a)*6*t*(1-t)+m*(1-4*t+3*t*t)+n*t*(3*t-2)
            yield v,dv.xy.normalized(),(i+t)/(len(p)-1)


def pigment():
    # Emission keeps the painter's values stable across machines. Mesh attributes
    # carry the key light and the separate brush pass in linear space.
    mat=bpy.data.materials.new('Gouache | violet ink, cel base and silk glints')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    nodes.clear()
    def node(kind,label,x,y):
        n=nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        n.label=label
        return n
    base=node('VertexColor','01   Cel & contact shadows',-580,100)
    base.layer_name='Cel'
    ink=node('VertexColor','02   Strands & glints',-580,-160)
    ink.layer_name='Silk'
    mix=node('MixRGB','03   Painted light',-310,60)
    mix.blend_type='ADD'
    mix.inputs[0].default_value=1
    out=node('OutputMaterial','Studio plate',150,60)
    emit=node('Emission','Shadeless exposure',-80,60)
    link=mat.node_tree.links.new
    link(base.outputs[0],mix.inputs[1])
    link(ink.outputs[0],mix.inputs[2])
    link(mix.outputs[0],emit.inputs[0])
    link(emit.outputs[0],out.inputs[0])
    return mat


def sculpt(scene,style,design):
    mat=pigment()
    root=bpy.data.collections.new('Portrait | '+style)
    scene.collection.children.link(root)
    scale=scene.camera.data.ortho_scale/1060
    world=scene.camera.matrix_world.copy()
    groups={}
    def lock(label,path,z,tone,shine=1):
        # Width is a half-width. The rounded crown and side locks use
        # different focal planes so the head can occlude the far curtain.
        prefix=label.split()[0]
        if prefix not in groups:
            groups[prefix]=bpy.data.collections.new(style+' | '+prefix)
            root.children.link(groups[prefix])
        index=len(root.all_objects)
        phase=index*2.39996
        width=max(p[2] for p in path)
        sides=12 if width<2 else 42
        points,polys,colors,glints=[],[],[],[]
        for row,((x,y,radius),tan,t) in enumerate(samples(path)):
            radius=max(.04,radius)
            # Rounded ellipsoidal sections twist gently with the guide.
            twist=.26*sin(6*t+phase)
            for j in range(sides):
                theta=2*pi*j/sides
                u,v=sin(theta),cos(theta)
                px=x-tan.y*radius*u
                py=y+tan.x*radius*u
                pz=z+.009*sin(phase+5*t)+scale*radius*(v*.47+twist*u*.33)
                if style in MENS and prefix=='Sweep':
                    # Sink the root below the previous lock instead of exposing a sharp join.
                    pz-=.10*(1-smooth(0,.17,t))
                points.append(((px-340)*scale,(530-py)*scale,pz))
                # Form shadow, a narrow warm rim and local ink between locks.
                side=u*(-tan.y*.76+tan.x*.41)
                light=.46*v+.39*side-.14*tan.x
                edge=(1-abs(u))*radius
                shade=smooth(-.05,.21,light+twist)
                rootshade=1-smooth(.02,.27,t)
                value=tone+23*v+18*side+19*shade-24*rootshade-13*t**3
                value+=6*sin(7*u+phase+4*t)+4*sin(17*u+phase+t*2)
                value-=22*exp(-((u+.35+.20*sin(t*5+phase))/.051)**2)*sin(t*pi)**2
                value+=6*sin(35*u+phase+t*3)*max(0,v)
                value-=13*(1-shade)
                if width>6:
                    value-=9*(1-smooth(.2,.8,v))
                value+=14*exp(-((edge-.85)/.32)**2)*shade
                # A broken, sloping arc across the crown; secondary highlights
                # belong to the bends of the waves instead of a horizontal stripe.
                fiber=u+.08*sin(t*6+phase)
                f=sin(13*fiber+phase)+.6*sin(24*fiber+2*phase)+.55*sin(45*fiber)
                height=py-121-.0037*(px-341)**2+1.8*sin(phase)+u*2.0
                lower=py-219-.007*(px-333)**2-6*cos(phase)-5*u
                strength=shine*(.65 if style in ("part","dandy",*CUTS) else .83)*max(0,v)*smooth(.8,4,radius)
                mist=exp(-(height/10)**2)*30+exp(-(lower/14)**2)*18
                brush=smooth(3.9,1.4,abs(height+.52*f)-f*1.25)
                wave=exp(-((lower+.7*f)/3.3)**2)
                spec=strength*(mist+max(0,51+22*f)*brush+wave*(47+15*f))
                ridge=exp(-((fiber-.35*sin(phase))/.045)**2)
                spec+=strength*ridge*(7+17*exp(-(height/22)**2))
                if style.startswith('chocolate'):
                    # A softer return where the lower waves turn toward the key.
                    curl=py-319-.004*(px-328)**2+9*sin(phase)+4*u
                    spec+=strength*(25*exp(-(curl/15)**2)+
                                    (30+9*f)*exp(-((curl+f)/3.8)**2))
                if style in MENS:
                    # Low, tapered sides stay in shadow. Break the reflection at the part.
                    value-=smooth(133,170,py)*13
                    spec*=.72+.20*cos(phase)
                    # A broken secondary rim separates the near temple from the nape.
                    if prefix in ('Sweep','Temple'):
                        value+=5*sin(22*fiber+phase)*v
                        value+=13*exp(-((edge-1.3)/.5)**2)*max(0,side)
                if width<2:
                    value=tone+10*v
                value=34+(value-34)*smooth(.01,min(.80,.32*radius),edge)
                base=max(18,min(224,value))
                a=(base/255)**2.2
                b=(min(255,base+spec)/255)**2.2-a
                colors.extend((a,a,a,1))
                glints.extend((b,b,b,1))
                if row:
                    k=row*sides+j
                    h=row*sides+(j+1)%sides
                    polys.append((k-sides,h-sides,h,k))
        mesh=bpy.data.meshes.new(label)
        mesh.from_pydata(points,[],polys)
        for key,data in [('Cel',colors),('Silk',glints)]:
            attr=mesh.color_attributes.new(name=key,type='FLOAT_COLOR',domain='POINT')
            attr.data.foreach_set('color',data)
        mesh.materials.append(mat)
        obj=bpy.data.objects.new(label,mesh)
        obj.matrix_world=world
        groups[prefix].objects.link(obj)
    design(lock)
    return root


def shoot(model,folder,names=()):
    scene=studio(model)
    if any(key in MENS for key in names):
        if not all(key in MENS for key in names):
            raise ValueError('Photograph the two head shapes separately')
        from portraits import sculpt as sculpt_male
        head=next(ob for ob in scene.objects if ob.name.startswith('Sculpted brow'))
        sculpt_male(head,scene.camera)
        bpy.context.view_layer.update()
    designs={'lilac':lilac,'part':part,**SERIES,**CUTS,**MENS}
    groups={key:sculpt(scene,key,designs[key]) for key in names or ('lilac','part')}
    for name in groups:
        for label,collection in groups.items():
            collection.hide_render=collection.hide_viewport=label!=name
        r=scene.render
        x,y,right,bottom=(176,100,488,510) if name.endswith('-back') else (208,60,460,334)
        r.border_min_x,r.border_max_x=x/680,right/680
        r.border_min_y,r.border_max_y=1-bottom/1060,1-y/1060
        scene.render.filepath=str(folder/(name+'-ink.png'))
        bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'hair.blend'),compress=True)


if __name__=='__main__':
    source,output,*names=sys.argv[sys.argv.index('--')+1:]
    model,folder=Path(source).resolve(),Path(output).resolve()
    folder.mkdir(parents=True,exist_ok=True)
    shoot(model,folder,names)
