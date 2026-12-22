"""Separate menswear dress form in the runway camera. Blender 4.3, no imported body.
Vertex channels are dyed cloth, pearl and metallic thread. All measurements are
in wardrobe camera units. Keep the head, wrist and accessory sockets stationary.
"""
import bpy, sys, json
from pathlib import Path
from math import sin,cos,pi,sqrt,exp
out=Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
W,H=1900,1000
cam=bpy.data.cameras.new('Runway orthographic')
eye=bpy.data.objects.new('Camera',cam)
scene.collection.objects.link(eye)
scene.camera=eye
eye.location=(W/2,-H/2,490)
cam.type='ORTHO'
cam.ortho_scale=W
cam.clip_end=1200
material=bpy.data.materials.new('Cel silk | diffuse, pearl, gold')
material.use_nodes=True
tree=material.node_tree
light=tree.nodes.new('ShaderNodeEmission')
attribute=tree.nodes.new('ShaderNodeVertexColor')
attribute.layer_name='Cloth'
tree.links.new(attribute.outputs[0],light.inputs[0])
tree.links.new(light.outputs[0],tree.nodes.get('Material Output').inputs[0])
layout={}
fabric=(.85,.015,0)
ink=(.14,.017,.008)
satin=(.09,.87,.015)
gold=(.04,.04,.91)
shade=(.38,.048,.018)

def begin(key,x,y,w,h,u,v):
    global offset,vertices,polygons,colors
    layout[key]=[x,y,u,v,w,h]
    offset=(u-x,v-y)
    vertices,polygons,colors=[],[],[]
def vertex(x,y,z,tone,lum=1):
    vertices.append((x+offset[0],-y-offset[1],z))
    colors.append(tuple(min(1,c*lum) for c in tone)+(1.,))
