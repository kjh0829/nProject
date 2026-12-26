"""Runway Pop modular tailoring. Orthographic 680 x 1060 studio units.
Render each group separately with the three-channel studio camera.
"""
from math import pi, cos, sin, exp
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import menswear as m
from menswear import stitch, panel, stud, gold, samples, badge, tube

cloth = (.83,.025,.005)
shade = (.33,.026,.008)
dark = (.13,.022,.011)
white = (.03,.97,.012)
silk = (.69,.22,.02)
light = (.16,.70,.03)
brass = (.19,.046,.38)


def line(path,z,r=.8,tone=dark):
    stitch(list(samples(path)),z,r,tone)


def edge(path,z,tone=gold,r=.94):
    stitch(path,z,r+.66,dark)
    stitch(path,z+.3,r,tone)


def surface(point,z,tone,folds=3,n=48,rows=18,relief=4):
    """Continuous folds. The thread on both hems uses the same section."""
    start=len(m.vertices)
    for j in range(rows+1):
        v=j/rows
        for i in range(n+1):
            u=i/n
            x,y=point(u,v)
            phase=2*pi*folds*u+.29*sin(v*pi)
            wave=cos(phase)
            gleam=exp(-((wave-.74)/.22)**2)
            value=.72+.12*wave+.07*sin(phase)+.12*gleam+.08*sin(v*pi)-.09*u
            if folds>=4:
                value-=.17*exp(-((v-.04)*11)**2)+.075*v**3
                value+=.095*exp(-((v-.37-.09*u)*9)**2)*max(0,wave)
            m.vertex(x,y,z+relief*(wave+.66*sin(v*pi)),tone,value)
            if i and j:
                k=start+j*(n+1)+i
                m.polygons.append((k-n-2,k-n-1,k,k-1))


def row(f,v):
    return [f(i/64,v) for i in range(65)]


def side(f,u):
    return [f(u,j/24) for j in range(25)]


def medallion(x,y,r,z,shape):
    if shape in ('bloom','leaf','fruit'):
        count={'bloom':6,'leaf':3,'fruit':1}[shape]
        for i in range(count):
            a=i*2*pi/count-.9
            def xy(u,v):
                return x+r*(cos(a)*u-sin(a)*v),y+r*(sin(a)*u+cos(a)*v)
            if shape=='fruit':
                stud(x,y,r*.69,z,gold)
                panel([xy(.6,0),xy(.76,-.55),xy(1.45,-.66),xy(1,-.13)],z+1,silk)
                continue
            path=[xy(.04,0),xy(.48,-.36),xy(.94,-.23),xy(1.16,0),xy(.94,.23),xy(.48,.36)]
            panel(path,z+i*.22,dark)
            panel([xy(.15,0),xy(.69,-.28),xy(1.07,0),xy(.60,.28)],z+i*.22+.1,white if shape=='bloom' else silk)
        if count>1:stud(x,y,.33*r,z+3)
    elif shape=='gem':
        badge(x,y,r,z)
    elif shape=='star':
        for k,c in enumerate([dark,gold,white]):
            s=r*(1.28-.31*k)
            panel([(x+s*u,y+s*v) for u,v in [(0,-1),(.22,-.23),(.8,0),(.22,.23),(0,1),(-.22,.23),(-.8,0),(-.22,-.23)]],z+k*.35,c)
    else:
        stud(x,y,.86*r,z,brass)
        stud(x,y,.61*r,z+1,white)
        stitch([(x-r*.28,y-r*.3),(x,y),(x+r*.34,y-r*.15)],z+2,1,dark)


