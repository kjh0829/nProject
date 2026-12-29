"""Runway Pop modular tailoring. Orthographic 680 x 1060 studio units.
Render each group separately with the three-channel studio camera.
"""
from math import pi, cos, sin, exp
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cloth_light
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


def surface(point,z,tone,folds=3,n=48,rows=18,relief=4,drape=False,tailored=0):
    """Continuous folds. The thread on both hems uses the same section."""
    start=len(m.vertices)
    kind=m.block.rsplit("-",1)[-1]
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
            height=wave+.66*sin(v*pi)
            if tailored:
                intake=.73+.042*sin(v*pi)
                shadow=exp(-((u-intake)*14)**2)*sin(pi*v)
                roll=exp(-((u-.39-.08*v)*3)**2)
                key=.91-.12*tailored+.12*roll
                value=key*(.96-.39*u**2-.135*shadow+.07*gleam+.03*wave)
                value-=.11*exp(-((v-.16-u*.15)*9)**2)
                height=1.12-1.36*u*u+.38*roll-.19*shadow
            if drape:
                # Compress the gathers below the waistband, with a soft
                # return at the hem. Break up straight, full-length glints.
                ridge=sin(2*phase+.6)+.4*cos(phase-.8)
                tension=exp(-((v-.12)/.16)**2)
                value+=.055*ridge+.092*tension*ridge-.14*tension
                value+=.125*max(0,wave)*exp(-((v-.72+.14*u)/.16)**2)
                value-=.115*exp(-((v-.93)/.045)**2)+.060*cos(phase)**4
                height+=.28*ridge*tension-.24*exp(-((v-.93)/.047)**2)
            if drape:
                value*=cloth_light.skirt(kind,u,v,phase)
            elif m.block.startswith(('look-woman','look-hip-')):
                value*=cloth_light.facing(kind,u,v,tailored,folds)
            m.vertex(x,y,z+relief*height,tone,value)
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
def turned_trim(section,level,depth,thread):
    # Follow the actual cut, including its tilted corners. The recessed
    # edge lands on the lining and the raised thread catches the key light.
    width=min(.045,5/depth)
    stitch(row(section,1-width*.4),level+8,1.45,shade)
    stitch(row(section,1),level+8.3,.85,dark)
    edge(row(section,1-width),level+9,thread,.74)
    stitch(row(section,1-width*1.62),level+9,.52,silk)


def belt_loops(x,y,r,tilt,z):
    for t in (-.68,-.55,.49,.79):
        a=x+r*t
        b=y+t*tilt+4*(1-t*t)
        # Small folded tabs with a single highlight on the turned edge.
        panel([(a-2,b),(a+4,b+.5),(a+3,b+12),(a-3,b+11)],z,dark)
        panel([(a-2,b),(a+2,b+.5),(a+1,b+11),(a-3,b+10)],z+.3,cloth)
        stitch([(a-1,b+.8),(a+2,b+1.3)],z+.6,.65,silk)


