"""Menswear dress form in the runway camera. Fit the portrait neck before exposure.
Vertex channels are dyed cloth, pearl and metallic thread. All measurements are
in wardrobe camera units. Keep the head, wrist and accessory sockets stationary.
"""
import bpy, sys, json
from pathlib import Path
from math import sin,cos,pi,sqrt,exp
sys.path.insert(0,str(Path(__file__).resolve().parent))
import cloth_light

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
    global offset,vertices,polygons,colors,block
    block=key
    layout[key]=[x,y,u,v,w,h]
    offset=(u-x,v-y)
    vertices,polygons,colors=[],[],[]


def ease(a,b,y):
    u=min(1,max(0,(y-a)/(b-a)))
    return u*u*(3-2*u)


sleeve_side=0


def runway_turn(x,y,z):
    """Project the same three-quarter stance on the shell, facings and trims.

    The head and hands have their own fixed sockets. The near arm swings
    outward from a lower shoulder. The far arm recedes behind the body.
    """
    near=x<330
    shoulder=ease(240,279,y)*(1-ease(305,438,y))
    torso=ease(248,316,y)
    hip=ease(302,463,y)
    # Turn the centre front round the rib cage, narrowing the far panel.
    # Use the same arc on surface stitches regardless of their depth bias.
    radius=(x-335)/70
    front=max(0,1-radius*radius)
    turn=12*ease(249,355,y)+4*hip
    shift=7*shoulder+10*hip
    dx=shift+turn*front-(x-330)*(.035*torso+.058*shoulder)
    dy=(x-330)*(-.083*shoulder+.055*hip)
    dz=-(x-330)*.24*torso
    if sleeve_side:
        # Do not transfer hip motion to the elbows or wrists.
        dx=(12*(1-ease(266,466,y)) if near else -2*shoulder)
        dy=(6 if near else -5)*shoulder
        dz=(10 if near else -9)*shoulder
    else:
        # The holdout and the rolled stand must keep the portrait's exact
        # neck opening. Ease the change of angle out across the clavicles.
        neck=(1-ease(259,309,y))*(1-ease(24,64,abs(x-330)))
        turn=max(-1,min(1,(330-x)/48))*ease(234,284,y)
        dx+=(turn*1.6-dx)*neck
        dy+=((x-330)*.069*ease(234,284,y)-dy)*neck
        dz+=(turn*min(24,.23*abs(x-330))-dz)*neck
    return x+dx,y+dy,z+dz


def stride(x,y,z):
    # The right leg bears the weight. Carry the left thigh forward, easing
    # back onto the same ankle sockets used by every pair of boots.
    hip=1-ease(515,622,y)
    front=max(0,1-((x-338)/74)**2)
    near=x<330
    shift=(13+4*(1-ease(307,354,x)))*(1-ease(567,899,y))
    dx=shift+hip*(12*front-(x-338)*.065)
    # Ease the high hip into the band below a cropped blouson.
    dx+=9*(1-ease(464,535,y))*(1-ease(269,312,x))
    dx-=12*(1-ease(443,498,y))*ease(360,398,x)
    # Shape the seat below the fixed waistband. Leave the fly and the two
    # inseams in place. The supporting (far) thigh falls almost vertically.
    dx+=8.5*ease(459,520,y)*(1-ease(527,603,y))*(1-ease(267,306,x))
    dx-=3.6*ease(461,509,y)*(1-ease(542,644,y))*ease(365,400,x)
    knee=ease(525,670,y)*(1-ease(695,899,y))
    dx+=(7.5 if near else -1.4)*knee
    dy=hip*(x-337)*.055+(-8 if near else 2)*knee
    dz=(12 if near else -10)*knee
    # Keep waistband coverage and shorten the low seat while leaving the knee fixed.
    return x+dx,y+dy-10*ease(469,542,y)*(1-ease(555,665,y)),z+dz


def stance(x,y,z):
    if block.startswith(('jacket','mantle-','look-jacket-','look-man')):
        # A second dress form for the theme collection only. Keep the
        # collar, sleeve heads and wrist casts on the original rig.
        if block.startswith('look-jacket-'):
            cut=int(block[-1])
            if sleeve_side:
                ease_in=ease(272,315,y)*(1-ease(416,466,y))
                axis=329+sleeve_side*(76+.34*(y-300))
                x-=(x-axis)*ease_in*(.09 if cut in (1,3) else .045)
            else:
                dart=ease(283,389,y)*(1-ease(394,495,y))
                x-=(x-330)*dart*[.045,.055,.033,.065,.045][cut]

        centre=0 if sleeve_side else 1
        lift=ease(234,284,y)*(1-ease(395,478,y))
        belt=ease(335,466,y)*centre
        hip=9*belt
        elbow=exp(-((y-376)/55)**2) if sleeve_side else 0
        # Give the upper chest and shoulder caps room without shifting the wrists.
        u,v,w=runway_turn(x+hip-4*lift-elbow,y,z)
        t=ease(240,282,y)*(1-ease(322,428,y))
        if sleeve_side:
            u+=sleeve_side*(5.5*t+2*ease(315,372,y)*(1-ease(375,448,y)))
            # The rear arm used to merge with the waist all the way to the
            # wrist on the hoodie. Rotate only its elbow away from the ribs.
            if sleeve_side>0:
                drop=405 if block in ('jacket3','jacket3-yoke','look-jacket-3') else 382
                u+=4.5*ease(295,356,y)*(1-ease(drop,463,y))
        else:
            u+=(u-337)*(.08*t+.042*ease(330,390,y)*(1-ease(418,488,y)))
            w+=2*t
            if block in ('jacket0','jacket1','jacket3','jacket3-yoke','look-jacket-0','look-jacket-1','look-jacket-3'):
                v+=8*ease(374,460,y)
        return u,v,w
    if block.startswith('kicks') and x>320:
        # The planted shoe is farther away in the reference camera.
        y-=8*ease(946,1002,y)
    return x,y,z


