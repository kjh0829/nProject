"""Project the registered cloth prints onto studio dress forms; pack cropped WebP sprites."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import PchipInterpolator, RBFInterpolator, RectBivariateSpline

from wardrobe_hats import hat_sets
from wardrobe_shoulders import fit_sleeve_print

SIZE = (680, 1060)
Y, X = np.indices(SIZE[::-1], dtype=np.float32)


def image(data):
    return Image.fromarray(np.uint8(np.clip(data, 0, 255)))


def pixels(source):
    return np.asarray(source.convert("RGBA"))


def warp(source, x, y):
    # Premultiply the edges before sampling transparent patterns.
    rgba = np.array(source.convert("RGBa"))
    data = np.stack([ndimage.map_coordinates(channel, [y, x], order=1,
                     mode="constant", cval=0) for channel in rgba.transpose(2,0,1)], axis=2)
    return Image.frombytes("RGBa",SIZE,data.tobytes()).convert("RGBA")


def cloth_uv(dst, src, anchors):
    """Continuous UV field. Collar, elbow, waist and ankle never change panels at a scanline."""
    dx,dy,dw,dh=dst
    sx,sy,sw,sh=src
    pairs=[((dx+u*dw,dy+v*dh),(sx+u*sw,sy+v*sh)) for u,v in
           ((0,0),(1,0),(0,1),(1,1),(.5,1))]
    pairs.extend(anchors)
    target,pattern=map(np.asarray,zip(*pairs))
    field=RBFInterpolator(target,pattern,kernel="thin_plate_spline",smoothing=8.)
    gy=np.linspace(0,1059,134)
    gx=np.linspace(0,679,86)
    xx,yy=np.meshgrid(gx,gy)
    uv=field(np.stack([xx,yy],axis=-1).reshape(-1,2)).reshape(len(gy),len(gx),2)
    return [RectBivariateSpline(gy,gx,uv[:,:,i])(Y[:,0],X[0]) for i in (0,1)]


def hem_coordinates(mask):
    """Trace both side seams and the curved top and hem in this camera view."""
    ys,xs = np.where(mask)
    top,bottom = ys.min(),ys.max()
    # Join the upper curve to the side seams just below the waistband.
    waist = round(top+.12*(bottom-top))
    waist_x = np.flatnonzero(mask[waist])
    left,right = xs.min()+1,xs.max()-1
    u = np.linspace(0,1,257)
    def edge_at(columns, last):
        columns = np.rint(columns).astype(int)
        columns = np.clip(columns,xs.min(),xs.max())
        rows = mask[:,columns]
        return len(mask)-1-rows[::-1].argmax(0) if last else rows.argmax(0)
    waistline = edge_at(np.linspace(waist_x[0],waist_x[-1],len(u)),False)
    hemline = edge_at(left+(right-left)*u,True)
    def side(start,end,last):
        rows = np.rint(start+u*(end-start)).astype(int)
        band = mask[rows]
        return mask.shape[1]-1-band[:,::-1].argmax(1) if last else band.argmax(1)
    return u,waistline,hemline,side(waistline[0],hemline[0],False),side(waistline[-1],hemline[-1],True)


def fit_hem(pattern, form, shorts=False):
    source,target = pixels(pattern),pixels(form)
    ink,cloth = source[:,:,3]>140,target[:,:,3]>125
    if shorts:
        # The flat pattern shows the empty interior of the near cuff. On the
        # model the thigh occupies it. Project only the cloth up to the front lip.
        front = np.interp(X,[211,235,252,270,291,310,325,341,349],
                           [602,600,600,602,605,609,613,619,622])
        ink = ink & ((X>=349)|(Y<=front))
    crop = form.getchannel("A").getbbox()
    box = np.s_[crop[1]:crop[3],crop[0]:crop[2]]
    x,y = X[box],Y[box]
    tx,ty = np.zeros(x.shape),np.zeros(y.shape)
    regions = [(ink,cloth)] if not shorts else [
        (ink & (X<349), cloth & (X<346)),
        (ink & (X>=349),cloth & (X>=346))]
    for src,dst in regions:
        u,top,hem,left,right = hem_coordinates(dst)
        # Solve the two curved axes together. Hems and waistbands may tilt
        # independently, and neither has to fit into a flat rectangle.
        v = np.clip((y-top.mean())/(hem.mean()-top.mean()),0,1)
        for _ in range(6):
            l,r = np.interp(v,u,left),np.interp(v,u,right)
            t = np.clip((x-l)/np.maximum(1,r-l),0,1)
            a,b = np.interp(t,u,top),np.interp(t,u,hem)
            v = np.clip((y-a)/np.maximum(1,b-a),0,1)
        _,top,hem,left,right = hem_coordinates(src)
        l,r = np.interp(v,u,left),np.interp(v,u,right)
        a,b = np.interp(t,u,top),np.interp(t,u,hem)
        select = dst[box]
        tx[select] = (l+t*(r-l))[select]
        ty[select] = (a+v*(b-a))[select]
    # Sample the registered pattern inside its last coloured pixel. Preserve
    # the antialiased silhouette and studio lighting of the turned 3D surface.
    nearest = ndimage.distance_transform_edt(~ink,return_distances=False,return_indices=True)
    pigment = source[tuple(nearest)]
    nearest_dst = ndimage.distance_transform_edt(~cloth[box],return_distances=False,return_indices=True)
    uv = (ty[tuple(nearest_dst)],tx[tuple(nearest_dst)])
    light = target[box][:,:,:3] @ np.array([.27,.59,.14])
    factor = np.clip(1+.43*(light/np.percentile(light[cloth[box]],73)-1),.63,1.09)
    result = target.copy()
    for c in range(3):
        colour = ndimage.map_coordinates(pigment[:,:,c],uv,order=1,mode="nearest")
        result[box][:,:,c] = np.clip(colour*factor,0,255)
    return image(result)


def fit_print(pattern, form, strength=.65, garment=None, collar_margin=False):
    source,target=pixels(pattern),pixels(form)
    inside=source[:,:,3]>140
    outline=target[:,:,3]>90
    def box(mask):
        y,x=np.where(mask)
        return x.min(),y.min(),np.ptp(x),np.ptp(y)
    anchors=[]
    if garment in ("stripe","knit"):
        anchors=[((300,259),(291,243)),((329,250),(322,247)),((350,252),(344,246)),
                 ((390,268),(388,257)),((260,284),(250,270)),((405,296),(415,289)),
                 ((321,323),(317,311)),((417,330),(431,316)),((340,395),(346,392)),
                 ((308,405),(312,402)),((398,404),(410,395)),((289,476),(263,482)),
                 ((423,478),(438,479)),((354,487),(352,499))]
        if garment=="knit":
            anchors.extend([((222,426),(218,420)),((450,428),(462,423)),
                            ((192,494),(185,489)),((453,490),(468,486))])
    if garment=="shoes":
        for left,right in [(160,316),(320,482)]:
            t=outline.copy();t[:,:left]=False;t[:,right:]=False
            a=inside.copy();a[:,:left]=False;a[:,right:]=False
            dx,dy,dw,dh=box(t);sx,sy,sw,sh=box(a)
            for u,v in ((.15,.15),(.8,.25),(.16,.84),(.86,.85)):
                anchors.append(((dx+dw*u,dy+dh*v),(sx+sw*u,sy+sh*v)))
    u,v=cloth_uv(box(outline),box(inside),anchors)
    if garment == "stripe":
        u,v=fit_sleeve_print(X,Y,u,v)
    # Sample the pigment inside the cut edge. Extrude colour into the UV margin
    # to avoid transparent seams when a model is slightly wider than its pattern.
    core=ndimage.binary_erosion(inside,iterations=1)
    nearest=ndimage.distance_transform_edt(~core,return_distances=False,return_indices=True)
    pigment=source[tuple(nearest)][:,:,:3]
    result=target.copy()
    light=target[:,:,:3].astype(float) @ [.27,.59,.14]
    factor=np.clip(1+strength*(light/np.percentile(light[outline],73)-1),.46,1.10)
    if garment=="stripe":
        # The cream pattern already includes painted folds. A second dark
        # pass under the yoke reads as a hard ridge on a paper-doll torso.
        yoke = np.exp(-((X-349)/68)**4-((Y-357)/52)**4)
        factor += yoke*(.66*np.maximum(0,1-factor)+.048)
    if collar_margin:
        # The raised and scooped edges are sewn to individual patterns after
        # projection. Keep the pigment around the neck for those new surfaces.
        margin=(X>285)&(X<380)&(Y>221)&(Y<282)&~outline
        cloth=ndimage.binary_erosion(outline,iterations=4)
        edge=ndimage.distance_transform_edt(~cloth,return_distances=False,return_indices=True)
        factor[margin]=np.clip(factor[tuple(edge)][margin],.88,1.04)
        result[margin,3]=255
    for c in range(3):
        colour=ndimage.map_coordinates(pigment[:,:,c],[v,u],order=1,mode="nearest")
        result[:,:,c]=np.clip(colour*factor,0,255)
    return image(result)


# Three dye stops preserve the native strand, root-shadow and specular passes.
HAIR_DYES={
    "chocolate":("#37212a","#774333","#e8aa80"),
    "milktea":("#633f3d","#b98760","#ffe7b1"),
    "ebony":("#151323","#2d2d4b","#8896c4"),
    "twins":("#62213f","#ad426a","#ffb4c1"),
    "moon":("#3e2856","#825eaa","#e0c7ff"),
    "cocoa":("#35252d","#654740","#c29179"),"peach":("#794852","#c18187","#f9c0b1"),
    "blossom":("#572735","#984f62","#e69b9c"),"coast":("#18394e","#367687","#99cfcb"),
    "starlit":("#20233f","#485087","#abb2d4"),"forest":("#38282a","#74523e","#b79a6e"),
    "cafe":("#574047","#ab8875","#f0cfb1"),
}


def dyed_hair(key, pattern, form, capped, ornaments=True):
    variant=key.split("-")[1]
    colours=np.array([list(bytes.fromhex(c[1:])) for c in HAIR_DYES[variant]])
    rgba=pixels(form).copy()
    light=rgba[:,:,:3] @ np.array([.27,.59,.14])
    for c in range(3):
        rgba[:,:,c]=np.interp(light,[36,102,193],colours[:,c])
    hair=image(rgba)
    # Register each original pin or clip at the near temple. The feathered
    # margin contains a small lock of matching hair under the ornament.
    regions={"blossom":(276,97,319,196),"starlit":(254,115,312,210),
             "forest":(256,111,303,218),"cafe":(267,129,309,174)}
    if ornaments and variant in regions:
        x0,y0,x1,y1=regions[variant]
        src=pixels(pattern).copy()
        rx,ry=(x1-x0)/2,(y1-y0)/2
        dist=((X-(x0+rx))/rx)**2+((Y-(y0+ry))/ry)**2
        src[:,:,3]=(src[:,:,3]*np.clip((1.06-dist)*4,0,1)).astype(np.uint8)
        move=6 if capped else 0
        ornament=warp(image(src),X-3,153+(Y-153-move)/.91)
        hair.alpha_composite(ornament)
    return hair


def relief(pattern, x, y, amount=.09):
    """Orthographic accessory relief with rounded edges lit from studio upper left."""
    projected=warp(pattern,x,y)
    rgba=pixels(projected).astype(float)
    dist=ndimage.distance_transform_edt(rgba[:,:,3]>110)
    height=ndimage.gaussian_filter(np.minimum(dist,13),1.75)
    dy,dx=np.gradient(height)
    light=np.clip(1+amount*(.72*dx+.52*dy),.87,1.12)
    rgba[:,:,:3]*=light[:,:,None]
    return image(rgba)


def cut_wrap_bib(source, u, v):
    """Cut the bib across the bust and turn its side panels towards the underarms."""
    # Measured in the fixed fitting camera on the posed shirt and fleece.
    # Each row gives the new height, the matching print height, and the left
    # and right cloth edges. The lower two rows blend into the existing seat.
    cut = np.array([
        (270,270,283,388), (277,289,286,392), (286,308,289,400),
        (297,320,292,405), (310,333,297,406), (319,342,297,416),
        (332,355,289,430), (345,368,285,431), (357,380,285,429),
        (374,397,297,419), (390,409,301,410), (414,418,295,410),
        (435,436,284,417), (450,450,281,423),
    ])
    rows = Y[:,0]
    active = (rows>cut[0,0]) & (rows<cut[-1,0])
    # Interpolate just this panel. The shoulder returns, waistband and legs
    # retain their original UV coordinates and resolution.
    scan = PchipInterpolator(cut[:,0],cut[:,1:],axis=0)(rows[active])
    old_y, left, right = scan.T
    old_grid = np.broadcast_to(old_y[:,None],X[active].shape)
    x = X[active]

    def resample(field, x_grid):
        return ndimage.map_coordinates(field,[old_grid,x_grid],order=1,mode="nearest")

    # Locate the painted outer seams at their matching heights. Ease more of
    # the added width into the sides so the pocket and buttons keep their size.
    ink = np.asarray(source.getchannel("A"))
    opacity = ndimage.map_coordinates(ink,[resample(v,x),resample(u,x)],order=1).astype(float)
    inside = opacity>128
    if not inside.any(axis=1).all():
        raise ValueError("The bib print must span every row from shoulder to waist")

    def edge(alpha, binary):
        i = binary.argmax(1)
        row = np.arange(len(i))
        outside, inner = alpha[row,i-1], alpha[row,i]
        return i-1 + (128-outside)/(inner-outside)

    left_seam = edge(opacity,inside)
    right_seam = x.shape[1]-1-edge(opacity[:,::-1],inside[:,::-1])
    width = right_seam-left_seam

    # Keep both fastenings at their printed scale. Below the placket, keep
    # the pocket square by spending the extra width in the plain side cloth.
    # The far fastening is higher in this three-quarter view. Finish each
    # transition before the pocket stitching reaches that side of the print.
    def ease_to_pocket(start, end):
        t = np.clip((old_y-start)/(end-start),0,1)
        return t*t*(3-2*t)

    near_pocket = ease_to_pocket(342,354)
    far_pocket = ease_to_pocket(334,343)
    inner_left = left_seam + (1-near_pocket)*17 + near_pocket*.25*width
    inner_right = right_seam - (1-far_pocket)*13 - far_pocket*.10*width
    left_ease = (1-.90*near_pocket)*(left-left_seam)
    right_ease = (1-.90*far_pocket)*(right-right_seam)
    x_grid = np.empty_like(x)
    for i,row in enumerate(x):
        original = [left_seam[i],inner_left[i],inner_right[i],right_seam[i]]
        fitted = [left[i],inner_left[i]+left_ease[i],inner_right[i]+right_ease[i],right[i]]
        x_grid[i] = row + np.interp(row,fitted,np.subtract(original,fitted))
    u[active],v[active] = resample(u,x_grid),resample(v,x_grid)
    return relief(source,u,v)


def fit_dungarees(source, jeans, rise, shoulder_form=None):
    """Register the bib, waistband and fly as one continuous printed panel."""
    ink,shape = pixels(source),pixels(Image.alpha_composite(rise,jeans))
    cloth = ink[:,:,3]>135
    denim = shape[:,:,3]>115
    # Carry the single waistband over the
    # posed seat and put the fork and ankles at their respective trouser seams.
    v = np.interp(Y,[0,415,450,478,520,590,947,1059],
                  [234-251/.90,234+(415-251)/.90,455,487,535,601,929,1041])
    def sides(mask, heights):
        rows = mask[np.clip(np.rint(heights).astype(int),0,1059)]
        return rows.argmax(1)[:,None],679-rows[:,::-1].argmax(1)[:,None]
    sl,sr = sides(cloth,v[:,0])
    dl,dr = sides(denim,np.maximum(Y[:,0],480))
    seat_u = sl+(X-dl)*(sr-sl)/np.maximum(1,dr-dl)
    ease = np.clip((Y-413)/66,0,1)
    ease = ease**2*(3-2*ease)
    u = (340+(X-340)/.87)*(1-ease)+seat_u*ease
    # Below the split, map each trouser leg between its own inseam and
    # outseam. This keeps the original folds off the gap between the ankles.
    for mask in [X<344,X>=344]:
        sl,sr = sides(cloth & mask,v[:,0])
        dl,dr = sides(denim & mask,Y[:,0])
        leg_u = sl+(X-dl)*(sr-sl)/np.maximum(1,dr-dl)
        blend = np.clip((Y-589)/25,0,1)*mask
        u = u*(1-blend)+leg_u*blend
    # The near strap crosses the chest on the diagonal. The far strap wraps
    # over the receding shoulder; the two buckles sit at different heights.
    # Both sides return to the existing waistband and fly below the pocket.
    rows = [238, 270, 305, 335, 390, 413]
    near = np.interp(Y, rows, [282, 286, 301, 318, 315, 303])
    far = np.interp(Y, rows, [376, 380, 384, 388, 399, 405])
    across = np.clip((X-near)/(far-near),0,1)
    across = across*across*(3-2*across)
    dx = (1-across)*np.interp(Y,rows,[17,15,13,9,4,0]) + across*np.interp(Y,rows,[-15,-14,-7,2,1,0])
    dy = (1-across)*np.interp(Y,rows,[15,7,-1,-6,-2,0]) + across*np.interp(Y,rows,[26,10,5,6,2,0])
    dx += across*(X-far)*np.interp(Y,rows,[.18,.16,.09,0,0,0])
    bib = cut_wrap_bib(source,u+dx/.87,v+dy/.90)
    bib_rgba = np.array(bib)
    join = np.clip((479-Y)/22,0,1)
    # The last section of the bib sits inside the cut of the trouser seat.
    bib_rgba[:,:,3] = np.rint(bib_rgba[:,:,3]*join)
    if shoulder_form is not None:
        # The isolated shop card shows the turn over the default shoulder.
        # Worn fabrics use the full print on each garment's own shoulder.
        shoulder = np.asarray(shoulder_form.getchannel("A"))/255
        bib_rgba[:,:,3] = np.rint(bib_rgba[:,:,3]*np.where(Y<291,shoulder,1))
    nearest = ndimage.distance_transform_edt(~cloth,return_distances=False,return_indices=True)
    pigment = ink[tuple(nearest)]
    result = shape.copy()
    # The illustration already carries the fly and pocket shading. Only add
    # the broad turn of the denim. Its photographed waistband has its own seams.
    light = shape[:,:,:3] @ np.array([.27,.59,.14])
    shades = ndimage.gaussian_filter(light*denim,5)/np.maximum(.001,ndimage.gaussian_filter(denim.astype(float),5))
    factor = np.clip(1+.32*(shades/np.percentile(shades[denim],73)-1),.83,1.07)
    factor = 1+(factor-1)*np.clip((Y-453)/40,0,1)
    for c in range(3):
        colour = ndimage.map_coordinates(pigment[:,:,c],[v,u],order=1,mode="nearest")
        result[:,:,c] = np.clip(colour*factor,0,255)
    return Image.fromarray(bib_rgba),image(result)


def bag_on_shoulder(pattern):
    # The isolated pattern ends at the original shirt's sloping edge. Carry
    # an intact section of leather back over the new far shoulder. The outfit
    # photo trims the return to the selected collar and sleeve when displayed.
    rise=np.clip((278-Y)/40,0,1)
    rise=rise*rise*(3-2*rise)
    upper=Y<278
    sample_y=np.where(upper,278+(278-Y)*.46,Y)
    sample_x=X-7.5*rise+np.where(upper,(sample_y-278)*.11,0)
    bag=relief(pattern,337+(sample_x-336)/.94,238+(sample_y-244)/.94)
    rgba=np.array(bag)
    rgba[:,:,:3]=np.rint(rgba[:,:,:3]*(1-.14*rise[:,:,None]))
    rgba[Y<231,3]=0
    return Image.fromarray(rgba)


def tuck_tied_hair(hair, face):
    # This style comes from a painted pattern. Keep the near tendril in
    # front and pass the far return behind the actual projected cheek.
    # The part crosses the temple above the outer eye, where its depth turns.
    side=np.clip((X-347)/10,0,1)
    temple=np.clip((Y-144)/18,0,1)
    behind=side*temple**2*(3-2*temple)
    rgba=np.array(hair)
    rgba[:,:,3]=np.rint(rgba[:,:,3]*(1-behind*np.asarray(face.getchannel("A"))/255))
    return Image.fromarray(rgba)


def toned(source, tone, face):
    rgba=pixels(source).astype(float)
    rgb=rgba[:,:,:3]
    skin=np.ones(rgb.shape[:2])
    if face:
        # Leave the lashes, iris, catchlights and the earring clear.
        skin=np.clip((rgb[:,:,0]-rgb[:,:,1]-4)/21,0,1)*np.clip((rgb[:,:,1]-45)/47,0,1)
    rgb*=1+skin[:,:,None]*(np.array(tone)-1)
    return image(rgba)


def save_webp(directory, key, artwork, method=6):
    temp=directory/(key+".webp")
    artwork.save(temp,quality=94,method=method,exact=True)
    name=key+"-"+hashlib.sha256(temp.read_bytes()).hexdigest()[:10]+".webp"
    temp.rename(directory/name)
    return name


def pack(directory, groups, manifest="manifest.json", method=6):
    directory.mkdir(parents=True,exist_ok=True)
    registry={}
    for group, sprites in groups.items():
        width, gutter=1024,3
        layout=[]
        x=y=row=0
        for key,source in sorted(sprites.items(),key=lambda kv:-kv[1].getchannel("A").getbbox()[3]+kv[1].getchannel("A").getbbox()[1]):
            bbox=source.getchannel("A").getbbox()
            cropped=source.crop(bbox)
            if x+cropped.width+gutter>width:
                x,y,row=0,y+row+gutter,0
            layout.append((key,cropped,bbox[:2],x,y))
            x+=cropped.width+gutter
            row=max(row,cropped.height)
        sheet=Image.new("RGBA",(max(sx+im.width for _,im,_,sx,_ in layout),y+row))
        for key,im,pos,sx,sy in layout:
            sheet.paste(im,(sx,sy))
        name=save_webp(directory,group,sheet,method)
        for key,im,pos,sx,sy in layout:
            registry[key]=[name,*pos,sx,sy,*im.size]
    (directory/manifest).write_text(json.dumps(registry,ensure_ascii=False,
            sort_keys=True,indent=None,separators=(",",":")).replace('],','],\n')+"\n")


def build_layers(patterns,native,collar_margin=False,with_hats=False):
    def model(key):
        return Image.open(native/(key+".png")).convert("RGBA")

    groups={}
    def add(group,key,im):
        groups.setdefault(group,{})[key]=im

    for tone,mul in {"peach":(1,1,1),"honey":(.89,.76,.67),"cocoa":(.69,.53,.46),
                     "rose":(1,.96,1.06)}.items():
        for part in ["arms","hands","legs","face-smile","face-sparkle","face-calm"]:
            add("skin-"+tone,tone+"-"+part,toned(model(part),mul,part.startswith("face")))
    add("bottom","denim-cuffs",model("denim-cuffs"))
    add("top","coat-knit",model("coat-knit"))
    items=json.loads((patterns/"items.json").read_text())
    for item in items:
        key,slot,style=item["id"],item["slot"],item["style"]
        source=Image.open(patterns/(key+".png")).convert("RGBA")
        if (native/(key+".png")).exists():
            rendered=model(key)
        elif slot=="top":
            rendered=fit_print(source,model("tee" if style=="stripe" else "pullover"),garment=style,collar_margin=collar_margin)
        elif style=="skirt":
            rendered=fit_hem(source,model("skirt-"+key.removeprefix("bottom-")))
        elif style=="shorts":
            rendered=fit_hem(source,model("shorts"),shorts=True)
        elif style=="overall":
            bib,rendered=fit_dungarees(source,model("bottom-denim"),model("overall-rise"),
                                       shoulder_form=None if collar_margin else model("tee"))
            add("bottom","overall-bib",bib)
        elif slot=="shoes":
            rendered=fit_print(source,model("shoes-star" if style=="boots" else "shoes-canvas"),.47,garment="shoes")
        elif slot=="hair" and style in ("short","bob"):
            for suffix in ("","-capped"):
                form=model(style+suffix)
                head=dyed_hair(key,source,form,bool(suffix))
                add(slot,key+suffix,head)
            continue
        elif slot=="hair" and style=="ponytail":
            # Tied style keeps the exposed forehead, ribbon and gathered tail.
            rendered=relief(source,336+(X-334)/.94,160+(Y-156)/.96)
            capped=warp(rendered,X,np.interp(Y,[0,109,161,1060],[0,86,161,1060]))
            for suffix, fitted in (("",rendered),("-capped",capped)):
                add(slot,key+suffix,tuck_tied_hair(fitted,model("face-smile")))
            continue
        elif slot=="hat":
            rendered=relief(source,335+(X-330)/.94,153+(Y-148)/.96)
        elif style=="glasses":
            raise ValueError("Missing fitted studio eyewear photograph for "+key)
        elif style=="bird":
            # Move the perch inboard to the new sloping sleeve. Bend only
            # the last part of the legs so both feet can grip the same seam.
            toes=np.clip((Y-255)/18,0,1)*np.interp(X,[272,281],[1,-2])
            rendered=relief(source,266+(X-272)/.91,280+(Y-274-toes)/.91)
        elif slot=="accessory" and style=="bag":
            rendered=bag_on_shoulder(source)
        else:
            raise ValueError(f"Missing studio pattern for {key} ({slot}/{style})")
        add(slot,key,rendered)
        if slot=="hair":
            add(slot,key+"-capped",model(key+"-capped"))
    if with_hats:
        plain={key:im for key,im in groups["hair"].items() if not key.endswith("-capped")}
        # The temple clip belongs to the bare hairstyle. Hat ribbons and badges
        # occupy that fastening point in the dressed view.
        for item in items:
            if item["slot"]=="hair" and item["style"]=="bob":
                key=item["id"]
                plain[key]=dyed_hair(key,None,model("bob"),False,ornaments=False)
        hat_sets(items,groups,plain)
    return groups


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ("patterns","native","target"):
        cli.add_argument(arg,type=Path)
    args=cli.parse_args()
    pack(args.target,build_layers(args.patterns,args.native,with_hats=True))