def skirt(kind):
    length,width,slope,wave,folds={
        'tennis':(626,104,3,1,10), 'petal':(683,114,-12,5,6),
        'gown':(843,125,9,2,7), 'prism':(681,105,-45,2,5),
        'apron':(647,102,0,2,7), 'frost':(719,115,16,3,7),
        'parcel':(651,103,11,1,5), 'clock':(762,117,-41,2,8),
        'moon':(815,121,-52,2,5), 'cascade':(748,115,50,2,6),
        'panel':(667,102,-32,2,8), 'ripple':(666,110,2,5,6),
        'flame':(689,111,-5,10,7), 'ball':(804,134,0,4,8),
        'pine':(747,108,-10,2,7), 'veil':(811,120,19,2,6)
    }[kind]
    if kind in ('tennis','parcel','panel','prism'):trim=white
    else:trim=gold
    def layer(y0,end,r1,angle,depth,flutes,level,tone,detail):
        def section(u,v):
            t=2*u-1
            # Fit the first 68 units to the hip. Put the fullness below it
            # instead of flaring two concentric bells beside the hands.
            rise=(end-y0)*v
            seat=1-(1-min(1,rise/68))**2
            r=73+9*seat+(r1-82)*v**1.45
            scallop=cos(2*pi*flutes*u)
            hem=end+t*angle-10*t*t-depth*scallop
            if kind in ('prism','panel','flame'):hem-=depth*(1-abs((u*flutes%1)-.5)*2)
            return (353+r*t-7*seat-5*v*v+2*v*sin(2*pi*u), (y0+5*t+5*(1-t*t))*(1-v)+hem*v)
        surface(section,level,tone,flutes,flutes*14,32,5,drape=True)
        for u in (0,1):stitch(side(section,u),level+9,1.12,dark)
        turned_trim(section,level,end-y0,trim)
        if detail:
            if kind in ('tennis','parcel','pine','frost'):
                stitch(row(section,.938),level+11,.56,light)
            # Leave a quiet lower edge except for the embroidered side.
            for j in ([1,2] if kind not in ('tennis','flame','clock') else range(flutes)):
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
        return section
    lining=light if kind in ('frost','apron','veil','petal','prism') else cloth
    skirt_surface=layer(490,length,width,slope,wave,folds,10,lining,True)
    if kind in ('petal','frost','ball','cascade','ripple','prism','flame'):
        angle={'petal':-25,'frost':-32,'ball':29,'ripple':-13}.get(kind,-slope*.69)
        layer(489,489+(length-489)*.68,width*.89,angle,4,folds-2,34,
              silk if kind in ('cascade','ball') else cloth,False)
    if kind=='ball':
        layer(490,489+(length-489)*.42,width*.72,-21,3,folds-3,53,cloth,False)
    if kind in ('apron','parcel','moon','clock','gown','veil'):
        def bib(u,v):
            t=u*2-1
            if kind in ('apron','parcel'):
                return 350+t*(43+13*v)-5*v,493+4*t+v*(117-21*t*t-2*cos(10*pi*u))
            # Sample the underlying panel at the actual drop. Both corners
            # now terminate on their side seams, even on the short flank.
            return skirt_surface(u,v*(.25+.59*u+.019*sin(3*pi*u)))
        surface(bib,55,white if kind=='apron' else silk if kind=='parcel' else cloth,4,64,27,drape=True)
        stitch(row(bib,.997),64,1.6,shade)
        stitch(row(bib,.937),64,.55,silk)
        edge(row(bib,.98),65,trim)
        for u in (0,1):edge(side(bib,u),64,trim,.72)
        if kind in ('moon','gown','veil'):
            # Embroidery follows the diagonal fall of the front, offset in
            # camera units so short and long ends share the same allowance.
            strand=[]
            for j in range(43):
                u=.12+j*.017
                x,y=bib(u,1)
                strand.append((x,y-19-4*cos(j*pi/14)))
            stitch(strand,67,.56,silk)
            for j in (0,7,14,21,28,35,42):
                x,y=strand[j]
                if j%14==0:medallion(x,y,4 if j!=28 else 6,68,'bloom' if kind=='veil' else 'star')
                else:stud(x,y,1.36,68)
    band(353,487,74,4,shade,10,79)
    if kind in ('tennis','parcel','apron','clock','panel','pine'):
        belt_loops(353,487,74,4,85)
    if kind in ('petal','parcel','apron','ball','ripple'):bow(310,499,17,90,silk if kind=='apron' else light)
    else:badge(357,497,7,90)


def hip(kind):
    # Short half-skirts, pleated side falls, a belt purse and a sailor knot.
    band(353,492,73,4,shade,10)
    if kind in ('purse','utility','cravat'):belt_loops(353,492,73,4,80)
    badge(359,501,7,83)
    if kind=='utility':
        # The shorts and field skirt share this cut. The far pocket is
        # narrower and a little lower. Wrap the original pocket mouths
        # entirely so a second buckle cannot peek out at the side.
        for x,y,scale,skew in [(298,507,1.00,-.145),(410,513,.715,.084)]:
            def place(points):
                return [(x+scale*u+skew*v,y+v) for u,v in points]
            panel(place([(-24,0),(26,4),(23,70),(5,79),(-25,70)]),85,dark)
            def pocket(u,v):
                return place([(-23+48*u-v*(1+u),1+4*u+v*(66-4*u+8*sin(pi*u)))])[0]
            surface(pocket,86,(.63,.055,.015),1.23,24,12,.42)
            panel(place([(-20,21),(-15,25),(-14,67),(-20,65)]),87,cloth)
            stitch(place([(-20,28),(-21,65),(4,72),(19,65),(20,28)]),88,.68,silk)
            panel(place([(-24,2),(26,6),(25,29),(3,38),(-25,28)]),89,dark)
            def flap(u,v):
                return place([(-24+50*u-v,1+4*u+v*(23+9*sin(pi*u)-2*u))])[0]
            surface(flap,90,(.81,.26,.03),1,24,9,.43)
            stitch(row(flap,.82),91,.6,shade)
            stitch(row(flap,.12),91,.57,light)
            panel(place([(-3,21),(6,22),(6,43),(2,46),(-3,43)]),92,dark)
            stitch(place([(-3,31),(6,31),(6,38),(-3,38),(-3,31)]),93,.9,gold)
            stud(*place([(1,27)])[0],2.78,94)
        return
    if kind=='purse':
        x=310
        panel([(x-23,510),(x+24,515),(x+21,564),(x-4,571),(x-26,560)],86,shade)
        stitch([(x-20,517),(x-22,557),(x-4,565),(x+17,560),(x+19,519)],87,.75,silk)
        stitch([(x-24,533),(x-2,544),(x+21,536)],87,2.2,dark)
        panel([(x-23,511),(x+24,515),(x+22,535),(x-2,542),(x-25,532)],88,silk)
        stitch([(x-21,528),(x-2,537),(x+19,531)],89,.63,shade)
        panel([(x-4,531),(x+4,532),(x+3,548),(x,551),(x-4,548)],90,dark)
        stud(x,538,3.45,91)
        return
    if kind in ('cravat','bow'):
        bow(297 if kind=='bow' else 394,503,22,83,white if kind=='bow' else silk,1.18)
        return
    for s in [-1,1]:
        def f(u,v):
            return 353+s*(20+52*u+v*(19+5*u))-8*v,496+4*s*u+v*(33+44*u+3*sin(4*pi*u))
        surface(f,26,light if kind=='lace' else cloth,3)
        edge(row(f,1),35)
        if kind=='lace':stitch(row(f,.86),36,1.61,white)