def vertex(x,y,z,tone,lum=1):
    x,y,z=stance(x,y,z)
    vertices.append((x+offset[0],-y-offset[1],z))
    colors.append(tuple(min(1,c*lum) for c in tone)+(1.,))
def finish(name):
    # Pose the fitted tubes, pockets and braids in the same camera pass.
    if block.startswith(('pants','look-trouser-')):
        a,b=offset
        for i,(x,y,z) in enumerate(vertices):
            u,v,w=stride(x-a,-y-b,z)
            vertices[i]=(u+a,-v-b,w)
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

def trouser_light(y, u, v, side, tailored):
    # A pressed front and two short opposing folds where the knees flex.
    # Use the rotating surface rather than a line pasted across the silhouette.
    knee=y-(688 if side<0 else 701)
    outside=u*side
    high=exp(-((knee+8*outside)/8)**2)*ease(-.6,.74,outside)
    low=exp(-((knee-22-9*outside)/7)**2)*(1-ease(-.6,.66,outside))
    if side>0:
        # The supporting knee is straighter: less compression on the cloth.
        high*=.7
        low*=.45
    press=exp(-((u+.21)/(.1 if tailored else .25))**2)
    drape=ease(525,601,y)*(1-ease(819,914,y))
    return (1+max(0,v)*(.12*press*drape-.21*high-.14*low
            -.075*exp(-((y-556)/50)**2)*(1-ease(-.64,.15,outside))))


def tube(rows,color=fabric,fold=0,bend=0,*,bodice=False,leg=0,style=None):
    # Cross-sections (height, centre, half-width, depth, radius in depth).
    start=len(vertices)
    steps=64
    for j,(y,x,r,z,d) in enumerate(samples(rows)):
        for i in range(steps):
            a=i*pi*2/steps
            u,v=sin(a),cos(a)
            crease=fold*(.64*sin(y*.16+u*4)+.3*sin(y*.26-u*6)+.37*sin(a*9))
            lum=.53+.47*max(0,v-.26*u)+.034*crease+.07*exp(-((u+.48)/.14)**2)
            if fold:
                # Cool half-tones at the sides and a broken rim facing the key.
                lum-=.105*ease(.43,.66,u)
                lum+=.072*exp(-((u+.77)/.08)**2)
                lum-=.019*crease
            if leg:
                lum*=trouser_light(y,u,v,leg,fold<.3)
                lum*=cloth_light.trouser(style,y,u,v,leg)
            elif style is not None and sleeve_side:
                lum*=cloth_light.sleeve(style,y,u,v,sleeve_side)
            if bodice:
                lum*=chest_light(x+r*u,y,u,v)*cloth_light.jacket(style,y,u,v)
                if block in ('jacket4','look-jacket-4'):
                    # Settle into the same light field as the flared panels.
                    lum+=(uniform_light(u)-lum)*ease(381,420,y)
                # The front edge of the bodice is cut away inside the stand.
                neckline=15*max(0,v)**2*(1-ease(248,278,y))
            else:
                neckline=0
            # The cuff sits at an angle. At the sleeve cap the same rake
            # would lift the outer edge above the shoulder seam.
            rake=bend*ease(265,326,y) if sleeve_side else bend
            px,pz=x+(r+crease)*u,z+(d+crease)*v
            if leg and y<586:
                # Build both front halves into one rise. The inseams meet
                # above the fork, then follow a shallow arc onto each thigh.
                inside=-leg*u
                seam=326-2*ease(459,545,y)
                # Keep the two front panels joined through the dyed fly.
                # The ink border needs two pixels of cloth above the split.
                span=max(0,y-547)
                edge=seam+leg*(.76*sqrt(span)+.046*span-.48)
                join=ease(-.2,1,inside)*(1-ease(553,586,y))
                px+=(edge-(x-leg*(r+crease)))*join
                hip=(px-329)/73
                fall=1-ease(490,566,y)
                front=fall*ease(-.1,.39,v)
                surface=8+45*sqrt(max(0,1-hip**2))
                pz+=(surface-pz)*front
                light=.56+.46*sqrt(max(0,1-hip**2))-.12*hip
                lum+=(light-lum)*front
                lum*=1-.27*join*ease(495,546,y)
                # Short opposing tension folds run away from the centre seam.
                line=y-(530 if leg<0 else 533)+.32*abs(px-seam)
                lum*=1+(.07*exp(-((line-4)/3)**2)-.11*exp(-(line/3)**2))*max(0,v)*ease(.09,.79,inside)
            vertex(px,y+neckline+rake*u,pz,color,lum)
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

