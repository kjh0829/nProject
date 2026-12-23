"""Tailored mens-jacket2. Camera coordinates match the studio's hand casts."""
from math import sin, cos, pi, exp
from pathlib import Path
import sys

import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
import menswear as m
from menswear import panel, stitch, stud, samples, gold

wool = (.89,.019,.004)
edge = (.28,.018,.005)
silk = (.55,.036,.014)
lining = (.15,.012,.008)
white = (.02,.99,.008)
grey = (.15,.67,.02)
champagne = (.08,.35,.54)


def line(points, z, radius, tone):
    stitch(list(samples(points)), z, radius, tone)


def shell(rows, tone, side=0):
    """Sweep asymmetric sections through the cap, elbow and raked cuff."""
    n = 80
    start = len(m.vertices)
    for j,(y,x,r,z,d,rake) in enumerate(samples(rows)):
        for i in range(n):
            a = 2*pi*i/n
            u,v = sin(a),cos(a)
            if side:
                # Cloth compresses on the inside of the flexed elbow.
                t = y+side*u*10
                fold = (1.65*exp(-((t-381)/6)**2)-1.1*exp(-((t-389)/4)**2)
                        + 1.05*exp(-((t-397)/7)**2))*(.7-.3*side*u)
                turn = exp(-((y-314)/52)**2)
                shade = .49+.49*max(0,v-.30*u) + .05*fold + .09*turn
                shade -= .22*exp(-((u-.68*side)/.13)**2)*turn
                shade += .085*exp(-((u+.39)/.22)**2)
                drop = 1.6*v
            else:
                fold = 1.8*sin(u*13+y*.052)*exp(-((y-431)/38)**2)
                shade = .49+.54*max(0,v-.23*u)+.03*fold
                shade -= .14*exp(-((abs(u)-.67)/.08)**2)*exp(-((y-397)/80)**2)
                drop = 4*v - 5*exp(-((u-.13)/.13)**2)*max(0,(y-486)/20)
            m.vertex(x+u*(r+fold), y+rake*u+drop,z+(d+fold)*v,tone,shade)
            if j:
                k=start+j*n+i
                q=start+j*n+(i+1)%n
                m.polygons.append((k-n,q-n,q,k))


def sleeve(side):
    m.sleeve_side = side
    near = side<0
    rows = ([(265,264,4),(269,259,12),(280,252,19),(301,246,23),(342,237,21),
             (367,229,19),(388,225,19),(411,218,19),(455,207,17),(477,198,17)]
            if near else
            [(265,393,3),(269,399,11),(283,405,18),(304,409,20),(341,416,19),
             (368,421,17),(387,426,17),(413,433,17),(453,442,16),(472,449,16)])
    depth = -2 if near else -19
    shell([(y,x,r,depth,r*.95,-side*min(7,(y-264)*.08)) for y,x,r in rows],wool,side)
    # Separate shirt cuff inside the sleeve, tipped towards the wrist.
    y,x,r=rows[-1]
    for h0,h1,tone,delta,z in [(-3,7,white,-2,10),(-6,1,edge,.3,17),(-5,-1,wool,.3,19)]:
        shell([(y+h,x+.36*side*h,r+delta,z,19,-side*7) for h in (h0,h1)],tone,side)
    for step in range(3):
        h=-11-step*5
        stud(x+side*(10+.36*h),y+h-4,1.58,48)
    for h in [-8,4]:
        a=rows[6][1]
        panel([(a-side*16,390+h),(a-side*8,389+h),(a+side*9,382+h),
               (a-side*7,391+h),(a-side*13,392+h)],28,(.55,.012,.005))
        line([(a-side*13,393+h),(a-side*8,392+h),(a+side,388+h)],29,.45,(.89,.052,.016))
    line([(x-side*10,y-14),(x-side*17,y-46),(x-side*17,y-54)],29,.46,edge)
    m.sleeve_side = 0


def facing(rows, depth, fabric):
    # A convex roll with a firm pressed outer edge. Rows follow the
    # fold line from the stand to the notch and down to the button.
    start=len(m.vertices)
    for j,(y,l,r) in enumerate(samples(rows)):
        for i in range(13):
            t=i/12
            m.vertex(l+(r-l)*t,y,depth+4*sin(pi*t),fabric,.77+.27*sin(pi*t)+.13*sin(2*pi*t))
            if i and j:
                k=start+j*13+i
                m.polygons.append((k-14,k-13,k,k-1))