# Base cut and additional half-widths at thigh, knee, calf and lower hem.
TROUSERS={
    'race':(1,0,-.45,-.4,0), 'safari':(2,.7,1,.7,.25), 'dress':(3,-.6,-.55,-.6,-.3),
    'skate':(0,2.5,3.3,4.1,5.1), 'deck':(0,1.7,2.3,3.4,5), 'rider':(3,1.6,2.1,2,0),
    'frost':(1,1.5,1.7,2.4,1), 'messenger':(0,1,.8,.3,.4), 'watch':(3,1.2,2.2,1.3,1),
    'hakama':(3,3.5,5.8,6.8,7), 'dive':(0,-1.2,-1.8,-1.7,-1), 'field':(2,0,.3,.25,.5)
}


# Second trouser shoot. The upper hip still uses the published camera and
# pose. Register an assembled waist for every block in menswear_outfits.py.
# The last two columns specify the roll-up height and flare allowance.
CITY={
    'breeze': (0,(.4,1.3,.1,0),850,0),
    'sprint': (1,(1.2,2.3,-.1,0),876,0),
    'concert':(3,(1,3.2,6.7,0),0,3),
    'disco':  (0,(1.3,3.3,7.1,0),0,7),
    'ranger': (2,(1.1,1.4,.9,.2),0,0),
    'supply': (2,(1.6,3.1,3.6,1.4),0,0),
    'porter': (0,(1.5,1.6,.2,0),862,0),
    'parade': (1,(2.1,3.6,5.4,0),0,5),
}


def city_trousers(kind):
    style,ease,cropped,flare=CITY[kind]
    m.trousers(style,ease_at=ease,patch=False,cropped=cropped,flare=flare)
    for side in (-1,1):
        near=side<0
        if kind in ('ranger','supply','porter') and (near or kind!='porter'):
            # A projecting box pleat with a separate side gusset. Position the
            # mass below the hand, folding back inward as the thigh narrows.
            y={'ranger':612,'supply':604,'porter':608}[kind]
            x=272-.194*(y-600) if near else 375+.05*(y-600)
            extend={'ranger':44,'supply':49,'porter':42}[kind]
            h={'ranger':59,'supply':70,'porter':52}[kind]
            def flap(*coords):
                return [(x+side*u+(-.184 if near else .056)*v,y+v+side*u*.078) for u,v in coords]
            end=extend-6
            panel(flap((4,0),(extend-2,-1),(extend,6),(extend-1,h-4),(end-5,h+3),(4,h)),64,dark)
            panel(flap((end,1),(extend-1,4),(extend-2,h-6),(end,h)),65,shade)
            panel(flap((5,0),(end,0),(end,h-4),(end-6,h),(5,h-2)),66,cloth)
            panel(flap((14,7),(21,7),(21,h-4),(14,h-2)),67,shade)
            stitch(flap((8,3),(8,h-6),(end-6,h-4),(end-3,h-8),(end-3,4)),69,.79,silk)
            panel(flap((3,0),(end,0),(end+1,17),(20,23),(3,16)),70,shade)
            panel(flap((3,-2),(end,-2),(end,13),(20,20),(3,13)),71,silk if kind=='porter' else cloth)
            stitch(flap((4,11),(20,18),(end,11)),72,.83,gold if kind=='ranger' else shade)
            stud(*flap((20,11))[0],2.65,75)
        if kind in ('parade','concert'):
            # Double braid curls slightly inward at the two welt buttons.
            x=225 if near else 386
            for z in (0,12,24):
                stud(x+side*(22-z*.08),903-z,2.45,72)
            if kind=='parade':
                stitch([(x-28,899),(x,907),(x+28,899)],73,1.3,gold)
        if kind=='supply':
            x=237 if near else 384
            band(x,809,25,side*2,shade,12,87)
            stud(x+side*13,809,3,90)