def chest_light(x,y,u,v):
    # Key on the near clavicle, cel shadow on the receding side, and
    # contact shade under the collar. Keep the three dye channels separate.
    key=.11*exp(-((u+.43)/.33)**2)
    far=.21*ease(.38,.59,u)
    shade=.32*exp(-((x-335)/34)**2-((y-269)/13)**2)
    if block in ('jacket3','jacket3-yoke','look-jacket-3'):
        arc=281-16*((x-330)/52)**2
        shade+=.27*exp(-((y-arc)/5)**2)*(1-ease(42,59,abs(x-330)))
    return 1+(key-far-shade)*max(0,v)*(1-ease(350,443,y))


def collar(style):
    # A closed stand with an inner wall, rolled lip, inset piping and foot.
    # The camera sees more of the left side. The low point sits under the
    # chin, not at the midpoint of the projected neck.
    shirt=style==2
    hood=style==3
    rib=style==1
    stand=(.48,.025,.012)
    cloth,trim=[(stand,satin),(shade,satin),((.04,.91,.015),(.12,.68,.015)),
                (fabric,(.66,.04,.012)),(stand,gold)][style]
    # height fraction, radial ease, surface and light
    bands=[(.62,-4,ink,.72),(.03,-4,ink,.68),(0,-2,ink,.82),(0,0,cloth,1.2),
           (.06,1,cloth,1.14),(.14,1,cloth,1),(.15,1,trim,1),(.25,1,trim,1),
           (.26,1,cloth,.93),(.62,.9,cloth,1.08),(.94,0,cloth,.84),
           (.96,0,ink,.98),(1,0,ink,.95)]
    start=len(vertices)
    steps=112
    for j,(t,extra,color,gain) in enumerate(bands):
        for i in range(steps):
            a=2*pi*i/steps
            u,v=sin(a),cos(a)
            front=max(0,cos(a-.38))
            radius=(26 if rib else 24)+t*(7 if hood else 5)+extra
            x=330+u*radius
            top=(245 if rib else 232 if hood else 234)+v*6+front**2*(10 if rib else 12)+3*u
            bottom=(260 if rib else 258)+v*7+front**2*9+4*u
            if hood:
                top+=5*front**4
                bottom+=3*front**3
                x+=u*2.1*sin(t*pi)
            if shirt:
                top=238+v*5+front**2*8+2*u
                bottom=262+v*6+front**2*4+3*u
            y=top*(1-t)+bottom*t
            z=26+v*(30+extra+12*t)+(6 if shirt else 16)*t
            lum=.45+.58*max(0,v-.35*u)+.12*exp(-((u+.65)/.13)**2)
            if hood:
                lum*=1+.09*sin(t*2*pi)-.24*exp(-((t-.65+.14*u)/.095)**2)
            if rib and j>=8:lum*=.94+.06*cos(a*46)
            vertex(x,y,z,color,lum*gain)
            if j:
                k=start+j*steps+i
                n=start+j*steps+(i+1)%steps
                polygons.append((k-steps,n-steps,n,k))


def uniform_light(u):
    return .52+.49*sqrt(max(0,1-u*u))-.14*u


