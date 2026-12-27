"""Light on cloth in the fixed studio camera, before projection.

u and v are the lateral and forward components of the surface normal.
Work on light alone so the paired waist, lapel and wrist sockets stay put.
"""
from math import exp


def bell(x):
    return exp(-x*x)


def ridge(t):
    """Lit roll over a shorter, occluded valley, measured in fold widths."""
    return .56*bell(t+1.16) - bell(t/.82)


def sleeve(style, y, u, v, side):
    if v <= 0:
        return 1
    # The near arm relaxes out. The far arm hangs closer to the waist.
    inside = -u*side
    flex = y - (379 if side < 0 else 375)
    width = (5, 4, 6, 7, 5)[style]
    strength = (.21, .25, .11, .24, .16)[style]
    crease = ridge((flex+9*inside+4*u*u)/width)
    crease += .68*ridge((flex-17-5*inside)/width)
    pressure = (.64+.36*inside) * (1 if side < 0 else .82)
    # The upper arm turns into the underarm. Leave room for the shoulder
    # badge and break the specular streak either side of the flex.
    turn = bell((y-319)/46)
    crown = bell((y-289+13*u)/18)
    key = u+.42-.17*turn+.09*bell((flex-25)/28)
    light = strength*pressure*crease - .18*turn*bell((inside-.67)/.24)
    light += .12*crown*bell((u+.27)/.64) - .08*bell((y-351+8*u)/18)
    if style in (0,1,3):
        # The tight rib interrupts the drape above the wrist.
        light += strength*.75*ridge((y-451-8*inside+5*u*u)/width)*(.68+.31*u)
        light -= .095*bell((y-466)/4)
    if style in (0,1):
        # Broken light on smooth nylon and leather. Retain the middle
        # value next to it so ivory sleeves keep their modelling.
        glint = .22*bell(key/.16) - .17*bell((key-.34)/.25)
        light += glint*(turn+.8*bell((y-422)/27))
    elif style == 3:
        light += .09*bell(key/.4)*bell((y-420)/33)
    else:
        light -= .10*bell((key-.88)/.19)*bell((y-419)/54)
    return 1+v*light


def jacket(style, y, u, v):
    if v <= 0:
        return 1
    # Tension runs from the armhole towards the placket. Reverse the
    # diagonal on the far side but keep the light coming from camera left.
    edge = abs(u)
    side = 1 if u > 0 else -1
    reach = bell((edge-.73)/.27)
    light = -.22*bell((y-323)/31)*bell((edge-.90)/.21)
    light += .15*ridge((y-335-35*(edge-.60)+4*side)/7)*reach
    if style in (2,4):
        # A wool front holds its vertical dart. Keep the lapel and
        # braid on their own light pass and blend into the vent below.
        dart = (edge-.63-.05*bell((y-336)/40))/.105
        light += (.065*bell(dart+1.25)-.14*bell(dart))*bell((y-382)/50)
        light -= .09*bell((y-414-11*edge)/9)*reach
    else:
        # Side gathers run into the ribbed hem, wide on fleece, crisper
        # on a blouson. Keep the zipper or pocket centre quiet.
        width = 9 if style == 3 else 6
        height = (463 if style == 3 else 477 if style == 1 else 468)-y
        light += .24*ridge((height-20-27*edge+6*side)/width)*reach
        light += .15*ridge((height-15-12*edge+4*side)/width)*reach
        drift = (edge-.55)-.0016*(y-398)
        light += (.115*bell((drift+.15)/.15)-.15*bell(drift/.12))*bell((y-378)/45)
        light -= .12*bell((height-13)/5)
    return 1+v*light


def trouser(style, y, u, v, side):
    if v <= 0 or y < 538:
        return 1
    # Smooth wool carries a crease on the front. On denim and twill the
    # pressure breaks at the moving knee and gathers into the cuff.
    outer = u*side
    forward = 1 if side < 0 else .73
    centre = u+.18-.09*bell((y-674)/46)
    press = (.09, .13, .08, .18)[style]
    softness = (.35, .21, .41, .124)[style]
    roll = press*(bell((centre+.11)/softness)-.83*bell((centre-.18)/softness))
    light = roll*(bell((y-618)/51)+.82*bell((y-795)/78))
    light -= .14*bell((outer+.70)/.24)*bell((y-578)/55)
    if style != 3:
        tension = y-566+outer*16-5*u*u
        light += .095*ridge(tension/10)*bell((outer+.36)/.58)
        light += .060*ridge((tension-23+9*outer)/11)*bell((outer+.23)/.56)
    widths = (7, 5, 8, 6)
    knee = y-(694 if side < 0 else 710)
    light += .13*forward*ridge((knee-14*outer)/widths[style])*bell((outer-.26)/.67)
    cuff = y-884-8*outer
    light += (.19,.21,.16,.08)[style]*ridge(cuff/6)*bell((u+.28)/.62)
    light -= .14*bell((cuff-16)/7)
    return 1+v*light