def trousers(kind):
    style,thigh,knee,calf,hem=TROUSERS[kind]
    m.trousers(style,ease_at=(thigh,knee,calf,hem),patch=kind!='safari')
    for s,x in [(-1,270),(1,379)]:
        if kind in ('race','dive','skate','frost','deck','hakama'):
            # Inset the racing tape into the body of the moving leg.
            if kind in ('race','frost','dive'):
                for h in [602,619] if kind=='race' else [641]:
                    mid=(288-.174*(h-520)) if s<0 else 368+.05*(h-520)
                    band(mid,h,24.8 if kind=='dive' else 27+min(2,thigh*.32),s*-8,silk if kind=='race' else shade,4,80)
            if kind in ('skate','hakama','deck'):
                near=s<0
                low=888 if kind!='skate' else 878
                w=(21.9 if kind=='hakama' else 22.6)+hem
                tube([(low,229 if near else 386,w,42,22),(low+7,228 if near else 386,w+1,42,23),
                      (905,226 if near else 386,w,42,23),(911,225 if near else 386,w-4,42,23)],shade if kind!='deck' else silk)
                band(226 if near else 386,899,w,2,light if kind=='deck' else cloth,6,89)
        if kind in ('rider','watch'):
            h=755 if kind=='rider' else 849
            # Follow the calf with a shallow leather welt. Short gaiters
            # previously used the tall rider cuff and doubled back at y=888.
            tall=kind=='rider'
            k=(247 if tall else 233) if s<0 else (382 if tall else 385)
            foot=225 if s<0 else 386
            r=29.2 if tall else 26.1
            tube([(h,k,r,44,25),(h+13,k-1 if s<0 else k,r+.4,44,26),
                  (h+31,k-4 if s<0 else k,r-1.7,44,23),
                  (892,227 if s<0 else 386,23.4,44,20),(920,foot,23,44,20)],shade,.26)
            band(k,h,r,2,cloth,11,90)
            stud(k+s*15,h+9,2.6,100)
        if kind in ('safari','messenger','skate') and (s<0 or kind=='safari'):
            a=x+s*10+(4 if s<0 else -1)
            panel([(a-19,551),(a+16,547),(a+17,611),(a,617),(a-19,610)],80,shade)
            line([(a-16,562),(a-15,606),(a,613),(a+14,608),(a+16,562)],81,.84,silk)
            panel([(a-17,551),(a+16,547),(a+15,566),(a,572),(a-17,569)],82,light if kind=='messenger' else silk)
            stud(a,576,3.4,85)
        if kind in ('watch','dress','messenger') and s<0:
            for rise in ([0,7] if kind=='watch' else [0]):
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
    elif group=='city':
        shoot('trouser',' '.join(CITY),(154,416,308,554),city_trousers,4)
    elif group=='trouser':
        shoot(group,' '.join(TROUSERS),
              (154,416,308,554),trousers,4)
    else:
        raise ValueError(group)


# Front tailoring. The yoke is hollow above the existing neck seat. Start
# below the back rim so all skin colours use the photographed throat.
def flounce(x,y,span,depth,slope,z,tone,folds,scallop=0):
    def cut(u,v):
        t=u*2-1
        # Round the shoulder and drop one corner along the arm. A straight
        # horizontal frill makes the upper body read as a wide triangle.
        reach=span*(.94 if m.block.startswith('look-man') else .85)
        return (x+t*(40+(reach-40)*sin(1.38*v))-.042*depth*v,
                y+6*(1-t*t)+t*slope*v*.66+v*(.93*depth-6*t*t+scallop*cos(folds*u*2*pi)))
    surface(cut,z,tone,folds,folds*9)
    edge(row(cut,.966),z+9,white if tone!=white else gold,1.08)
    stitch(row(cut,.896),z+9,.61,brass if tone==white else silk)
    for u in (0,1):stitch(side(cut,u),z+9,.98,shade)
    return cut


def stole(x,y,r,slope,z,tone):
    def f(u,v):
        t=2*u-1
        # Cross over on the near clavicle and continue over the shoulder.
        # The old top edge was convex, like a stripe across the chest.
        roll=1-t*t
        return (x+r*t*(1+.055*sin(pi*v)-.09*v)-5*v,
                y+7+8*roll+6*t**4+.63*slope*t+v*(15+10*roll+4*t))
    surface(f,z,tone,2.4,48)
    for v in [.04,.94]:edge(row(f,v),z+9,gold,.78)
    stitch(row(f,.72),z+9,.86,light)
    # Pressed turn at the tucked corner, inside the embroidered edging.
    stitch([f(i/40,.26+.28*(1-i/40)) for i in range(8,39)],z+9,.82,shade)