def uniform_fronts():
    """Two curved fronts with a rolled return, piping and a short walking vent."""
    for side in (-1,1):
        def section(u,v):
            # The near hip projects further than the standing side.
            outer=330+side*(60+ease(0,1.2,v)*(22 if side<0 else 17))
            opening=341+side*(13*ease(.69,1,v)-.38)
            end=520+3*sin(pi*u)-6*u**4-5*(1-u)**6
            y=420+(end-420)*v
            x=opening+(outer-opening)*u
            a=(x-330)/(abs(outer-330)+.1)
            ridge=exp(-((u-.68-.08*v)/.063)**2)*v
            trough=exp(-((u-.75-.08*v)/.063)**2)*v
            depth=11+51*sqrt(max(0,1-a*a))+ridge*2.1-trough*2.3
            light=uniform_light(a)+.097*ridge-.195*trough
            return x,y,depth,light
        start=len(vertices)
        n=64
        # Return underneath the outer wool along the last three sections.
        folds=[(i/32,0,0,1) for i in range(33)]+[(1,1,-.7,.79),(1,1.75,-2,.49),(1,1.4,-4,.36)]
        for j,(v,dy,dz,light) in enumerate(folds):
            for i in range(n+1):
                x,y,z,value=section(i/n,v)
                vertex(x,y+dy,z+dz,fabric,light*value)
                if i and j:
                    k=start+j*(n+1)+i
                    polygons.append((k-n-2,k-n-1,k,k-1))
        # The inner braid follows the opening and turns into the hem binding.
        curve=[section(.016,i/48)[:2] for i in range(34,47)]
        curve+=[section(i/64,.964)[:2] for i in range(2,65)]
        stitch(curve,75,1.32,ink)
        stitch(curve,76,.72,gold)
        stitch([section(i/64,.938)[:2] for i in range(3,64)],75,.48,shade)
        stitch([section(.56+.055*v,v)[:2] for v in (i/32 for i in range(6,30))],73,.52,shade)
        # A folded welt with short turned ends instead of a flat pocket line.
        x=336+side*39
        flap=[(x-14,432),(x+12,431),(x+11,441),(x-11,443)]
        panel(flap,78,shade)
        panel([(x-13,433),(x+11,432),(x+10,439),(x-10,441)],79,fabric,.86)
        stitch(flap[:2],81,1.45,ink)
        stitch(flap[:2],82,.78,gold)
        stud(x,437,1.24,83)


def folded_hood():
    """A dropped hood with two bias folds rolling from the nape onto the clavicle."""
    # Each section runs from the inside of the hood to the hem resting on
    # the sweatshirt. Bring the front lip around the neck, never across it.
    for side in (-1,1):
        near=side<0
        def pt(m,y,z):
            return (330+side*m,y,z)
        # Inner, outer anchor in the camera. The near fold is longer and
        # rolls further onto the chest than the one on the far shoulder.
        rows=[
            (23,236,-21,23,239,-24),
            (24,235,  9,31,238, -7),
            (26,239, 25,41,244 if near else 245, 8),
            (27,245, 46,51 if near else 44,250,28),
            (26,251, 56,54 if near else 46,256,43),
            (21,258, 68,52 if near else 43,263,57),
            (14,264, 77,41 if near else 35,271,65),
            ( 7,267, 83,22,280 if near else 274,78),
            (-1,270, 86, 4,282 if near else 278,82),
            (-8 if near else -3,273, 86,-7 if near else -1,277,85)
        ]
        start=len(vertices)
        stations=list(samples(rows))
        n=30
        for j,(m,y,z,a,b,c) in enumerate(stations):
            t=j/(len(stations)-1)
            # Soft crest with a small turned-in hem. Separate the dark
            # inside return from the lit lip even on pale fabric.
            amp=sin(t*pi)
            crease=.28+.24*t+.095*sin(3*pi*t)
            for i in range(n+1):
                u=i/n
                edge=exp(-((u-crease)/.145)**2)
                tuck=exp(-((u-.78+.12*t)/.088)**2)
                depth=amp*(3.5*edge+4*sin(pi*u)-1.35*tuck)
                x=m+(a-m)*u
                height=y+(b-y)*u-amp*2.6*sin(pi*u)
                light=(.46+.4*ease(.08,.38,u)+.145*edge-.17*tuck
                       -.18*ease(.86,1,u)+.07*amp-.08*side)
                # The key catches one broken ridge, not a bright ring.
                light-=.11*exp(-((t-.54-.16*u)/.055)**2)
                color=ink if i in (0,n) else (.67,.122,.017) if i==n-3 else fabric
                vertex(*pt(x,height,z+(c-z)*u+depth),color,light)
                if i and j:
                    k=start+j*(n+1)+i
                    polygons.append((k-n-2,k-n-1,k,k-1))


def pouch():
    """Curved patch pocket with two slanted entries and a rolled lower hem."""
    start=len(vertices)
    rows,steps=25,56
    for j in range(rows+1):
        v=j/rows
        radius=39+15*ease(.08,.91,v)
        for i in range(steps+1):
            u=2*i/steps-1
            x=330+radius*u
            y=402+48*v-3*u*u
            z=76-7*u*u+3*sin(v*pi)
            opening=exp(-((abs(u)-.91)/.09)**2)*sin(pi*v)
            value=.94-.14*u-.2*u*u+.05*sin(v*2*pi)-.38*opening
            color=shade if i in (0,steps) or j in (0,rows) else fabric
            vertex(x,y,z,color,value)
            if i and j:
                k=start+j*(steps+1)+i
                polygons.append((k-steps-2,k-steps-1,k,k-1))
    for s in (-1,1):
        seam=[(330+s*(39+15*ease(.08,.91,j/16)),399+48*j/16) for j in range(17)]
        stitch(seam,81,1.4,shade)
        stitch([(x-s*1.6,y) for x,y in seam],82,.6,(.7,.15,.02))


