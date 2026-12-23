"""Night train collection. Project the overskirt behind the hands and skirt.
Each front has a separate block. Distances use the 680 x 1060 studio camera.
"""
from math import pi, cos, sin, exp
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import menswear as m
from menswear import panel, samples, stitch, stud, gold, badge
from tie_study import line, shell, sleeve, facing, wool, silk, lining, white, grey, champagne

midnight = (.29,.021,.006)
taffeta = (.87,.092,.012)
bronze = (.25,.064,.32)


def star(x,y,r,z):
    for scale,tone in [(1,lining),(.86,gold),(.49,white)]:
        panel([(x+r*scale*u,y+r*scale*v) for u,v in
               [(0,-1),(.19,-.23),(.73,0),(.19,.23),(0,1),(-.19,.23),(-.73,0),(-.19,-.23)]],z,tone)
        z+=.4


def piping(points,z,width=1):
    stitch(points,z,width+.58,lining)
    stitch(points,z+.22,width,gold)
    stitch([(x,y-.4) for x,y in points],z+.46,width*.4,champagne)


def sweep(point,light,z,tone,folds):
    # Tessellate along the drape, with continuous ridges following each fold.
    start=len(m.vertices)
    for j in range(49):
        v=j/48
        for i in range(81):
            u=i/80
            x,y=point(u,v)
            phase=2*pi*folds*u+.38*sin(v*pi)
            wave=cos(phase)
            gloss=exp(-((wave-.84)/.21)**2)
            value=light(u,v)+.16*wave+.11*sin(phase)+.09*gloss
            m.vertex(x,y,z+3*wave+1.5*sin(v*pi),tone,value)
            if i and j:
                k=start+j*81+i
                m.polygons.append((k-82,k-81,k,k-1))


def row(point,v):
    return [point(i/80,v) for i in range(81)]


def train(uniform):
    for s in [-1,1]:
        def point(u,v):
            if uniform:
                # Two pressed, angled tails, with the trouser leg between them.
                x=330+s*(9+u*48+v*(19+28*u)+11*v*v)
                # Fan the near tail around the bent leg, tuck the far one behind the hand.
                x-=v*u*(22 if s<0 else 14)
                return x,418+v*(215-53*u)
            # The far leaf is shorter. Both edges curl back towards the ankles.
            fall=426-21*s-112*u+33*sin(pi*u)
            x=331+s*(8+60*u+v*(30+73*u)+25*v*v+8*sin(v*pi*2)*u
                       -13*u**5*v**10)
            return x,276+fall*v+v**4*(7*cos(6*pi*u)+9*sin(pi*u))
        sweep(point,lambda u,v:.45+.4*u**3+.19*v,10,taffeta,2 if uniform else 3)
        for u in (0,1):
            edge=[point(u,j/48) for j in range(49)]
            stitch(edge,19,2,midnight)
            piping([point(.024 if not u else .975,j/48) for j in range(49)],20,.86)
        stitch(row(point,1),19,1.2,midnight)
        piping(row(point,.984),20,1.3)
        stitch(row(point,.956),21,.62,champagne)
        if uniform:
            star(*point(.82,.89),8,25)
        else:
            # A broken constellation stitched into the lining.
            route=[point(u,v) for u,v in [(.13,.82),(.36,.91),(.52,.84),(.78,.9),(.905,.78)]]
            stitch(route,21,.48,champagne)
            for i,p in enumerate(route):
                star(*p,9 if i%2==0 else 4,22)
            for i in range(19):
                star(*point(.1+(i*.377)%.77,.52+(i*.129)%.31),2+i%3,23)