def placket(male,kind):
    # Close-fitting front pieces, with a separate receding far edge.
    utility=kind in ('utility','harness','apron','garden')
    long=kind in ('tails','watch','duke','ivy','rose','pilot') or (male and kind=='ranger')
    opening=kind in ('tails','duke','pilot','rose')
    y0=263 if male else 268
    def centre(v):return 338+5*v if male else 340+14*sin(v*pi*.81)
    for s in (-1,1):
        width=(62 if s<0 else 49) if male else (54 if s<0 else 42)
        def front(u,v):
            inside=1+(19 if opening else 2)*v**4
            taper=(1-v)**5*(24 if s<0 else 15)
            # Ease the armhole into the dart. Keep the fitted front
            # continuous below the waist without a second flared hip.
            flare=(9 if long else 2)*v**4
            w=width+flare+3*cos(v*2*pi)-taper+4*sin(2*pi*v)-3*exp(-((v-.62)/.2)**2)
            ys=y0+u*9+(1-u)**2*(63 if opening else 31)
            end=(474 if male else 468)+(18 if long else 0)+u*(41 if long else -14)-9*sin(u*pi)
            if kind in ('corset','bolero','sport','chef'):end-=39
            if not male and not long:
                # The cropped vest ends at the narrowest torso level.
                # Roll its side edges in before they reach the high hip.
                dart=12 if kind in ('chef','sport','corset','bolero') else 6
                w-=dart*m.ease(.49,1,v)
                end+=5*u**3
            if male and long:end-=11*u
            if male and kind=='harness':end-=7
            return centre(v)+s*(inside+u*(w-inside)),ys*(1-v)+end*v
        tone=shade if kind in ('pilot','corset','utility','ranger','harness') else cloth
        # Light from the near shoulder graduates into the intake of
        # the side seam. A satin return on the lapel carries a thin edge.
        surface(front,12,tone,1.36,40,24,5,tailored=s)
        for u in [0,1]:stitch(side(front,u),22,1,dark)
        edge(row(front,.99),22,light if utility else gold)
        # Waist dart and a short satin welt on the fitted jacket.
        seam=[front(.73+.042*sin(j/24*pi),j/24) for j in range(7,25)]
        stitch(seam,23,.87,shade)
        stitch([(x-s*1.55,y) for x,y in seam],23.6,.42,silk)
        if kind in ('duke','pilot','watch','rose','tails'):
            a,b=front(.44,.73)
            line([(a,b),(a+12*s,b-4),(a+23*s,b-10)],28,2.5,dark)
            line([(a,b+1),(a+12*s,b-3),(a+23*s,b-9)],31,.93,silk)
        if utility:
            x,y=front(.54,.44)
            w=14 if s<0 or male else 11
            tilt=-2*s
            welt=[(x-w,y-tilt),(x+w,y+tilt),(x+w-1,y+24+tilt),(x,y+28),(x-w+1,y+24-tilt)]
            panel(welt,29,shade)
            stitch(welt[1:]+[welt[0]],30,.83,dark)
            flap=[welt[0],welt[1],(x+w,y+9+tilt),(x,y+14),(x-w,y+9-tilt)]
            panel(flap,31,silk)
            stitch(flap[2:],31.3,.86,brass)
            stitch([(x-w+2,y-tilt+1),(x+w-2,y+tilt+1)],31.5,.61,white)
            stud(x,y+9,2.3,32)
        elif kind in ('duke','watch','tails','chef','rose'):
            for f in [.34,.48,.62]:
                x,y=front(.28,f)
                stud(x,y,3.2,29)
        if opening:
            def facing(u,v):
                t=1-abs(v*2-1)
                r=17*(1-v)+t*21+(11 if .34<v<.45 else 0)
                return centre(v*.56)+s*(13*(1-v)+u*r),y0+v*128+u*5
            surface(facing,35,white if kind in ('duke','rose') else silk,1.2)
            edge(side(facing,1),45)
            stitch(side(facing,0),45,1.2,dark)
    if kind in ('corset','ivy','garden','ranger','harness','watch','chef'):
        mid=332 if male else 346
        span=54 if male else 42
        band(mid,397,span,-3,shade,11,53)
        belt_loops(mid,397,span,-3,60)
        badge(centre(.6),406,7,62)
    if kind in ('utility','apron','sport','bolero','chef'):
        for py in (354,375,396):
            stud(340 if male else 353,py,2.35,46)
    if kind=='corset':
        for y in range(332,391,14):
            for s in (-1,1):
                stitch([(355+s*12,y),(355-s*12,y+13)],57,1.31,light)
                stud(355+s*12,y,1.9,58)


def shoulder(s,male,kind):
    x=333+s*(62 if s<0 else 57)
    y=283+3*s
    if kind in ('puff','bloom','rose','sugar','garden','rider','frost'):
        if male:
            # A folded wool sleeve head, pitched to each arm. It ends
            # on the sleeve instead of adding a second puff around it.
            x=250 if s<0 else 405
            y=277 if s<0 else 275
            length=39 if kind in ('rider','rose') else 48
            def cap(u,v):
                b=2*u-1
                return x+s*(b*(14+4*v)+v*7-3),y+v*length+5*b+4*(1-b*b)*v
            colour=light if kind=='frost' else silk if kind!='rider' else shade
            surface(cap,28,colour,1.48,24,16,3)
            edge(row(cap,.96),35,gold,1.1)
            stitch(row(cap,.85),36,.76,shade)
            stitch(side(cap,.11),36,.85,dark)
            stitch(side(cap,.17),36,.48,white)
            edge(row(cap,.04),35,shade,.94)
            if kind=='garden':medallion(*cap(.55,.42),7,40,'leaf')
            elif kind=='frost':medallion(*cap(.52,.42),6,40,'star')
            else:badge(*cap(.55,.43),6.8,40)
            return
        # Gather the sleeve at the shoulder and let the cuff turn with it.
        r=21.5
        length=44 if kind in ('puff','rose','rider','sugar') else 52
        tone=light if kind in ('rose','frost','sugar') else silk
        tube([(y-9,x-s*13,3,0,5),(y-1,x-s*7,r*.76,0,18),
              (y+16,x,r,0,24),(y+length*.65,x+s*5,r-1,0,26),
              (y+length,x+s*8,18,0,18)],tone,1.4,s*5)
        band(x+8*s,y+length-6,20,s*4,shade,7,45)
        for k in [-1,0,1]:
            line([(x-s*8+k*10,y),(x+k*15,y+17),(x+s*5+k*16,y+length*.69),
                  (x+s*8+k*11,y+length-6)],36,.95,white if k<=0 else cloth)
        return
    if male:
        x=254 if s<0 else 404
        y=280 if s<0 else 278
    else:
        x-=s*2
    fringe=kind in ('duke','officer','watch','royal','gala','sun')
    plates=kind in ('pilot','armour','blade','guard','comet','gear')
    for j in reversed(range(2 if plates else 1)):
        def f(u,v):
            return (x+s*(-39+u*54+v*4+j*2),
                    y-17+u*14+v*(11+u*7)+j*10-4*sin(u*pi))
        z=51-j*14
        surface(f,z,silk if j%2 else cloth,1.6,22,6,2)
        edge(row(f,1),z+5,white if plates else gold,1.48)
        edge(row(f,0),z+5)
        if fringe:
            for k in range(8):
                a,b=f(.44+k*.07,1)
                stitch([(a,b),(a+s*4,b+9+6*sin(k*.41))],z+4,1.52,brass if k%2 else gold)
        if not j:badge(*f(.67,.49),5,z+7)