def jacket(style):
    global sleeve_side
    long=style==4
    sport=style in (0,1)
    cuff=style in (0,1,3)
    hem=[468,477,515,463,532][style]
    for side in (-1,1):
        sleeve_side=side
        wrist=10 if side>0 else 0
        def arm(rows,color=style):
            tone=satin if color==1 else fabric
            tube([(y,329+side*x,w,-7 if side<0 else -28,w*.85) for y,x,w in rows],tone,.32,side*-6,style=style)
        # The shoulder cap carries the width. Keep the set-in armhole round,
        # trim the inside of the elbow and release just below it, with the
        # extra ease of fleece and leather gathered above the same cuff.
        extra=[0,1.9,0,3,-.5][style]
        arm([(263,55,3),(266,62,10),(272,69,15+extra*.35),(284,75,19.5+extra*.78),
             (301,80,21.2+extra),(324,85,20.1+extra*.95),(350,91,18.5+extra*.85),
             (373,98,17.3+extra*.73),(385,101,16.8+extra*.65),
             (400,106,17.8+extra*.84),(417,113-wrist*.32,17.7+extra*.8),
             (443,124-wrist*.8,16.3+extra*.5),(458,128-wrist,16.5+extra*.55),
             (469,131-wrist,16.5),(476,133-wrist,15)])
        for y,x,a in [(377,99,14),(389,102,10)]:
            x=329+side*x
            panel([(x-side*a,y-5),(x+side*6,y+3),(x-side*6,y+1)],31,shade,1.35)
            stitch([(x-side*(a-1),y),(x-side*5,y+3),(x+side*2,y+4)],33,.5,(.76,.13,.04))
        if style==1:
            badge(329+side*83,307,12)
        for lo,hi,tone in [(0,2,shade),(2,10,fabric),(10,13,satin if sport else gold),(13,16,shade)]:
            tube([(468+h,329+side*(130-wrist+h*.24),16.8-h*.05,7,17)
                  for h in (lo,hi)],tone,0,side*-6)
        if sport:
            for j in range(2):
                stitch([(329+side*(100-j*4),329),(329+side*(107-j*4),361),(329+side*(115-j*4),389)],32,1.2,satin if not style else shade)
    sleeve_side=0
    # Carry the clavicle into the sleeve head, then turn the side seam
    # under the chest. The three short cuts gather into the same waistband.
    rows=[(249,330,25,3,29),(255,330,44,4,39),(265,330,68,5,47),(277,330,76,5,50),
          (295,330,77.5,6,54),(316,330,74,7,54),(345,331,66,9,52),
          (381,331,62,9,48),(420,330,62,9,46)]
    if long:
        rows.append((426,330,62,9,46))
        uniform_fronts()
    else:
        rows.extend([(440,330,64,8,48),(hem-11,330,67,7,51),(hem,330,65,7,52)])
    fullness=[-1,2.5,0,3.5,-2][style]
    tube([(y,x,r+fullness*ease(294,370,y)*(1-ease(418,hem,y)),z,d) for y,x,r,z,d in rows],
         fabric,.65 if not long else .42,bodice=True,style=style)
    for side in (-1,1):
        def crease(y,width,rise):
            edge=330+side*(61+fullness)
            panel([(edge,y),(edge-side*width,y+rise),(edge-side*7,y+7)],69,shade,1.36)
            stitch([(edge-side*4,y+8),(edge-side*width*.65,y+rise*.84+4)],70,.63,(.76,.12,.05))
        if cuff:
            crease(349,21,-19)
            crease(432,36,16)
            crease(442,18,6)
        if style==0:
            stitch([(330+side*41,258),(330+side*53,277),(330+side*60,307),
                    (330+side*65,325)],73,1.1,shade)
            stitch([(330+side*42,259),(330+side*54,277),(330+side*61,306)],74,.52,satin)
            for j in range(8):
                x=330+side*(31+4*j)
                stitch([(x,458),(x,466)],89,.5,shade)
    if cuff:
        for dy,c in [(0,shade),(2,fabric),(9,satin if sport else shade),(12,shade)]:
            tube([(hem-11+dy,330,67,16,56),(hem-7+dy,330,67,16,56)],c)
    # Panels sit on the front face. Keep the gathered waist clear of the hand sockets.
    if not long and style!=3:
        for s in [-1,1]:
            x=336+s*39
            path=[(x-10*s,417),(x+8*s,441)]
            stitch(path,73,3,shade)
            stitch(path,74,1.1,fabric)
    if style==4:
        for y in (302,327,352,377,402):
            x=347-max(0,y-362)*.05
            stitch([(x-34,y-1),(x-16,y+2),(x,y+3),(x+13,y+1),(x+22,y-2)],74,1.35,gold)
            stud(x-34,y-1,3.1)
            stud(x+22,y-2,3.1)
    collar(style)
    if style!=3:
        placket=[(343,262 if style==1 else 253),(346,282),(346,321),(346,362),(341,492 if long else hem)]
        stitch(placket,86,2.1,ink)
        stitch(placket,87,.72,gold if long else satin)
        if style==1:
            for x,y in [(346,288),(348,320),(347,352),(346,384),(344,416),(343,448)]:
                stud(x,y,3.1)
    else:
        folded_hood()
        pouch()
        # Themed scarves and the short cape have their own fastening.
        if block!='jacket3':
            return
        for x,y,tip in [(312,263,335),(351,265,320)]:
            stud(x,y,3.5,90)
            cord=list(samples([(x,y),(x-1,y+9),(x-4,298),(x-3,tip-5)]))
            stitch(cord,91,2.34,shade)
            stitch(cord,92,1.56,satin)
            stitch([(x-3,tip-6),(x-3,tip+1)],94,2,ink)
            stitch([(x-3,tip-6),(x-3,tip)],95,1.52,gold)
            stitch([(x-3.5,tip-5),(x-3.5,tip-2)],96,.52,satin)
    if style==0:
        stitch([(344,262),(340,278)],95,1.65,gold)
        stud(344,262,2.8,96)
        stitch([(269,335),(310,339),(348,338),(391,331)],72,.77,shade)
    if style not in (3,4):
        stitch([(291,326),(321,328)],77,1.65,shade)
        badge(307,312,11 if style==1 else 8)