def bow(x,y,r,z,tone,drop=1):
    for s in [-1,1]:
        def tail(u,v):
            return (x+s*r*(.14+.38*u+.64*v+.12*sin(pi*v)),
                    y+r*(.12+v*(drop*(1.48+.18*s)+.34*abs(u-.5))))
        surface(tail,z,tone,1,12,8,1.5)
        stitch(row(tail,.93),z+4,.82,white)
        def loop(u,v):
            return (x+s*r*(.11+.95*u+.09*sin(v*pi)*u),
                    y+r*((.19+.73*u)*(v-.5)-.13*u+.13*sin(pi*u)*v))
        surface(loop,z+7,tone,1.4,18,10,2)
        stitch(side(loop,1),z+12,.9,light)
        line([(x,y),(x+s*.4*r,y-.07*r),(x+s*.81*r,y-.12*r)],z+13,.9,shade)
    stud(x,y,r*.215,z+16,gold)


def band(x,y,r,tilt,tone=shade,height=13,z=72):
    def f(u,v):
        t=u*2-1
        return x+t*r,y+tilt*t+4*(1-t*t)+v*height
    surface(f,z,tone,1.4,32,4,2)
    stitch(row(f,.12),z+5,.64,gold)
    stitch(row(f,.94),z+5,1,dark)


# The joined base stays in place. These are separate folded overskirts with
# their own hem shapes. The near hip is outside the near leg, inside the hand.
def skirt(kind):
    length,width,slope,wave,folds={
        'tennis':(642,126,2,2,12), 'petal':(697,148,-8,12,7),
        'gown':(842,164,14,8,9), 'prism':(667,132,-43,6,6),
        'apron':(646,126,0,5,8), 'frost':(734,149,19,6,9),
        'parcel':(660,127,14,3,5), 'clock':(763,153,-39,6,11),
        'moon':(815,159,-58,8,6), 'cascade':(727,151,51,5,7),
        'panel':(672,129,-35,5,10), 'ripple':(681,143,0,12,8),
        'flame':(705,141,-5,21,9), 'ball':(784,179,0,7,10),
        'pine':(748,134,-12,3,8), 'veil':(806,163,18,4,6)
    }[kind]
    if kind in ('tennis','parcel','panel','prism'):trim=white
    else:trim=gold
    def layer(y0,end,r1,angle,depth,flutes,level,tone,detail):
        def section(u,v):
            t=2*u-1
            # The side flares below the wrist and reaches past the short
            # skirt. The centre seam remains aligned to the turned waist.
            r=73+(r1-73)*(1-(1-v)**2.05)
            scallop=cos(2*pi*flutes*u)
            hem=end+t*angle-10*t*t-depth*scallop
            if kind in ('prism','panel','flame'):hem-=depth*(1-abs((u*flutes%1)-.5)*2)
            return (353+r*t-10*v-5*v*v+3*v*sin(2*pi*u), (y0+5*t+5*(1-t*t))*(1-v)+hem*v)
        surface(section,level,tone,flutes,flutes*10,25,5)
        for u in (0,1):stitch(side(section,u),level+9,1.12,dark)
        stitch(row(section,1),level+10,1.1,dark)
        edge(row(section,.953),level+11,trim,1.12)
        if detail:
            stitch(row(section,.91),level+11,.67,light)
            for j in range(flutes):
                v=.84 if kind!='clock' else .80+.045*(j%2)
                x,y=section((j+.5)/flutes,v)
                if kind in ('moon','gown','veil'):medallion(x,y,5+j%3,level+12,'star')
                elif kind in ('petal','ball'):medallion(x,y,5,level+12,'bloom')
                elif kind in ('pine','frost','prism','clock','flame'):badge(x,y,6,level+12)
                else:stud(x,y,1.8,level+12)
        if kind in ('tennis','parcel','panel','clock','prism'):
            for j in range(1,flutes):
                stitch(side(section,j/flutes),level+9,1.04,shade)
                stitch(side(section,(j+.1)/flutes),level+9,.49,light)
    layer(490,length,width,slope,wave,folds,10,cloth if kind not in ('frost','apron','veil','petal','prism') else light,True)
    if kind in ('petal','frost','ball','cascade','ripple','pine','prism','veil','flame'):
        layer(489,489+(length-489)*.69,width*.93,-slope*.61,9,folds-2,34,silk if kind in ('cascade','pine','ball') else cloth,False)
    if kind in ('ball','frost','ripple'):
        layer(490,489+(length-489)*.42,width*.81,5,7,folds-3,53,cloth if kind=='ball' else light,False)
    if kind in ('apron','parcel','moon','clock','gown','veil'):
        def bib(u,v):
            t=u*2-1
            if kind in ('apron','parcel'):
                return 350+t*(53+14*v)-4*v,493+4*t+v*(127-23*t*t-3*cos(10*pi*u))
            return (353+t*(73+v*(width-81))-13*v,
                    493+4*t+v*((length-520)*(.29+.62*u)+6*sin(3*pi*u)))
        surface(bib,55,white if kind=='apron' else silk if kind=='parcel' else cloth,4)
        edge(row(bib,.98),65,trim)
        for u in (0,1):edge(side(bib,u),64,trim,.72)
    band(353,487,74,4,shade,15,79)
    if kind in ('petal','parcel','apron','ball','ripple'):bow(310,503,23,90,silk if kind=='apron' else light)
    else:badge(357,500,10,90)