def sash(male,s,z,tone):
    # Follow a diagonal around the rib cage. Tangent and cross-grain must
    # both turn when swapping shoulders, or one direction collapses to a
    # strip. Seat the ends inside the two different side seams.
    start=334 if male else 341
    reach=(47 if s<0 else 43) if male else (46 if s<0 else 38)
    landing=(42 if s>0 else 37) if male else (39 if s>0 else 36)
    def f(u,v):
        t=(u-.5)*(1-.27*v**3)
        middle=start+s*(reach*(1-v)-landing*v)
        return (middle+16*t+5*sin(pi*v),268+133*v+11*t*s+3*sin(pi*v))
    surface(f,z,tone,1.24,24,28,2)
    for u in [0,1]:
        edge(side(f,u),z+5,gold,.82)
    stitch(side(f,.15),z+6,.54,white)
    stitch(side(f,.82),z+6,.63,shade)
    for v in [.02,.97]:
        edge(row(f,v),z+6,gold,1.36)
        stud(*f(.5,v),2.4,z+8)
    return f(.5,.91),f(.5,.51)


def dispatch_bag(male,anchor):
    # The strap disappears into the brass loop. Its lower end sits on
    # the hip, clear of the sleeve, even on the narrow far side.
    x,y=anchor
    x-=14 if male else 8
    y-=7
    def point(u,v):
        return x+(u-.5)*(47-4*v)-5*v,y+9*u+38*v
    surface(point,91,shade,1.8,22,12,2)
    for u in (0,1):edge(side(point,u),96,brass,.82)
    edge(row(point,1),96,brass,.9)
    def flap(u,v):
        a,b=point(u,0)
        return a-2*v,b+v*(10+10*sin(u*pi))
    surface(flap,97,silk,1.2,28,10,2)
    edge(row(flap,1),102,gold,.84)
    stitch(row(flap,.79),103,.53,white)
    stud(*flap(.5,.97),3.45,105)
    for u in (.07,.93):stud(*flap(u,.26),1.6,105)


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
                r=(64 if s<0 else 54) if male else (56 if s<0 else 45)
                return (x+s*(19+u*(r-19))*(1-v)+v*(0 if male else 8),
                        y-8+24*u*u+v*(59 if kind in ('sail','navy','sport') else 44)+12*sin(pi*v)*u)
            surface(collar,57,white if kind not in ('navy','sport','ivy') else silk,1)
            edge(side(collar,1),67,shade,1.38)
            stitch(side(collar,.92),68,.65,gold)
            stitch(side(collar,.83),68,1,cloth)
        if kind in ('navy','sport','deck'):
            badge(x,y+48,11,80)
        else:bow(x+6,y+42,23 if kind=='school' else 18,80,cloth if kind!='ivy' else white)
    if kind in ('royal','sun','comet','gala','star','blade','harness','gear','rider','courier'):
        clasp,centre=sash(male,-1 if kind in ('star','harness','courier','sun') else 1,71,
             white if kind in ('sun','star','gala') else shade if kind in ('harness','blade','courier') else silk)
        if kind!='courier':
            medallion(*clasp,7,87,'gem')
        if kind=='courier':
            dispatch_bag(male,clasp)
        if kind not in ('courier','harness','rider'):
            medallion(*centre,11,89,'star' if kind in ('comet','star','gala') else 'gem')
    if kind in ('duke','tails','watch','royal','officer','guard','pilot','bolero','gear'):
        for i in ([0,1] if kind in ('officer','watch') else [0]):
            line([(x-67,y+25),(x-66,y+49+i*9),(x-41,y+56+i*10),(x-21,y+44)],87,1.14,gold)
        medallion(x-23,y+44,9,91,'clock' if kind in ('gear','watch') else 'gem')
    if kind in ('rose','garden','corset','chef','bow','duke','tails','ribbon','orchard'):
        tone=light if kind in ('garden','ribbon','orchard') else shade
        bow(x,y+17,18 if male else 26,86,tone,1.39 if kind in ('bow','ribbon') else .76)
        if kind in ('rose','garden','orchard','bow','ribbon'):
            medallion(x,y+17,8,104,'fruit' if kind=='orchard' else 'bloom')
    if kind in ('scarf','frost','snow','ranger','polar','muffler','orchard','dive','wind','lace','leaf','wave','tide'):
        angle=-9 if kind in ('scarf','ranger','muffler','leaf','tide','dive') else 9
        if kind in ('scarf','frost','muffler','wind'):
            for i in (0,1):
                def scarf(u,v):
                    return x-41+u*23-13*v+13*i*v+6*sin(v*5),y+20+(119-i*34)*v+9*u
                surface(scarf,32+i*14,silk if i else cloth,1.65)
                for v in [.88,.94]:stitch(row(scarf,v),42+i*14,1.48,white)
                for j in range(13):
                    a,b=scarf(j/12,1)
                    stitch([(a,b),(a-2,b+8)],43+i*14,1.25,gold if j%2 else white)
        if kind in ('polar','snow','leaf','tide','lace','wave'):
            lace=kind in ('lace','snow')
            for i in range(2 if lace else 1):
                f=flounce(x-6,y-6,101-i*18,78-i*25,angle*2.5,36+18*i,
                          white if i else cloth,6 if lace else 5,4 if lace else 2)
                if not i:
                    for k in (1,2,3):stud(*f((k+.5)/7,.91),1.92,48)
        stole(x-6,y-9,53,angle,76,light if kind in ('snow','frost','lace','tide') else cloth)
        if kind!='dive':
            medallion(x-33,y+24,9,94,'leaf' if kind in ('ranger','leaf') else 'fruit' if kind=='orchard' else 'star')
    if kind=='art':
        for i in range(3):
            f=flounce(x-4,y-3,101-i*18,98-27*i,(-1)**i*23,16+i*20,
                      (shade,silk,white)[i],4,3)
        badge(x,y+33,10,94)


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
            # A narrow waist and a swept, asymmetric train leave air
            # between the sleeve and the side seam.
            opening=v**1.55
            x=332+s*((15+42*u)*(1-opening)+opening*spread*width*.81+drift*.77)
            if kind in ('split','flight','sabre'):depth=length-89*u+14*s
            elif kind in ('comet','wing','leaf'):depth=length-139*(1-u)+46*sin(pi*u)
            elif kind=='crystal':depth=length-65*u+46*abs(2*(u*folds%1)-1)
            else:depth=length-76*u+6*cos(u*folds*pi*2)+s*20
            return x,288+v*depth+8*u
        surface(f,6,light if kind in ('veil','breeze') else cloth,folds)
        for path in [row(f,1),side(f,1),side(f,0)]:edge(path,16,gold,.88)
        stitch(row(f,.965),17,1.04,white)
        if kind in ('wing','leaf','crystal','petal','royal','flight','comet'):
            for j in [folds-2,folds-1]:
                u=(j+.5)/folds
                p=f(u,.91)
                medallion(*p,5,20,{'leaf':'leaf','petal':'bloom','crystal':'gem'}.get(kind,'star'))