def trousers(style, *, ease_at=(0,0,0,0), patch=True, cropped=0, flare=0):
    # Half widths for denim, track, cargo and tailored trousers. Set the
    # volume before sewing, so tape, seam and folds share the fitted curve.
    heights=(437,464,492,521,561,600,633,664,689,709,737,774,820,866,884,905,919,943)
    cuts=(
        (28,36,36,35.5,35,33,31,29.3,28.1,27.2,26.4,25,23.5,22.6,22.3,21.7,21,20),
        (28,36,36,35.5,35.5,34,32,30.4,29.2,28.3,27.4,25.9,23.8,23,22.6,21.9,21,20),
        (28,36,36,35.5,35.5,34,32,30.2,28.9,28.1,27.6,26.5,24.8,23.4,22.9,22,21,20),
        (28,36,35.7,35,34.4,32.2,30,28.3,26.8,25.8,25,23.7,22.4,21.9,21.7,21.2,21,20),
    )
    thigh,knee,calf,hem=ease_at
    def allowance(y):
        # Wide cuts keep the extra sweep between knee and hem, not at the
        # fork. All trouser cuts reach the same waistband and shoe sockets.
        return (thigh*ease(512,619,y)+(knee-thigh)*ease(619,689,y)
                +(calf-knee)*ease(709,820,y)+(hem-calf)*ease(820,882,y)
                -hem*ease(888,919,y))

    for side in (-1,1):
        near=side<0
        centres=([303,298,294,288,280,272,266,261,257,254,250,244,237,231,228,226,225,225] if near
                 else [354,362,365,368,372,375,377,379,379,380,381,383,384,385,386,386,386,386])
        rows=[(y,x,r+allowance(y)) for y,x,r in zip(heights,centres,cuts[style])]
        # Keep extra stations at the fork for a joined, round rise.
        x1,r1=rows[3][1:]
        x2,r2=rows[4][1:]
        rows[4:4]=[(521+40*t,x1+(x2-x1)*t,r1+(r2-r1)*t) for t in (.35,.6,.7)]
        if cropped:
            # The front ankle follows the stride, inside a deep turn-up.
            # The undyed leg below the cuff has its own lighting channel.
            x=235 if near and cropped<860 else 229 if near else 386
            rows=[row for row in rows if row[0]<=820]+[(cropped-8,x,21),(cropped,x,21)]
            tube([(cropped-6,x,17,5,17),(888,227 if near else 386,15.5,4,16),
                  (909,225 if near else 386,15,4,16),(928,225 if near else 386,16,6,16),
                  (947,225 if near else 386,17,6,18)],(0,.96,0))
        elif flare:
            # Pressed kick-flare through the calf, then a break over the shoe.
            rows=[row for row in rows if row[0]<=820]+[
                (862,231 if near else 385,31+flare*.4),(896,227 if near else 386,33+flare),
                (929,225 if near else 386,34+flare)]
        tube([(y,x,r,6 if near else -4,r) for y,x,r in rows],fabric,(.32,.29,.36,.23)[style],leg=side,style=style)
        # A press is visible on slacks. Jeans and utility cuts have a flat
        # felled outer seam instead of a long line through the kneecap.
        if style==3:
            for start,end in ((552,669),(726,902)):
                stitch([(x-.19*r,y) for y,x,r in samples(rows) if start<=y<=end],49,.54,(.55,.042,.017))
        if style in (1,2):
            tape=[(x+side*(r-7),y) for y,x,r in samples(rows) if 461<=y<=910]
            stitch(tape,54,2.1 if style==1 else 1.25,satin if style==1 else shade)
            stitch([(x-side*2.9,y) for x,y in tape],55,.51,(.45,.087,.025))
        if style==2 and patch:
            # Seat the pleated pocket on the side panel. The forward pocket
            # follows the angle of the near thigh instead of hanging square.
            x=centres[4]+side*12
            def pocket(*points):
                return [(x+u+(-.125 if near else .05)*(y-553),y) for u,y in points]
            panel(pocket((-15,553),(14,552),(14,608),(0,613),(-15,609)),58,shade)
            panel(pocket((-12,564),(10,564),(10,606),(-1,610),(-12,607)),59,(.52,.03,.015))
            stitch(pocket((-2,572),(-2,607)),59.5,.72,shade)
            panel(pocket((-15,553),(14,552),(14,572),(0,577),(-15,573)),60,fabric)
            stitch(pocket((-15,573),(-15,553),(14,552),(14,572),(0,577),(-15,573)),61,.7,shade)
            stud(x-(2 if near else -1),570,2)
        folds=[(684 if near else 699,centres[8],side),(703 if near else 721,centres[9],-side)]
        if not cropped:
            folds.append((893,centres[-2],side))
        for y,x,sign in folds:
            a=15 if y>800 else (11 if sign!=side else 17)
            panel([(x+sign*a,y-4),(x-sign*(a-7),y+4),(x+sign*(a-5),y+1)],50,shade,1.69 if near else 1.81)
            stitch([(x+sign*(a-4),y+3),(x-sign*(a-9),y+9)],51,.6,(.67,.085,.035))
        if cropped:
            x=rows[-1][1]
            tube([(cropped-17,x+int(near),23.2,23,25),(cropped-13,x,24,23,25),
                  (cropped-2,x,23.5,23,25),(cropped+1,x,22.5,23,25)],shade)
            tube([(cropped-15,x,23.9,29,25),(cropped-3,x,23,29,25)],
                 (.60,.16,.015) if style==0 else fabric)
            stitch([(x-22,cropped-6),(x,cropped-4),(x+22,cropped-6)],69,.76,satin)
            stud(x+side*15,cropped-10,2.1)
            continue
        x=centres[-1]
        if flare:
            # The underturn connects to low shoes without exposing the sock.
            tube([(914,x,20,12,23),(926,x,20,12,22),(942,x,18,12,20)],shade)
            r=34+flare
            tube([(924,x,r,15,38),(933,x,r+.5,15,38),(936,x,r-.5,15,38)],fabric)
            stitch([(x-r+2,929),(x,931),(x+r-2,929)],73,.8,shade)
            stitch([(x-r+2,933),(x,935),(x+r-2,933)],73,.7,satin)
            continue
        cuff=[20.5,20.8,21,19.8][style]
        tube([(913,x,cuff,13,27),(926,x,cuff+.6,13,28),(940,x,20,13,25)],shade)
        tube([(907,x,cuff,32,24),(911,x,cuff+1,32,25),(924,x,cuff,32,25)],fabric)
        stitch([(x-cuff+1,921),(x,923),(x+cuff-1,921)],70,.65,shade)
    if style!=0:
        stitch([(350,465),(348,500),(336,518)],70,.95,shade)
        for s in (-1,1):
            stitch([(337+s*38,467),(337+s*45,486),(337+s*60,497)],70,1.35,shade)