def skirt(kind, u, v, phase):
    """Shape the light along the existing flutes, from belt to turned hem."""
    from math import cos, sin
    # The sewn edge remains fixed. Light falls off across the receding hip
    # and returns just inside the hem as the skirt opens towards the camera.
    base = .075*bell((u-.26)/.24)-.14*bell((u-.93)/.21)
    seat = bell((v-.22-.11*u)/.17)
    base -= .08*seat*bell((u-.73)/.20)
    fold = cos(phase-.56)
    if kind in ('tennis','prism','panel','clock','parcel'):
        # Pressed folds have a narrow, dark return opposite a broad face.
        crease = bell((fold+.98)/.31)
        return 1+base+(.115*fold-.21*crease)*(.72+.28*v)+.06*seat
    if kind in ('apron','pine','frost'):
        # Heavy twill gathers below the belt and loses the satin sheen.
        return 1+base+.14*fold*(1.2-v)-.16*seat*bell((fold+.6)/.4)
    # Satin reflects in short arcs. Offset the second reflection so it
    # travels across the bias rather than repeating a vertical stripe.
    crown = bell((fold-.93)/.54)
    arc = v+.11*sin(5*u+.4)-.11*u
    silk = .31*bell((arc-.41)/.074)+.19*bell((arc-.76)/.1)
    return 1+base+silk*crown-.14*bell((arc-.52)/.11)-.12*bell((fold+.88)/.42)


def facing(kind, u, v, side, folds):
    """Turn an inset, a wool dart or a ribbon around its own local seam."""
    from math import sin, pi
    if side:
        # Gather only at the side seam, away from the central placket.
        pull = v-.57+.24*u+.025*side
        side_light = .18*ridge(pull/.066)+.15*ridge((pull-.31+.18*u)/.07)
        intake = u-.73-.042*sin(v*pi)
        return 1+side_light*bell((u-.83)/.25)-.11*bell(intake/.14)*v-.10*bell((v-.94)/.05)
    if kind in ('snow','polar','frost','leaf','ranger','scarf','wind'):
        # Broad, quiet wool and piled fleece with a contact shadow at the turn.
        return 1-.19*bell((v-.12)/.13)+.11*bell((u-.28)/.24)-.16*bell((u-.86)/.17)
    # Short turned collar, scarf and bow ends. The moving highlights
    # alternate with shadow, leaving the separate pearl and brass trim alone.
    glint = v-.31-.18*u-.11*sin(pi*u*folds)
    return 1+.25*bell(glint/.13)-.15*bell((glint-.17)/.12)-.12*bell((v-.07)/.13)


def coat(x, y, arm):
    """Occlusion on the mulberry wool shader, in the posed camera."""
    near = x < 340
    if arm:
        # One elbow is lower. Let the reflected edge of the twill roll
        # round the crook into shadow rather than span the whole sleeve.
        axis = 248-.46*(y-391) if near else 420+.32*(y-389)
        t = (x-axis)/(21 if near else 18)
        flex = (y-396-9*t if near else y-383+8*t)
        turn = .62*bell((t-.63)/.42)*bell((y-336)/62)
        roll = -.55*ridge(flex/9)-.33*ridge((flex-26+8*t)/10)
        cuff = .27*bell((y-472+(5 if not near else 0))/10)
        return turn+roll*bell((t-.24)/.85)+cuff
    # The underarm and the curved seam under the pocket carry most of
    # the depth. Leave the centre knit, collar and hardware untouched.
    dart = x-(309-.11*(y-419) if near else 407+.15*(y-419))
    hip = (y-507)/112
    drape = x-(302-23*hip if near else 417-11*hip)
    shade = .52*bell((x-(285 if near else 410))/14)*bell((y-347)/39)
    shade += .54*bell(dart/8)*bell((y-440)/53)
    shade += .38*bell((y-526-.14*dart)/8)*bell(dart/18)
    shade += (.58*bell((drape-5)/12)+.27*bell((drape+34)/11))*bell((hip-.68)/.55)
    return shade