def mens_shaft(kind,s,x,top,calf,wide):
    # End the taper *above* the underlying lace-up collar. The rim and
    # tuckTrouser holdout still use the original calf sockets.
    tone=light if kind=='dance' else cloth if kind=='winter' else shade
    narrow=wide-1
    rows=[(top,calf,narrow,0,25),(top+12,calf-.05*(calf-x),narrow-.3,0,25)]
    if top<900:
        rows.extend([((top+906)/2,x+(calf-x)*.48,25.5,0,24),(905,x,24.8,0,22)])
    tube(rows+[(918,x,24.4,0,23),(925,x,24.85,0,23),(930,x,24.3,0,23),
               (938,x,24.85,0,24),(950,x,23,0,22)],tone,.18,2*s)
    band(calf,top,narrow,3*s,white if kind=='winter' else silk,11,44)
    def axis(y):
        return x+(calf-x)*max(0,1-(y-top)/(906-top))
    if kind in ('winter','guard'):
        seam=[(axis(y)+s*(14+4*max(0,(906-y)/(906-top))),y)
              for y in (top+14,(top+906)/2,906,938)]
        line(seam,37,1.04,shade)
        line([(a-s*.55,b) for a,b in seam],38,.61,silk if kind=='guard' else light)
        if kind=='winter':
            for i in range(9):
                t=i/4-1
                stud(calf+26*t,top+4+3*(1-t*t)+s*3*t,4.25+.45*(i%2),53,light if i%2 else white)
        else:
            for i in range(3):
                h=top+27+i*13
                stud(axis(h)+s*16,h,2.7,45)
    else:
        # Both rows of eyelets follow the shin into the instep. Keep the
        # lowest pair clear of the ankle strap, even on short hiking boots.
        count=4 if kind=='hike' else 6
        spacing=6.5 if kind=='hike' else 9
        for i in range(count):
            h=top+18+i*spacing
            for d in (-1,1):
                pin=axis(h)+d*11,h
                stud(*pin,1.85,47)
                if i:
                    prior=axis(h-spacing)-d*11,h-spacing
                    stitch([prior,pin],51+d*.25,1.06,white if kind=='hike' else silk)
    if kind in ('guard','winter'):
        line([(x-s*21,925),(x-s*14,928),(x+s*3,926)],41,.76,(.51,.04,.01))
        line([(x-s*20,926),(x-s*13,929),(x-s*4,928)],42,.53,silk)