def shoes(style):
    # A rolled canvas toe, a broader welted boot and a narrower leather
    # apron. Keep both ankle sockets and the turn of the planted foot fixed.
    high,loafer=style==1,style==2
    collar=909 if high else 934
    for far,x in enumerate([225,386]):
        d=25 if far else 2
        toe=x+d
        width=([37.5,38.5,36.5] if far else [26.5,27.5,25.5])[style]
        def last(rows,tone,z,roll,leather=False):
            # Rise at the sides and roll the full quarter into the forefoot.
            # Give the sole a shallow arch on the turned side.
            start=len(vertices)
            for j,(y,t,r) in enumerate(samples(rows)):
                for i in range(48):
                    a=i*pi/24
                    u,v=sin(a),cos(a)
                    # The rear lip is behind the trouser cuff. Project its
                    # boundary onto the front lip to leave the opening clear.
                    fall=roll*abs(v)+far*1.25*u
                    if y>1008 and far:
                        fall-=ease(1008,1015,y)*3.4*exp(-((u+.27)/.24)**2)
                    glow=.58+.41*max(0,v-.3*u)+.1*exp(-((u+.56)/.18)**2)
                    if leather:
                        glow-=.13*ease(.39,.8,u)+.27*exp(-((y-collar-8)/4)**2)
                        glow+=.11*exp(-((u+.73)/.09)**2)
                        glow-=.09*exp(-((y-984+3*u)/2)**2)
                    vertex(x+t*d+u*r,y+fall,z+.8*r*v,tone,glow)
                    if j:
                        k=start+j*48+i
                        n=start+j*48+(i+1)%48
                        polygons.append((k-48,n-48,n,k))
        # The heel stays under the leg as the far toe travels right.
        last([(collar,0,23),(collar+7,0,23),(950,0,21.5),
              (959,.085,21.7+far*2),(971,.37,23+far*5.8),
              (982,.76,width-2.4),(992,.98,width-.4),(1002,1,width-.6)],fabric,0,2.8,True)
        last([(collar,0,23.5),(collar+2,0,24),(collar+6,0,23)],shade,24,3.3)
        # A narrow welt at the toe and a separate dark contact sole.
        last([(997,1,width-.3),(1001,1,width+.5),(1007,1,width+.25),
              (1011,1,width-.6),(1014,1,width-3),(1015,1,width-6)],ink,29,2.8)
        last([(997,1,width),(1001,1,width+.6),(1006,1,width+.4),
              (1009 if not style else 1007,1,width-1)],shade if style else satin,39,2.8)
        def arc(y,rise,span):
            return [(toe+span*u,y+rise*(1-u*u)+far*1.25*u) for u in (i/12 for i in range(-12,13))]
        stitch(arc(1004,2.6,width),82,.58,shade if style==0 else ink)
        if not loafer:
            for i in range(-3,4):
                stitch([(toe+i*6.2,1011),(toe+i*6.2-1,1013)],82,.65,shade)
        cap=arc(992 if not loafer else 994,-6.5 if not loafer else -10,width-2.5)
        stitch(cap,78,1.06,shade)
        stitch([(px,py+1.55) for px,py in cap],79,.55,(.71,.19,.02))
        if loafer:
            apron=[(x-16,972),(x-13,960),(x-6,955),(x+8,957),
                   (x+13+d*.64,972),(x+11+d*.68,980),(x-12+d*.61,981)]
            panel(apron,65,shade)
            stitch(list(samples(apron[:5])),66,.72,ink)
            for dz,tone,r in [(0,ink,2.5),(.6,gold,1.4)]:
                stitch([(x-14,970),(x+d*.5,973),(x+15+d*.5,969)],72+dz,r,tone)
            for u in (-8,8):stud(x+d*.5+u,971,2.25,74)
        else:
            # The same eyelets anchor both sets of crossing laces.
            eyelets=[]
            for i in range(5):
                u=x+d*(.07+.145*i)
                y=950+i*6.5
                eyelets.append(((u-10.6,y+.9),(u+10.6,y-.9)))
            panel([eyelets[0][0],eyelets[0][1],eyelets[-1][1],eyelets[-1][0]],65,shade)
            for i,(l,r) in enumerate(eyelets):
                for p in (l,r):stud(*p,2.1,81)
                if i:
                    for j,(a,b) in enumerate([(eyelets[i-1][0],r),(eyelets[i-1][1],l)]):
                        stitch([a,b],85+j,.97 if high else 1.24,satin)
            stitch(eyelets[-1],87,1.1,satin)
            if far and not high:stitch([(x-17,967),(x-11,983),(x+3,979)],86,1.7,satin)
        if high:badge(x-9,926,6.2)


