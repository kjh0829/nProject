"""Fit the original hat patterns to registered studio hairstyles in the portrait camera."""
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

BOX = (207,2,457,281)
ART = Path(__file__).resolve().parents[2]/"docs/assets/avatar-art/wardrobe-v1"


@dataclass(frozen=True)
class Hat:
    # Fitted span and rise, then corresponding stitches along the illustrated
    # opening (normalised x/y) and their camera heights from temple to far brow.
    width: int
    height: int
    centre: int
    opening: tuple
    heights: tuple
    tuck: int


HATS = {
    "hat-beret": Hat(148,139,331,((.23,.60),(.70,.37),(.94,.44)),(155,137,143),8),
    "hat-blossom": Hat(151,142,331,((.24,.60),(.73,.40),(.94,.45)),(157,139,145),9),
    "hat-coast": Hat(149,141,332,((.21,.55),(.72,.405),(.97,.44)),(155,136,142),8),
    "hat-starlit": Hat(150,145,332,((.23,.61),(.71,.43),(.93,.49)),(158,141,145),9),
    "hat-forest": Hat(159,127,334,((.12,.83),(.62,.50),(.88,.42)),(157,137,135),6),
    "hat-wizard": Hat(190,156,332,((.19,.58),(.48,.68),(.79,.75)),(136,143,151),8),
    "hat-cafe": Hat(143,139,334,((.20,.69),(.64,.78),(.91,.85)),(150,143,149),12),
    "hat-sprout": Hat(151,174,332,((.22,.53),(.56,.26),(.88,.48)),(173,129,166),10),
}


@dataclass(frozen=True)
class Hair:
    # Changes in crown width, centre and contact height; compression at
    # the temples. Long lengths and the fringe beside the eyes keep their pose.
    width: float
    shift: float
    drop: float
    squeeze: float
    tied: bool = False
    crown_limit: int = 0


HAIR = {
    "short": Hair(.94,1,2,.035),
    "bob": Hair(1.00,0,1,.052),
    "wave": Hair(1.035,0,0,.068),
    "ponytail": Hair(.97,-3,2,.04,tied=True),
}


def lining_fraction(hat,u,v):
    """Only the returning cloth passes behind the hair. Preserve the trim."""
    if hat=="hat-forest":
        edge=np.interp(u,[0,.16,.35,.58,.77,.87,.96,1],[.85,.76,.65,.50,.425,.425,.47,.55])
        # The compass is round on the 457 × 376 pattern. A larger oval
        # brought the underside of the brim forward beside the temple.
        dial=np.hypot(u*457-104,v*376-299)
        ornament = (u<.245)&(v<.73)
        return np.clip((v-edge)*180,0,1)*(~ornament)*np.clip(dial-29.5,0,1)
    elif hat=="hat-wizard":
        edge=np.interp(u,[0,.08,.20,.32,.49,.60,.76,.86,.98,1],
                        [.70,.615,.585,.60,.684,.738,.768,.65,.655,.675])
        # Two ribbon tips hang in front of the brim.
        ornament=((u>.598)&(u<.689)&(v<.84)) | ((u>.786)&(u<.91))
    elif hat=="hat-sprout":
        edge=np.interp(u,[.46,.54,.63,.74,.81],[.32,.267,.247,.273,.34])
        return np.clip((v-edge)*150,0,1)*((u>.465)&(u<.81)&(v<.46))
    else:
        return np.zeros_like(v)
    return np.clip((v-edge)*180,0,1)*(~ornament)


def fitted_fabric(art,hat,cut,density=1):
    design=HATS[hat]
    # Work at 2x before downsampling so lace and narrow strips keep their edges.
    y,x=np.mgrid[BOX[1]:BOX[3]:.5,BOX[0]:BOX[2]:.5]+.25
    width=design.width*cut.width
    u=(x-(design.centre+cut.shift))/width+.5
    if hat=="hat-sprout":
        # Turn the far lace and flower around the far temple in this 3/4
        # camera. Keep the forehead seam and the shared knot in place.
        temple=np.interp(x,[342,370,397,425],[0,1,1,0])
        side=np.interp(y,[125,156,194,226],[0,1,1,0])
        u -= 15*temple*side/width
    anchors,seam=zip(*design.opening)
    seat=np.interp(u,anchors,design.heights)+cut.drop
    flat=np.interp(u,anchors,seam)
    v=flat+(y-seat)/design.height
    if hat=="hat-starlit":
        # Pin the book and both hanging charms at the temple. Move the
        # panel together, easing the gather out above the clasp; the star
        # used to hang directly across the near eye. Keep the crown width.
        fold=np.clip((v-.13)/.21,0,1)
        tuck=np.interp(u,[.01,.12,.24,.42,.73],[0,.04,.114,.114,0])
        u += tuck*fold*fold*(3-2*fold)
    if hat=="hat-sprout":
        # Below the temple flowers both ties converge on the same knot just
        # under the jaw. Straightening the cap must not bend the bow with it.
        knot=.769
        lower=y>seat
        v=np.where(lower,flat+(y-seat)*(knot-flat)/(226-seat),v)
        v=np.where(y>226,knot+(y-226)/139,v)
    xy=[v*art.height-.5,u*art.width-.5]
    src=np.array(art.convert("RGBa"))
    ink=np.stack([ndimage.map_coordinates(channel,xy,order=1,mode="constant")
                  for channel in src.transpose(2,0,1)],axis=2)
    lining=lining_fraction(hat,u,v)
    def portion(fraction):
        raw=np.rint(ink*fraction[:,:,None]).astype('uint8')
        layer=Image.frombytes("RGBa",(x.shape[1],x.shape[0]),raw.tobytes())
        if density==1:
            layer=layer.resize((BOX[2]-BOX[0],BOX[3]-BOX[1]),Image.Resampling.LANCZOS)
        return layer.convert("RGBA")
    return portion(lining),portion(1-lining)


