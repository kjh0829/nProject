"""Enamel, gilded wire and cut stones in the runway camera's three light passes."""
from math import cos, sin, pi
import menswear as m

enamel, pearl, gold = m.fabric, m.satin, m.gold
ice = (.23, .56, .14)
bronze = (.14, .04, .44)
glint = (.02, .97, .17)
dark = (.10, .012, .009)
# This is the fixed ornament socket in the men's and women's fitted shirts.
X, Y = 365, 308


def oval(x,y,w,h,n=32):
    return [(x+w*cos(2*pi*i/n),y+h*sin(2*pi*i/n)) for i in range(n)]


def wire(points,z,width=.72,tone=gold):
    path=[(X+x,Y+y) for x,y in points]
    m.stitch(path,z,width+.58,dark)
    m.stitch(path,z+.3,width,tone)


def jewel(points,z,tone=enamel,*,rim=.81,centre=(0,0)):
    """A raised crown with separate facets and a thin polished bezel."""
    x,y=centre
    inner=[(x+(a-x)*.51-.42,y+(b-y)*.51-.62) for a,b in points]
    start=len(m.vertices)
    count=len(points)
    for level,path in enumerate((points,inner)):
        for u,v in path:
            a=(x-u)*.48+y-v
            lum=(.41 if a<0 else .91)+.08*cos(1.42*u)
            m.vertex(X+u,Y+v,z+level*1.45,tone,lum if not level else 1.16)
    for i in range(count):
        j=(i+1)%count
        m.polygons.append((start+i,start+j,start+count+j,start+count+i))
    m.polygons.append(tuple(range(start+count,start+count*2)))
    wire(points+[points[0]],z+1,rim)
    # A short bright cut on the upper left of the gold rim.
    k=min(range(count),key=lambda i:points[i][0]*.6+points[i][1])
    m.stitch([(X+a,Y+b) for a,b in (points[k-1],points[k])],z+1.6,.40,glint)


def bead(x,y,r,z,tone=enamel):
    jewel(oval(x,y,r,r,16),z,tone,rim=.63,centre=(x,y))
    m.panel([(X+a,Y+b) for a,b in oval(x-.3*r,y-.39*r,.29*r,.21*r,10)],z+2,glint)


def sprays(n,angle,length,width,z,tone,*,leaf=False,start=(0,0)):
    for i in range(n):
        a=angle+2*pi*i/n
        def point(h,w):
            return start[0]+h*sin(a)+w*cos(a),start[1]-h*cos(a)+w*sin(a)
        if leaf:
            path=[point(0,0),point(length*.42,-width),point(length,0),
                  point(length*.73,width*.81),point(length*.39,width*.92)]
        else:
            path=[point(length*(.53+.47*cos(t)),width*sin(t)) for t in [2*pi*j/18 for j in range(18)]]
        jewel(path,z+.08*i,tone,centre=point(length*.53,0),rim=.62)
        if leaf:
            wire([point(length*.16,0),point(length*.74,0)],z+2,.39,bronze)


def star(n,r,q,angle=0):
    points=[]
    for i in range(2*n):
        a=pi*i/n+angle
        l=q if i%2 else r
        points.append((l*sin(a),-l*cos(a)))
    return points


def drop(x,y,length,tone=pearl):
    wire([(x,y),(x,y+length-3)],12,.64)
    bead(x,y+length*.44,1.5,14,gold)
    jewel([(x,y+length-6),(x+3.1,y+length),(x+2,y+length+3),
           (x,y+length+4),(x-2,y+length+3),(x-3.1,y+length)],
          14,tone,centre=(x,y+length),rim=.62)