def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],polygons)
    mesh.update()
    attr=mesh.color_attributes.new(name='Cloth',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',[n for color in colors for n in color])
    mesh.materials.append(material)
    scene.collection.objects.link(bpy.data.objects.new(name,mesh))

def samples(rows):
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        for j in range(5):
            u=j/5
            yield tuple(x+(y-x)*u+u*(1-u)*((1-u)*(2*x-y-p)+u*(2*y-x-q))*.36
                        for p,x,y,q in zip(rows[max(0,i-1)],a,b,rows[min(len(rows)-1,i+2)]))
    yield rows[-1]

def tube(rows,color=fabric,fold=0,bend=0):
    # Cross-sections (height, centre, half-width, depth, radius in depth).
    start=len(vertices)
    steps=64
    for j,(y,x,r,z,d) in enumerate(samples(rows)):
        for i in range(steps):
            a=i*pi*2/steps
            u,v=sin(a),cos(a)
            crease=fold*(.64*sin(y*.16+u*4)+.3*sin(y*.26-u*6)+.37*sin(a*9))
            lum=.53+.47*max(0,v-.26*u)+.034*crease+.07*exp(-((u+.48)/.14)**2)
            vertex(x+(r+crease)*u,y+bend*u,z+(d+crease)*v,color,lum)
            if j:
                k=start+j*steps+i
                n=start+j*steps+(i+1)%steps
                polygons.append((k-steps,n-steps,n,k))
def panel(points,z,color=fabric,light=1):
    a=len(vertices)
    for x,y in points:vertex(x,y,z,color,light*(.97+.073*sin(x/18)))
    polygons.append(tuple(range(a,a+len(points))))
def stitch(points,z,r=.9,color=ink):
    a=len(vertices)
    for j,(x,y) in enumerate(points):
        x0,y0=points[max(0,j-1)]
        x1,y1=points[min(len(points)-1,j+1)]
        dx,dy=x1-x0,y1-y0
        m=r/max(.01,sqrt(dx**2+dy**2))
        for t in (-m,m):vertex(x+dy*t,y-dx*t,z,color)
        k=a+2*j
        if j:polygons.append((k-2,k-1,k+1,k))
def stud(x,y,r,z=90,color=gold):
    def ring(x,y,r):return [(x+r*cos(i*pi/8),y+r*sin(i*pi/8)) for i in range(16)]
    panel(ring(x,y+.8,r+.6),z,ink)
    panel(ring(x,y,r),z+.4,color)
    panel(ring(x-.22*r,y-.34*r,.4*r),z+.8,satin)
def badge(x,y,r,z=90):
    for f,c in [(1,ink),(.83,gold),(.53,fabric)]:
        panel([(x,y-r*f),(x+r*f*.71,y),(x,y+r*f),(x-r*f*.71,y)],z,c)
        z+=.4
    stud(x,y,r*.18,z)

# Men's block, broader shoulder line and straight side seam. The arms curve
# through independent elbow sections before seating at the common wrist.
def jacket(style):
    long=style in (2,4)
    sport=style in (0,1)
    cuff=style in (0,1,3)
    hem=[468,477,515,463,532][style]
    for side in (-1,1):
        wrist=10 if side>0 else 0
        def arm(rows,color=style):
            tone=satin if color==1 else fabric
            tube([(y,329+side*x,w,-7 if side<0 else -28,w*.85) for y,x,w in rows],tone,.69,side*-6)
        arm([(268,58,1),(273,65,16),(280,70,19),(295,77,23),(335,87,21),(365,96,19),
             (382,103,21),(396,106,19),(408,112,19),(443,122-wrist*.63,17),(467,130-wrist,17),(477,133-wrist,14)])
        for dy,tone in [(0,shade),(2,fabric),(10,satin if sport else gold),(13,shade)]:
            tube([(468+dy,329+side*(131-wrist),16.8,7,17),(471+dy,329+side*(133-wrist),16,7,17)],tone,0,side*-6)
        if sport:
            for j in range(2):
                stitch([(329+side*(101-j*4),329),(329+side*(109-j*4),361),(329+side*(117-j*4),389)],32,1.2,satin if not style else shade)
    if style==3:
        for s in [-1,1]:
            tube([(228,331+s*45,4,-64,2),(239,331+s*43,28,-57,16),(264,330+s*41,35,-50,21),(298,330+s*38,17,-55,18)],fabric,1)
    rows=[(249,330,25,3,29),(255,330,44,4,39),(265,330,69,5,47),(281,330,80,5,50),
          (308,330,77,6,54),(343,331,69,9,53),(383,331,63,9,48),(420,330,62,9,46),
          (447,330,67,8,51),(hem-10,330,70 if cuff else 74,7,52),(hem,330,66 if cuff else 74,7,52)]
    tube(rows,fabric,.66 if not long else .42)
    if cuff:
        for dy,c in [(0,shade),(2,fabric),(9,satin if sport else shade),(12,shade)]:
            tube([(hem-11+dy,330,67,16,56),(hem-7+dy,330,67,16,56)],c)
    # Panels sit on the front face. Keep the gathered waist clear of the hand sockets.
    for s in [-1,1]:
        x=336+s*39
        path=[(x-10*s,417),(x+8*s,441)]
        if long:path=[(x-13,434),(x+9,433)]
        stitch(path,73,3,shade)
        stitch(path,74,1.1,gold if style==4 else fabric)
    if style==2:
        panel([(307,250),(353,250),(373,269),(343,393),(302,276)],71,satin)
        panel([(325,253),(354,253),(345,274),(333,274)],74,ink)
        panel([(310,250),(335,250),(327,277)],76,satin)
        panel([(354,250),(341,250),(353,277)],76,satin)
        panel([(331,273),(347,273),(350,343),(343,362),(335,340)],73,shade)
        for s in (-1,1):
            lapel=[(340+s*22,250),(340+s*39,285),(340+s*25,290),(340+s*36,298),(343,398)]
            panel(lapel,74,shade)
            stitch(lapel,76,.9,gold)
        stitch([(343,397),(330,514)],76,1.3,ink)
        for y in (398,437):stud(343-(y-398)/10,y,3.4)
    else:
        if style==4:
            for y in (302,327,352,377,402):
                stitch([(312,y),(342,y+3),(368,y-1)],74,1.35,gold)
                for x in (312,368):stud(x,y,3.1)
        if style!=3:
            stitch([(340,260),(343,353),(341,hem)],76,2.1,ink)
            stitch([(340,260),(343,353),(341,hem)],77,.72,gold if long else satin)
            for y in range(288,hem-6,32):
                if style==1:stud(342,y,3.1)
        else:
            pocket=[(290,403),(370,403),(384,450),(276,450),(290,403)]
            panel(pocket[:-1],73,fabric,.84)
            stitch(pocket,74,1,shade)
            for x in [310,362]:
                stitch([(x,266),(x-4,307),(x,337 if x<330 else 321)],79,1.8,satin)
                stud(x,337 if x<330 else 321,2.4)
        if style in (0,3,4):
            tube([(237,330,22,48,35),(241,330,28,48,35),(259,330,32,48,35),(268,330,30,48,35)],shade,0,1)
            stitch([(304,243),(332,246),(356,243)],88,1.4,gold if style==4 else satin)
            stitch([(340,246),(340,269)],88,1.35,ink)
            if style==0:stud(340,258,2.6)
        else:
            for w,c,z in [(6,shade,81),(2,satin,82)]:
                stitch([(306,250),(316,262),(338,270),(350,266),(356,251)],z,w,c)
    if style not in (2,4):
        stitch([(291,326),(321,328)],77,1.65,shade)
        badge(307,312,11 if style==1 else 8)

def trousers(style):
    wide=[0,6,3,-2][style]
    for s in (-1,1):
        def pos(x):return 330+(x if s>0 else -x*1.88)
        rows=[(437,18,25),(464,18,37),(492,21,41),(521,23,40),(561,29,39),
              (633,36,33),(664,39,32),(689,41,31),(709,43,29),(737,44,30),
              (820,51,24),(884,54,21),(905,55,22),(919,56,21),(943,56,20)]
        tube([(y,pos(x),r+wide*min(1,max(0,(y-500)/118)),2 if s<0 else -4,r) for y,x,r in rows],fabric,.61)
        path=[(pos(x)+s*3,y) for y,x,r in rows[3:]]
        stitch(path,49,.7,shade if style==3 else (.64,.03,.02))
        if style in (1,2):
            stitch([(pos(x)+s*(r+wide-8),y) for y,x,r in rows[4:]],52,1.8,satin if style==1 else shade)
        if style==2:
            x=pos(30)+s*16
            pocket=[(x-15,556),(x+14,556),(x+12,609),(x-6,614),(x-19,609)]
            panel(pocket,58,shade)
            panel([(x-14,558),(x+14,558),(x+12,573),(x-16,579)],60,fabric)
            stud(x,571,2)
        if style!=1:
            tube([(923,pos(56),22+wide,13,27),(941,pos(56),21+wide,13,28)],shade)
    tube([(435,330,57,12,43),(455,330,62,12,45),(485,330,67,9,45),(508,330,61,3,39),(525,332,43,0,31),(536,333,16,-2,25),(543,333,1,-3,12)],fabric,.46)
    stitch([(344,463),(344,500),(335,516)],70,.95,shade)
    for s in (-1,1):
        stitch([(334+s*38,467),(334+s*45,486),(334+s*60,497)],70,1.35,shade)

def shoes(style):
    high=style==1
    for side,x in enumerate([225,386]):
        d=side*29
        rows=[(909 if high else 939,0,25),(953,0,26),(968,.17,25),(980,.48,29),
              (991,.84,30+side*11),(1000,1,31+side*17),(1009,1,31+side*17)]
        def form(rows,c,z):
            tube([(y,x+u*d,r,z,r*.81) for y,u,r in rows],c)
        form(rows,fabric,0)
        form([(1004,1,31+side*17),(1009,1,32+side*17),(1017,1,31+side*17),(1020,1,28+side*14)],shade if high else satin,17)
        form([(1014,1,32+side*17),(1019,1,29+side*16)],ink,23)
        form([(rows[0][0],0,26),(rows[0][0]+8,0,26)],shade,20)
        if style==2:
            stitch([(x-12,958),(x+d*.56,982),(x+13+d*.61,974)],58,3.5,gold)
            stud(x-6,971,3)
        else:
            for i in range(5):
                u=x+side*(7+6*i)
                y=951+i*7
                stitch([(u-10,y),(u+11,y+4)],60,1.6,satin)
                stitch([(u-10,y+5),(u+11,y-1)],61,1.2,satin)
                stud(u-11,y+2,1.8)
            stitch([(x-21+13*side,978),(x-15+15*side,992),(x+9+d,996),(x+21+d,990)],63,1.6,satin)
        if high:badge(x-11,927,7)

def photograph(name,density=2):
    scene.render.engine='BLENDER_EEVEE_NEXT'
    scene.eevee.taa_render_samples=5
    scene.view_settings.view_transform='Raw'
    scene.render.film_transparent=True
    scene.render.resolution_x=W*density
    scene.render.resolution_y=H*density
    scene.render.resolution_percentage=100
    scene.render.filepath=str(out/(name+'.png'))
    (out/'layout.json').write_text(json.dumps(layout))
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    for i in range(5):
        name='jacket'+str(i)
        begin(name,140,210,380,340,i*380,0)
        jacket(i)
        finish(name)
    for i in range(4):
        name='pants'+str(i)
        begin(name,164,422,308,536,i*308,353)
        trousers(i)
        finish(name)
    for i in range(3):
        name='kicks'+str(i)
        begin(name,182,893,304,146,1250,351+150*i)
        shoes(i)
        finish(name)
    photograph('menswear')