def galaxy():
    for side in [-1,1]:
        # Two scalloped layers are gathered into a single clasp. The gap
        # between the front edges leaves the bib and waist available.
        for upper in [False,True]:
            z=54 if upper else 25
            def point(u,v):
                width=(94 if upper else 108)+(-4 if side>0 else 2)
                x=334+side*(u*(69+v*(width-69))+(1-u)*v*(19 if upper else 29))
                shoulder=249+21*(1-u)**3+21*u**3
                edge=(315+5*sin(pi*u)+14*u**3 if upper else
                      355+23*u+13*sin(pi*u)+8*cos(4*pi*u))
                return x,shoulder+(edge-shoulder)*v
            sweep(point,lambda u,v:.98-.23*u-.14*v+.11*sin(pi*v),z,
                  taffeta if upper else wool,3 if upper else 4)
            for u in [0,1]:
                edge=[point(u,j/48) for j in range(49)]
                stitch(edge,z+7,1.16,lining)
                piping([point(.026 if u==0 else .978,j/48) for j in range(49)],z+8,.65)
            stitch(row(point,1),z+7,1.52,lining)
            piping(row(point,.961),z+8,1.13)
            stitch(row(point,.895),z+9,.63,white if upper else champagne)
            if not upper:
                arc=[point(.06+i*.88/60,.73+.08*sin(4*pi*i/60)) for i in range(61)]
                stitch(arc,z+10,.54,champagne)
                for i in range(7):
                    star(*arc[i*10],7.6 if i%3==0 else 3.9,z+12)
                for i in (0,1,2):
                    x,y=point(.5*i,1)
                    stitch([(x,y),(x,y+8)],z+9,.82,gold)
                    badge(x,y+10,4.6,z+12)
            else:
                for u in [.2,.39,.6,.79]:
                    stud(*point(u,.81),1.36,72,white)
        # Ivory folded stand and its inner roll follow the curve of the neck.
        collar=[(334,276),(334+side*18,266),(334+side*26,247),(334+side*51,259),
                (334+side*48,277),(334+side*29,294),(334+side*17,291)]
        panel(collar,74,grey)
        panel([(x,y-2) for x,y in collar],75,white)
        piping(collar[2:],76,.87)
        line([collar[2],(334+side*30,265),(334+side*17,285)],77,.87,grey)
        line([(334,281),(334+side*17,306),(334+side*40,312),(334+side*63,301)],78,.81,gold)
        stud(334+side*63,301,2.45,80)
    # A compass rose and one swinging drop.
    stitch([(334,281),(334,337)],80,.92,gold)
    stud(334,283,12.2,82,bronze)
    stud(334,283,10.6,84,midnight)
    star(334,283,13,87)
    stud(334,308,2.8,87,white)
    badge(334,331,8.4,89)


