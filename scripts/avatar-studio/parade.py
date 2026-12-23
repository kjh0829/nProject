"""Dress-yoke and enamel pin plates for the two fixed studio cameras."""
import sys,json
from pathlib import Path
from math import sin,cos,pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
import menswear as m
from menswear import begin,finish,stitch,stud,panel,badge,ink,gold,satin,fabric,shade

def drape(cut,male):
    # The upper edge runs from the throat out to the sleeve cap. The outer
    # radius increases toward the hem. Each row wraps around both shoulders.
    cx=345 if male else 330
    for side in [-1,1]:
        length=[88,69,110,87,102][cut]-(20 if male else 0)
        if cut==3 and side==1:length=41
        def point(t,u):
            spread=[30,15,24,13,22][cut]
            span=(89 if male else 82)+u*spread
            if male:
                # Move the clasp toward the turned placket, leaving the
                # shoulder sockets and outer drape in their fitted positions.
                span-=side*15
                y=256+19*(1-t)**2+20*t*t
            else:
                y=254+16*(1-t)**2+22*t*t
            notch=[.16,.34,.12,.24,.13][cut]
            edge=length*(1-notch*sin(t*pi)+(.11 if cut==2 else 0)*cos(4*pi*t))
            if cut==1:edge=length*(1.46-1.12*t+.09*sin(2*pi*t))
            if cut==3:edge=length*(.3+.72*t)
            if cut==4:edge=length*(.32+.25*t+.095*sin(5*pi*t))
            return cx+side*(t*span+u*(4+cut*2)*(1-t)),y+u*edge
        start=len(m.vertices)
        for j in range(17):
            u=j/16
            for i in range(65):
                t=i/64
                x,y=point(t,u)
                wave=sin(t*pi*7+u*.6)
                lum=.94-.32*t-.09*t*side+.15*wave*u+.08*cos(pi*4*t)
                tone=satin if cut==1 or (cut==3 and side==1) else fabric
                m.vertex(x,y,50+28*(1-t*t)+wave*3*u,tone,lum)
                if i and j:
                    k=start+j*65+i
                    m.polygons.append((k-66,k-65,k,k-1))
        def row(u):return [point(i/64,u) for i in range(65)]
        for path in [row(0),row(1),[point(0,0),point(0,1)],[point(1,0),point(1,1)]]:
            stitch(path,91,1.3,ink)
        stitch(row(.93),92,2,gold)
        stitch(row(.865),92,1,satin if cut!=1 else fabric)
        stitch(row(.12),92,2.8,gold if male else satin)
        if male and cut!=4:
            for u in [.25,.41]:
                stitch([point(i/64,u+.19*sin(pi*i/44)) for i in range(4,44)],93,1.6,gold)
                stud(*point(.67,u),3.6,95)
        else:
            for i in range(6):
                stud(*point((i+.45)/6,.78),2.2,94)
        if cut in [0,2]:
            for i in range(1,6):
                x,y=point(i/6,.96)
                stitch([(x,y),(x,y+9)],94,.85,gold)
                stud(x,y+10,2.6,96,satin)
        if cut==4:
            # Woven drawstrings and two pom-poms follow the hood opening.
            x,y=point(.13,.9)
            path=[(x,y),(x-4*side,y+24),(x+2*side,y+55+side*6)]
            stitch(path,97,2.8,ink)
            stitch(path,98,1.6,satin)
            stud(*path[-1],7,100,satin)
        if cut==3:
            # Asymmetric crossover, with an ivory double bow.
            x,y=cx+side*2,285 if male else 280
            loop=[(x,y-5),(x+side*26,y-13),(x+side*34,y-9),(x+side*31,y+8),(x+side*20,y+11),(x,y+5)]
            tail=[(x,y),(x+side*6,y+44),(x+side*16,y+36),(x+side*23,y+42),(x+side*13,y+1)]
            for points,z in [(tail,94),(loop,97)]:
                panel(points,z,satin if not male else fabric)
                stitch(points+[points[0]],z+1,1.3,ink)
            stitch([(x,y),(x+side*19,y-3)],99,1.4,gold)
    badge(cx,284 if male else 279,12,101)
    if not male and cut not in (3,4):
        stitch([(cx,285),(cx,317)],99,1.5,gold)
        badge(cx,317,8,102)

def jewel(i):
    x,y=365,308
    n=[5,4,8,4,7,5,6,4,12,8,6,5,6,4,8,4,7,5,6,7][i]
    phase=(i%3)*.16
    for s in [-1,1]:
        dx=s*(10+3*(i%4))
        stitch([(x,y),(x+dx*.55,y+20),(x+dx,y+31)],41,2,ink)
        stitch([(x,y),(x+dx*.55,y+20),(x+dx,y+31)],42,1.1,gold)
        stud(x+dx,y+31,3.4,45,satin)
    for j in range(n):
        a=pi*2*j/n+phase
        def pt(r,w):return x+sin(a)*r+cos(a)*w,y-cos(a)*r+sin(a)*w
        length=(15+i%4)*(1 if j%2 or n<7 else .79)
        w=22/n
        petal=[pt(1,0),pt(length*.64,-w),pt(length,0),pt(length*.64,w)]
        panel(petal,51,gold if i%2 else satin)
        stitch(petal+[petal[0]],52,.68,ink)
        panel([pt(4,0),pt(length*.65,-w*.7),pt(length*.85,0)],53,fabric)
    stud(x,y,7,57,gold)
    stud(x,y,5.2,59,fabric)
    badge(x,y+26,10,60)

for male in [False,True]:
    for i in range(5):
        key=('mantle-' if male else 'cape-')+str(i)
        begin(key,160,228,340,214,i*350,int(male)*230)
        drape(i,male)
        finish(key)
for i,region in enumerate(json.loads((m.out/'regions.json').read_text())):
    key=region+'-jewel'
    begin(key,330,276,72,86,i*83,480)
    jewel(i)
    finish(key)
m.photograph('parade')