def shoes(kind,male):
    for s in [-1,1]:
        x=(225 if s<0 else 386) if male else (221 if s<0 else 384)
        tall=kind in ('guard','winter','hike','dance')
        if tall:
            top={'winter':841,'guard':797,'hike':900,'dance':865}[kind]
            # Match the bent shin in the final projection. The boot mask
            # in avatar-wardrobe-renderer.mjs uses these same rim centres.
            if male:
                calf={797:249,841:238,865:232,900:226}[top] if s<0 else 386
            else:
                calf=x+((920-top)*.155 if s<0 else -5)
            wide={'winter':32,'guard':31,'dance':28,'hike':26}[kind]
            if male:
                mens_shaft(kind,s,x,top,calf,wide)
            else:
                tone=light if kind=='dance' else cloth if kind=='winter' else shade
                # Ease in towards the ankle, then roll the leather over the vamp.
                tube([(top,calf,wide,0,26),(top+12,calf,wide-.5,0,26),
                      (923,x,24,0,23),(939,x,25,0,24),(950,x,23,0,23)],tone,.48,3*s)
                band(calf,top,wide,3*s,white if kind=='winter' else silk,11,44)
                if kind!='hike':
                    line([(calf+wide*.57*s,top+14),(x+(calf-x)*.53+15*s,(top+930)/2),
                          (x+13*s,934)],38,.88,silk if kind!='dance' else white)
                if kind=='winter':
                    for i in range(9):
                        stud(calf-27+6.8*i,top+4+3*sin(pi*i/8),4.7,53,light if i%2 else white)
                elif kind=='guard':
                    for k in range(3):stud(calf+s*18,top+27+k*13,2.92,45)
                else:
                    for k in range(3):
                        h=top+21+k*9
                        for d in [-1,1]:
                            stitch([(x+d*13,h),(x-d*13,h+8)],46,1.36,white)
        cx=x+((6 if s>0 else 1) if male else (10 if s>0 else -1))
        if kind in ('lace','dance','petal'):
            bow(cx,956,11 if male else 13,82,white if kind!='petal' else silk,.54)
            if kind=='petal':medallion(cx,953,10,107,'bloom')
        elif kind in ('wing','flash'):
            for i in range(3):
                a=x+16*s
                h=954+7*i
                points=[(a,h),(a+s*(17-i*4),h-15+i*3),(a+s*14,h+1),(a,h+5)]
                if male:
                    points=[(a,h),(a+s*(14-i*3),h-12+i*2),(a+s*(11-i*2),h),(a,h+4)]
                panel(points,63+i,white if i%2==0 else gold)
                stitch(points,63.1+i,.81,shade)
            badge(x+s*13,959,7,70)
        else:
            band(x,942,23 if male else 24,s*3,silk if kind in ('guard','strap') else shade,10)
            if male and kind=='buckle':
                # The buckle follows the turn of the apron, not the calf.
                def frame(u,v):
                    return cx+u+(.58 if s>0 else .08)*v,960+v-.09*u
                outline=[frame(u,v) for u,v in [(-10,0),(9,0),(9,10),(-10,10),(-10,0)]]
                panel(outline[:-1],87,shade)
                edge(outline,88,gold,1.4)
                stitch([frame(-2,5),frame(10,5)],89,.95,gold)
                stud(*frame(-2,5),1.6,90)
            elif kind=='buckle':
                panel([(cx-12,959),(cx+10,959),(cx+10,974),(cx-12,974)],87,gold)
                panel([(cx-9,962),(cx+7,962),(cx+7,971),(cx-9,971)],88,shade)
            else:medallion(x+s*11,949,7,91,'star' if kind=='star' else 'gem')


def jacket(kind):
    if kind=='2':
        from tie_study import blazer
        blazer()
    else:
        m.jacket(int(kind))


def extras(group):
    if group=='train':
        shoot(group,'wing ribbon petal comet split royal flight veil sabre breeze crystal leaf',
              (120,260,432,582),train,4)
    else:
        shoot(group,'guard winter hike dance petal lace wing strap buckle star',
              (152,768,306,240),lambda k:shoes(k,group=='boot'),5)


if __name__=='__main__':
    group=sys.argv[-2]
    if group=='jacket':shoot(group,'0 1 2 3 4',(140,210,380,352),jacket,3)
    elif group.startswith(('woman','man')):upper(group)
    elif group in ('boot','shoe','train'):extras(group)
    else:lower(group)