def fit_necks():
    # Use the portrait rig, including its subdivision and clavicle flare.
    # EEVEE's holdout leaves the occluded cloth transparent for every skin.
    targets=[row for key,row in layout.items()
             if key.startswith(('jacket','look-jacket-')) or key=='mantle-starlight-station']
    if not targets:
        return
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    import render
    from wardrobe_collar import seat_neck
    scene.render.resolution_x,scene.render.resolution_y=680,1060
    render.outfit_camera(scene)
    camera=scene.camera
    neck=render.neck(render.material("Neck fitting form","ffffff",surface="neck"))
    render.fit_pose([neck])
    render.fit_reference_pose(scene,[neck])
    throat=seat_neck(scene)
    transform=camera.matrix_world.inverted() @ throat.matrix_world
    scale=camera.data.ortho_scale/1060
    # Place the centre of the throat inside the collar's elliptical section.
    points=[transform @ v.co / scale for v in throat.data.vertices]
    depth=sum(p.z for p in points)/len(points)
    for v,p in zip(throat.data.vertices,points):
        # Keep the unseen jaw end out of the adjacent tile in the station atlas.
        v.co=(340+p.x,min(-220,p.y-530),26+p.z-depth)
    for x,y,u,v,w,h in targets:
        cast=throat.copy()
        cast.is_holdout=True
        cast.location=(u-x,y-v,0)
        scene.collection.objects.link(cast)
    bpy.data.objects.remove(throat,do_unlink=True)
    scene.camera=eye
    bpy.data.objects.remove(camera,do_unlink=True)


def photograph(name,density=2):
    fit_necks()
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
        if i==2:
            sys.path.insert(0,str(Path(__file__).resolve().parent))
            # tie_study imports this camera and writes into its active mesh.
            sys.modules['menswear']=sys.modules[__name__]
            from tie_study import blazer
            blazer()
        else:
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
    begin('jacket3-yoke',156,210,334,340,1558,351)
    jacket(3)
    finish('jacket3-yoke')
    photograph('menswear')