def pin(region):
    # Distinct outer contours must still read at wardrobe-card scale.
    if region in ('citrus-lane','lemon-fair','rose-gate'):
        rose=region=='rose-gate'
        lemon=region=='lemon-fair'
        sprays(2,.98 if not lemon else -.8,21,4.1,24,gold,leaf=True)
        sprays(5 if not rose else 7,-.08,16,6.2,29,pearl if lemon else enamel)
        if rose:
            sprays(5,.51,11.2,4.5,34,enamel)
        bead(0,0,5 if not rose else 3.2,40,enamel if lemon else gold)
        if not rose:
            drop(0,10,14 if lemon else 11,enamel if lemon else pearl)
    elif region in ('glass-garden','ivy-maze'):
        if region=='glass-garden':
            sprays(1,.54,30,9,25,enamel,leaf=True,start=(-6,11))
            sprays(1,-.69,17,4.9,31,ice,leaf=True,start=(-6,10))
            bead(-6,11,3.6,38,pearl)
        else:
            vine=[(12,-17),(3,-10),(-4,-1),(-6,8),(1,14),(8,11),(9,6)]
            wire(list(m.samples(vine)),24,1.4)
            for i,(x,y,angle) in enumerate([(3,-10,-1.21),(-2,-3,1.29),(-6,8,-.94)]):
                sprays(1,angle,14,5.6,28+3*i,enamel,leaf=True,start=(x,y))
            bead(9,5,3.3,39,pearl)
    elif region in ('starlight-station','aurora','meteor'):
        if region=='meteor':
            for i in range(3):
                wire(list(m.samples([(0,0),(10,1-i*3),(18+i*2,10-4*i)])),21,.87)
            jewel(star(5,13,6,-.24),29,enamel)
            bead(-12,12,2.1,37,pearl)
        else:
            a=region=='aurora'
            jewel(star(6 if a else 4,15,5,.41 if a else pi/4),24,pearl)
            jewel(star(4,18,5,-.37 if a else 0),28,enamel)
            if not a:
                drop(0,14,11)
        bead(0,0,4.1,35,ice if region=='aurora' else pearl)
    elif region=='prism-workshop':
        jewel([(-18,-5),(-10,-14),(9,-14),(18,-5),(0,15)],25,enamel)
        for x in (-8,8):
            wire([(x*.7,-13),(x,-5),(0,13)],28,.5,ice)
        wire([(-17,-5),(17,-5)],28,.5)
        drop(0,14,10)
    elif region=='shell-bay':
        for i in range(7):
            sprays(1,(i-3)*.36,26-abs(i-3)*1.9,5.2,23+(3-abs(i-3))*3,
                   ice if i%2 else enamel,start=(0,11))
        bead(0,10,5.6,38,pearl)
    elif region=='apple-pier':
        sprays(1,.87,13,3.4,22,gold,leaf=True,start=(0,-9))
        wire([(0,-6),(-3,-16)],24,1.24,bronze)
        jewel([(0,-8),(-6,-10),(-12,-8),(-15,-1),(-13,7),(-9,14),(-4,15),
               (0,13),(5,15),(11,12),(15,1),(14,-6),(8,-10)],27,enamel)
        wire([(-10,2),(-9,-3),(-6,-5)],30,.65,pearl)
    elif region=='snow-lake':
        for i in range(6):
            a=i*pi/3
            def arm(r,s):
                return r*sin(a)+s*cos(a),-r*cos(a)+s*sin(a)
            wire([(0,0),arm(17,0)],25,1.1,ice)
            wire([arm(13,-4),arm(9,0),arm(13,4)],25.7,.88,glint)
        jewel(star(6,8,6),30,enamel)
        bead(0,0,3.1,35,pearl)
    elif region=='ribbon-post':
        for s in (-1,1):
            jewel([(0,1),(s*13,17),(s*6,15),(s*4,21),(-s*3,2)],20,enamel,centre=(s*4,10))
            jewel([(0,0),(s*11,-9),(s*17,-9),(s*19,-3),(s*16,7),(s*9,6)],
                  29,enamel,centre=(s*11,0))
        bead(0,0,5,36,pearl)
    elif region=='brass-tower':
        for i in range(10):
            a=i*pi/5
            wire([(10*cos(a),10*sin(a)),(17*cos(a),17*sin(a))],20,2.65)
        bead(0,0,13,25,bronze)
        jewel(star(5,11,5),30,gold)
        bead(0,0,3.5,34,enamel)
    elif region=='moon-bridge':
        bead(0,0,14,25,ice)
        bead(4,-3,10,29,enamel)
        jewel(star(4,7,2.3),34,pearl)
        drop(0,12,12)
    elif region in ('melon-market','cocoa-hill'):
        melon=region=='melon-market'
        if melon:
            wire([(-6,-16),(3,-16),(6,-18)],18,1.2,gold)
            wire([(0,-16),(0,-10)],19,.94)
        jewel(oval(0,0,14 if melon else 11,13 if melon else 17),22,enamel)
        for s in (-1,1):
            wire(list(m.samples([(s*1,-12),(s*6,-4),(s*6,5),(s,12)])),27,.63,ice if melon else gold)
        if melon:
            wire([(-12,1),(0,3),(12,1)],27,.58)
        else:
            wire([(1,-14),(-1,1),(1,14)],28,.9,bronze)
        sprays(1,1.11 if melon else -1.34,14,3.6,31,gold,leaf=True,start=(1,-10))
    elif region=='coral-reef':
        for i,(x,y) in enumerate([(-14,-5),(-5,-15),(6,-13),(16,-7)]):
            wire(list(m.samples([(0,12),(x*.54,5),(x*.67,y+5),(x,y)])),24+i,2,enamel)
            bead(x,y,2.8,30+i,pearl)
        bead(0,11,5,40,gold)
        drop(0,13,10)
    elif region=='kite-field':
        jewel([(0,-17),(14,-4),(0,14),(-14,-4)],25,enamel)
        wire([(0,-15),(0,14)],28,.67)
        wire([(-14,-4),(0,-7),(14,-4)],28,.67)
        wire([(0,12),(-2,17),(6,20),(10,25)],24,.7)
        bead(4,19,2.1,30,pearl)
    elif region=='evergreen':
        wire([(-7,15),(6,-15)],25,.92)
        for i in range(3):
            for s in (-1,1):
                sprays(1,.44+s*.79,17-i*2,3.25,29+i*3,enamel,leaf=True,start=(-6+i*3,11-i*7))
        bead(-6,11,4.1,42,gold)
    else:
        raise ValueError('Missing brooch design for '+region)