def conductor():
    # Retain the fitted elbow and cuff sockets of the stage 3 blazer.
    for s in (-1,1):
        sleeve(s)
        m.sleeve_side=s
        x=198 if s<0 else 449
        y=477 if s<0 else 472
        for h,r in [(-9,1.4),(-14,.67),(-27,.74)]:
            piping([(x+s*h*.34+t,y+h-s*.39*t) for t in range(-15,16)],51,r)
        star(x-7*s,y-20,5.8,54)
        m.sleeve_side=0

    shell([(256,331,30,4,20,1),(259,330,47,5,31,1),(269,329,71,6,41,0),
           (284,329,77,7,51,1),(312,330,75,7,54,1),(347,331,69,9,51,2),
           (399,330,61,8,47,2),(419,329,62,7,48,1),(449,328,70,7,48,0),
           (487,328,78,6,48,-1),(498,329,78,6,48,-1)],wool)
    # Double-breasted placket, ivory shirt and narrow cravat.
    panel([(309,243),(320,249),(337,251),(349,248),(350,243),
           (355,261),(334,270),(305,261)],65,white)
    line([(309,243),(320,249),(337,251),(349,248),(350,243)],66,.7,grey)
    facing([(258,299,361),(276,303,363),(337,327,351),(373,338,340)],68,white)
    facing([(263,326,348),(277,331,343),(318,332,347),(354,340,341)],74,midnight)
    panel([(325,264),(338,260),(350,264),(343,277),(333,275)],78,silk)
    line([(336,281),(337,310),(339,333)],75,.65,silk)
    for s in [-1,1]:
        def p(w,y):
            return (337+s*w,y)
        collar=[p(0,263),p(28 if s<0 else 13,242),p(33,258),p(15,285)]
        panel([(x,y+2) for x,y in collar],75,grey)
        panel(collar,76,white)
        stitch(collar,77,.74,grey)
        lapel=[p(0,377),p(36,310),p(47,291),p(34,286),p(42,272),p(26,246),p(19,264)]
        panel(lapel,80,midnight)
        # The rolled edge picks up a long, narrow return from the key light.
        facing([(249,337+s*25,337+s*25.5),
                (264,*sorted((p(19,264)[0],p(28,264)[0]))),
                (286,*sorted((p(15,286)[0],p(33,286)[0]))),
                (300,*sorted((p(13,300)[0],p(35,300)[0]))),
                (340,*sorted((p(6,340)[0],p(16,340)[0]))),
                (376,336.7,337.3)],81,(.52,.064,.009))
        line([p(19,264),p(12,304),p(0,377)],86,.89,lining)
        line([p(32,291),p(20,324),p(0,377)],86,.58,midnight)
        piping(lapel+[lapel[0]],82,.89)
        line([p(44,317),p(40,368),p(37,411)],72,.8,silk)
        panel([p(49,310),p(52,343),p(39,401),p(55,357)],72,silk,1.09)
        line([p(35,431),p(39,457),p(44,490)],70,.76,silk)
        line([p(51,454),p(57,477),p(60,490)],71,.67,taffeta)
        for y in [349,375,401]:
            stud(*p(25,y),3.72,85)
        # Rigid epaulettes with individually cut bullion fringe.
        x=247 if s<0 else 410
        for j in range(9):
            a=x+s*(j*3.2-15)
            length=17+8*sin(pi*j/8)
            stitch([(a,272),(a+s*4,272+length)],86,1.79,bronze)
            stitch([(a,272),(a+s*4,271+length)],87,1.02,champagne if j%3==0 else gold)
            stud(a+s*4,272+length,1.26,89,champagne)
        rim=[p(38,257),(x+s*5,262),(x+s*15,268),(x+s*18,279),(x,276),p(47,267)]
        panel(rim,91,midnight)
        piping(rim+[rim[0]],92,1.2)
        star(x-s*9,267,5,94)
        q=294 if s<0 else 371
        opening=[(q-15,446-s*3),(q+15,446+s*3)]
        stitch(opening,76,3.5,midnight)
        piping(opening,77,.83)
    star(338,269,6.3,93)
    for dy in [0,9]:
        path=list(samples([(248,276),(258,301+dy),(278,316+dy),(298,318+dy),(312,308)]))
        piping(path,94,1.08)
    stud(312,308,3.45,96)
    # Fastened belt and a watch chain disappearing into the welt pocket.
    line([(271,414),(331,418),(389,415)],81,7.8,midnight)
    for dy in [-6,6]:
        line([(271,414+dy),(331,418+dy),(389,415+dy)],82,.86,gold)
    panel([(325,410),(348,410),(348,427),(325,427)],85,gold)
    panel([(328,412),(345,412),(345,425),(328,425)],86,midnight)
    star(337,418,6.7,87)
    line([(312,418),(309,447),(296,459),(283,448)],88,.85,gold)
    line([(337,377),(336,407)],77,.74,lining)
    line([(336,427),(336,466),(334,499)],77,1.23,lining)
    piping([(253,489),(290,493),(335,493),(403,489)],77,.83)


if __name__=='__main__':
    # One small atlas per zoom level. Never mix front/back densities.
    for job,fn in [
        (('cape-starlight-station-back',112,250,440,500,0,0),lambda:train(False)),
        (('cape-starlight-station',206,228,254,194,444,0),galaxy),
        (('mantle-starlight-station',157,219,342,304,444,198),conductor),
        (('mantle-starlight-station-back',196,390,268,250,792,0),lambda:train(True))]:
        m.begin(*job)
        fn()
        m.finish(job[0])
    m.W,m.H=1060,504
    m.eye.location=(530,-252,490)
    m.cam.ortho_scale=m.W
    m.photograph('station',density=3)