def dress_head(hair,art,hat,cut,face,stencil=False,*,density=1,with_mask=False):
    if density==2:
        back,front=fitted_fabric(art,hat,cut,2)
    else:
        back,front=fitted_fabric(art,hat,cut)
    bounds=tuple(density*q for q in BOX)
    y,x=np.mgrid[bounds[1]:bounds[3],bounds[0]:bounds[2]]/density
    # Compress the volume under the crown; taper to zero above the eyes.
    # Keep the gathered tail behind the near temple and below the back band.
    t=np.clip((166-y)/64,0,1)
    t=t*t*(3-2*t)
    centre=334+cut.shift
    sx=centre+(x-centre)/(1-cut.squeeze*t)
    sy=y-HATS[hat].tuck*t
    if cut.tied:
        # Gather the high ponytail at the rear opening of this hat. Ease the
        # displacement out along the tail so its loose ends retain their curl.
        back_seam = HATS[hat].heights[0] + cut.drop
        gather = np.clip((back_seam+54-y)/67,0,1)*np.clip((317-x)/26,0,1)
        gather = gather*gather*(3-2*gather)
        sx -= 22*gather
        sy -= (back_seam-107)*gather
    if density==2:
        # Lower the far ridge into the shallow crown of the bonnet and explorer hat.
        if hat in ("hat-sprout","hat-forest"):
            sy-=10*t*np.clip((x-340)/32,0,1)
        sx*=density
        sy*=density
    sample=np.array(hair.convert("RGBa"))
    ink=np.stack([ndimage.map_coordinates(c,[sy,sx],order=1,mode="constant")
                  for c in sample.transpose(2,0,1)],axis=2)
    # Short raised tips and swept-back locks tuck inside the cap, including
    # the shallow sailor cap. Preserve the uncompressed fringe below the seam.
    if cut.crown_limit:
        ink[y<cut.crown_limit]=0
    if density==2 and hat in ("hat-sprout","hat-wizard"):
        # The high part sits entirely inside the cap above its lowest visible
        # forehead opening (y=127 for the bonnet, y=135 for the pointed cap).
        ink[y<124]=0
    fitted=Image.frombytes("RGBa",front.size,ink.tobytes()).convert("RGBA")
    # Light from the studio key stops at the decorated band. Its shadow is
    # confined to the fringe, including the near lock below a tilted crown.
    alpha=np.asarray(front.getchannel("A"))/255
    if stencil or with_mask:
        coverage = hair.getchannel("A")
        visible = np.asarray(fitted.getchannel("A"))*(1-alpha)
        coverage.paste(Image.fromarray(np.uint8(np.rint(visible))),bounds[:2])
        ink = Image.new("RGBA",hair.size,"white")
        ink.putalpha(coverage)
        if stencil:
            return ink
    shade=ndimage.gaussian_filter(ndimage.shift(alpha,(3.2*density,1.1*density),order=1),1.75*density)
    painted=np.array(fitted)
    painted[:,:,:3]=np.rint(painted[:,:,:3]*(1-shade[:,:,None]*np.array([.14,.19,.19])))
    fitted=Image.fromarray(painted)
    far=np.array(back)
    far[:,:,3]=np.rint(far[:,:,3]*(1-face/255))
    head=Image.fromarray(far)
    head.alpha_composite(fitted)
    head.alpha_composite(front)
    result=hair.copy()
    result.paste(head,bounds[:2])
    return (result,ink) if with_mask else result


def hat_sets(items,groups,plain_hair):
    hats=[i for i in items if i["slot"]=="hat"]
    styles=[i for i in items if i["slot"]=="hair"]
    face=np.asarray(groups["skin-peach"]["peach-face-smile"].crop(BOX).getchannel("A"))
    for hat in hats:
        key=hat["id"]
        x,y,w,h=hat["source"]
        with Image.open(ART/(hat["atlas"]+".png")) as atlas:
            art=atlas.convert("RGBA").crop((x,y,x+w,y+h))
        worn={}
        for style in styles:
            hair=style["id"]
            worn[hair+"_"+key]=dress_head(plain_hair[hair],art,key,HAIR[style["style"]],face)
        # One small sheet per design. Only the selected hats enter the cache.
        groups["worn-"+key]=worn