def hip(kind):
    # Short half-skirts, pleated side falls, a belt purse and a sailor knot.
    band(353,492,73,4,shade,14)
    badge(359,504,9,83)
    if kind in ('purse','utility'):
        for x in ([294,398] if kind=='utility' else [303]):
            panel([(x-23,510),(x+24,515),(x+21,564),(x-4,571),(x-26,560)],86,shade)
            panel([(x-23,511),(x+24,515),(x+22,535),(x-2,542),(x-25,532)],88,silk)
            stud(x,537,3,90)
        return
    if kind in ('cravat','bow'):
        bow(297 if kind=='bow' else 394,507,30,83,white if kind=='bow' else silk,1.18)
        return
    for s in [-1,1]:
        def f(u,v):
            return 353+s*(20+52*u+v*(25+7*u))-8*v,496+4*s*u+v*(39+49*u+6*sin(4*pi*u))
        surface(f,26,light if kind=='lace' else cloth,3)
        edge(row(f,1),35)
        if kind=='lace':stitch(row(f,.86),36,1.61,white)


def trousers(kind):
    style,thigh,calf,flare={
        'race':(1,3,1,0),'safari':(2,9,6,2),'dress':(3,1,1,0),
        'skate':(0,12,12,12),'deck':(0,7,4,14),'rider':(3,7,0,0),
        'frost':(1,7,12,5),'messenger':(0,2,3,0),'watch':(3,5,5,5),
        'hakama':(3,17,19,9),'dive':(0,0,0,0),'field':(2,2,3,3)
    }[kind]
    m.trousers(style)
    # Fit trouser volume, seams and pockets together about the knee axis.
    # Never move the ankle seat or the pressed front of the waistband.
    for i,(x,y,z) in enumerate(m.vertices):
        px=x-m.offset[0]
        py=-y-m.offset[1]
        if py<505 or py>=920:continue
        s=-1 if px<330 else 1
        cx=288-(py-520)*.174 if s<0 else 368+(py-520)*.05
        amount=(thigh+(calf-thigh)*m.ease(620,744,py)+flare*m.ease(755,894,py))
        amount*=m.ease(505,612,py)*(1-m.ease(890,920,py))
        m.vertices[i]=(x+amount*max(-1,min(1,(px-cx)/31)),y,z)
    for s,x in [(-1,270),(1,379)]:
        if kind in ('race','dive','skate','frost','deck','hakama'):
            # Inset the racing tape into the body of the moving leg.
            if kind in ('race','frost','dive'):
                for h in [602,619] if kind=='race' else [641]:
                    mid=(288-.174*(h-520)) if s<0 else 368+.05*(h-520)
                    band(mid,h,27+thigh*.69,s*-8,white if kind=='race' else shade,7,80)
            if kind in ('skate','hakama','deck'):
                near=s<0
                low=888 if kind!='skate' else 878
                w=25+.52*(calf+flare)
                tube([(low,229 if near else 386,w,42,22),(low+7,228 if near else 386,w+1,42,23),
                      (905,226 if near else 386,w,42,23),(911,225 if near else 386,w-4,42,23)],shade if kind!='deck' else silk)
                band(226 if near else 386,899,w,2,light if kind=='deck' else cloth,6,89)
        if kind in ('rider','watch'):
            h=755 if kind=='rider' else 849
            k=252-(h-735)*.167 if s<0 else 382
            foot=225 if s<0 else 386
            tube([(h,k,34,44,25),(h+14,k,35,44,26),(h+46,k-5 if s<0 else k,30,44,21),
                  (888,228 if s<0 else 386,24,44,20),(920,foot,24,44,20)],shade,.4)
            band(k,h,34,3,cloth,13,90)
            stud(k+s*16,h+11,3,100)
        if kind in ('safari','messenger','skate') and (s<0 or kind=='safari'):
            a=x+s*10
            panel([(a-19,551),(a+19,547),(a+17,611),(a,617),(a-19,610)],80,shade)
            line([(a-16,562),(a-15,606),(a,613),(a+14,608),(a+16,562)],81,.84,silk)
            panel([(a-20,551),(a+19,547),(a+18,570),(a,577),(a-20,574)],82,light if kind=='messenger' else silk)
            stud(a,576,3.4,85)
        if kind in ('watch','dress','messenger') and s<0:
            for rise in [0,8]:
                line([(273,505),(282,540+rise),(308,546+rise),(328,526)],90,.86,gold)
                stud(328,526,3,91)