def blazer():
    for s in [-1,1]:
        sleeve(s)
    shell([(256,331,30,4,20,1),(259,330,48,5,31,1),(267,329,70,6,41,0),
           (285,329,76,7,51,1),(311,330,76,7,54,1),(346,330,71,9,51,2),
           (393,329,64,8,47,2),(418,328,64,7,48,1),(452,328,68,7,48,0),
           (488,329,72,6,48,-1),(502,329,72,6,48,-1),(507,329,69,6,48,-1)],wool)
    # Inserted shirting and turned stand around the unpainted neck.
    facing([(259,314,354),(268,293,369),(300,310,365),(348,331,353),(381,341,342)],68,white)
    # Two overlapping collar leaves wrap around the neck before the knot.
    panel([(310,243),(322,249),(338,252),(347,248),(350,243),
           (352,258),(340,268),(319,261)],76,white)
    line([(310,243),(322,249),(338,252),(347,248),(350,243)],77,.58,grey)
    panel([(305,248),(315,253),(339,263),(353,253),(354,245),(367,264),(341,291),(301,270)],73,grey)
    facing([(267,332,343),(286,332,344),(331,334,347),(354,337,348),(365,342,343)],74,silk)
    panel([(333,279),(337,282),(339,331),(342,364),(334,335)],79,edge)
    panel([(328,265),(338,261),(350,265),(344,281),(333,280)],80,lining)
    panel([(330,266),(338,263),(348,266),(343,278),(335,277)],81,silk)
    line([(339,282),(341,291),(342,316)],82,.55,wool)
    for vertices in [[(309,241),(319,252),(339,262),(326,286),(303,262)],
                     [(349,241),(354,246),(362,260),(351,283),(339,262),(347,253)]]:
        panel(vertices,82,grey)
        panel([(x,y-1.4) for x,y in vertices],83,white)
        stitch(vertices[:4],84,.52,edge)
    for side,rows in [
        (-1,[(244,308,309),(259,282,312),(281,275,320),(291,298,323),
             (293,282,324),(307,288,327),(347,315,337),(391,341,342)]),
        (1,[(246,353,354),(260,355,374),(282,354,387),(290,354,372),
            (293,354,383),(308,353,378),(349,350,363),(391,341,342)])]:
        facing(rows,85,(.72,.055,.025))
        outer=[(l if side<0 else r,y) for y,l,r in rows]
        line(outer,90,1.2,edge)
        line(outer,91,.51,champagne)
        line([(r if side<0 else l,y) for y,l,r in rows],90,.83,lining)
        a=282 if side<0 else 377
        line([(a-side*2,347),(a-side*8,399),(a-side*6,424)],69,.65,silk)
        q=292 if side<0 else 370
        p=[(q-15,433-side*2),(q+14,433+side*2)]
        stitch(p,73,2.3,edge)
        panel(p+[(p[1][0]-1,p[1][1]+9),(q+5,445),(p[0][0]+1,p[0][1]+9)],74,wool,.81)
        stitch(p,75,.62,silk)
    # Welt pocket, folded pocket square, tie bar and signature pin.
    panel([(371,324),(380,317),(385,321),(390,317),(390,323)],74,white)
    stitch([(371,325),(392,322)],75,1.7,edge)
    stitch([(371,325),(392,322)],76,.8,wool)
    stitch([(334,322),(347,321)],83,1.2,gold)
    m.badge(300,304,6.4,94)
    line([(341,390),(339,428),(337,482),(338,504)],75,1.1,lining)
    for x,y in [(341,391),(339,427),(338,461)]:
        stud(x,y,3.15,95)
        stud(x,y,1.6,97,silk)


if __name__=='__main__':
    m.begin('jacket2',154,219,340,310,0,0)
    blazer()
    m.finish('Navy | set-in sleeves, folded stand, rolled lapels')
    m.W,m.H=340,310
    m.eye.location=(170,-155,490)
    m.cam.ortho_scale=340
    m.photograph('blazer',density=3)