def shoot(group,styles,box,fn,columns):
    x,y,w,h=box
    for i,name in enumerate(styles.split()):
        m.begin('look-'+group+'-'+name,x,y,w,h,i%columns*w,i//columns*h)
        fn(name)
        m.finish(group+' '+name)
    m.W,m.H=w*columns,h*(1+i//columns)
    m.eye.location=(m.W/2,-m.H/2,490)
    m.cam.ortho_scale=max(m.W,m.H)
    m.photograph(group,density=3)


def lower(group):
    if group=='skirt':
        shoot(group,'tennis petal gown prism apron frost parcel clock moon cascade panel ripple flame ball pine veil',
              (138,470,390,402),skirt,4)
    elif group=='hip':
        shoot(group,'purse utility cravat bow lace flare',(202,470,284,138),hip,3)
    elif group=='trouser':
        shoot(group,'race safari dress skate deck rider frost messenger watch hakama dive field',
              (154,416,308,554),trousers,4)
    else:
        raise ValueError(group)


# Front tailoring. The yoke is hollow above the existing neck seat. Start
# below the back rim so all skin colours use the photographed throat.
def flounce(x,y,span,depth,slope,z,tone,folds,scallop=0):
    def cut(u,v):
        t=u*2-1
        return (x+t*(span*(.54+.46*v))-.08*depth*v,
                y+7*(1-t*t)+t*slope*v+v*(depth+scallop*cos(folds*u*2*pi)))
    surface(cut,z,tone,folds,folds*9)
    edge(row(cut,.966),z+9,white if tone!=white else gold,1.08)
    for u in (0,1):stitch(side(cut,u),z+9,.98,shade)
    return cut


def stole(x,y,r,slope,z,tone):
    def f(u,v):
        t=2*u-1
        return x+r*t*(.87+.13*sin(pi*v)),y+13+15*t*t+.56*slope*t+v*(13+9*(1-t*t))
    surface(f,z,tone,2.4,48)
    for v in [.04,.94]:edge(row(f,v),z+9,gold,.78)
    stitch(row(f,.72),z+9,.86,light)


def placket(male,kind):
    # Close-fitting front pieces, with a separate receding far edge.
    utility=kind in ('utility','harness','apron','garden')
    long=kind in ('tails','watch','duke','ivy','rose','pilot') or (male and kind=='ranger')
    opening=kind in ('tails','duke','pilot','rose')
    y0=263 if male else 268
    def centre(v):return 338+5*v if male else 340+14*sin(v*pi*.81)
    for s in (-1,1):
        width=(74 if s<0 else 55) if male else (63 if s<0 else 48)
        def front(u,v):
            inside=2+(20 if opening else 2)*v**4
            taper=(1-v)**5*(24 if s<0 else 15)
            flare=((18 if long else 2)*v**4)
            w=width+flare+6*cos(v*2*pi)-taper+6*sin(2*pi*v)
            ys=y0+u*9+(1-u)**2*(63 if opening else 31)
            end=(486 if male else 477)+(26 if long else 0)+u*(55 if long else -7)
            if kind in ('corset','bolero','sport','chef'):end-=55
            return centre(v)+s*(inside+u*(w-inside)),ys*(1-v)+end*v
        tone=shade if kind in ('pilot','corset','utility','ranger','harness') else cloth
        surface(front,12,tone,1.36,32)
        for u in [0,1]:stitch(side(front,u),22,1,dark)
        edge(row(front,.99),22,light if utility else gold)
        stitch(side(front,.83),23,.8,silk)
        if utility:
            x,y=front(.54,.44)
            w=18 if s<0 or male else 13
            panel([(x-w,y),(x+w,y-3),(x+w,y+33),(x,y+40),(x-w,y+32)],29,shade)
            panel([(x-w,y),(x+w,y-3),(x+w,y+11),(x,y+18),(x-w,y+13)],31,silk)
            stud(x,y+12,2.5,32)
        elif kind in ('duke','watch','tails','chef','rose'):
            for f in [.34,.48,.62]:
                x,y=front(.28,f)
                stud(x,y,3.2,29)
        if opening:
            def facing(u,v):
                t=1-abs(v*2-1)
                r=21*(1-v)+t*28+(15 if .38<v<.48 else 0)
                return centre(v*.56)+s*(13*(1-v)+u*r),y0+v*122+u*6
            surface(facing,35,white if kind in ('duke','rose') else silk,1.2)
            edge(side(facing,1),45)
            stitch(side(facing,0),45,1.2,dark)
    if kind in ('corset','ivy','garden','ranger','harness','watch','chef'):
        band(331 if male else 346,394,61 if male else 49,-4,shade,19,53)
        badge(centre(.6),406,11,62)
    if kind in ('utility','apron','sport','bolero','chef'):
        for py in (354,375,396):
            stud(340 if male else 353,py,2.35,46)
    if kind=='corset':
        for y in range(332,391,14):
            for s in (-1,1):
                stitch([(355+s*12,y),(355-s*12,y+13)],57,1.31,light)
                stud(355+s*12,y,1.9,58)


def shoulder(s,male,kind):
    x=327+s*77 if male else 333+s*(62 if s<0 else 57)
    y=(277+5*s) if male else (283+3*s)
    if kind in ('puff','bloom','rose','sugar','garden','rider','frost'):
        r=30 if male else 32
        length=58 if kind in ('puff','rose','rider','sugar') else 78
        tone=light if kind in ('rose','frost','sugar') else silk
        tube([(y-9,x-s*13,3,0,5),(y-1,x-s*7,r*.76,0,18),
              (y+16,x,r,0,24),(y+length*.65,x+s*6,r,0,29),
              (y+length,x+s*11,21,0,19)],tone,1.4,s*5)
        band(x+11*s,y+length-6,24,s*4,shade,9,45)
        for k in [-1,0,1]:
            line([(x-s*8+k*13,y),(x+k*20,y+17),(x+s*7+k*21,y+length*.69),
                  (x+s*11+k*13,y+length-6)],36,.95,white if k<=0 else cloth)
        return
    x+=s*3
    fringe=kind in ('duke','officer','watch','royal','gala','sun')
    plates=kind in ('pilot','armour','blade','guard','comet','gear')
    for j in reversed(range(3 if plates else 1)):
        def f(u,v):
            return x+s*(-46+u*68+v*8+j*4), y-16+u*14+v*(16+u*12)+j*14-6*sin(u*pi)
        z=51-j*14
        surface(f,z,silk if j%2 else cloth,1.6,22,6,2)
        edge(row(f,1),z+5,white if plates else gold,1.48)
        edge(row(f,0),z+5)
        if fringe:
            for k in range(11):
                a,b=f(.40+k*.055,1)
                stitch([(a,b),(a+s*5,b+15+9*sin(k*.32))],z+4,1.52,brass if k%2 else gold)
        if not j:badge(*f(.67,.49),7,z+7)


def sash(male,s,z,tone):
    def f(u,v):
        return (337 if male else 344)+s*(53-109*v+(u-.5)*34),274+126*v+(u-.5)*16*s-abs(u-.5)*26*v**6
    surface(f,z,tone,1.44)
    for u in [.04,.96]:edge(side(f,u),z+8,gold,.93)
    stitch(side(f,.82),z+8,.6,white)
    edge(row(f,1),z+9,gold,.9)
    return f(.5,.94)


def front(kind,male):
    x=336 if male else 343
    y=266 if male else 270
    if kind in ('utility','harness','apron','garden','tails','watch','duke','ranger',
                'ivy','rose','pilot','corset','bolero','sport','chef'):
        placket(male,kind)
    if kind in ('puff','bloom','rose','sugar','garden','rider','frost','duke','officer',
                'watch','royal','gala','sun','pilot','armour','blade','guard','comet','gear'):
        for s in [-1,1]:
            if s>0 and kind in ('comet','blade','gear','gala'):continue
            shoulder(s,male,kind)
    if kind in ('sail','navy','school','bloom','puff','sugar','apron','ivy','sport','deck'):
        for s in [-1,1]:
            def collar(u,v):
                r=76 if male or s<0 else 58
                return (x+s*(19+u*(r-19))*(1-v)+v*(0 if male else 8),
                        y-8+24*u*u+v*(59 if kind in ('sail','navy','sport') else 44)+12*sin(pi*v)*u)
            surface(collar,57,white if kind not in ('navy','sport','ivy') else silk,1)
            edge(side(collar,1),67,shade,1.85)
            stitch(side(collar,.83),68,1,cloth)
        if kind in ('navy','sport','deck'):
            badge(x,y+48,11,80)
        else:bow(x+6,y+42,29 if kind=='school' else 22,80,cloth if kind!='ivy' else white)
    if kind in ('royal','sun','comet','gala','star','blade','harness','gear','rider','courier'):
        clasp=sash(male,-1 if kind in ('star','harness','courier','sun') else 1,71,
             white if kind in ('sun','star','gala') else shade if kind in ('harness','blade','courier') else silk)
        if kind!='courier':
            medallion(*clasp,7,87,'gem')
        if kind=='courier':
            panel([(353,373),(410,387),(402,429),(344,414)],92,shade)
            panel([(353,373),(410,387),(376,404)],94,white)
            stud(376,402,5,95)
        if kind not in ('courier','harness','rider'):
            medallion(x+3,y+73,13,89,'star' if kind in ('comet','star','gala') else 'gem')
    if kind in ('duke','tails','watch','royal','officer','guard','pilot','bolero','gear'):
        for i in [0,1]:
            line([(x-78,y+25),(x-66,y+49+i*9),(x-41,y+56+i*10),(x-21,y+44)],87,1.14,gold)
        medallion(x-23,y+44,9,91,'clock' if kind in ('gear','watch') else 'gem')
    if kind in ('rose','garden','corset','chef','bow','duke','tails','ribbon','orchard'):
        tone=light if kind in ('garden','ribbon','orchard') else shade
        bow(x,y+17,22 if male else 36,86,tone,1.39 if kind in ('bow','ribbon') else .76)
        if kind in ('rose','garden','orchard','bow','ribbon'):
            medallion(x,y+17,11,104,'fruit' if kind=='orchard' else 'bloom')
    if kind in ('scarf','frost','snow','ranger','polar','muffler','orchard','dive','wind','lace','leaf','wave','tide'):
        angle=-9 if kind in ('scarf','ranger','muffler','leaf','tide','dive') else 9
        if kind in ('scarf','frost','muffler','wind'):
            for i in (0,1):
                def scarf(u,v):
                    return x-49+u*33-17*v+18*i*v+8*sin(v*5),y+20+(119-i*34)*v+9*u
                surface(scarf,32+i*14,silk if i else cloth,1.65)
                for v in [.88,.94]:stitch(row(scarf,v),42+i*14,1.48,white)
                for j in range(13):
                    a,b=scarf(j/12,1)
                    stitch([(a,b),(a-2,b+8)],43+i*14,1.25,gold if j%2 else white)
        if kind in ('polar','snow','leaf','tide','lace','wave'):
            lace=kind in ('lace','snow')
            for i in range(2 if lace else 1):
                f=flounce(x-6,y-6,122-i*19,92-i*29,angle*2,36+18*i,
                          white if i else cloth,7 if lace else 5,7 if lace else 4)
                if not i:
                    for k in range(7):stud(*f((k+.5)/7,.91),2.42,48)
        stole(x-6,y-9,61,angle,76,light if kind in ('snow','frost','lace','tide') else cloth)
        if kind!='dive':
            medallion(x-33,y+24,12,94,'leaf' if kind in ('ranger','leaf') else 'fruit' if kind=='orchard' else 'star')
    if kind=='art':
        for i in range(3):
            f=flounce(x-4,y-3,118-i*21,109-32*i,(-1)**i*27,16+i*20,
                      (shade,silk,white)[i],4,3)
        badge(x,y+33,15,94)


def upper(group):
    male=group.startswith('man')
    designs={
      'woman1':'orchard garden star art sail apron snow ribbon watch wave chef ivy',
      'woman2':'tide corset polar wind rose comet sun leaf bow frost lace blade',
      'woman3':'royal bloom school ranger scarf gala bolero puff sugar gear courier sport',
      'man1':'sport utility officer pilot navy deck frost courier watch tails apron ranger',
      'man2':'dive chef polar wind duke comet sun guard rose snow scarf blade',
      'man3':'royal garden school harness muffler gala gear armour rider art orchard star'
    }
    shoot(group,designs[group],(175,218,320,376),lambda k:front(k,male),4)


def train(kind):
    # Receding panels and ribbons go behind both the hand casts and the
    # legs; the light edge rolls back to a dark lining at the outer seam.
    length,width,folds={
        'wing':(427,162,4),'ribbon':(330,178,2),'petal':(482,183,5),
        'comet':(443,174,3),'split':(310,128,3),'royal':(501,177,5),
        'flight':(302,156,3),'veil':(458,181,6),'sabre':(353,149,2),
        'breeze':(279,189,2),'crystal':(392,164,5),'leaf':(387,166,4)
    }[kind]
    for s in (-1,1):
        if kind in ('comet','sabre','breeze') and s>0:continue
        ribbon=kind in ('ribbon','breeze','flight')
        def f(u,v):
            drift=(26*sin(v*6-1) if ribbon else 8*sin(v*pi))*v
            spread=(.42 if ribbon else .06)+u*(.58 if ribbon else .94)
            x=332+s*((16+46*u)*(1-v)+v*spread*width+drift)
            if kind in ('split','flight','sabre'):depth=length-89*u+14*s
            elif kind in ('comet','wing','leaf'):depth=length-139*(1-u)+46*sin(pi*u)
            elif kind=='crystal':depth=length-65*u+46*abs(2*(u*folds%1)-1)
            else:depth=length-70*u+15*cos(u*folds*pi*2)+s*13
            return x,288+v*depth+8*u
        surface(f,6,light if kind in ('veil','breeze') else cloth,folds)
        for path in [row(f,1),side(f,1),side(f,0)]:edge(path,16,gold,.88)
        stitch(row(f,.965),17,1.04,white)
        if kind in ('wing','leaf','crystal','petal','royal','flight','comet'):
            for j in range(folds):
                u=(j+.5)/folds
                p=f(u,.91)
                medallion(*p,7,20,{'leaf':'leaf','petal':'bloom','crystal':'gem'}.get(kind,'star'))


def shoes(kind,male):
    for s in [-1,1]:
        x=(225 if s<0 else 386) if male else (221 if s<0 else 384)
        tall=kind in ('guard','winter','hike','dance')
        if tall:
            top={'winter':841,'guard':797,'hike':900,'dance':865}[kind]
            calf=x+((920-top)*.155 if s<0 else -5)
            wide=36 if kind in ('winter','guard','dance') else 30
            tone=light if kind=='dance' else cloth if kind=='winter' else shade
            tube([(top,calf,wide,0,26),(top+18,calf,wide-1,0,26),
                  (918,x,31 if not male else 27,0,23),(940,x,29,0,24),(953,x,24,0,23)],tone,.64,3*s)
            band(calf,top,wide,3*s,white if kind=='winter' else silk,16,44)
            if kind=='winter':
                for i in range(9):
                    stud(calf-31+8*i,top+5+4*sin(pi*i/8),6,53,light if i%2 else white)
            elif kind=='guard':
                for k in range(3):stud(calf+s*18,top+27+k*13,2.92,45)
            else:
                for k in range(3):
                    h=top+21+k*9
                    for d in [-1,1]:
                        stitch([(x+d*13,h),(x-d*13,h+8)],46,1.36,white)
        cx=x+(10 if s>0 else -1)
        if kind in ('lace','dance','petal'):
            bow(cx,956,16,82,white if kind!='petal' else silk,.54)
            if kind=='petal':medallion(cx,953,10,107,'bloom')
        elif kind in ('wing','flash'):
            for i in range(3):
                a=x+16*s
                h=954+7*i
                points=[(a,h),(a+s*(21-i*4),h-15+i*3),(a+s*14,h+1),(a,h+5)]
                panel(points,63+i,white if i%2==0 else gold)
                stitch(points,63.1+i,.81,shade)
            badge(x+s*13,959,7,70)
        else:
            band(x,942,24,s*3,silk if kind in ('guard','strap') else shade,10)
            if kind=='buckle':
                panel([(cx-12,959),(cx+10,959),(cx+10,974),(cx-12,974)],87,gold)
                panel([(cx-9,962),(cx+7,962),(cx+7,971),(cx-9,971)],88,shade)
            else:medallion(x+s*11,949,7,91,'star' if kind=='star' else 'gem')


def extras(group):
    if group=='train':
        shoot(group,'wing ribbon petal comet split royal flight veil sabre breeze crystal leaf',
              (120,260,432,582),train,4)
    else:
        shoot(group,'guard winter hike dance petal lace wing strap buckle star',
              (152,768,306,240),lambda k:shoes(k,group=='boot'),5)


if __name__=='__main__':
    group=sys.argv[-2]
    if group.startswith(('woman','man')):upper(group)
    elif group in ('boot','shoe','train'):extras(group)
    else:lower(group)
